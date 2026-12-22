package com.block5h.app.admin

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
