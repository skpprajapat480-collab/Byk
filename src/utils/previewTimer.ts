export const PREVIEW_LOCK_DURATION_MS = 5 * 60 * 60 * 1000;

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
}

export interface PreviewLockState {
  isLocked: boolean;
  wasEverLocked: boolean;
  remainingMs: number;
  tamperDetected: boolean;
}

export type ShieldDotStatus = 'off' | 'active' | 'tamper' | 'interrupted';

export interface ShieldDotInfo {
  status: ShieldDotStatus;
  label: string;
  colorClass: string;
  hex: string;
}

export function getShieldDotInfo(params: {
  isLocked: boolean;
  vpnRevoked: boolean;
  tamperDetected: boolean;
}): ShieldDotInfo {
  if (!params.isLocked) {
    return {
      status: 'off',
      label: 'Inactive',
      colorClass: 'bg-slate-400',
      hex: '#94A3B8',
    };
  }
  if (params.vpnRevoked) {
    return {
      status: 'interrupted',
      label: 'VPN paused',
      colorClass: 'bg-[#EF4444]',
      hex: '#EF4444',
    };
  }
  if (params.tamperDetected) {
    return {
      status: 'tamper',
      label: 'Protected timer',
      colorClass: 'bg-[#F59E0B]',
      hex: '#F59E0B',
    };
  }
  return {
    status: 'active',
    label: 'Permanently active',
    colorClass: 'bg-[#10B981]',
    hex: '#10B981',
  };
}

export function tickPreviewLock(
  state: PreviewLockState,
  deltaMs: number
): PreviewLockState {
  if (!state.isLocked) {
    return state;
  }
  const nextRemaining = Math.max(0, state.remainingMs - Math.max(0, deltaMs));
  if (nextRemaining === 0) {
    return {
      isLocked: false,
      wasEverLocked: true,
      remainingMs: 0,
      tamperDetected: false,
    };
  }
  return {
    ...state,
    remainingMs: nextRemaining,
  };
}
