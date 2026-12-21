import { ProjectFile } from './types';

export const CORE_FILES: ProjectFile[] = [
  {
    path: 'app/src/main/java/com/block5h/app/Block5HApp.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Application entrypoint that creates notification channels and preloads blocklist.',
    content: `package com.block5h.app

import android.app.Application
import com.block5h.app.dns.BlocklistManager
import com.block5h.app.vpn.NotificationHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class Block5HApp : Application() {

    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate() {
        super.onCreate()
        NotificationHelper.createChannels(this)
        appScope.launch {
            BlocklistManager.loadIfNeeded(this@Block5HApp)
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/data/LockTimeCalculator.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Anti-clock-tampering 5-hour countdown logic using elapsedRealtime and boot count.',
    content: `package com.block5h.app.data

import kotlin.math.abs

data class LockSnapshot(
    val isLocked: Boolean = false,
    val wasEverLocked: Boolean = false,
    val startWallMs: Long = 0L,
    val endWallMs: Long = 0L,
    val startElapsedMs: Long = 0L,
    val endElapsedMs: Long = 0L,
    val lastSeenWallMs: Long = 0L,
    val lastSeenElapsedMs: Long = 0L,
    val bootCount: Int = -1,
    val tamperDetected: Boolean = false
)

data class LockEvaluation(
    val isLocked: Boolean,
    val wasEverLocked: Boolean,
    val remainingMs: Long,
    val tamperDetected: Boolean,
    val expiredNow: Boolean,
    val shouldReanchor: Boolean,
    val newEndWallMs: Long,
    val newEndElapsedMs: Long,
    val newBootCount: Int,
    val clockLooksSafeForHeartbeat: Boolean
)

object LockTimeCalculator {

    const val LOCK_DURATION_MS: Long = 5L * 60L * 60L * 1000L // Exactly 5 hours
    private const val BACKWARD_TOLERANCE_MS: Long = 5_000L
    private const val DRIFT_TOLERANCE_MS: Long = 60_000L

    fun evaluate(
        snapshot: LockSnapshot,
        nowWallMs: Long,
        nowElapsedMs: Long,
        currentBootCount: Int
    ): LockEvaluation {
        if (!snapshot.isLocked) {
            return LockEvaluation(
                isLocked = false,
                wasEverLocked = snapshot.wasEverLocked,
                remainingMs = 0L,
                tamperDetected = false,
                expiredNow = false,
                shouldReanchor = false,
                newEndWallMs = 0L,
                newEndElapsedMs = 0L,
                newBootCount = currentBootCount,
                clockLooksSafeForHeartbeat = true
            )
        }

        val hasRebooted = (
            snapshot.bootCount != -1 &&
                currentBootCount != -1 &&
                currentBootCount != snapshot.bootCount
            ) || (nowElapsedMs < snapshot.lastSeenElapsedMs)

        if (!hasRebooted) {
            // Same boot session: SystemClock.elapsedRealtime() cannot be changed by the user.
            val elapsedRemaining = (snapshot.endElapsedMs - nowElapsedMs).coerceAtLeast(0L)

            val expectedWallDelta = nowElapsedMs - snapshot.lastSeenElapsedMs
            val actualWallDelta = nowWallMs - snapshot.lastSeenWallMs
            val wallMovedBackward = nowWallMs < (snapshot.lastSeenWallMs - BACKWARD_TOLERANCE_MS)
            val wallJumped = abs(actualWallDelta - expectedWallDelta) > DRIFT_TOLERANCE_MS
            val tamper = snapshot.tamperDetected || wallMovedBackward || wallJumped

            if (elapsedRemaining <= 0L) {
                return LockEvaluation(
                    isLocked = false,
                    wasEverLocked = true,
                    remainingMs = 0L,
                    tamperDetected = tamper,
                    expiredNow = true,
                    shouldReanchor = false,
                    newEndWallMs = snapshot.endWallMs,
                    newEndElapsedMs = snapshot.endElapsedMs,
                    newBootCount = currentBootCount,
                    clockLooksSafeForHeartbeat = false
                )
            }

            return LockEvaluation(
                isLocked = true,
                wasEverLocked = true,
                remainingMs = elapsedRemaining,
                tamperDetected = tamper,
                expiredNow = false,
                shouldReanchor = false,
                newEndWallMs = snapshot.endWallMs,
                newEndElapsedMs = snapshot.endElapsedMs,
                newBootCount = if (snapshot.bootCount == -1) currentBootCount else snapshot.bootCount,
                clockLooksSafeForHeartbeat = !wallMovedBackward && !wallJumped
            )
        }

        // Reboot occurred: elapsedRealtime reset to 0.
        val wallMovedBackwardAcrossReboot = nowWallMs < (snapshot.lastSeenWallMs - BACKWARD_TOLERANCE_MS)
        val remainingMs = if (wallMovedBackwardAcrossReboot || snapshot.tamperDetected) {
            (snapshot.endElapsedMs - snapshot.lastSeenElapsedMs).coerceIn(0L, LOCK_DURATION_MS)
        } else {
            (snapshot.endWallMs - nowWallMs).coerceIn(0L, LOCK_DURATION_MS)
        }

        val tamper = snapshot.tamperDetected || wallMovedBackwardAcrossReboot

        if (remainingMs <= 0L) {
            return LockEvaluation(
                isLocked = false,
                wasEverLocked = true,
                remainingMs = 0L,
                tamperDetected = tamper,
                expiredNow = true,
                shouldReanchor = false,
                newEndWallMs = nowWallMs,
                newEndElapsedMs = nowElapsedMs,
                newBootCount = currentBootCount,
                clockLooksSafeForHeartbeat = false
            )
        }

        return LockEvaluation(
            isLocked = true,
            wasEverLocked = true,
            remainingMs = remainingMs,
            tamperDetected = tamper,
            expiredNow = false,
            shouldReanchor = true,
            newEndWallMs = nowWallMs + remainingMs,
            newEndElapsedMs = nowElapsedMs + remainingMs,
            newBootCount = currentBootCount,
            clockLooksSafeForHeartbeat = true
        )
    }

    fun formatCountdown(remainingMs: Long): String {
        val totalSeconds = ((remainingMs + 999L) / 1000L).coerceAtLeast(0L)
        val hours = totalSeconds / 3600L
        val minutes = (totalSeconds % 3600L) / 60L
        val seconds = totalSeconds % 60L
        return String.format("%02d:%02d:%02d", hours, minutes, seconds)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/data/LockRepository.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Preferences DataStore persistence for lock timestamps, onboarding, and heartbeat.',
    content: `package com.block5h.app.data

import android.content.Context
import android.os.SystemClock
import android.provider.Settings
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.block5hDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "block5h_lock_prefs"
)

object LockRepository {

    private val KEY_IS_LOCKED = booleanPreferencesKey("is_locked")
    private val KEY_WAS_EVER_LOCKED = booleanPreferencesKey("was_ever_locked")
    private val KEY_START_WALL_MS = longPreferencesKey("start_wall_ms")
    private val KEY_END_WALL_MS = longPreferencesKey("end_wall_ms")
    private val KEY_START_ELAPSED_MS = longPreferencesKey("start_elapsed_ms")
    private val KEY_END_ELAPSED_MS = longPreferencesKey("end_elapsed_ms")
    private val KEY_LAST_SEEN_WALL_MS = longPreferencesKey("last_seen_wall_ms")
    private val KEY_LAST_SEEN_ELAPSED_MS = longPreferencesKey("last_seen_elapsed_ms")
    private val KEY_BOOT_COUNT = intPreferencesKey("boot_count")
    private val KEY_TAMPER_DETECTED = booleanPreferencesKey("tamper_detected")
    private val KEY_ONBOARDING_DONE = booleanPreferencesKey("onboarding_done")
    private val KEY_BLOCKLIST_UPDATED_AT = longPreferencesKey("blocklist_updated_at")
    private val KEY_BLOCKLIST_EXTRA_COUNT = intPreferencesKey("blocklist_extra_count")
    private val KEY_DARK_THEME = booleanPreferencesKey("dark_theme")

    fun lockSnapshotFlow(context: Context): Flow<LockSnapshot> {
        return context.block5hDataStore.data.map { prefs -> prefs.toLockSnapshot() }
    }

    fun darkThemeFlow(context: Context): Flow<Boolean> {
        return context.block5hDataStore.data.map { prefs ->
            prefs[KEY_DARK_THEME] ?: true
        }
    }

    suspend fun setDarkTheme(context: Context, isDark: Boolean) {
        context.block5hDataStore.edit { prefs ->
            prefs[KEY_DARK_THEME] = isDark
        }
    }

    fun onboardingDoneFlow(context: Context): Flow<Boolean> {
        return context.block5hDataStore.data.map { prefs ->
            prefs[KEY_ONBOARDING_DONE] ?: false
        }
    }

    fun blocklistUpdatedAtFlow(context: Context): Flow<Long> {
        return context.block5hDataStore.data.map { prefs ->
            prefs[KEY_BLOCKLIST_UPDATED_AT] ?: 0L
        }
    }

    suspend fun setOnboardingDone(context: Context) {
        context.block5hDataStore.edit { prefs ->
            prefs[KEY_ONBOARDING_DONE] = true
        }
    }

    suspend fun setBlocklistMetadata(context: Context, updatedAtMs: Long, extraCount: Int) {
        context.block5hDataStore.edit { prefs ->
            prefs[KEY_BLOCKLIST_UPDATED_AT] = updatedAtMs
            prefs[KEY_BLOCKLIST_EXTRA_COUNT] = extraCount
        }
    }

    suspend fun getSnapshot(context: Context): LockSnapshot {
        return context.block5hDataStore.data.first().toLockSnapshot()
    }

    suspend fun startFiveHourLock(context: Context): LockSnapshot {
        val nowWall = System.currentTimeMillis()
        val nowElapsed = SystemClock.elapsedRealtime()
        val bootCount = readBootCount(context)
        val endWall = nowWall + LockTimeCalculator.LOCK_DURATION_MS
        val endElapsed = nowElapsed + LockTimeCalculator.LOCK_DURATION_MS

        context.block5hDataStore.edit { prefs ->
            val currentlyLocked = prefs[KEY_IS_LOCKED] ?: false
            if (currentlyLocked) {
                val existing = prefs.toLockSnapshot()
                val eval = LockTimeCalculator.evaluate(existing, nowWall, nowElapsed, bootCount)
                if (eval.isLocked) {
                    return@edit
                }
            }
            prefs[KEY_IS_LOCKED] = true
            prefs[KEY_WAS_EVER_LOCKED] = true
            prefs[KEY_START_WALL_MS] = nowWall
            prefs[KEY_END_WALL_MS] = endWall
            prefs[KEY_START_ELAPSED_MS] = nowElapsed
            prefs[KEY_END_ELAPSED_MS] = endElapsed
            prefs[KEY_LAST_SEEN_WALL_MS] = nowWall
            prefs[KEY_LAST_SEEN_ELAPSED_MS] = nowElapsed
            prefs[KEY_BOOT_COUNT] = bootCount
            prefs[KEY_TAMPER_DETECTED] = false
        }

        return getSnapshot(context)
    }

    suspend fun evaluateAndSync(context: Context, updateHeartbeat: Boolean = false): LockEvaluation {
        val nowWall = System.currentTimeMillis()
        val nowElapsed = SystemClock.elapsedRealtime()
        val bootCount = readBootCount(context)
        val snapshot = getSnapshot(context)
        val eval = LockTimeCalculator.evaluate(snapshot, nowWall, nowElapsed, bootCount)

        if (snapshot.isLocked) {
            if (eval.expiredNow) {
                context.block5hDataStore.edit { prefs ->
                    prefs[KEY_IS_LOCKED] = false
                    prefs[KEY_WAS_EVER_LOCKED] = true
                    prefs[KEY_TAMPER_DETECTED] = false
                }
            } else if (eval.shouldReanchor) {
                context.block5hDataStore.edit { prefs ->
                    prefs[KEY_END_WALL_MS] = eval.newEndWallMs
                    prefs[KEY_END_ELAPSED_MS] = eval.newEndElapsedMs
                    prefs[KEY_BOOT_COUNT] = eval.newBootCount
                    prefs[KEY_LAST_SEEN_WALL_MS] = nowWall
                    prefs[KEY_LAST_SEEN_ELAPSED_MS] = nowElapsed
                    prefs[KEY_TAMPER_DETECTED] = eval.tamperDetected
                }
            } else if (eval.tamperDetected != snapshot.tamperDetected || updateHeartbeat) {
                context.block5hDataStore.edit { prefs ->
                    prefs[KEY_TAMPER_DETECTED] = eval.tamperDetected
                    if (updateHeartbeat) {
                        prefs[KEY_LAST_SEEN_ELAPSED_MS] = nowElapsed
                        if (eval.clockLooksSafeForHeartbeat) {
                            prefs[KEY_LAST_SEEN_WALL_MS] = nowWall
                        }
                    }
                    if (snapshot.bootCount == -1 && bootCount != -1) {
                        prefs[KEY_BOOT_COUNT] = bootCount
                    }
                }
            }
        }

        return eval
    }

    fun readBootCount(context: Context): Int {
        return try {
            Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, -1)
        } catch (_: Exception) {
            -1
        }
    }

    private fun Preferences.toLockSnapshot(): LockSnapshot {
        return LockSnapshot(
            isLocked = this[KEY_IS_LOCKED] ?: false,
            wasEverLocked = this[KEY_WAS_EVER_LOCKED] ?: false,
            startWallMs = this[KEY_START_WALL_MS] ?: 0L,
            endWallMs = this[KEY_END_WALL_MS] ?: 0L,
            startElapsedMs = this[KEY_START_ELAPSED_MS] ?: 0L,
            endElapsedMs = this[KEY_END_ELAPSED_MS] ?: 0L,
            lastSeenWallMs = this[KEY_LAST_SEEN_WALL_MS] ?: 0L,
            lastSeenElapsedMs = this[KEY_LAST_SEEN_ELAPSED_MS] ?: 0L,
            bootCount = this[KEY_BOOT_COUNT] ?: -1,
            tamperDetected = this[KEY_TAMPER_DETECTED] ?: false
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/dns/DohBlocklist.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Blocks popular DNS-over-HTTPS / DoT bootstrap domains and Firefox DoH canary.',
    content: `package com.block5h.app.dns

object DohBlocklist {

    private val domains: Set<String> = hashSetOf(
        "use-application-dns.net",
        "dns.google",
        "dns.google.com",
        "8888.google",
        "cloudflare-dns.com",
        "one.one.one.one",
        "mozilla.cloudflare-dns.com",
        "chrome.cloudflare-dns.com",
        "security.cloudflare-dns.com",
        "family.cloudflare-dns.com",
        "dns.quad9.net",
        "dns9.quad9.net",
        "dns10.quad9.net",
        "dns11.quad9.net",
        "dns.adguard.com",
        "dns.adguard-dns.com",
        "dns-family.adguard.com",
        "dns-unfiltered.adguard.com",
        "doh.opendns.com",
        "dns.opendns.com",
        "doh.familyshield.opendns.com",
        "dns.nextdns.io",
        "steering.nextdns.io",
        "doh.cleanbrowsing.org",
        "family-filter-dns.cleanbrowsing.org",
        "adult-filter-dns.cleanbrowsing.org",
        "security-filter-dns.cleanbrowsing.org",
        "dns.controld.com",
        "freedns.controld.com",
        "doh.mullvad.net",
        "dns.mullvad.net",
        "adblock.dns.mullvad.net",
        "base.dns.mullvad.net",
        "doh.pub",
        "dot.pub",
        "dns.alidns.com",
        "doh.dns.sb",
        "dns.dnswarden.com",
        "dns.switch.ch",
        "doh.applied-privacy.net",
        "doh.ffmuc.net",
        "dns.digitale-gesellschaft.ch",
        "doh.libredns.gr",
        "doh.tiarap.org",
        "sky.rethinkdns.com",
        "max.rethinkdns.com",
        "mask.icloud.com",
        "mask-h2.icloud.com"
    )

    fun isDohDomain(rawDomain: String): Boolean {
        val domain = BlocklistManager.normalizeDomain(rawDomain)
        if (domain.isEmpty()) return false
        var current = domain
        while (true) {
            if (domains.contains(current)) return true
            val dot = current.indexOf('.')
            if (dot == -1) break
            current = current.substring(dot + 1)
            if (!current.contains('.')) break
        }
        return false
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/dns/BlocklistManager.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'HashSet loader with subdomain matching and optional StevenBlack hosts refresher.',
    content: `package com.block5h.app.dns

import android.content.Context
import com.block5h.app.data.LockRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL

object BlocklistManager {

    private const val ASSET_FILE = "adult_blocklist.txt"
    private const val REFRESHED_FILE = "stevenblack_porn.txt"
    const val STEVEN_BLACK_PORN_URL =
        "https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/porn-only/hosts"

    private val domainRegex = Regex("^[a-z0-9][a-z0-9.-]*\\\\.[a-z]{2,}$")

    @Volatile
    private var loaded: Boolean = false

    @Volatile
    private var blockedSet: Set<String> = emptySet()

    private val _domainCount = MutableStateFlow(0)
    val domainCount: StateFlow<Int> = _domainCount.asStateFlow()

    fun loadIfNeeded(context: Context) {
        if (loaded && blockedSet.isNotEmpty()) return
        synchronized(this) {
            if (loaded && blockedSet.isNotEmpty()) return
            reloadLocked(context)
        }
    }

    private fun reloadLocked(context: Context) {
        val merged = HashSet<String>(1024)

        try {
            context.assets.open(ASSET_FILE).use { input ->
                BufferedReader(InputStreamReader(input)).useLines { lines ->
                    lines.forEach { raw ->
                        val domain = normalizeDomain(raw)
                        if (isValidDomain(domain)) {
                            merged.add(domain)
                        }
                    }
                }
            }
        } catch (_: Exception) {
        }

        val extraFile = File(context.filesDir, REFRESHED_FILE)
        if (extraFile.exists()) {
            try {
                extraFile.bufferedReader().useLines { lines ->
                    lines.forEach { raw ->
                        val domain = normalizeDomain(raw)
                        if (isValidDomain(domain)) {
                            merged.add(domain)
                        }
                    }
                }
            } catch (_: Exception) {
            }
        }

        blockedSet = merged
        _domainCount.value = merged.size
        loaded = true
    }

    fun isBlocked(rawDomain: String): Boolean {
        val domain = normalizeDomain(rawDomain)
        if (domain.isEmpty()) return false
        val snapshot = blockedSet
        var current = domain
        while (true) {
            if (snapshot.contains(current)) return true
            val dot = current.indexOf('.')
            if (dot == -1) break
            current = current.substring(dot + 1)
            if (!current.contains('.')) break
        }
        return false
    }

    fun size(): Int = blockedSet.size

    suspend fun refreshFromStevenBlack(context: Context): Result<Int> = withContext(Dispatchers.IO) {
        var connection: HttpURLConnection? = null
        try {
            val url = URL(STEVEN_BLACK_PORN_URL)
            connection = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 15_000
                readTimeout = 30_000
                requestMethod = "GET"
                instanceFollowRedirects = true
                setRequestProperty("User-Agent", "Block5H-Android/1.0")
            }

            val code = connection.responseCode
            if (code !in 200..299) {
                return@withContext Result.failure(IllegalStateException("HTTP $code"))
            }

            val parsed = HashSet<String>(16_384)
            BufferedReader(InputStreamReader(connection.inputStream)).useLines { lines ->
                lines.forEach { rawLine ->
                    val cleaned = rawLine.substringBefore('#').trim()
                    if (cleaned.startsWith("0.0.0.0 ") || cleaned.startsWith("127.0.0.1 ")) {
                        val parts = cleaned.split(Regex("\\\\s+"))
                        if (parts.size >= 2) {
                            val candidate = normalizeDomain(parts[1])
                            if (candidate != "localhost" &&
                                candidate != "0.0.0.0" &&
                                isValidDomain(candidate)
                            ) {
                                parsed.add(candidate)
                            }
                        }
                    }
                }
            }

            if (parsed.size < 100) {
                return@withContext Result.failure(
                    IllegalStateException("Downloaded list too small (\${parsed.size})")
                )
            }

            val tempFile = File(context.filesDir, "$REFRESHED_FILE.tmp")
            val targetFile = File(context.filesDir, REFRESHED_FILE)
            tempFile.bufferedWriter().use { writer ->
                parsed.forEach { domain ->
                    writer.write(domain)
                    writer.newLine()
                }
            }
            if (!tempFile.renameTo(targetFile)) {
                tempFile.copyTo(targetFile, overwrite = true)
                tempFile.delete()
            }

            synchronized(this@BlocklistManager) {
                reloadLocked(context)
            }
            LockRepository.setBlocklistMetadata(context, System.currentTimeMillis(), parsed.size)
            Result.success(blockedSet.size)
        } catch (e: Exception) {
            Result.failure(e)
        } finally {
            connection?.disconnect()
        }
    }

    fun normalizeDomain(raw: String): String {
        return raw.substringBefore('#')
            .trim()
            .trimEnd('.')
            .lowercase()
    }

    private fun isValidDomain(domain: String): Boolean {
        if (domain.length < 4 || domain.length > 253) return false
        return domainRegex.matches(domain)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/dns/SafeSearchRules.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'SafeSearch CNAME/IP enforcement for Google, Bing, and YouTube.',
    content: `package com.block5h.app.dns

import java.net.InetAddress

data class SafeSearchTarget(
    val cname: String,
    val fallbackIpv4: ByteArray,
    val fallbackIpv6: ByteArray?
)

object SafeSearchRules {

    private val googleTarget = SafeSearchTarget(
        cname = "forcesafesearch.google.com",
        fallbackIpv4 = InetAddress.getByName("216.239.38.120").address,
        fallbackIpv6 = InetAddress.getByName("2001:4860:4802:32::78").address
    )

    private val bingTarget = SafeSearchTarget(
        cname = "strict.bing.com",
        fallbackIpv4 = InetAddress.getByName("204.79.197.220").address,
        fallbackIpv6 = null
    )

    private val youtubeTarget = SafeSearchTarget(
        cname = "restrict.youtube.com",
        fallbackIpv4 = InetAddress.getByName("216.239.38.120").address,
        fallbackIpv6 = InetAddress.getByName("2001:4860:4802:32::78").address
    )

    private val exactSafeSearchDomains: Map<String, SafeSearchTarget> = hashMapOf(
        "google.com" to googleTarget,
        "www.google.com" to googleTarget,
        "google.co.in" to googleTarget,
        "www.google.co.in" to googleTarget,
        "google.co.uk" to googleTarget,
        "www.google.co.uk" to googleTarget,
        "google.ca" to googleTarget,
        "www.google.ca" to googleTarget,
        "google.com.au" to googleTarget,
        "www.google.com.au" to googleTarget,
        "google.de" to googleTarget,
        "www.google.de" to googleTarget,
        "google.fr" to googleTarget,
        "www.google.fr" to googleTarget,
        "google.co.jp" to googleTarget,
        "www.google.co.jp" to googleTarget,
        "google.com.br" to googleTarget,
        "www.google.com.br" to googleTarget,
        "google.com.pk" to googleTarget,
        "www.google.com.pk" to googleTarget,
        "google.com.bd" to googleTarget,
        "www.google.com.bd" to googleTarget,
        "google.com.np" to googleTarget,
        "www.google.com.np" to googleTarget,
        "images.google.com" to googleTarget,
        "images.google.co.in" to googleTarget,
        "bing.com" to bingTarget,
        "www.bing.com" to bingTarget,
        "youtube.com" to youtubeTarget,
        "www.youtube.com" to youtubeTarget,
        "m.youtube.com" to youtubeTarget,
        "youtubei.googleapis.com" to youtubeTarget,
        "youtube.googleapis.com" to youtubeTarget,
        "www.youtube-nocookie.com" to youtubeTarget
    )

    private val bypassedTargets: Set<String> = hashSetOf(
        "forcesafesearch.google.com",
        "strict.bing.com",
        "restrict.youtube.com"
    )

    fun match(rawDomain: String): SafeSearchTarget? {
        val domain = BlocklistManager.normalizeDomain(rawDomain)
        if (domain.isEmpty() || bypassedTargets.contains(domain)) return null
        return exactSafeSearchDomains[domain]
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/dns/DnsPacketCodec.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'IPv4/IPv6 UDP/53 packet parser and RFC-compliant DNS response builder.',
    content: `package com.block5h.app.dns

import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer

data class IpUdpPacket(
    val ipVersion: Int,
    val srcIp: ByteArray,
    val dstIp: ByteArray,
    val srcPort: Int,
    val dstPort: Int,
    val udpPayload: ByteArray
)

data class DnsQuestion(
    val txId: Int,
    val flags: Int,
    val qName: String,
    val qType: Int,
    val qClass: Int,
    val questionEndOffset: Int
)

object DnsPacketCodec {

    const val DNS_PORT = 53
    const val TYPE_A = 1
    const val TYPE_CNAME = 5
    const val TYPE_AAAA = 28
    const val TYPE_HTTPS = 65
    private const val CLASS_IN = 1
    private const val DEFAULT_TTL = 300

    fun parseIpUdpPacket(packet: ByteArray, length: Int): IpUdpPacket? {
        if (length < 28) return null
        val version = (packet[0].toInt() ushr 4) and 0x0F

        return when (version) {
            4 -> parseIpv4Udp(packet, length)
            6 -> parseIpv6Udp(packet, length)
            else -> null
        }
    }

    private fun parseIpv4Udp(packet: ByteArray, length: Int): IpUdpPacket? {
        val ihl = (packet[0].toInt() and 0x0F) * 4
        if (ihl < 20 || length < ihl + 8) return null
        val protocol = packet[9].toInt() and 0xFF
        if (protocol != 17) return null

        val srcIp = packet.copyOfRange(12, 16)
        val dstIp = packet.copyOfRange(16, 20)
        val srcPort = readUInt16(packet, ihl)
        val dstPort = readUInt16(packet, ihl + 2)
        val udpLen = readUInt16(packet, ihl + 4)
        if (udpLen < 8 || ihl + udpLen > length) return null

        val payload = packet.copyOfRange(ihl + 8, ihl + udpLen)
        return IpUdpPacket(4, srcIp, dstIp, srcPort, dstPort, payload)
    }

    private fun parseIpv6Udp(packet: ByteArray, length: Int): IpUdpPacket? {
        if (length < 48) return null
        val nextHeader = packet[6].toInt() and 0xFF
        if (nextHeader != 17) return null

        val srcIp = packet.copyOfRange(8, 24)
        val dstIp = packet.copyOfRange(24, 40)
        val srcPort = readUInt16(packet, 40)
        val dstPort = readUInt16(packet, 42)
        val udpLen = readUInt16(packet, 44)
        if (udpLen < 8 || 40 + udpLen > length) return null

        val payload = packet.copyOfRange(48, 40 + udpLen)
        return IpUdpPacket(6, srcIp, dstIp, srcPort, dstPort, payload)
    }

    fun parseDnsQuestion(dns: ByteArray): DnsQuestion? {
        if (dns.size < 17) return null
        val txId = readUInt16(dns, 0)
        val flags = readUInt16(dns, 2)
        val isResponse = (flags and 0x8000) != 0
        if (isResponse) return null

        val qdCount = readUInt16(dns, 4)
        if (qdCount < 1) return null

        val nameResult = readDomainName(dns, 12) ?: return null
        val afterName = nameResult.nextOffset
        if (afterName + 4 > dns.size) return null

        val qType = readUInt16(dns, afterName)
        val qClass = readUInt16(dns, afterName + 2)
        return DnsQuestion(
            txId = txId,
            flags = flags,
            qName = nameResult.name,
            qType = qType,
            qClass = qClass,
            questionEndOffset = afterName + 4
        )
    }

    private data class NameReadResult(val name: String, val nextOffset: Int)

    private fun readDomainName(dns: ByteArray, startOffset: Int): NameReadResult? {
        val sb = StringBuilder()
        var offset = startOffset
        var nextOffset = -1
        var jumped = false
        var jumps = 0

        while (offset < dns.size) {
            val len = dns[offset].toInt() and 0xFF
            if (len == 0) {
                if (!jumped) nextOffset = offset + 1
                break
            }
            if ((len and 0xC0) == 0xC0) {
                if (offset + 1 >= dns.size || jumps >= 10) return null
                val pointer = ((len and 0x3F) shl 8) or (dns[offset + 1].toInt() and 0xFF)
                if (pointer >= dns.size) return null
                if (!jumped) nextOffset = offset + 2
                offset = pointer
                jumped = true
                jumps++
                continue
            }
            if (len > 63 || offset + 1 + len > dns.size) return null
            if (sb.isNotEmpty()) sb.append('.')
            for (i in 0 until len) {
                val c = dns[offset + 1 + i].toInt() and 0xFF
                sb.append(c.toChar())
            }
            offset += 1 + len
            if (sb.length > 253) return null
        }

        if (nextOffset == -1) return null
        return NameReadResult(sb.toString().lowercase(), nextOffset)
    }

    fun buildNxDomainResponse(requestDns: ByteArray, q: DnsQuestion): ByteArray {
        val rd = q.flags and 0x0100
        val respFlags = 0x8080 or rd or 0x0003
        return buildHeaderAndQuestion(requestDns, q, respFlags, anCount = 0)
    }

    fun buildNoDataResponse(requestDns: ByteArray, q: DnsQuestion): ByteArray {
        val rd = q.flags and 0x0100
        val respFlags = 0x8080 or rd
        return buildHeaderAndQuestion(requestDns, q, respFlags, anCount = 0)
    }

    fun buildSafeSearchResponse(
        requestDns: ByteArray,
        q: DnsQuestion,
        cnameTarget: String,
        ipv4: ByteArray?,
        ipv6: ByteArray?
    ): ByteArray {
        if (q.qType == TYPE_HTTPS) {
            return buildNoDataResponse(requestDns, q)
        }
        if (q.qType == TYPE_AAAA && ipv6 == null) {
            return buildNoDataResponse(requestDns, q)
        }

        val includeA = q.qType == TYPE_A && ipv4 != null && ipv4.size == 4
        val includeAaaa = q.qType == TYPE_AAAA && ipv6 != null && ipv6.size == 16
        val includeCname = q.qType == TYPE_CNAME || includeA || includeAaaa

        if (!includeCname) {
            return buildNoDataResponse(requestDns, q)
        }

        val anCount = 1 + (if (includeA) 1 else 0) + (if (includeAaaa) 1 else 0)
        val rd = q.flags and 0x0100
        val respFlags = 0x8080 or rd

        val out = ByteArrayOutputStream(256)
        out.write(buildHeaderAndQuestion(requestDns, q, respFlags, anCount))

        val encodedQueryName = encodeDomainName(q.qName)
        val encodedTarget = encodeDomainName(cnameTarget)

        writeResourceRecord(out, encodedQueryName, TYPE_CNAME, DEFAULT_TTL, encodedTarget)

        if (includeA && ipv4 != null) {
            writeResourceRecord(out, encodedTarget, TYPE_A, DEFAULT_TTL, ipv4)
        }

        if (includeAaaa && ipv6 != null) {
            writeResourceRecord(out, encodedTarget, TYPE_AAAA, DEFAULT_TTL, ipv6)
        }

        return out.toByteArray()
    }

    fun buildSimpleQuery(domain: String, qType: Int): ByteArray {
        val out = ByteArrayOutputStream(64)
        val txId = ((System.nanoTime() xor domain.hashCode().toLong()) and 0xFFFF).toInt()
        writeUInt16(out, txId)
        writeUInt16(out, 0x0100)
        writeUInt16(out, 1)
        writeUInt16(out, 0)
        writeUInt16(out, 0)
        writeUInt16(out, 0)
        out.write(encodeDomainName(domain))
        writeUInt16(out, qType)
        writeUInt16(out, CLASS_IN)
        return out.toByteArray()
    }

    fun extractFirstAddressAnswer(response: ByteArray, expectedType: Int): ByteArray? {
        if (response.size < 12) return null
        val qdCount = readUInt16(response, 4)
        val anCount = readUInt16(response, 6)
        var offset = 12

        for (i in 0 until qdCount) {
            val res = readDomainName(response, offset) ?: return null
            offset = res.nextOffset + 4
            if (offset > response.size) return null
        }

        for (i in 0 until anCount) {
            val nameRes = readDomainName(response, offset) ?: return null
            offset = nameRes.nextOffset
            if (offset + 10 > response.size) return null
            val type = readUInt16(response, offset)
            val dataLen = readUInt16(response, offset + 8)
            offset += 10
            if (offset + dataLen > response.size) return null
            if (type == expectedType) {
                val expectedLen = if (expectedType == TYPE_A) 4 else 16
                if (dataLen == expectedLen) {
                    return response.copyOfRange(offset, offset + dataLen)
                }
            }
            offset += dataLen
        }
        return null
    }

    fun buildResponseIpUdpPacket(request: IpUdpPacket, dnsResponse: ByteArray): ByteArray {
        return if (request.ipVersion == 4) {
            buildIpv4UdpPacket(request.dstIp, request.srcIp, request.dstPort, request.srcPort, dnsResponse)
        } else {
            buildIpv6UdpPacket(request.dstIp, request.srcIp, request.dstPort, request.srcPort, dnsResponse)
        }
    }

    private fun buildIpv4UdpPacket(
        srcIp: ByteArray,
        dstIp: ByteArray,
        srcPort: Int,
        dstPort: Int,
        payload: ByteArray
    ): ByteArray {
        val ipHeaderLen = 20
        val udpLen = 8 + payload.size
        val totalLen = ipHeaderLen + udpLen
        val packet = ByteArray(totalLen)
        val buf = ByteBuffer.wrap(packet)

        buf.put(0x45.toByte())
        buf.put(0x00.toByte())
        buf.putShort(totalLen.toShort())
        buf.putShort(0.toShort())
        buf.putShort(0x4000.toShort())
        buf.put(64.toByte())
        buf.put(17.toByte())
        buf.putShort(0.toShort())
        buf.put(srcIp)
        buf.put(dstIp)

        val ipChecksum = internetChecksum(packet, 0, ipHeaderLen)
        packet[10] = ((ipChecksum ushr 8) and 0xFF).toByte()
        packet[11] = (ipChecksum and 0xFF).toByte()

        buf.putShort(srcPort.toShort())
        buf.putShort(dstPort.toShort())
        buf.putShort(udpLen.toShort())
        buf.putShort(0.toShort())
        buf.put(payload)

        return packet
    }

    private fun buildIpv6UdpPacket(
        srcIp: ByteArray,
        dstIp: ByteArray,
        srcPort: Int,
        dstPort: Int,
        payload: ByteArray
    ): ByteArray {
        val ipHeaderLen = 40
        val udpLen = 8 + payload.size
        val totalLen = ipHeaderLen + udpLen
        val packet = ByteArray(totalLen)
        val buf = ByteBuffer.wrap(packet)

        buf.putInt(0x60000000)
        buf.putShort(udpLen.toShort())
        buf.put(17.toByte())
        buf.put(64.toByte())
        buf.put(srcIp)
        buf.put(dstIp)

        buf.putShort(srcPort.toShort())
        buf.putShort(dstPort.toShort())
        buf.putShort(udpLen.toShort())
        buf.putShort(0.toShort())
        buf.put(payload)

        val checksum = ipv6UdpChecksum(srcIp, dstIp, packet, ipHeaderLen, udpLen)
        packet[ipHeaderLen + 6] = ((checksum ushr 8) and 0xFF).toByte()
        packet[ipHeaderLen + 7] = (checksum and 0xFF).toByte()

        return packet
    }

    private fun ipv6UdpChecksum(
        srcIp: ByteArray,
        dstIp: ByteArray,
        packet: ByteArray,
        udpOffset: Int,
        udpLen: Int
    ): Int {
        var sum = 0L
        sum += sumWords(srcIp, 0, 16)
        sum += sumWords(dstIp, 0, 16)
        sum += udpLen.toLong() and 0xFFFFFFFFL
        sum += 17L
        sum += sumWords(packet, udpOffset, udpLen)

        while ((sum ushr 16) != 0L) {
            sum = (sum and 0xFFFFL) + (sum ushr 16)
        }
        val inverted = sum.inv().toInt() and 0xFFFF
        return if (inverted == 0) 0xFFFF else inverted
    }

    private fun internetChecksum(data: ByteArray, offset: Int, length: Int): Int {
        var sum = sumWords(data, offset, length)
        while ((sum ushr 16) != 0L) {
            sum = (sum and 0xFFFFL) + (sum ushr 16)
        }
        return sum.inv().toInt() and 0xFFFF
    }

    private fun sumWords(data: ByteArray, offset: Int, length: Int): Long {
        var sum = 0L
        var i = 0
        while (i + 1 < length) {
            val high = data[offset + i].toInt() and 0xFF
            val low = data[offset + i + 1].toInt() and 0xFF
            sum += ((high shl 8) or low).toLong()
            i += 2
        }
        if (i < length) {
            val high = data[offset + i].toInt() and 0xFF
            sum += (high shl 8).toLong()
        }
        return sum
    }

    private fun buildHeaderAndQuestion(
        requestDns: ByteArray,
        q: DnsQuestion,
        respFlags: Int,
        anCount: Int
    ): ByteArray {
        val out = ByteArrayOutputStream(q.questionEndOffset)
        writeUInt16(out, q.txId)
        writeUInt16(out, respFlags)
        writeUInt16(out, 1)
        writeUInt16(out, anCount)
        writeUInt16(out, 0)
        writeUInt16(out, 0)
        out.write(requestDns, 12, q.questionEndOffset - 12)
        return out.toByteArray()
    }

    private fun writeResourceRecord(
        out: ByteArrayOutputStream,
        ownerName: ByteArray,
        type: Int,
        ttl: Int,
        rData: ByteArray
    ) {
        out.write(ownerName)
        writeUInt16(out, type)
        writeUInt16(out, CLASS_IN)
        writeInt32(out, ttl)
        writeUInt16(out, rData.size)
        out.write(rData)
    }

    private fun encodeDomainName(domain: String): ByteArray {
        val out = ByteArrayOutputStream(domain.length + 2)
        val clean = domain.trim().trimEnd('.')
        if (clean.isNotEmpty()) {
            for (label in clean.split('.')) {
                val bytes = label.toByteArray(Charsets.US_ASCII)
                val len = bytes.size.coerceAtMost(63)
                out.write(len)
                out.write(bytes, 0, len)
            }
        }
        out.write(0)
        return out.toByteArray()
    }

    private fun readUInt16(data: ByteArray, offset: Int): Int {
        return ((data[offset].toInt() and 0xFF) shl 8) or (data[offset + 1].toInt() and 0xFF)
    }

    private fun writeUInt16(out: ByteArrayOutputStream, value: Int) {
        out.write((value ushr 8) and 0xFF)
        out.write(value and 0xFF)
    }

    private fun writeInt32(out: ByteArrayOutputStream, value: Int) {
        out.write((value ushr 24) and 0xFF)
        out.write((value ushr 16) and 0xFF)
        out.write((value ushr 8) and 0xFF)
        out.write(value and 0xFF)
    }
}
`,
  },
];
