package com.block5h.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.BatteryChargingFull
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.Dns
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.PrivacyTip
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.VpnLock
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.block5h.app.ui.theme.BlockColors
import com.block5h.app.util.PrivateDnsStatus
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun SettingsGuideScreen(
    isDarkTheme: Boolean,
    isLocked: Boolean,
    privateDnsStatus: PrivateDnsStatus,
    batteryOptimizationIgnored: Boolean,
    deviceAdminActive: Boolean,
    blocklistCount: Int,
    blocklistUpdatedAtMs: Long,
    isRefreshingBlocklist: Boolean,
    blocklistMessage: String?,
    onToggleTheme: () -> Unit,
    onBack: () -> Unit,
    onOpenPrivateDnsSettings: () -> Unit,
    onOpenVpnSettings: () -> Unit,
    onRequestBatteryOptimization: () -> Unit,
    onActivateDeviceAdmin: () -> Unit,
    onRemoveDeviceAdmin: () -> Unit,
    onRefreshBlocklist: () -> Unit
) {
    val c = BlockColors
    var showAdminDialog by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(c.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                    contentDescription = "Back",
                    tint = c.textPrimary
                )
            }
            Spacer(modifier = Modifier.width(4.dp))
            Text(
                text = "Settings Guide",
                color = c.textPrimary,
                fontSize = 22.sp,
                fontWeight = FontWeight.Bold
            )
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Theme switch card
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = c.surface),
            border = BorderStroke(1.dp, c.border)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = if (isDarkTheme) Icons.Rounded.DarkMode else Icons.Rounded.LightMode,
                        contentDescription = null,
                        tint = c.emerald
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text(
                            text = "Appearance",
                            color = c.textPrimary,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = if (isDarkTheme) "Dark mode active" else "Light mode active",
                            color = c.textSecondary,
                            fontSize = 12.sp
                        )
                    }
                }
                Switch(
                    checked = isDarkTheme,
                    onCheckedChange = { onToggleTheme() }
                )
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        GuideCard(
            icon = Icons.Rounded.Dns,
            title = "Private DNS (Off Karein)",
            badge = if (!privateDnsStatus.needsTurningOff) "Off ✓" else "Action Needed",
            isGood = !privateDnsStatus.needsTurningOff,
            description = "Android Private DNS (DNS-over-TLS) agar On ho to Block5H ke DNS filter ko bypass kar sakta hai.\n\nSteps:\n1. Open Settings button dabayein\n2. 'Private DNS' dhundhein\n3. 'Off' select karke Save karein",
            buttonLabel = "Open Network Settings",
            onButtonClick = onOpenPrivateDnsSettings
        )

        Spacer(modifier = Modifier.height(14.dp))

        GuideCard(
            icon = Icons.Rounded.VpnLock,
            title = "Always-on VPN + Block without VPN",
            badge = "Recommended",
            isGood = false,
            description = "Phone restart hone par bypass rokne ke liye VPN Settings → Block5H ⚙ → 'Always-on VPN' + 'Block connections without VPN' ON karein.",
            buttonLabel = "Open VPN Settings",
            onButtonClick = onOpenVpnSettings
        )

        Spacer(modifier = Modifier.height(14.dp))

        GuideCard(
            icon = Icons.Rounded.BatteryChargingFull,
            title = "Battery Optimization (Disable)",
            badge = if (batteryOptimizationIgnored) "Unrestricted ✓" else "Optimized",
            isGood = batteryOptimizationIgnored,
            description = "Background me VPN service ko Android band na kare isliye Block5H ko 'Unrestricted' battery mode me rakhein.",
            buttonLabel = if (batteryOptimizationIgnored) "View Battery Settings" else "Disable Battery Optimization",
            onButtonClick = onRequestBatteryOptimization
        )

        Spacer(modifier = Modifier.height(14.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = c.surface),
            border = BorderStroke(
                1.dp,
                if (deviceAdminActive) c.emerald.copy(alpha = 0.5f) else c.border
            )
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.AdminPanelSettings,
                            contentDescription = null,
                            tint = if (deviceAdminActive) c.emerald else c.amber
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = "Device Admin (Optional)",
                            color = c.textPrimary,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    Text(
                        text = if (deviceAdminActive) "Active ✓" else "Off",
                        color = if (deviceAdminActive) c.emerald else c.textMuted,
                        fontSize = 12.sp
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Ise ON karne par lock ke dauran app ko seedhe uninstall nahi kiya ja sakta.",
                    color = c.textSecondary,
                    fontSize = 13.sp,
                    lineHeight = 19.sp
                )
                Spacer(modifier = Modifier.height(12.dp))
                if (!deviceAdminActive) {
                    Button(
                        onClick = { showAdminDialog = true },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = c.emerald,
                            contentColor = c.onEmerald
                        )
                    ) {
                        Text("Enable Uninstall Shield", fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    }
                } else if (!isLocked) {
                    OutlinedButton(
                        onClick = onRemoveDeviceAdmin,
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, c.border)
                    ) {
                        Text("Disable Device Admin", color = c.textSecondary, fontSize = 13.sp)
                    }
                } else {
                    Text(
                        text = "Lock khatam hone tak uninstall shield active hai.",
                        color = c.emerald,
                        fontSize = 12.sp
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = c.surface),
            border = BorderStroke(1.dp, c.border)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Rounded.Refresh,
                        contentDescription = null,
                        tint = c.emerald
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(
                        text = "Blocklist ($blocklistCount domains)",
                        color = c.textPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
                val lastUpdatedText = if (blocklistUpdatedAtMs > 0L) {
                    val fmt = SimpleDateFormat("dd MMM yyyy, HH:mm", Locale.getDefault())
                    "Last updated: ${fmt.format(Date(blocklistUpdatedAtMs))}"
                } else {
                    "Using built-in offline blocklist + SafeSearch + DoH guard."
                }
                Text(
                    text = lastUpdatedText,
                    color = c.textSecondary,
                    fontSize = 13.sp
                )
                if (blocklistMessage != null) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(text = blocklistMessage, color = c.emerald, fontSize = 12.sp)
                }
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedButton(
                    onClick = onRefreshBlocklist,
                    enabled = !isRefreshingBlocklist,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, c.emerald.copy(alpha = 0.6f))
                ) {
                    if (isRefreshingBlocklist) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = c.emerald
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("Updating...", color = c.emerald, fontSize = 13.sp)
                    } else {
                        Text("Refresh from StevenBlack", color = c.emerald, fontSize = 13.sp)
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = c.surfaceElevated),
            border = BorderStroke(1.dp, c.border)
        ) {
            Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.Top) {
                Icon(
                    imageVector = Icons.Rounded.PrivacyTip,
                    contentDescription = null,
                    tint = c.emerald,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "Privacy Promise: Koi Accessibility Service nahi, koi root nahi, koi browsing history save nahi hoti, koi analytics nahi.",
                    color = c.textSecondary,
                    fontSize = 12.sp,
                    lineHeight = 18.sp
                )
            }
        }
    }

    if (showAdminDialog) {
        AlertDialog(
            onDismissRequest = { showAdminDialog = false },
            containerColor = c.surfaceElevated,
            titleContentColor = c.textPrimary,
            textContentColor = c.textSecondary,
            title = { Text("Enable Device Admin?") },
            text = {
                Text(
                    "Block5H sirf uninstall ko mushkil banane ke liye Device Admin maangta hai — isse screen lock, wipe ya kisi data ka access nahi liya jata."
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        showAdminDialog = false
                        onActivateDeviceAdmin()
                    }
                ) {
                    Text("Continue", color = c.emerald)
                }
            },
            dismissButton = {
                TextButton(onClick = { showAdminDialog = false }) {
                    Text("Cancel", color = c.textSecondary)
                }
            }
        )
    }
}

@Composable
private fun GuideCard(
    icon: ImageVector,
    title: String,
    badge: String,
    isGood: Boolean,
    description: String,
    buttonLabel: String,
    onButtonClick: () -> Unit
) {
    val c = BlockColors
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = c.surface),
        border = BorderStroke(
            1.dp,
            if (isGood) c.emerald.copy(alpha = 0.5f) else c.border
        )
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(
                        imageVector = if (isGood) Icons.Rounded.CheckCircle else icon,
                        contentDescription = null,
                        tint = if (isGood) c.emerald else c.amber,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(
                        text = title,
                        color = c.textPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                Text(
                    text = badge,
                    color = if (isGood) c.emerald else c.amber,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = description,
                color = c.textSecondary,
                fontSize = 13.sp,
                lineHeight = 19.sp
            )
            Spacer(modifier = Modifier.height(12.dp))
            Button(
                onClick = onButtonClick,
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (isGood) c.surfaceElevated else c.emerald,
                    contentColor = if (isGood) c.textPrimary else c.onEmerald
                )
            ) {
                Text(text = buttonLabel, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
