package com.block5h.app.ui.theme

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
