export type HapticImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';

interface TelegramHapticFeedback {
  impactOccurred?: (style: HapticImpactStyle) => void;
  notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
}

interface TelegramWindowLike {
  Telegram?: {
    WebApp?: {
      HapticFeedback?: TelegramHapticFeedback;
    };
  };
  navigator?: {
    vibrate?: (pattern: number | number[]) => boolean;
  };
}

/**
 * Triggers native Telegram Mini App haptic impact when running inside Telegram,
 * and safely no-ops in regular desktop/mobile browsers.
 */
export function triggerHapticImpact(
  style: HapticImpactStyle = 'light',
  winOverride?: TelegramWindowLike
): boolean {
  try {
    const targetWin: TelegramWindowLike | undefined =
      winOverride ??
      (typeof window !== 'undefined'
        ? (window as unknown as TelegramWindowLike)
        : undefined);
    const impact = targetWin?.Telegram?.WebApp?.HapticFeedback?.impactOccurred;
    if (typeof impact === 'function') {
      impact(style);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Triggers heavy Telegram Haptic impact + subtle device vibration on critical hits.
 */
export function triggerCriticalHitHaptic(
  winOverride?: TelegramWindowLike
): boolean {
  try {
    const targetWin: TelegramWindowLike | undefined =
      winOverride ??
      (typeof window !== 'undefined'
        ? (window as unknown as TelegramWindowLike)
        : undefined);
    const haptic = targetWin?.Telegram?.WebApp?.HapticFeedback;
    let triggered = false;
    if (typeof haptic?.impactOccurred === 'function') {
      haptic.impactOccurred('heavy');
      triggered = true;
    }
    if (typeof haptic?.notificationOccurred === 'function') {
      haptic.notificationOccurred('warning');
      triggered = true;
    }
    const vib =
      targetWin?.navigator?.vibrate ??
      (typeof navigator !== 'undefined' ? navigator.vibrate?.bind(navigator) : undefined);
    if (!triggered && typeof vib === 'function') {
      vib([35, 25, 65]);
      triggered = true;
    }
    return triggered;
  } catch {
    return false;
  }
}

export type PackSliceHapticStage = 'tick' | 'slice' | 'reveal';

/**
 * Invokes window.Telegram.WebApp.HapticFeedback when a booster pack is sliced,
 * torn open, or reveals its peak card, with clean fallback in browsers.
 */
export function triggerPackSliceHaptic(
  stage: PackSliceHapticStage = 'slice',
  winOverride?: TelegramWindowLike
): boolean {
  try {
    const targetWin: TelegramWindowLike | undefined =
      winOverride ??
      (typeof window !== 'undefined'
        ? (window as unknown as TelegramWindowLike)
        : undefined);
    const haptic = targetWin?.Telegram?.WebApp?.HapticFeedback;
    let triggered = false;

    if (stage === 'tick') {
      if (typeof haptic?.impactOccurred === 'function') {
        haptic.impactOccurred('light');
        triggered = true;
      }
      return triggered;
    }

    if (stage === 'slice') {
      if (typeof haptic?.impactOccurred === 'function') {
        haptic.impactOccurred('heavy');
        triggered = true;
      }
      if (typeof haptic?.notificationOccurred === 'function') {
        haptic.notificationOccurred('success');
        triggered = true;
      }
    } else if (stage === 'reveal') {
      if (typeof haptic?.impactOccurred === 'function') {
        haptic.impactOccurred('medium');
        triggered = true;
      }
      if (typeof haptic?.notificationOccurred === 'function') {
        haptic.notificationOccurred('success');
        triggered = true;
      }
    }

    const vib =
      targetWin?.navigator?.vibrate ??
      (typeof navigator !== 'undefined' ? navigator.vibrate?.bind(navigator) : undefined);
    if (!triggered && typeof vib === 'function') {
      vib(stage === 'slice' ? [25, 18, 48] : 22);
      triggered = true;
    }

    return triggered;
  } catch {
    return false;
  }
}

