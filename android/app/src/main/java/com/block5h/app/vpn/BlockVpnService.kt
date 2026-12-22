package com.block5h.app.vpn

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import androidx.core.content.ContextCompat
import com.block5h.app.data.LockRepository
import com.block5h.app.data.LockTimeCalculator
import com.block5h.app.dns.BlocklistManager
import com.block5h.app.dns.DnsPacketCodec
import com.block5h.app.dns.DohBlocklist
import com.block5h.app.dns.IpUdpPacket
import com.block5h.app.dns.SafeSearchRules
import com.block5h.app.dns.SafeSearchTarget
import com.block5h.app.work.WatchdogWorker
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class BlockVpnService : VpnService() {

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val running = AtomicBoolean(false)
    private var vpnInterface: ParcelFileDescriptor? = null
    private var tunOutput: FileOutputStream? = null
    private val writeLock = Any()
    private var packetThread: Thread? = null
    private var dnsExecutor: ExecutorService? = null
    private var timerJob: Job? = null

    private data class CachedIp(val address: ByteArray, val expiresAtMs: Long)
    private val safeSearchIpCache = ConcurrentHashMap<String, CachedIp>()

    override fun onCreate() {
        super.onCreate()
        NotificationHelper.createChannels(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        promoteToForeground(
            remainingMs = LockTimeCalculator.LOCK_DURATION_MS,
            endWallMs = System.currentTimeMillis() + LockTimeCalculator.LOCK_DURATION_MS,
            tamperDetected = false
        )

        serviceScope.launch {
            val eval = LockRepository.evaluateAndSync(this@BlockVpnService, updateHeartbeat = true)
            if (!eval.isLocked) {
                stopShieldAndSelf(notifyUnlocked = eval.expiredNow)
                return@launch
            }

            BlocklistManager.loadIfNeeded(applicationContext)
            WatchdogWorker.schedule(this@BlockVpnService)
            NotificationHelper.cancelAlert(this@BlockVpnService)
            _vpnRevokedWhileLocked.value = false

            val snapshot = LockRepository.getSnapshot(this@BlockVpnService)
            promoteToForeground(eval.remainingMs, snapshot.endWallMs, eval.tamperDetected)

            if (!running.get()) {
                startTunnel()
            }
            startTimerLoop()
        }

        return START_STICKY
    }

    private fun promoteToForeground(
        remainingMs: Long,
        endWallMs: Long,
        tamperDetected: Boolean
    ) {
        val notification = NotificationHelper.buildActiveNotification(
            context = this,
            remainingMs = remainingMs,
            endWallMs = endWallMs,
            tamperDetected = tamperDetected
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NotificationHelper.NOTIFICATION_ID_ACTIVE,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(NotificationHelper.NOTIFICATION_ID_ACTIVE, notification)
        }
    }

    private fun startTunnel() {
        val builder = Builder()
            .setSession("Block5H")
            .setMtu(1500)
            .addAddress(VPN_CLIENT_IPV4, 30)
            .addDnsServer(FAKE_DNS_IPV4)
            .addRoute(FAKE_DNS_IPV4, 32)
            .setBlocking(true)

        try {
            builder
                .addAddress(VPN_CLIENT_IPV6, 128)
                .addDnsServer(FAKE_DNS_IPV6)
                .addRoute(FAKE_DNS_IPV6, 128)
        } catch (_: Exception) {
        }

        val pfd = try {
            builder.establish()
        } catch (_: Exception) {
            null
        }

        if (pfd == null) {
            _isRunning.value = false
            _vpnRevokedWhileLocked.value = true
            NotificationHelper.notifyProtectionInterrupted(this)
            return
        }

        vpnInterface = pfd
        tunOutput = FileOutputStream(pfd.fileDescriptor)
        dnsExecutor = Executors.newFixedThreadPool(12)
        running.set(true)
        _isRunning.value = true

        packetThread = Thread({
            readTunnelLoop(pfd)
        }, "Block5H-TUN-Reader").apply {
            isDaemon = true
            start()
        }
    }

    private fun readTunnelLoop(pfd: ParcelFileDescriptor) {
        val input = FileInputStream(pfd.fileDescriptor)
        val buffer = ByteArray(32767)

        while (running.get() && !Thread.currentThread().isInterrupted) {
            val length = try {
                input.read(buffer)
            } catch (_: Exception) {
                break
            }

            if (length <= 0) continue

            val rawPacket = buffer.copyOf(length)
            val parsed = DnsPacketCodec.parseIpUdpPacket(rawPacket, length) ?: continue
            if (parsed.dstPort != DnsPacketCodec.DNS_PORT) continue

            val executor = dnsExecutor ?: break
            if (!executor.isShutdown) {
                executor.execute {
                    handleDnsPacket(parsed)
                }
            }
        }
    }

    private fun handleDnsPacket(packet: IpUdpPacket) {
        val question = DnsPacketCodec.parseDnsQuestion(packet.udpPayload)
        if (question == null) {
            forwardAndReply(packet)
            return
        }

        val domain = question.qName

        if (DohBlocklist.isDohDomain(domain)) {
            val nxResponse = DnsPacketCodec.buildNxDomainResponse(packet.udpPayload, question)
            writePacketToTun(DnsPacketCodec.buildResponseIpUdpPacket(packet, nxResponse))
            return
        }

        val safeSearch = SafeSearchRules.match(domain)
        if (safeSearch != null) {
            val ipv4 = resolveSafeSearchIp(safeSearch, DnsPacketCodec.TYPE_A)
                ?: safeSearch.fallbackIpv4
            val ipv6 = if (safeSearch.fallbackIpv6 != null) {
                resolveSafeSearchIp(safeSearch, DnsPacketCodec.TYPE_AAAA) ?: safeSearch.fallbackIpv6
            } else {
                null
            }
            val safeResp = DnsPacketCodec.buildSafeSearchResponse(
                requestDns = packet.udpPayload,
                q = question,
                cnameTarget = safeSearch.cname,
                ipv4 = ipv4,
                ipv6 = ipv6
            )
            writePacketToTun(DnsPacketCodec.buildResponseIpUdpPacket(packet, safeResp))
            return
        }

        if (BlocklistManager.isBlocked(domain)) {
            val nxResponse = DnsPacketCodec.buildNxDomainResponse(packet.udpPayload, question)
            writePacketToTun(DnsPacketCodec.buildResponseIpUdpPacket(packet, nxResponse))
            return
        }

        forwardAndReply(packet)
    }

    private fun resolveSafeSearchIp(target: SafeSearchTarget, qType: Int): ByteArray? {
        val cacheKey = "${target.cname}:$qType"
        val now = System.currentTimeMillis()
        val cached = safeSearchIpCache[cacheKey]
        if (cached != null && cached.expiresAtMs > now) {
            return cached.address
        }

        val query = DnsPacketCodec.buildSimpleQuery(target.cname, qType)
        val resp = sendProtectedUdpQuery(query) ?: return null
        val ip = DnsPacketCodec.extractFirstAddressAnswer(resp, qType) ?: return null
        safeSearchIpCache[cacheKey] = CachedIp(ip, now + 10L * 60L * 1000L)
        return ip
    }

    private fun forwardAndReply(packet: IpUdpPacket) {
        val upstreamResponse = sendProtectedUdpQuery(packet.udpPayload) ?: return
        val replyPacket = DnsPacketCodec.buildResponseIpUdpPacket(packet, upstreamResponse)
        writePacketToTun(replyPacket)
    }

    private fun sendProtectedUdpQuery(payload: ByteArray): ByteArray? {
        for (serverIp in UPSTREAM_DNS_SERVERS) {
            var socket: DatagramSocket? = null
            try {
                socket = DatagramSocket()
                if (!protect(socket)) {
                    return null
                }
                socket.soTimeout = 2500
                val dest = InetAddress.getByName(serverIp)
                val outPacket = DatagramPacket(payload, payload.size, dest, DnsPacketCodec.DNS_PORT)
                socket.send(outPacket)

                val recvBuf = ByteArray(4096)
                val inPacket = DatagramPacket(recvBuf, recvBuf.size)
                socket.receive(inPacket)
                return recvBuf.copyOf(inPacket.length)
            } catch (_: Exception) {
            } finally {
                socket?.close()
            }
        }
        return null
    }

    private fun writePacketToTun(packet: ByteArray) {
        if (!running.get()) return
        synchronized(writeLock) {
            try {
                tunOutput?.write(packet)
            } catch (_: Exception) {
            }
        }
    }

    private fun startTimerLoop() {
        if (timerJob?.isActive == true) return
        timerJob = serviceScope.launch {
            var tick = 0
            while (isActive) {
                delay(5_000L)
                tick++
                val shouldHeartbeat = (tick % 6 == 0)
                val eval = LockRepository.evaluateAndSync(
                    this@BlockVpnService,
                    updateHeartbeat = shouldHeartbeat
                )
                if (!eval.isLocked) {
                    stopShieldAndSelf(notifyUnlocked = eval.expiredNow)
                    break
                }
                if (eval.tamperDetected || shouldHeartbeat) {
                    val snapshot = LockRepository.getSnapshot(this@BlockVpnService)
                    val notification = NotificationHelper.buildActiveNotification(
                        context = this@BlockVpnService,
                        remainingMs = eval.remainingMs,
                        endWallMs = snapshot.endWallMs,
                        tamperDetected = eval.tamperDetected
                    )
                    val nm = getSystemService(NotificationManager::class.java)
                    nm?.notify(NotificationHelper.NOTIFICATION_ID_ACTIVE, notification)
                }
            }
        }
    }

    private fun stopShieldAndSelf(notifyUnlocked: Boolean) {
        WatchdogWorker.cancel(this)
        teardownTunnel()
        NotificationHelper.cancelActive(this)
        if (notifyUnlocked) {
            NotificationHelper.notifyUnlocked(this)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        stopSelf()
    }

    private fun teardownTunnel() {
        running.set(false)
        _isRunning.value = false
        timerJob?.cancel()
        timerJob = null
        packetThread?.interrupt()
        packetThread = null
        dnsExecutor?.shutdownNow()
        dnsExecutor = null
        synchronized(writeLock) {
            try {
                tunOutput?.close()
            } catch (_: Exception) {
            }
            tunOutput = null
        }
        try {
            vpnInterface?.close()
        } catch (_: Exception) {
        }
        vpnInterface = null
    }

    override fun onRevoke() {
        super.onRevoke()
        teardownTunnel()
        serviceScope.launch {
            val eval = LockRepository.evaluateAndSync(this@BlockVpnService)
            if (eval.isLocked) {
                _vpnRevokedWhileLocked.value = true
                NotificationHelper.notifyProtectionInterrupted(this@BlockVpnService)
            }
        }
    }

    override fun onDestroy() {
        teardownTunnel()
        serviceScope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val VPN_CLIENT_IPV4 = "10.0.0.1"
        private const val FAKE_DNS_IPV4 = "10.0.0.2"
        private const val VPN_CLIENT_IPV6 = "fd00:10::1"
        private const val FAKE_DNS_IPV6 = "fd00:10::2"
        private val UPSTREAM_DNS_SERVERS = arrayOf("1.1.1.3", "1.0.0.3")

        private val _isRunning = MutableStateFlow(false)
        val isRunning: StateFlow<Boolean> = _isRunning.asStateFlow()

        private val _vpnRevokedWhileLocked = MutableStateFlow(false)
        val vpnRevokedWhileLocked: StateFlow<Boolean> = _vpnRevokedWhileLocked.asStateFlow()

        fun start(context: Context) {
            val intent = Intent(context, BlockVpnService::class.java)
            ContextCompat.startForegroundService(context, intent)
        }
    }
}
