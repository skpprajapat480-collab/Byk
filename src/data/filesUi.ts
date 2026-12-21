import { ProjectFile } from './types';

export const UI_FILES: ProjectFile[] = [
  {
    path: 'app/src/main/java/com/block5h/app/ui/theme/Theme.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Material 3 Dark and Light themes with CompositionLocal palette tokens.',
    content: `package com.block5h.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

data class BlockPalette(
    val background: Color,
    val surface: Color,
    val surfaceElevated: Color,
    val border: Color,
    val emerald: Color,
    val emeraldDim: Color,
    val amber: Color,
    val amberDim: Color,
    val danger: Color,
    val dangerDim: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textMuted: Color,
    val onEmerald: Color
)

private val DarkPalette = BlockPalette(
    background = Color(0xFF0A0E14),
    surface = Color(0xFF121923),
    surfaceElevated = Color(0xFF182230),
    border = Color(0xFF233044),
    emerald = Color(0xFF10B981),
    emeraldDim = Color(0xFF064E3B),
    amber = Color(0xFFF59E0B),
    amberDim = Color(0xFF451A03),
    danger = Color(0xFFEF4444),
    dangerDim = Color(0xFF450A0A),
    textPrimary = Color(0xFFF1F5F9),
    textSecondary = Color(0xFF94A3B8),
    textMuted = Color(0xFF64748B),
    onEmerald = Color(0xFF022C22)
)

private val LightPalette = BlockPalette(
    background = Color(0xFFF8FAFC),
    surface = Color(0xFFFFFFFF),
    surfaceElevated = Color(0xFFF1F5F9),
    border = Color(0xFFE2E8F0),
    emerald = Color(0xFF059669),
    emeraldDim = Color(0xFFD1FAE5),
    amber = Color(0xFFD97706),
    amberDim = Color(0xFFFEF3C7),
    danger = Color(0xFFDC2626),
    dangerDim = Color(0xFFFEE2E2),
    textPrimary = Color(0xFF0F172A),
    textSecondary = Color(0xFF475569),
    textMuted = Color(0xFF64748B),
    onEmerald = Color(0xFFFFFFFF)
)

val LocalBlockColors = staticCompositionLocalOf { DarkPalette }

val BlockColors: BlockPalette
    @Composable
    get() = LocalBlockColors.current

private val DarkScheme = darkColorScheme(
    primary = DarkPalette.emerald,
    onPrimary = DarkPalette.onEmerald,
    primaryContainer = DarkPalette.emeraldDim,
    onPrimaryContainer = Color(0xFFD1FAE5),
    secondary = DarkPalette.amber,
    onSecondary = Color(0xFF1C1917),
    background = DarkPalette.background,
    onBackground = DarkPalette.textPrimary,
    surface = DarkPalette.surface,
    onSurface = DarkPalette.textPrimary,
    surfaceVariant = DarkPalette.surfaceElevated,
    onSurfaceVariant = DarkPalette.textSecondary,
    outline = DarkPalette.border,
    error = DarkPalette.danger,
    onError = Color.White
)

private val LightScheme = lightColorScheme(
    primary = LightPalette.emerald,
    onPrimary = LightPalette.onEmerald,
    primaryContainer = LightPalette.emeraldDim,
    onPrimaryContainer = Color(0xFF065F46),
    secondary = LightPalette.amber,
    onSecondary = Color.White,
    background = LightPalette.background,
    onBackground = LightPalette.textPrimary,
    surface = LightPalette.surface,
    onSurface = LightPalette.textPrimary,
    surfaceVariant = LightPalette.surfaceElevated,
    onSurfaceVariant = LightPalette.textSecondary,
    outline = LightPalette.border,
    error = LightPalette.danger,
    onError = Color.White
)

@Composable
fun Block5HTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val palette = if (darkTheme) DarkPalette else LightPalette
    val scheme = if (darkTheme) DarkScheme else LightScheme

    CompositionLocalProvider(LocalBlockColors provides palette) {
        MaterialTheme(
            colorScheme = scheme,
            content = content
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/ui/screens/OnboardingScreen.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Hinglish + English onboarding supporting Dark and Light themes.',
    content: `package com.block5h.app.ui.screens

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
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/ui/screens/HomeScreen.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Dark/Light theme switch, live network+dot permanent active indicator, big 5h button, and strict countdown.',
    content: `package com.block5h.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.block5h.app.data.LockTimeCalculator
import com.block5h.app.ui.theme.BlockColors
import com.block5h.app.util.PrivateDnsStatus

@Composable
fun HomeScreen(
    isDarkTheme: Boolean,
    isLocked: Boolean,
    wasEverLocked: Boolean,
    remainingMs: Long,
    tamperDetected: Boolean,
    isVpnRunning: Boolean,
    vpnRevokedWhileLocked: Boolean,
    blocklistCount: Int,
    privateDnsStatus: PrivateDnsStatus,
    onToggleTheme: () -> Unit,
    onStartLockClick: () -> Unit,
    onRestoreVpnClick: () -> Unit,
    onOpenPrivateDnsSettings: () -> Unit,
    onOpenSettingsGuide: () -> Unit
) {
    val c = BlockColors
    val dotColor = when {
        !isLocked -> c.textMuted
        vpnRevokedWhileLocked || !isVpnRunning -> c.danger
        tamperDetected -> c.amber
        else -> c.emerald
    }
    val networkStatusText = when {
        !isLocked -> "VPN Off"
        vpnRevokedWhileLocked || !isVpnRunning -> "VPN Paused"
        tamperDetected -> "Protected"
        else -> "VPN Active"
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(c.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 18.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Rounded.Shield,
                    contentDescription = null,
                    tint = c.emerald,
                    modifier = Modifier.size(26.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Block5H",
                    color = c.textPrimary,
                    fontSize = 21.sp,
                    fontWeight = FontWeight.Bold
                )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                // Live network + active dot indicator so user knows at a glance if shield is active
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.padding(end = 6.dp)
                ) {
                    if (isLocked) {
                        Box(
                            modifier = Modifier
                                .size(9.dp)
                                .background(dotColor, CircleShape)
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                    }
                    Text(
                        text = networkStatusText,
                        color = if (isLocked) dotColor else c.textMuted,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium
                    )
                }

                IconButton(onClick = onToggleTheme) {
                    Icon(
                        imageVector = if (isDarkTheme) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                        contentDescription = if (isDarkTheme) "Switch to Light Theme" else "Switch to Dark Theme",
                        tint = c.textSecondary
                    )
                }

                IconButton(onClick = onOpenSettingsGuide) {
                    Icon(
                        imageVector = Icons.Rounded.Settings,
                        contentDescription = "Settings Guide",
                        tint = c.textSecondary
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        if (privateDnsStatus.needsTurningOff) {
            PrivateDnsWarningCard(
                status = privateDnsStatus,
                onOpenSettings = onOpenPrivateDnsSettings
            )
            Spacer(modifier = Modifier.height(14.dp))
        }

        if (isLocked && (vpnRevokedWhileLocked || !isVpnRunning)) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = c.dangerDim),
                border = BorderStroke(1.dp, c.danger.copy(alpha = 0.7f))
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.WarningAmber,
                            contentDescription = null,
                            tint = c.danger
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = "VPN band ho gaya hai • Lock active hai",
                            color = c.textPrimary,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 14.sp
                        )
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "System ne VPN disconnect kar diya. Protection wapas chalu karne ke liye neeche tap karein.",
                        color = c.textSecondary,
                        fontSize = 13.sp
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Button(
                        onClick = onRestoreVpnClick,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = c.danger,
                            contentColor = c.background
                        ),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Re-enable VPN Protection")
                    }
                }
            }
            Spacer(modifier = Modifier.height(16.dp))
        }

        Spacer(modifier = Modifier.height(16.dp))

        if (isLocked) {
            Box(
                modifier = Modifier
                    .size(116.dp)
                    .background(c.emeraldDim, CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.Lock,
                    contentDescription = "Locked",
                    tint = c.emerald,
                    modifier = Modifier.size(54.dp)
                )
            }

            Spacer(modifier = Modifier.height(22.dp))

            Text(
                text = "LOCKED • Shield Active",
                color = c.emerald,
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = 0.8.sp
            )

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = LockTimeCalculator.formatCountdown(remainingMs),
                style = TextStyle(
                    color = c.textPrimary,
                    fontSize = 54.sp,
                    fontWeight = FontWeight.Bold,
                    fontFeatureSettings = "tnum"
                )
            )

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = "5 ghante poore hone se pehle band nahi ho sakta.\\nAuto-unlocks when timer hits 00:00:00.",
                color = c.textSecondary,
                fontSize = 14.sp,
                textAlign = TextAlign.Center,
                lineHeight = 20.sp
            )

            if (tamperDetected) {
                Spacer(modifier = Modifier.height(16.dp))
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = c.amberDim),
                    border = BorderStroke(1.dp, c.amber.copy(alpha = 0.6f))
                ) {
                    Text(
                        text = "Clock change detected — protected timer (elapsedRealtime) active hai.",
                        color = c.amber,
                        fontSize = 12.sp,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(28.dp))

            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = c.surface),
                border = BorderStroke(1.dp, c.border)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "Protection Status",
                        color = c.textPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    StatusRow("Blocked domains", "$blocklistCount+ (subdomains included)")
                    StatusRow("SafeSearch", "Google, Bing, YouTube forced ON")
                    StatusRow("DoH Bypass Guard", "Active (NXDOMAIN)")
                    StatusRow("Upstream DNS", "Cloudflare Family 1.1.1.3")
                    StatusRow("Early Stop", "Disabled (strict 5h lock)")
                }
            }
        } else if (wasEverLocked) {
            Box(
                modifier = Modifier
                    .size(116.dp)
                    .background(c.surfaceElevated, CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.LockOpen,
                    contentDescription = "Unlocked",
                    tint = c.emerald,
                    modifier = Modifier.size(52.dp)
                )
            }

            Spacer(modifier = Modifier.height(20.dp))

            Text(
                text = "Unlocked",
                color = c.textPrimary,
                fontSize = 30.sp,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "5 ghante poore ho gaye • VPN band ho chuka hai.",
                color = c.textSecondary,
                fontSize = 14.sp,
                textAlign = TextAlign.Center
            )

            Spacer(modifier = Modifier.height(30.dp))

            BigActionButton(
                title = "Block again for 5 hours",
                subtitle = "Phir se 5 ghante ke liye block karein",
                onClick = onStartLockClick
            )
        } else {
            Box(
                modifier = Modifier
                    .size(116.dp)
                    .background(c.surfaceElevated, CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.Shield,
                    contentDescription = "Ready",
                    tint = c.emerald,
                    modifier = Modifier.size(56.dp)
                )
            }

            Spacer(modifier = Modifier.height(20.dp))

            Text(
                text = "Ready to Block",
                color = c.textPrimary,
                fontSize = 28.sp,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Tap karte hi pure phone par 5 ghante ke liye adult sites aur SafeSearch bypass band ho jayenge.",
                color = c.textSecondary,
                fontSize = 14.sp,
                textAlign = TextAlign.Center,
                lineHeight = 20.sp
            )

            Spacer(modifier = Modifier.height(30.dp))

            BigActionButton(
                title = "Block adult sites for 5 hours",
                subtitle = "5 ghante ke liye block • Koi early stop nahi",
                onClick = onStartLockClick
            )
        }

        Spacer(modifier = Modifier.height(20.dp))

        OutlinedButton(
            onClick = onOpenSettingsGuide,
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.dp, c.border)
        ) {
            Icon(
                imageVector = Icons.Rounded.Settings,
                contentDescription = null,
                tint = c.textSecondary,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "Settings Guide (Private DNS & Always-on VPN)",
                color = c.textSecondary,
                fontSize = 13.sp
            )
        }

        Spacer(modifier = Modifier.height(14.dp))

        Text(
            text = "No accounts • No history logs • 100% on-device",
            color = c.textMuted,
            fontSize = 12.sp
        )
    }
}

@Composable
private fun BigActionButton(
    title: String,
    subtitle: String,
    onClick: () -> Unit
) {
    val c = BlockColors
    Button(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .height(82.dp),
        shape = RoundedCornerShape(18.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = c.emerald,
            contentColor = c.onEmerald
        )
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = title,
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
            Spacer(modifier = Modifier.height(3.dp))
            Text(
                text = subtitle,
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
                textAlign = TextAlign.Center
            )
        }
    }
}

@Composable
private fun PrivateDnsWarningCard(
    status: PrivateDnsStatus,
    onOpenSettings: () -> Unit
) {
    val c = BlockColors
    val borderColor = if (status.isStrict) c.danger else c.amber
    val bgColor = if (status.isStrict) c.dangerDim else c.amberDim
    val title = if (status.isStrict) {
        "Private DNS is ON (\${status.specifier ?: "custom"})"
    } else {
        "Private DNS is set to Automatic"
    }
    val body = if (status.isStrict) {
        "Custom Private DNS Block5H ko bypass kar dega! Settings khol kar Private DNS ko 'Off' karein."
    } else {
        "Best blocking ke liye Settings → Network & internet → Private DNS ko 'Off' kar dein taaki apps DoT se bypass na kar sakein."
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = bgColor),
        border = BorderStroke(1.dp, borderColor.copy(alpha = 0.7f))
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = borderColor,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = title,
                    color = c.textPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = body,
                color = c.textSecondary,
                fontSize = 13.sp,
                lineHeight = 18.sp
            )
            Spacer(modifier = Modifier.height(10.dp))
            Button(
                onClick = onOpenSettings,
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = borderColor,
                    contentColor = c.onEmerald
                )
            ) {
                Text(
                    text = "Open Settings & Turn Off",
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }
    }
}

@Composable
private fun StatusRow(label: String, value: String) {
    val c = BlockColors
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(text = label, color = c.textMuted, fontSize = 13.sp)
        Text(text = value, color = c.textPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/ui/screens/SettingsGuideScreen.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Theme-aware Private DNS, Always-on VPN, Battery, Device Admin, and blocklist refresh screen.',
    content: `package com.block5h.app.ui.screens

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
            description = "Android Private DNS (DNS-over-TLS) agar On ho to Block5H ke DNS filter ko bypass kar sakta hai.\\n\\nSteps:\\n1. Open Settings button dabayein\\n2. 'Private DNS' dhundhein\\n3. 'Off' select karke Save karein",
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
                    "Last updated: \${fmt.format(Date(blocklistUpdatedAtMs))}"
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
`,
  },
  {
    path: 'app/src/main/java/com/block5h/app/MainActivity.kt',
    category: 'Kotlin',
    language: 'kotlin',
    summary: 'Main Compose activity connecting DataStore theme toggle, lock countdown, permissions, and screens.',
    content: `package com.block5h.app

import android.Manifest
import android.app.Activity
import android.net.VpnService
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.lifecycleScope
import com.block5h.app.data.LockRepository
import com.block5h.app.data.LockSnapshot
import com.block5h.app.data.LockTimeCalculator
import com.block5h.app.dns.BlocklistManager
import com.block5h.app.ui.screens.HomeScreen
import com.block5h.app.ui.screens.OnboardingScreen
import com.block5h.app.ui.screens.SettingsGuideScreen
import com.block5h.app.ui.theme.Block5HTheme
import com.block5h.app.util.SystemChecks
import com.block5h.app.vpn.BlockVpnService
import com.block5h.app.work.WatchdogWorker
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private enum class AppScreen {
    ONBOARDING,
    HOME,
    SETTINGS_GUIDE
}

class MainActivity : ComponentActivity() {

    private var pendingStartLock = false
    private val systemCheckTrigger = mutableIntStateOf(0)

    private val vpnPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            if (pendingStartLock) {
                pendingStartLock = false
                activateFiveHourLock()
            } else {
                BlockVpnService.start(this)
            }
        } else {
            pendingStartLock = false
        }
        systemCheckTrigger.intValue++
    }

    private val notificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) {
        systemCheckTrigger.intValue++
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        lifecycleScope.launch {
            BlocklistManager.loadIfNeeded(this@MainActivity)
            val eval = LockRepository.evaluateAndSync(this@MainActivity, updateHeartbeat = true)
            if (eval.isLocked && VpnService.prepare(this@MainActivity) == null && !BlockVpnService.isRunning.value) {
                BlockVpnService.start(this@MainActivity)
                WatchdogWorker.schedule(this@MainActivity)
            }
        }

        setContent {
            val scope = rememberCoroutineScope()
            val isDarkTheme by LockRepository.darkThemeFlow(this).collectAsState(initial = true)
            val onboardingDone by LockRepository.onboardingDoneFlow(this).collectAsState(initial = true)
            val lockSnapshot by LockRepository.lockSnapshotFlow(this).collectAsState(initial = LockSnapshot())
            val blocklistCount by BlocklistManager.domainCount.collectAsState()
            val blocklistUpdatedAt by LockRepository.blocklistUpdatedAtFlow(this).collectAsState(initial = 0L)
            val isVpnRunning by BlockVpnService.isRunning.collectAsState()
            val vpnRevokedWhileLocked by BlockVpnService.vpnRevokedWhileLocked.collectAsState()

            val toggleTheme: () -> Unit = {
                scope.launch {
                    LockRepository.setDarkTheme(this@MainActivity, !isDarkTheme)
                }
            }

            Block5HTheme(darkTheme = isDarkTheme) {
                var currentScreen by remember { mutableStateOf(AppScreen.HOME) }
                var remainingMs by remember { mutableLongStateOf(0L) }
                var tamperDetected by remember { mutableStateOf(false) }
                var isRefreshingBlocklist by remember { mutableStateOf(false) }
                var blocklistMessage by remember { mutableStateOf<String?>(null) }

                val lifecycleOwner = LocalLifecycleOwner.current
                DisposableEffect(lifecycleOwner) {
                    val observer = LifecycleEventObserver { _, event ->
                        if (event == Lifecycle.Event.ON_RESUME) {
                            systemCheckTrigger.intValue++
                            scope.launch {
                                LockRepository.evaluateAndSync(this@MainActivity)
                            }
                        }
                    }
                    lifecycleOwner.lifecycle.addObserver(observer)
                    onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
                }

                LaunchedEffect(onboardingDone, lockSnapshot.isLocked) {
                    if (!onboardingDone && !lockSnapshot.isLocked && currentScreen != AppScreen.SETTINGS_GUIDE) {
                        currentScreen = AppScreen.ONBOARDING
                    } else if (onboardingDone && currentScreen == AppScreen.ONBOARDING) {
                        currentScreen = AppScreen.HOME
                    }
                }

                LaunchedEffect(lockSnapshot) {
                    if (!lockSnapshot.isLocked) {
                        remainingMs = 0L
                        tamperDetected = false
                        return@LaunchedEffect
                    }
                    while (true) {
                        val eval = LockTimeCalculator.evaluate(
                            snapshot = lockSnapshot,
                            nowWallMs = System.currentTimeMillis(),
                            nowElapsedMs = SystemClock.elapsedRealtime(),
                            currentBootCount = LockRepository.readBootCount(this@MainActivity)
                        )
                        remainingMs = eval.remainingMs
                        tamperDetected = eval.tamperDetected
                        if (!eval.isLocked || eval.tamperDetected != lockSnapshot.tamperDetected || eval.shouldReanchor) {
                            LockRepository.evaluateAndSync(this@MainActivity)
                            if (!eval.isLocked) break
                        }
                        delay(1_000L)
                    }
                }

                val checkVersion = systemCheckTrigger.intValue
                val privateDnsStatus = remember(checkVersion) {
                    SystemChecks.getPrivateDnsStatus(this@MainActivity)
                }
                val hasNotifPerm = remember(checkVersion) {
                    SystemChecks.hasNotificationPermission(this@MainActivity)
                }
                val batteryIgnored = remember(checkVersion) {
                    SystemChecks.isBatteryOptimizationIgnored(this@MainActivity)
                }
                val deviceAdminActive = remember(checkVersion) {
                    SystemChecks.isDeviceAdminActive(this@MainActivity)
                }

                when (currentScreen) {
                    AppScreen.ONBOARDING -> {
                        OnboardingScreen(
                            hasNotificationPermission = hasNotifPerm,
                            batteryOptimizedIgnored = batteryIgnored,
                            onRequestNotification = {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                }
                            },
                            onRequestBatteryOptimization = {
                                SystemChecks.requestIgnoreBatteryOptimization(this@MainActivity)
                            },
                            onContinue = {
                                scope.launch {
                                    LockRepository.setOnboardingDone(this@MainActivity)
                                    currentScreen = AppScreen.HOME
                                }
                            }
                        )
                    }

                    AppScreen.HOME -> {
                        HomeScreen(
                            isDarkTheme = isDarkTheme,
                            isLocked = lockSnapshot.isLocked,
                            wasEverLocked = lockSnapshot.wasEverLocked,
                            remainingMs = remainingMs,
                            tamperDetected = tamperDetected,
                            isVpnRunning = isVpnRunning,
                            vpnRevokedWhileLocked = vpnRevokedWhileLocked,
                            blocklistCount = blocklistCount,
                            privateDnsStatus = privateDnsStatus,
                            onToggleTheme = toggleTheme,
                            onStartLockClick = { requestVpnAndStartLock() },
                            onRestoreVpnClick = { requestVpnToRestore() },
                            onOpenPrivateDnsSettings = {
                                SystemChecks.openPrivateDnsSettings(this@MainActivity)
                            },
                            onOpenSettingsGuide = {
                                currentScreen = AppScreen.SETTINGS_GUIDE
                            }
                        )
                    }

                    AppScreen.SETTINGS_GUIDE -> {
                        SettingsGuideScreen(
                            isDarkTheme = isDarkTheme,
                            isLocked = lockSnapshot.isLocked,
                            privateDnsStatus = privateDnsStatus,
                            batteryOptimizationIgnored = batteryIgnored,
                            deviceAdminActive = deviceAdminActive,
                            blocklistCount = blocklistCount,
                            blocklistUpdatedAtMs = blocklistUpdatedAt,
                            isRefreshingBlocklist = isRefreshingBlocklist,
                            blocklistMessage = blocklistMessage,
                            onToggleTheme = toggleTheme,
                            onBack = { currentScreen = AppScreen.HOME },
                            onOpenPrivateDnsSettings = {
                                SystemChecks.openPrivateDnsSettings(this@MainActivity)
                            },
                            onOpenVpnSettings = {
                                SystemChecks.openVpnSettings(this@MainActivity)
                            },
                            onRequestBatteryOptimization = {
                                SystemChecks.requestIgnoreBatteryOptimization(this@MainActivity)
                            },
                            onActivateDeviceAdmin = {
                                SystemChecks.openDeviceAdminActivation(this@MainActivity)
                            },
                            onRemoveDeviceAdmin = {
                                SystemChecks.removeDeviceAdmin(this@MainActivity)
                                systemCheckTrigger.intValue++
                            },
                            onRefreshBlocklist = {
                                scope.launch {
                                    isRefreshingBlocklist = true
                                    blocklistMessage = null
                                    val result = BlocklistManager.refreshFromStevenBlack(this@MainActivity)
                                    blocklistMessage = result.fold(
                                        onSuccess = { total -> "Updated! Total blocked domains: $total" },
                                        onFailure = { err -> "Update failed: \${err.message ?: "check internet"}" }
                                    )
                                    isRefreshingBlocklist = false
                                }
                            }
                        )
                    }
                }
            }
        }
    }

    private fun requestVpnAndStartLock() {
        val prepareIntent = VpnService.prepare(this)
        if (prepareIntent != null) {
            pendingStartLock = true
            vpnPermissionLauncher.launch(prepareIntent)
        } else {
            activateFiveHourLock()
        }
    }

    private fun requestVpnToRestore() {
        val prepareIntent = VpnService.prepare(this)
        if (prepareIntent != null) {
            pendingStartLock = false
            vpnPermissionLauncher.launch(prepareIntent)
        } else {
            BlockVpnService.start(this)
        }
    }

    private fun activateFiveHourLock() {
        lifecycleScope.launch {
            LockRepository.startFiveHourLock(this@MainActivity)
            WatchdogWorker.schedule(this@MainActivity)
            BlockVpnService.start(this@MainActivity)
        }
    }
}
`,
  },
];
