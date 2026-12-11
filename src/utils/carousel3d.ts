export interface CarouselCardTransform {
  scale: number;
  opacity: number;
  rotateY: number;
  translateY: number;
  zIndex: number;
  isFocused: boolean;
}

/**
 * Computes 3D cover-flow perspective scale, opacity, and tilt for a card in a horizontal
 * carousel given its signed pixel offset from the viewport center.
 * - Center (0 offset): scale 1.0, opacity 1.0, rotateY 0deg
 * - Adjacent (±stride): scale 0.75, opacity 0.4, rotateY ±45deg
 */
export function computeCarouselCardTransform(
  signedDistancePx: number,
  stridePx = 220
): CarouselCardTransform {
  const safeStride = Math.max(120, stridePx);
  const rawRatio = signedDistancePx / safeStride;
  const clamped = Math.max(-1.4, Math.min(1.4, rawRatio));
  const absRatio = Math.min(1, Math.abs(clamped));

  const scale = Number((1 - absRatio * 0.25).toFixed(4));
  const opacity = Number((1 - absRatio * 0.6).toFixed(4));
  const rotateY = Number((-Math.sign(clamped) * absRatio * 45).toFixed(2));
  const translateY = Number((absRatio * 14).toFixed(2));
  const zIndex = absRatio < 0.35 ? 30 : absRatio < 0.85 ? 20 : 10;

  return {
    scale,
    opacity,
    rotateY: Object.is(rotateY, -0) ? 0 : rotateY,
    translateY,
    zIndex,
    isFocused: absRatio < 0.35,
  };
}

export function resolveSwipeSnapIndex(params: {
  currentIndex: number;
  totalCount: number;
  dragOffsetX: number;
  velocityX: number;
  stridePx?: number;
}): number {
  const {
    currentIndex,
    totalCount,
    dragOffsetX,
    velocityX,
    stridePx = 220,
  } = params;
  if (totalCount <= 1) return 0;

  const safeStride = Math.max(120, stridePx);
  const projectedOffset = dragOffsetX + velocityX * 0.16;
  const indexDelta = Math.round(-projectedOffset / safeStride);

  let nextIdx = currentIndex + indexDelta;
  if (indexDelta === 0) {
    if (projectedOffset <= -48) nextIdx = currentIndex + 1;
    else if (projectedOffset >= 48) nextIdx = currentIndex - 1;
  }

  return Math.max(0, Math.min(totalCount - 1, nextIdx));
}
