package com.block5h.app.util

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
            data = Uri.parse("package:${context.packageName}")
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
