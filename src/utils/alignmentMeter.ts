import { AlignmentState } from '../types';
import { BUTCHER_THRESHOLD, MERCIFUL_THRESHOLD } from './survivalSystem';

export interface AlignmentMeterSnapshot {
  /** 0 = Pure Mercy (Ocean Blue), 50 = Balanced, 100 = Pure Kill (Blood Red) */
  sliderValue: number;
  /** Sword / scale tilt angle in degrees (-16..+16) */
  swordTiltDeg: number;
  /** Blood red intensity percentage (0..100) */
  crimsonRatioPct: number;
  /** Ocean blue intensity percentage (0..100) */
  azureRatioPct: number;
  /** Resonant karma stance title for current slider position */
  stanceTitle: string;
  /** Dominant particle hue spectrum */
  particleTone: 'crimson' | 'azure' | 'balanced';
}

export function clampSliderValue(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Computes the baseline 0..100 slider position from true recorded Kill & Mercy counts.
 * 0 = Pure Mercy, 50 = Balanced/Neutral, 100 = Pure Kill.
 */
export function computeAlignmentSliderBaseline(
  alignment: Pick<AlignmentState, 'kills' | 'mercies'>
): number {
  const total = Math.max(0, alignment.kills) + Math.max(0, alignment.mercies);
  if (total === 0) return 50;
  return clampSliderValue((alignment.kills / total) * 100);
}

/**
 * Computes visual geometry, color split, and stance label for the interactive Kill vs. Mercy meter.
 */
export function evaluateAlignmentMeter(
  rawSliderValue: number,
  alignment?: Pick<AlignmentState, 'kills' | 'mercies' | 'title'>
): AlignmentMeterSnapshot {
  const sliderValue = clampSliderValue(rawSliderValue);
  // 0 -> -16deg (tilted toward Mercy/right-hand light), 100 -> +16deg (tilted toward Execution/left blood)
  const swordTiltDeg = Number((((sliderValue - 50) / 50) * 16).toFixed(2));
  const crimsonRatioPct = sliderValue;
  const azureRatioPct = 100 - sliderValue;

  let stanceTitle = 'Balanced Arbiter';
  let particleTone: AlignmentMeterSnapshot['particleTone'] = 'balanced';

  if (sliderValue >= 78) {
    stanceTitle =
      alignment && alignment.kills >= BUTCHER_THRESHOLD
        ? 'The Butcher'
        : 'Crimson Executioner';
    particleTone = 'crimson';
  } else if (sliderValue >= 58) {
    stanceTitle = 'Bloodstained Adjudicator';
    particleTone = 'crimson';
  } else if (sliderValue <= 22) {
    stanceTitle =
      alignment && alignment.mercies >= MERCIFUL_THRESHOLD
        ? 'The Merciful'
        : 'Sovereign of Mercy';
    particleTone = 'azure';
  } else if (sliderValue <= 42) {
    stanceTitle = 'Mercy-Bound Watcher';
    particleTone = 'azure';
  }

  return {
    sliderValue,
    swordTiltDeg,
    crimsonRatioPct,
    azureRatioPct,
    stanceTitle,
    particleTone,
  };
}
