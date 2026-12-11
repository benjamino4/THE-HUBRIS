export interface PortalTiltAngles {
  rotateX: number;
  rotateY: number;
}

export interface PortalRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function clampPortalAngle(value: number, maxDeg: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(maxDeg) || maxDeg <= 0) {
    return 0;
  }
  return Math.max(-maxDeg, Math.min(maxDeg, value));
}

/**
 * Computes subtle 3D perspective tilt angles toward pointer position within a portal card.
 */
export function computePortalCardTilt(
  clientX: number,
  clientY: number,
  rect: PortalRect,
  maxDeg: number = 10
): PortalTiltAngles {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return { rotateX: 0, rotateY: 0 };
  }

  const normX = ((clientX - rect.left) / rect.width - 0.5) * 2;
  const normY = ((clientY - rect.top) / rect.height - 0.5) * 2;

  return {
    rotateX: Number(clampPortalAngle(-normY * maxDeg, maxDeg).toFixed(2)),
    rotateY: Number(clampPortalAngle(normX * maxDeg, maxDeg).toFixed(2)),
  };
}

export type PortalEmberZone = 'cyan' | 'crimson';

/**
 * Routes rising ember particles to cyan (left PvP half) or crimson/amber (right PvM half).
 */
export function assignPortalEmberZone(x: number, width: number): PortalEmberZone {
  if (!Number.isFinite(x) || !Number.isFinite(width) || width <= 0) {
    return 'cyan';
  }
  return x < width * 0.5 ? 'cyan' : 'crimson';
}

/**
 * Tilts the outer Battle portal grid subtly toward whichever dimensional rift is hovered.
 */
export function computePortalStageTilt(
  hoveredPortal: 'pvp' | 'pvm' | null,
  maxDeg: number = 2.5
): PortalTiltAngles {
  if (!hoveredPortal) {
    return { rotateX: 0, rotateY: 0 };
  }
  const safeMax = clampPortalAngle(maxDeg, 6);
  return {
    rotateX: 1,
    rotateY: hoveredPortal === 'pvp' ? -safeMax : safeMax,
  };
}

