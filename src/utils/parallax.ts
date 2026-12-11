export interface ParallaxOffset {
  x: number;
  y: number;
}

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-1, Math.min(1, value));
}

/**
 * Maps normalized pointer/tilt coordinates [-1, 1] into pixel offsets [-rangePx, rangePx].
 */
export function computeParallaxOffset(
  normX: number,
  normY: number,
  rangePx: number = 10
): ParallaxOffset {
  const clampedRange = Math.max(0, Number.isFinite(rangePx) ? rangePx : 10);
  return {
    x: Number((clampUnit(normX) * clampedRange).toFixed(2)),
    y: Number((clampUnit(normY) * clampedRange).toFixed(2)),
  };
}

/**
 * Converts mobile deviceorientation gamma (left/right tilt) and beta (front/back tilt)
 * into normalized [-1, 1] parallax axes.
 */
export function mapOrientationToParallax(
  gamma: number | null | undefined,
  beta: number | null | undefined,
  neutralBeta: number = 45
): ParallaxOffset {
  const safeGamma = typeof gamma === 'number' && Number.isFinite(gamma) ? gamma : 0;
  const safeBeta =
    typeof beta === 'number' && Number.isFinite(beta) ? beta - neutralBeta : 0;

  return {
    x: clampUnit(safeGamma / 30),
    y: clampUnit(safeBeta / 30),
  };
}
