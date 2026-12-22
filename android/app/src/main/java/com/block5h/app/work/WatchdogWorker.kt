package com.block5h.app.work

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
