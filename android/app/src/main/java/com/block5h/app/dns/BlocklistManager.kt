package com.block5h.app.dns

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

    private val domainRegex = Regex("^[a-z0-9][a-z0-9.-]*\\.[a-z]{2,}$")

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
                        val parts = cleaned.split(Regex("\\s+"))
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
                    IllegalStateException("Downloaded list too small (${parsed.size})")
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
