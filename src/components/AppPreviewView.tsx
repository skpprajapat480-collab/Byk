import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  BellRing,
  CheckCircle2,
  KeyRound,
  Lock,
  LockOpen,
  Moon,
  RefreshCw,
  Settings,
  Shield,
  ShieldAlert,
  Sun,
  TriangleAlert,
} from 'lucide-react';
import {
  formatCountdown,
  getShieldDotInfo,
  PREVIEW_LOCK_DURATION_MS,
  PreviewLockState,
  tickPreviewLock,
} from '../utils/previewTimer';

type PhoneScreen = 'onboarding' | 'home' | 'settings';

interface AppPreviewViewProps {
  blocklistCount: number;
  isDarkTheme: boolean;
  onToggleTheme: () => void;
}

export function AppPreviewView({
  blocklistCount,
  isDarkTheme,
  onToggleTheme,
}: AppPreviewViewProps) {
  const [phoneScreen, setPhoneScreen] = useState<PhoneScreen>('home');
  const [lockState, setLockState] = useState<PreviewLockState>({
    isLocked: false,
    wasEverLocked: false,
    remainingMs: 0,
    tamperDetected: false,
  });

  // Simulated device permissions & system states
  const [privateDnsOn, setPrivateDnsOn] = useState(true);
  const [vpnRevoked, setVpnRevoked] = useState(false);
  const [notifAllowed, setNotifAllowed] = useState(true);
  const [batteryUnrestricted, setBatteryUnrestricted] = useState(false);
  const [deviceAdminActive, setDeviceAdminActive] = useState(false);
  const [vpnPermissionDialogOpen, setVpnPermissionDialogOpen] = useState(false);
  const [blocklistUpdatedNote, setBlocklistUpdatedNote] = useState<string | null>(null);
  const [simNote, setSimNote] = useState<string | null>(null);

  const shieldDot = getShieldDotInfo({
    isLocked: lockState.isLocked,
    vpnRevoked,
    tamperDetected: lockState.tamperDetected,
  });

  useEffect(() => {
    if (!lockState.isLocked) return;
    const id = window.setInterval(() => {
      setLockState((prev) => tickPreviewLock(prev, 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockState.isLocked]);

  const startLockNow = () => {
    setVpnPermissionDialogOpen(false);
    setVpnRevoked(false);
    setLockState({
      isLocked: true,
      wasEverLocked: true,
      remainingMs: PREVIEW_LOCK_DURATION_MS,
      tamperDetected: false,
    });
    setPhoneScreen('home');
    setSimNote('5-hour lock started. Notice the green dot next to 5G and VPN Active, with no stop button.');
  };

  const handleStartButtonClick = () => {
    setVpnPermissionDialogOpen(true);
  };

  const handleFastForwardToUnlock = () => {
    if (!lockState.isLocked) return;
    setLockState({
      isLocked: false,
      wasEverLocked: true,
      remainingMs: 0,
      tamperDetected: false,
    });
    setVpnRevoked(false);
    setPhoneScreen('home');
    setSimNote('Timer reached 00:00:00 — VPN stopped, status dot cleared, and Unlocked screen appeared.');
  };

  const handleResetDemo = () => {
    setLockState({
      isLocked: false,
      wasEverLocked: false,
      remainingMs: 0,
      tamperDetected: false,
    });
    setPrivateDnsOn(true);
    setVpnRevoked(false);
    setBatteryUnrestricted(false);
    setDeviceAdminActive(false);
    setVpnPermissionDialogOpen(false);
    setBlocklistUpdatedNote(null);
    setPhoneScreen('home');
    setSimNote('Preview reset to initial ready state.');
  };

  const headerDotTextClass =
    shieldDot.status === 'active'
      ? 'text-[#047857] dark:text-[#10B981]'
      : shieldDot.status === 'tamper'
      ? 'text-[#B45309] dark:text-[#F59E0B]'
      : shieldDot.status === 'interrupted'
      ? 'text-[#B91C1C] dark:text-[#EF4444]'
      : 'text-[#64748B] dark:text-[#94A3B8]';

  const headerNetworkText =
    shieldDot.status === 'active'
      ? 'VPN Active'
      : shieldDot.status === 'tamper'
      ? 'Protected'
      : shieldDot.status === 'interrupted'
      ? 'VPN Paused'
      : 'VPN Off';

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
      {/* Interactive Android Phone Frame */}
      <div className="flex justify-center">
        <div
          className="relative w-full max-w-[360px] rounded-[36px] border-[6px] border-[#CBD5E1] bg-[#F8FAFC] shadow-xl dark:border-[#1F2A3A] dark:bg-[#0A0E14] dark:shadow-2xl overflow-hidden transition-colors"
          aria-label="Block5H Android app interactive preview"
        >
          {/* Android status bar */}
          <div className="flex items-center justify-between bg-[#F8FAFC] px-6 pt-3 pb-2 text-[11px] font-medium text-[#475569] dark:bg-[#0A0E14] dark:text-[#94A3B8]">
            <span className="font-mono tabular-nums">12:00</span>
            <div className="h-3.5 w-16 rounded-full bg-[#E2E8F0] dark:bg-[#121923]" aria-hidden="true" />
            <div className="flex items-center gap-1.5 font-mono text-[10px]">
              {lockState.isLocked && !vpnRevoked && (
                <span className="font-semibold text-[#047857] dark:text-[#10B981]">VPN</span>
              )}
              <span className="inline-flex items-center gap-1">
                <span>5G</span>
                {lockState.isLocked && (
                  <span
                    data-testid="status-bar-dot"
                    title={`Block5H: ${shieldDot.label}`}
                    aria-label={`Block5H status dot: ${shieldDot.label}`}
                    className={`inline-block h-2 w-2 rounded-full shrink-0 ${shieldDot.colorClass}`}
                  />
                )}
              </span>
              <span>92%</span>
            </div>
          </div>

          {/* Phone Screen Body */}
          <div className="min-h-[600px] max-h-[640px] overflow-y-auto px-4 pb-6 pt-2 text-[#0F172A] dark:text-[#F1F5F9]">
            {phoneScreen === 'onboarding' && (
              <div className="flex flex-col items-center pt-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D1FAE5] dark:bg-[#064E3B]">
                  <Shield className="h-8 w-8 text-[#047857] dark:text-[#10B981]" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-bold">Block5H Setup</h2>
                <p className="mt-1 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  100% on-device shield · Koi account ya history log nahi
                </p>

                <div className="mt-5 w-full space-y-3">
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#233044] dark:bg-[#121923]">
                    <div className="flex items-center gap-2.5">
                      <KeyRound className="h-5 w-5 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold">1. Local VPN Permission</p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Lock start karte waqt maanga jayega</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      Adult sites ko pure phone par block karne ke liye Block5H ek local DNS filter banata hai. Normal browsing traffic touch nahi hota.
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl border bg-white p-3.5 dark:bg-[#121923] ${
                      notifAllowed
                        ? 'border-[#059669]/50 dark:border-[#10B981]/50'
                        : 'border-[#E2E8F0] dark:border-[#233044]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {notifAllowed ? (
                        <CheckCircle2 className="h-5 w-5 text-[#047857] dark:text-[#10B981] shrink-0" aria-hidden="true" />
                      ) : (
                        <BellRing className="h-5 w-5 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
                      )}
                      <div>
                        <p className="text-sm font-semibold">2. Notification Permission</p>
                        <p
                          className={`text-[11px] ${
                            notifAllowed
                              ? 'text-[#047857] dark:text-[#10B981]'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {notifAllowed ? 'Allowed / Ready' : 'Allow karein'}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      Live countdown notification dikhane ke liye zaroori hai taaki system VPN ko band na kare.
                    </p>
                    {!notifAllowed && (
                      <button
                        type="button"
                        onClick={() => setNotifAllowed(true)}
                        className="mt-2.5 rounded-lg border border-[#059669]/60 px-3 py-1.5 text-xs font-medium text-[#047857] dark:border-[#10B981]/60 dark:text-[#10B981]"
                      >
                        Allow Notifications
                      </button>
                    )}
                  </div>

                  <div
                    className={`rounded-2xl border bg-white p-3.5 dark:bg-[#121923] ${
                      batteryUnrestricted
                        ? 'border-[#059669]/50 dark:border-[#10B981]/50'
                        : 'border-[#E2E8F0] dark:border-[#233044]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {batteryUnrestricted ? (
                        <CheckCircle2 className="h-5 w-5 text-[#047857] dark:text-[#10B981] shrink-0" aria-hidden="true" />
                      ) : (
                        <BatteryCharging className="h-5 w-5 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
                      )}
                      <div>
                        <p className="text-sm font-semibold">3. Battery Unrestricted</p>
                        <p
                          className={`text-[11px] ${
                            batteryUnrestricted
                              ? 'text-[#047857] dark:text-[#10B981]'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {batteryUnrestricted ? 'Unrestricted / Ready' : 'Recommended'}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      Battery optimization off karne se 5-hour shield uninterrupted chalta rahega.
                    </p>
                    {!batteryUnrestricted && (
                      <button
                        type="button"
                        onClick={() => setBatteryUnrestricted(true)}
                        className="mt-2.5 rounded-lg border border-[#059669]/60 px-3 py-1.5 text-xs font-medium text-[#047857] dark:border-[#10B981]/60 dark:text-[#10B981]"
                      >
                        Disable Optimization
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPhoneScreen('home')}
                  className="mt-5 w-full rounded-xl bg-[#059669] py-3 text-sm font-semibold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors"
                >
                  Aage Badhein / Get Started
                </button>
              </div>
            )}

            {phoneScreen === 'home' && (
              <div className="flex flex-col items-center">
                {/* App Top Row */}
                <div className="flex w-full items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <Shield className="h-5 w-5 text-[#047857] dark:text-[#10B981] shrink-0" aria-hidden="true" />
                    <span className="text-base font-bold truncate">Block5H</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      data-testid="app-header-dot"
                      className={`inline-flex items-center gap-1.5 pr-1 text-[11px] font-medium whitespace-nowrap ${headerDotTextClass}`}
                      title={`Status: ${shieldDot.label}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`inline-block h-2 w-2 rounded-full shrink-0 ${shieldDot.colorClass}`}
                      />
                      <span>{headerNetworkText}</span>
                    </span>

                    <button
                      type="button"
                      aria-label={isDarkTheme ? 'Switch app preview to light theme' : 'Switch app preview to dark theme'}
                      onClick={onToggleTheme}
                      className="rounded-lg p-1.5 text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#121923] dark:hover:text-[#F1F5F9]"
                    >
                      {isDarkTheme ? (
                        <Sun className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Moon className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      aria-label="Open app Settings Guide"
                      onClick={() => setPhoneScreen('settings')}
                      className="rounded-lg p-1.5 text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#121923] dark:hover:text-[#F1F5F9]"
                    >
                      <Settings className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Private DNS Warning Card */}
                {privateDnsOn && (
                  <div className="mt-3 w-full rounded-2xl border border-[#D97706]/50 bg-[#FEF3C7] p-3.5 dark:border-[#F59E0B]/60 dark:bg-[#451A03]/70">
                    <div className="flex items-center gap-2">
                      <TriangleAlert className="h-4 w-4 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
                      <p className="text-xs font-semibold text-[#78350F] dark:text-[#F1F5F9]">
                        Private DNS is ON (dns.google)
                      </p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#92400E] dark:text-[#CBD5E1]">
                      Custom Private DNS Block5H ko bypass kar dega! Settings khol kar Private DNS ko &apos;Off&apos; karein.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPrivateDnsOn(false);
                        setSimNote('Simulated turning Private DNS Off in Android Settings.');
                      }}
                      className="mt-2.5 rounded-lg bg-[#D97706] px-3 py-1.5 text-[11px] font-semibold text-white dark:bg-[#F59E0B] dark:text-[#1C1917]"
                    >
                      Open Settings &amp; Turn Off
                    </button>
                  </div>
                )}

                {/* VPN Revoked Warning while locked */}
                {lockState.isLocked && vpnRevoked && (
                  <div className="mt-3 w-full rounded-2xl border border-[#DC2626]/50 bg-[#FEE2E2] p-3.5 dark:border-[#EF4444]/70 dark:bg-[#450A0A]/80">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-[#B91C1C] dark:text-[#EF4444] shrink-0" aria-hidden="true" />
                      <p className="text-xs font-semibold text-[#7F1D1D] dark:text-[#F1F5F9]">
                        VPN band ho gaya hai · Lock active hai
                      </p>
                    </div>
                    <p className="mt-1 text-[11px] text-[#991B1B] dark:text-[#CBD5E1]">
                      System ne VPN disconnect kar diya. Protection wapas chalu karein.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setVpnRevoked(false);
                        setSimNote('VPN protection restored. Lock timer stayed active.');
                      }}
                      className="mt-2.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-[11px] font-semibold text-white dark:bg-[#EF4444]"
                    >
                      Re-enable VPN Protection
                    </button>
                  </div>
                )}

                {/* Main State Body */}
                {lockState.isLocked ? (
                  <div className="mt-6 flex w-full flex-col items-center">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#D1FAE5] dark:bg-[#064E3B]">
                      <Lock className="h-11 w-11 text-[#047857] dark:text-[#10B981]" aria-hidden="true" />
                    </div>
                    <p className="mt-4 text-xs font-semibold tracking-wider text-[#047857] dark:text-[#10B981]">
                      LOCKED · Shield Active
                    </p>
                    <p
                      data-testid="preview-countdown"
                      className="mt-1.5 font-mono text-[44px] font-bold leading-none tracking-tight text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
                    >
                      {formatCountdown(lockState.remainingMs)}
                    </p>
                    <p className="mt-2.5 text-center text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      5 ghante poore hone se pehle band nahi ho sakta.
                      <br />
                      Auto-unlocks when timer hits 00:00:00.
                    </p>

                    {lockState.tamperDetected && (
                      <div className="mt-3 w-full rounded-xl border border-[#D97706]/50 bg-[#FEF3C7] px-3 py-2 text-center text-[11px] text-[#92400E] dark:border-[#F59E0B]/60 dark:bg-[#451A03]/70 dark:text-[#F59E0B]">
                        Clock change detected — protected timer (elapsedRealtime) active hai.
                      </div>
                    )}

                    <div className="mt-5 w-full rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs dark:border-[#233044] dark:bg-[#121923]">
                      <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Protection Status</p>
                      <dl className="mt-2.5 space-y-1.5">
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B] dark:text-[#94A3B8]">Blocked domains</dt>
                          <dd className="font-mono text-[#0F172A] dark:text-[#E2E8F0] tabular-nums">{blocklistCount}+</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B] dark:text-[#94A3B8]">SafeSearch</dt>
                          <dd className="text-[#0F172A] dark:text-[#E2E8F0]">Google, Bing, YT</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B] dark:text-[#94A3B8]">DoH Guard</dt>
                          <dd className="text-[#0F172A] dark:text-[#E2E8F0]">Active (NXDOMAIN)</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B] dark:text-[#94A3B8]">Upstream DNS</dt>
                          <dd className="font-mono text-[#0F172A] dark:text-[#E2E8F0]">1.1.1.3</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B] dark:text-[#94A3B8]">Early Stop</dt>
                          <dd className="font-medium text-[#047857] dark:text-[#10B981]">Disabled</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                ) : lockState.wasEverLocked ? (
                  <div className="mt-8 flex w-full flex-col items-center">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#E2E8F0] dark:bg-[#182230]">
                      <LockOpen className="h-11 w-11 text-[#047857] dark:text-[#10B981]" aria-hidden="true" />
                    </div>
                    <h2 className="mt-5 text-2xl font-bold">Unlocked</h2>
                    <p className="mt-1.5 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                      5 ghante poore ho gaye · VPN band ho chuka hai.
                    </p>
                    <button
                      type="button"
                      onClick={handleStartButtonClick}
                      className="mt-6 w-full rounded-2xl bg-[#059669] px-4 py-4 text-center text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors"
                    >
                      <span className="block text-sm font-bold">Block again for 5 hours</span>
                      <span className="mt-0.5 block text-[11px] font-medium">
                        Phir se 5 ghante ke liye block karein
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-8 flex w-full flex-col items-center">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#E2E8F0] dark:bg-[#182230]">
                      <Shield className="h-12 w-12 text-[#047857] dark:text-[#10B981]" aria-hidden="true" />
                    </div>
                    <h2 className="mt-5 text-2xl font-bold">Ready to Block</h2>
                    <p className="mt-1.5 text-center text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      Tap karte hi pure phone par 5 ghante ke liye adult sites aur SafeSearch bypass band ho jayenge.
                    </p>
                    <button
                      type="button"
                      onClick={handleStartButtonClick}
                      className="mt-6 w-full rounded-2xl bg-[#059669] px-4 py-4 text-center text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors"
                    >
                      <span className="block text-sm font-bold">Block adult sites for 5 hours</span>
                      <span className="mt-0.5 block text-[11px] font-medium">
                        5 ghante ke liye block · Koi early stop nahi
                      </span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setPhoneScreen('settings')}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-xs text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A] dark:border-[#233044] dark:text-[#94A3B8] dark:hover:border-[#33465E] dark:hover:text-[#F1F5F9]"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Settings Guide (Private DNS &amp; Always-on VPN)</span>
                </button>
                <p className="mt-3 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                  No accounts · No history logs · 100% on-device
                </p>
              </div>
            )}

            {phoneScreen === 'settings' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 py-1">
                  <button
                    type="button"
                    aria-label="Back to Home"
                    onClick={() => setPhoneScreen('home')}
                    className="rounded-lg p-1.5 text-[#0F172A] hover:bg-[#E2E8F0] dark:text-[#F1F5F9] dark:hover:bg-[#121923]"
                  >
                    <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <h2 className="text-lg font-bold">Settings Guide</h2>
                </div>

                {/* Appearance Switch Card */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#233044] dark:bg-[#121923]">
                  <div>
                    <p className="text-xs font-semibold">Appearance (Dark / Light)</p>
                    <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {isDarkTheme ? 'Dark mode enabled' : 'Light mode enabled'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isDarkTheme}
                    aria-label="Toggle Dark Theme"
                    onClick={onToggleTheme}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                      isDarkTheme ? 'bg-[#10B981]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                        isDarkTheme ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div
                  className={`rounded-2xl border bg-white p-3.5 dark:bg-[#121923] ${
                    !privateDnsOn
                      ? 'border-[#059669]/50 dark:border-[#10B981]/50'
                      : 'border-[#E2E8F0] dark:border-[#233044]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">Private DNS (Off Karein)</p>
                    <span
                      className={`text-[10px] font-medium ${
                        !privateDnsOn
                          ? 'text-[#047857] dark:text-[#10B981]'
                          : 'text-[#B45309] dark:text-[#F59E0B]'
                      }`}
                    >
                      {!privateDnsOn ? 'Off ✓' : 'Action Needed'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    Android Private DNS On hone par Block5H bypass ho sakta hai. Settings → Network → Private DNS → Off karein.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPrivateDnsOn((prev) => !prev)}
                    className={`mt-2.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                      !privateDnsOn
                        ? 'bg-[#E2E8F0] text-[#0F172A] dark:bg-[#182230] dark:text-[#E2E8F0]'
                        : 'bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#052E16]'
                    }`}
                  >
                    {!privateDnsOn ? 'Simulate Turn ON' : 'Open Network Settings'}
                  </button>
                </div>

                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#233044] dark:bg-[#121923]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">Always-on VPN</p>
                    <span className="text-[10px] font-medium text-[#B45309] dark:text-[#F59E0B]">Recommended</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    VPN Settings → Block5H ⚙ → &apos;Always-on VPN&apos; + &apos;Block connections without VPN&apos; ON karein.
                  </p>
                </div>

                <div
                  className={`rounded-2xl border bg-white p-3.5 dark:bg-[#121923] ${
                    batteryUnrestricted
                      ? 'border-[#059669]/50 dark:border-[#10B981]/50'
                      : 'border-[#E2E8F0] dark:border-[#233044]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">Battery Optimization</p>
                    <span
                      className={`text-[10px] font-medium ${
                        batteryUnrestricted
                          ? 'text-[#047857] dark:text-[#10B981]'
                          : 'text-[#B45309] dark:text-[#F59E0B]'
                      }`}
                    >
                      {batteryUnrestricted ? 'Unrestricted ✓' : 'Optimized'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBatteryUnrestricted((prev) => !prev)}
                    className="mt-2.5 rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-semibold text-white dark:bg-[#10B981] dark:text-[#052E16]"
                  >
                    {batteryUnrestricted ? 'Unrestricted' : 'Disable Battery Optimization'}
                  </button>
                </div>

                <div
                  className={`rounded-2xl border bg-white p-3.5 dark:bg-[#121923] ${
                    deviceAdminActive
                      ? 'border-[#059669]/50 dark:border-[#10B981]/50'
                      : 'border-[#E2E8F0] dark:border-[#233044]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">Device Admin (Optional)</p>
                    <span
                      className={`text-[10px] font-medium ${
                        deviceAdminActive
                          ? 'text-[#047857] dark:text-[#10B981]'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      {deviceAdminActive ? 'Active ✓' : 'Off'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    Lock ke dauran app uninstall mushkil banane ke liye optional shield.
                  </p>
                  {!deviceAdminActive ? (
                    <button
                      type="button"
                      onClick={() => setDeviceAdminActive(true)}
                      className="mt-2.5 rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-semibold text-white dark:bg-[#10B981] dark:text-[#052E16]"
                    >
                      Enable Uninstall Shield
                    </button>
                  ) : lockState.isLocked ? (
                    <p className="mt-2 text-[11px] font-medium text-[#047857] dark:text-[#10B981]">
                      Lock khatam hone tak uninstall shield active hai.
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeviceAdminActive(false)}
                      className="mt-2.5 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[11px] text-[#475569] dark:border-[#233044] dark:text-[#94A3B8]"
                    >
                      Disable Device Admin
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#233044] dark:bg-[#121923]">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 text-[#047857] dark:text-[#10B981]" aria-hidden="true" />
                    <p className="text-xs font-semibold">Blocklist ({blocklistCount} domains)</p>
                  </div>
                  {blocklistUpdatedNote && (
                    <p className="mt-1.5 text-[11px] text-[#047857] dark:text-[#10B981]">{blocklistUpdatedNote}</p>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setBlocklistUpdatedNote(
                        'Demo preview: real app fetches StevenBlack porn-only hosts.'
                      )
                    }
                    className="mt-2.5 rounded-lg border border-[#059669]/60 px-3 py-1.5 text-[11px] font-medium text-[#047857] dark:border-[#10B981]/60 dark:text-[#10B981]"
                  >
                    Refresh from StevenBlack
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Simulated Android Navigation Bar */}
          <div className="flex items-center justify-center bg-[#F8FAFC] py-2.5 dark:bg-[#0A0E14]">
            <div className="h-1 w-24 rounded-full bg-[#CBD5E1] dark:bg-[#334155]" aria-hidden="true" />
          </div>

          {/* Simulated Android VPN Permission Dialog */}
          {vpnPermissionDialogOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="vpn-dialog-title"
              className="absolute inset-0 flex items-center justify-center bg-black/60 p-5"
            >
              <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-5 text-[#0F172A] shadow-xl dark:border-[#243244] dark:bg-[#182230] dark:text-[#F1F5F9]">
                <h3 id="vpn-dialog-title" className="text-sm font-semibold">
                  Connection request
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  Block5H wants to set up a VPN connection that allows it to monitor network traffic. On Android, this only intercepts DNS (<span className="font-mono">10.0.0.2</span>).
                </p>
                <div className="mt-4 flex justify-end gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setVpnPermissionDialogOpen(false)}
                    className="rounded-lg px-3 py-1.5 text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={startLockNow}
                    className="rounded-lg bg-[#059669] px-4 py-1.5 text-white dark:bg-[#10B981] dark:text-[#052E16]"
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Simulator Controls Panel (outside phone frame so phone UI stays faithful) */}
      <aside className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-5 dark:border-[#1E2A3A] dark:bg-[#10161F] transition-colors">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Interactive preview</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
            This simulates the exact Compose UI from the Android project. Try tapping the big button, switching Dark/Light themes, and checking the status dot next to <span className="font-mono">5G</span> and <span className="font-mono">VPN Active</span>.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Jump to screen</p>
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#F1F5F9] p-1 dark:bg-[#0B1016]">
            {(
              [
                { id: 'onboarding', label: 'Onboarding' },
                { id: 'home', label: 'Home' },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setPhoneScreen(s.id)}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                  phoneScreen === s.id
                    ? 'bg-white text-[#047857] shadow-sm dark:bg-[#1D2B3B] dark:text-[#10B981] dark:shadow-none'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#E2E8F0]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 border-t border-[#E2E8F0] pt-4 dark:border-[#1E2A3A]">
          <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Network dot indicator key</p>
          <ul className="space-y-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            <li className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#10B981] shrink-0" aria-hidden="true" />
              <span><strong className="font-medium text-[#0F172A] dark:text-[#E2E8F0]">Green:</strong> Permanently active &amp; VPN running</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F59E0B] shrink-0" aria-hidden="true" />
              <span><strong className="font-medium text-[#0F172A] dark:text-[#E2E8F0]">Amber:</strong> Clock tamper detected (protected timer)</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#EF4444] shrink-0" aria-hidden="true" />
              <span><strong className="font-medium text-[#0F172A] dark:text-[#E2E8F0]">Red:</strong> VPN paused/revoked while locked</span>
            </li>
          </ul>
          <p className="pt-1 text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
            Note: Normal Android apps cannot draw custom colored dots inside Android&apos;s system bar. Block5H places a monochrome shield+dot icon in the status bar and this live colored dot inside the app header next to VPN status.
          </p>
        </div>

        <div className="space-y-2 border-t border-[#E2E8F0] pt-4 dark:border-[#1E2A3A]">
          <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Test real app states</p>
          <button
            type="button"
            onClick={() => {
              setPrivateDnsOn((prev) => !prev);
              setPhoneScreen('home');
            }}
            className="flex w-full items-center justify-between rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] hover:border-[#94A3B8] dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#E2E8F0] dark:hover:border-[#33465E]"
          >
            <span>Private DNS warning</span>
            <span className={privateDnsOn ? 'font-medium text-[#B45309] dark:text-[#F59E0B]' : 'text-[#64748B] dark:text-[#94A3B8]'}>
              {privateDnsOn ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            disabled={!lockState.isLocked}
            onClick={() => {
              setLockState((prev) => ({ ...prev, tamperDetected: !prev.tamperDetected }));
              setPhoneScreen('home');
              setSimNote('Simulated phone clock jump — dot turned amber and app keeps trusting elapsedRealtime.');
            }}
            className="flex w-full items-center justify-between rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] hover:border-[#94A3B8] dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#E2E8F0] dark:hover:border-[#33465E] disabled:opacity-40"
          >
            <span>Simulate clock tamper</span>
            <span className={lockState.tamperDetected ? 'font-medium text-[#B45309] dark:text-[#F59E0B]' : 'text-[#64748B] dark:text-[#94A3B8]'}>
              {lockState.tamperDetected ? 'Detected' : 'Trigger'}
            </span>
          </button>

          <button
            type="button"
            disabled={!lockState.isLocked}
            onClick={() => {
              setVpnRevoked((prev) => !prev);
              setPhoneScreen('home');
              setSimNote('Simulated revoking VPN from Android Settings while locked — dot turned red.');
            }}
            className="flex w-full items-center justify-between rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] hover:border-[#94A3B8] dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#E2E8F0] dark:hover:border-[#33465E] disabled:opacity-40"
          >
            <span>Simulate VPN revoked</span>
            <span className={vpnRevoked ? 'font-medium text-[#B91C1C] dark:text-[#EF4444]' : 'text-[#64748B] dark:text-[#94A3B8]'}>
              {vpnRevoked ? 'Revoked' : 'Trigger'}
            </span>
          </button>

          <button
            type="button"
            disabled={!lockState.isLocked}
            onClick={handleFastForwardToUnlock}
            className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#047857] hover:border-[#059669]/60 dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#10B981] dark:hover:border-[#10B981]/60 disabled:opacity-40"
          >
            Skip to end of 5 hours (demo only)
          </button>

          <button
            type="button"
            onClick={handleResetDemo}
            className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#475569] hover:text-[#0F172A] dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
          >
            Reset preview
          </button>
        </div>

        {simNote && (
          <p role="status" className="border-t border-[#E2E8F0] pt-3 text-xs leading-relaxed text-[#475569] dark:border-[#1E2A3A] dark:text-[#94A3B8]">
            {simNote}
          </p>
        )}
      </aside>
    </div>
  );
}
