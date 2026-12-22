package com.block5h.app.data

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
