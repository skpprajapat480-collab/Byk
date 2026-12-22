package com.block5h.app.ui.screens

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
                text = "5 ghante poore hone se pehle band nahi ho sakta.\nAuto-unlocks when timer hits 00:00:00.",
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
        "Private DNS is ON (${status.specifier ?: "custom"})"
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
