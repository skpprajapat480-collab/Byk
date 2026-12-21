import { ProjectFile } from './types';

export const SERVICE_FILES: ProjectFile[] = [
  {
    path: 'app/src/main/java/com/block5h/app/vpn/NotificationHelper.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Persistent countdown notification channel and interrupted/unlocked alerts.',
    content: `package com.block5h.app.vpn

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.block5h.app.MainActivity
import com.block5h.app.R
import com.block5h.app.data.LockTimeCalculator

object NotificationHelper {

    const val CHANNEL_ACTIVE = "block5h_active_channel"
    const val CHANNEL_ALERT = "block5h_alert_channel"
    const val NOTIFICATION_ID_ACTIVE = 5001
    const val NOTIFICATION_ID_ALERT = 5002

    fun createChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return

        val activeChannel = NotificationChannel(
            CHANNEL_ACTIVE,
            context.getString(R.string.notif_channel_active_name),
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = context.getString(R.string.notif_channel_active_desc)
            setShowBadge(false)
            enableVibration(false)
            setSound(null, null)
        }

        val alertChannel = NotificationChannel(
            CHANNEL_ALERT,
            context.getString(R.string.notif_channel_alert_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = context.getString(R.string.notif_channel_alert_desc)
        }

        manager.createNotificationChannel(activeChannel)
        manager.createNotificationChannel(alertChannel)
    }

    fun buildActiveNotification(
        context: Context,
        remainingMs: Long,
        endWallMs: Long,
        tamperDetected: Boolean
    ): Notification {
        val pendingIntent = buildOpenAppIntent(context)
        val formatted = LockTimeCalculator.formatCountdown(remainingMs)
        val title = context.getString(R.string.notif_active_title)
        val dotPrefix = if (tamperDetected) "● Protected timer" else "● Shield active"
        val text = if (tamperDetected) {
            "$dotPrefix • $formatted bacha hai (Clock change detected)"
        } else {
            "$dotPrefix • $formatted bacha hai"
        }

        val builder = NotificationCompat.Builder(context, CHANNEL_ACTIVE)
            .setSmallIcon(R.drawable.ic_shield_notification)
            .setColor(if (tamperDetected) 0xFFF59E0B.toInt() else 0xFF10B981.toInt())
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)

        if (!tamperDetected && endWallMs > System.currentTimeMillis()) {
            builder.setWhen(endWallMs)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
        }

        return builder.build()
    }

    fun notifyProtectionInterrupted(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        val notification = NotificationCompat.Builder(context, CHANNEL_ALERT)
            .setSmallIcon(R.drawable.ic_shield_notification)
            .setContentTitle("Block5H VPN paused — Lock still active")
            .setContentText("Tap to restore VPN protection. 5-hour timer abhi chal raha hai.")
            .setContentIntent(buildOpenAppIntent(context))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        manager.notify(NOTIFICATION_ID_ALERT, notification)
    }

    fun notifyUnlocked(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        val notification = NotificationCompat.Builder(context, CHANNEL_ALERT)
            .setSmallIcon(R.drawable.ic_shield_notification)
            .setContentTitle("Block5H Unlocked")
            .setContentText("5 hours complete ho gaye. Protection band ho chuki hai.")
            .setContentIntent(buildOpenAppIntent(context))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .build()
        manager.notify(NOTIFICATION_ID_ALERT, notification)
    }

    fun cancelActive(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        manager.cancel(NOTIFICATION_ID_ACTIVE)
    }

    fun cancelAlert(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        manager.cancel(NOTIFICATION_ID_ALERT)
    }

    private fun buildOpenAppIntent(context: Context): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }
        return PendingIntent.getActivity(context, 0, intent, flags)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/vpn/BlockVpnService.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Local TUN VPN routing only 10.0.0.2 DNS, enforcing blocklist, DoH guard, SafeSearch, and 1.1.1.3 forwarding.',
    content: `package com.block5h.app.vpn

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
        val cacheKey = "\${target.cname}:$qType"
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
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/work/WatchdogWorker.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: '15-minute WorkManager watchdog that restarts BlockVpnService if killed during lock.',
    content: `package com.block5h.app.work

import android.content.Context
import android.net.VpnService
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.block5h.app.data.LockRepository
import com.block5h.app.vpn.BlockVpnService
import com.block5h.app.vpn.NotificationHelper
import java.util.concurrent.TimeUnit

class WatchdogWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val eval = LockRepository.evaluateAndSync(applicationContext, updateHeartbeat = true)

        if (!eval.isLocked) {
            cancel(applicationContext)
            if (eval.expiredNow) {
                NotificationHelper.cancelActive(applicationContext)
                NotificationHelper.notifyUnlocked(applicationContext)
            }
            return Result.success()
        }

        if (!BlockVpnService.isRunning.value) {
            if (VpnService.prepare(applicationContext) == null) {
                try {
                    BlockVpnService.start(applicationContext)
                } catch (_: Exception) {
                    NotificationHelper.notifyProtectionInterrupted(applicationContext)
                }
            } else {
                NotificationHelper.notifyProtectionInterrupted(applicationContext)
            }
        }

        return Result.success()
    }

    companion object {
        private const val UNIQUE_WORK_NAME = "block5h_vpn_watchdog"

        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<WatchdogWorker>(
                15,
                TimeUnit.MINUTES
            ).build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                UNIQUE_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request
            )
        }

        fun cancel(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(UNIQUE_WORK_NAME)
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/receiver/BootReceiver.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Restarts VPN protection automatically after phone reboot if lock is active.',
    content: `package com.block5h.app.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.VpnService
import com.block5h.app.data.LockRepository
import com.block5h.app.vpn.BlockVpnService
import com.block5h.app.vpn.NotificationHelper
import com.block5h.app.work.WatchdogWorker
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        if (action != Intent.ACTION_BOOT_COMPLETED && action != Intent.ACTION_MY_PACKAGE_REPLACED) {
            return
        }

        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val eval = LockRepository.evaluateAndSync(context, updateHeartbeat = true)
                if (eval.isLocked) {
                    WatchdogWorker.schedule(context)
                    if (VpnService.prepare(context) == null) {
                        try {
                            BlockVpnService.start(context)
                        } catch (_: Exception) {
                            NotificationHelper.notifyProtectionInterrupted(context)
                        }
                    } else {
                        NotificationHelper.notifyProtectionInterrupted(context)
                    }
                } else {
                    WatchdogWorker.cancel(context)
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/admin/BlockDeviceAdminReceiver.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Optional Device Admin receiver warning users before disabling during an active lock.',
    content: `package com.block5h.app.admin

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import com.block5h.app.data.LockRepository
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeoutOrNull

class BlockDeviceAdminReceiver : DeviceAdminReceiver() {

    override fun onDisableRequested(context: Context, intent: Intent): CharSequence? {
        val isLocked = runBlocking {
            withTimeoutOrNull(1_500L) {
                LockRepository.evaluateAndSync(context).isLocked
            } ?: false
        }
        return if (isLocked) {
            "Block5H ka 5-hour lock abhi active hai! Stay strong — wait until the timer finishes before removing protection."
        } else {
            "Disabling Device Admin allows Block5H to be uninstalled easily."
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/util/SystemChecks.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Checks Private DNS, Battery Optimization, Notifications, VPN, and Device Admin.',
    content: `package com.block5h.app.util

import android.Manifest
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.net.VpnService
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.block5h.app.admin.BlockDeviceAdminReceiver

data class PrivateDnsStatus(
    val mode: String,
    val specifier: String?,
    val isStrict: Boolean,
    val needsTurningOff: Boolean
)

object SystemChecks {

    fun getPrivateDnsStatus(context: Context): PrivateDnsStatus {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
            return PrivateDnsStatus("unsupported", null, false, false)
        }
        val mode = try {
            Settings.Global.getString(context.contentResolver, "private_dns_mode") ?: "opportunistic"
        } catch (_: Exception) {
            "unknown"
        }
        val specifier = try {
            Settings.Global.getString(context.contentResolver, "private_dns_specifier")
        } catch (_: Exception) {
            null
        }
        val isStrict = mode.equals("hostname", ignoreCase = true)
        val isOff = mode.equals("off", ignoreCase = true)
        return PrivateDnsStatus(
            mode = mode,
            specifier = specifier,
            isStrict = isStrict,
            needsTurningOff = !isOff && mode != "unknown"
        )
    }

    fun isBatteryOptimizationIgnored(context: Context): Boolean {
        val pm = context.getSystemService(PowerManager::class.java) ?: return false
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun isVpnPrepared(context: Context): Boolean {
        return VpnService.prepare(context) == null
    }

    fun isDeviceAdminActive(context: Context): Boolean {
        val dpm = context.getSystemService(DevicePolicyManager::class.java) ?: return false
        val component = ComponentName(context, BlockDeviceAdminReceiver::class.java)
        return dpm.isAdminActive(component)
    }

    fun openPrivateDnsSettings(context: Context) {
        startFirstWorking(
            context,
            listOf(
                Intent("android.settings.NETWORK_SETTINGS"),
                Intent(Settings.ACTION_WIRELESS_SETTINGS),
                Intent(Settings.ACTION_SETTINGS)
            )
        )
    }

    fun openVpnSettings(context: Context) {
        startFirstWorking(
            context,
            listOf(
                Intent(Settings.ACTION_VPN_SETTINGS),
                Intent(Settings.ACTION_WIRELESS_SETTINGS),
                Intent(Settings.ACTION_SETTINGS)
            )
        )
    }

    fun requestIgnoreBatteryOptimization(context: Context) {
        val direct = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
            data = Uri.parse("package:\${context.packageName}")
        }
        startFirstWorking(
            context,
            listOf(direct, Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS), Intent(Settings.ACTION_SETTINGS))
        )
    }

    fun openDeviceAdminActivation(context: Context) {
        val component = ComponentName(context, BlockDeviceAdminReceiver::class.java)
        val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
            putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, component)
            putExtra(
                DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                "5-hour lock ke dauran app uninstall karna mushkil banane ke liye optional Device Admin. Koi data access ya remote control nahi hai."
            )
        }
        startFirstWorking(context, listOf(intent, Intent(Settings.ACTION_SECURITY_SETTINGS)))
    }

    fun removeDeviceAdmin(context: Context) {
        val dpm = context.getSystemService(DevicePolicyManager::class.java) ?: return
        val component = ComponentName(context, BlockDeviceAdminReceiver::class.java)
        if (dpm.isAdminActive(component)) {
            dpm.removeActiveAdmin(component)
        }
    }

    private fun startFirstWorking(context: Context, intents: List<Intent>) {
        for (intent in intents) {
            try {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
                return
            } catch (_: Exception) {
            }
        }
    }
}
`,
  },
];
