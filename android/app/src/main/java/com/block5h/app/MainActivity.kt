package com.block5h.app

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
                                        onFailure = { err -> "Update failed: ${err.message ?: "check internet"}" }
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
