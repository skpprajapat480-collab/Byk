package com.block5h.app.vpn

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
