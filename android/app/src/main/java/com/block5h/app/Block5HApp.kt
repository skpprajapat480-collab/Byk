package com.block5h.app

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
