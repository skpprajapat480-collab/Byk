import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCountdown,
  getShieldDotInfo,
  PREVIEW_LOCK_DURATION_MS,
  tickPreviewLock,
} from './previewTimer';

test('formatCountdown formats 5 hours and edge values as HH:MM:SS', () => {
  assert.equal(formatCountdown(PREVIEW_LOCK_DURATION_MS), '05:00:00');
  assert.equal(formatCountdown(3661 * 1000), '01:01:01');
  assert.equal(formatCountdown(1500), '00:00:02');
  assert.equal(formatCountdown(0), '00:00:00');
  assert.equal(formatCountdown(-5000), '00:00:00');
});

test('tickPreviewLock decrements while locked and auto-unlocks at zero', () => {
  const locked = {
    isLocked: true,
    wasEverLocked: true,
    remainingMs: 2000,
    tamperDetected: true,
  };

  const afterOne = tickPreviewLock(locked, 1000);
  assert.equal(afterOne.isLocked, true);
  assert.equal(afterOne.remainingMs, 1000);
  assert.equal(afterOne.tamperDetected, true);

  const unlocked = tickPreviewLock(afterOne, 1000);
  assert.equal(unlocked.isLocked, false);
  assert.equal(unlocked.wasEverLocked, true);
  assert.equal(unlocked.remainingMs, 0);
  assert.equal(unlocked.tamperDetected, false);
});

test('getShieldDotInfo returns correct status dot for all states', () => {
  assert.equal(
    getShieldDotInfo({ isLocked: false, vpnRevoked: false, tamperDetected: false }).status,
    'off'
  );
  assert.equal(
    getShieldDotInfo({ isLocked: true, vpnRevoked: false, tamperDetected: false }).status,
    'active'
  );
  assert.equal(
    getShieldDotInfo({ isLocked: true, vpnRevoked: false, tamperDetected: true }).status,
    'tamper'
  );
  assert.equal(
    getShieldDotInfo({ isLocked: true, vpnRevoked: true, tamperDetected: false }).status,
    'interrupted'
  );
  assert.equal(
    getShieldDotInfo({ isLocked: true, vpnRevoked: true, tamperDetected: true }).status,
    'interrupted'
  );
});
