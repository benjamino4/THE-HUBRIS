import test from 'node:test';
import assert from 'node:assert/strict';
import { triggerCriticalHitHaptic, triggerHapticImpact } from './haptics';

test('triggerHapticImpact invokes Telegram WebApp HapticFeedback.impactOccurred when present', () => {
  const calls: string[] = [];
  const mockWin = {
    Telegram: {
      WebApp: {
        HapticFeedback: {
          impactOccurred: (style: string) => {
            calls.push(style);
          },
        },
      },
    },
  };

  const triggered = triggerHapticImpact('light', mockWin);
  assert.equal(triggered, true);
  assert.deepEqual(calls, ['light']);
});

test('triggerHapticImpact safely returns false when Telegram SDK is unavailable', () => {
  assert.equal(triggerHapticImpact('light', {}), false);
  assert.equal(triggerHapticImpact('light', { Telegram: {} }), false);
});

test('triggerCriticalHitHaptic sends heavy Telegram impact and falls back cleanly', () => {
  const impacts: string[] = [];
  const notices: string[] = [];
  const ok = triggerCriticalHitHaptic({
    Telegram: {
      WebApp: {
        HapticFeedback: {
          impactOccurred: (s) => impacts.push(s),
          notificationOccurred: (n) => notices.push(n),
        },
      },
    },
  });
  assert.equal(ok, true);
  assert.deepEqual(impacts, ['heavy']);
  assert.deepEqual(notices, ['warning']);

  let vibrated: number | number[] | null = null;
  const fallbackOk = triggerCriticalHitHaptic({
    navigator: {
      vibrate: (pattern) => {
        vibrated = pattern;
        return true;
      },
    },
  });
  assert.equal(fallbackOk, true);
  assert.deepEqual(vibrated, [35, 25, 65]);
});

