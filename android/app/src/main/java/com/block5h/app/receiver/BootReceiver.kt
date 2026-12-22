package com.block5h.app.receiver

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
