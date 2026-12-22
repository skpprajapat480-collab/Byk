package com.block5h.app.data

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
