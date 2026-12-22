package com.block5h.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BatteryChargingFull
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.VpnLock
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.block5h.app.ui.theme.BlockColors

@Composable
fun OnboardingScreen(
    hasNotificationPermission: Boolean,
    batteryOptimizedIgnored: Boolean,
    onRequestNotification: () -> Unit,
    onRequestBatteryOptimization: () -> Unit,
    onContinue: () -> Unit
) {
    val c = BlockColors
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(c.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 28.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Box(
            modifier = Modifier
                .size(72.dp)
                .background(c.emeraldDim, CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = Icons.Rounded.Shield,
                contentDescription = null,
                tint = c.emerald,
                modifier = Modifier.size(38.dp)
            )
        }

        Spacer(modifier = Modifier.height(18.dp))

        Text(
            text = "Block5H Setup",
            color = c.textPrimary,
            fontSize = 26.sp,
            fontWeight = FontWeight.Bold
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = "100% on-device shield • Koi account ya history log nahi",
            color = c.textSecondary,
            fontSize = 14.sp
        )

        Spacer(modifier = Modifier.height(26.dp))

        PermissionInfoCard(
            icon = Icons.Rounded.VpnLock,
            title = "1. Local VPN Permission",
            body = "Adult sites ko pure phone par block karne ke liye Block5H ek local DNS filter banata hai. Normal browsing traffic touch nahi hota.",
            statusText = "Lock start karte waqt maanga jayega",
            isDone = false,
            actionLabel = null,
            onAction = null
        )

        Spacer(modifier = Modifier.height(12.dp))

        PermissionInfoCard(
            icon = Icons.Rounded.NotificationsActive,
            title = "2. Notification Permission",
            body = "Android 13+ par live countdown aur status-bar dot indicator dikhane ke liye zaroori hai, taaki system VPN ko kill na kare.",
            statusText = if (hasNotificationPermission) "Allowed / Ready" else "Allow karein",
            isDone = hasNotificationPermission,
            actionLabel = if (hasNotificationPermission) null else "Allow Notifications",
            onAction = onRequestNotification
        )

        Spacer(modifier = Modifier.height(12.dp))

        PermissionInfoCard(
            icon = Icons.Rounded.BatteryChargingFull,
            title = "3. Battery Unrestricted",
            body = "Battery optimization off karne se 5-hour shield uninterrupted chalta rahega.",
            statusText = if (batteryOptimizedIgnored) "Unrestricted / Ready" else "Recommended",
            isDone = batteryOptimizedIgnored,
            actionLabel = if (batteryOptimizedIgnored) null else "Disable Optimization",
            onAction = onRequestBatteryOptimization
        )

        Spacer(modifier = Modifier.height(28.dp))

        Button(
            onClick = onContinue,
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = c.emerald,
                contentColor = c.onEmerald
            )
        ) {
            Text(
                text = "Aage Badhein / Get Started",
                fontSize = 16.sp,
                fontWeight = FontWeight.SemiBold
            )
        }
    }
}

@Composable
private fun PermissionInfoCard(
    icon: ImageVector,
    title: String,
    body: String,
    statusText: String,
    isDone: Boolean,
    actionLabel: String?,
    onAction: (() -> Unit)?
) {
    val c = BlockColors
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = c.surface),
        border = BorderStroke(
            width = 1.dp,
            color = if (isDone) c.emerald.copy(alpha = 0.5f) else c.border
        )
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = if (isDone) Icons.Rounded.CheckCircle else icon,
                    contentDescription = null,
                    tint = if (isDone) c.emerald else c.amber,
                    modifier = Modifier.size(24.dp)
                )
                Spacer(modifier = Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = title,
                        color = c.textPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = statusText,
                        color = if (isDone) c.emerald else c.textMuted,
                        fontSize = 12.sp
                    )
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = body,
                color = c.textSecondary,
                fontSize = 13.sp,
                lineHeight = 19.sp
            )
            if (actionLabel != null && onAction != null) {
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedButton(
                    onClick = onAction,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, c.emerald.copy(alpha = 0.6f))
                ) {
                    Text(
                        text = actionLabel,
                        color = c.emerald,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium
                    )
                }
            }
        }
    }
}
