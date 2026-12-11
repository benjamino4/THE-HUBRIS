import type { StyleVariables } from '@aufe/card-animation-react';

export interface CardDealMotionConfig {
  initial: {
    x: number;
    y: number;
    rotateY: number;
    rotateX: number;
    rotateZ: number;
    scale: number;
    opacity: number;
  };
  animate: {
    x: number;
    y: number;
    rotateY: number;
    rotateX: number;
    rotateZ: number;
    scale: number;
    opacity: number;
  };
  transition: {
    type: 'spring';
    stiffness: number;
    damping: number;
    mass: number;
  };
}

/**
 * Pure Framer Motion "Card Deal" choreography used when Skill Cards fly from
 * the bottom hand (face-down at half scale) and flip/slam onto the Skill Zone.
 */
export function buildSkillZoneDealMotion(params?: {
  fromX?: number;
  fromY?: number;
  toX?: number;
  toY?: number;
}): CardDealMotionConfig {
  const fromX = params?.fromX ?? 0;
  const fromY = params?.fromY ?? 220;
  const toX = params?.toX ?? 0;
  const toY = params?.toY ?? -18;

  return {
    initial: {
      x: fromX,
      y: fromY,
      rotateY: 180,
      rotateX: 16,
      rotateZ: fromX === 0 ? -8 : Math.max(-14, Math.min(14, -fromX * 0.08)),
      scale: 0.5,
      opacity: 0.96,
    },
    animate: {
      x: toX,
      y: toY,
      rotateY: 0,
      rotateX: 0,
      rotateZ: 0,
      scale: 1,
      opacity: 1,
    },
    transition: {
      type: 'spring',
      stiffness: 200,
      damping: 16,
      mass: 0.95,
    },
  };
}

/**
 * Pure Framer Motion "Card Deal" choreography for drawing a card from the deck
 * into the player's hand with a 3D flip and spring settle.
 */
export function buildDeckDrawDealMotion(): CardDealMotionConfig {
  return {
    initial: {
      x: -118,
      y: 122,
      rotateY: 180,
      rotateX: 14,
      rotateZ: -12,
      scale: 0.5,
      opacity: 0.95,
    },
    animate: {
      x: 0,
      y: 232,
      rotateY: 0,
      rotateX: 0,
      rotateZ: 0,
      scale: 1,
      opacity: 1,
    },
    transition: {
      type: 'spring',
      stiffness: 200,
      damping: 20,
      mass: 0.9,
    },
  };
}

/**
 * Computes synthetic pointer/background CSS variables and 3D tilt angles
 * for the holographic rainbow sweep when a card is freshly drawn.
 */
export function computeDrawHoloPulse(phase: number): {
  rotation: { x: number; y: number };
  styleVars: StyleVariables;
} {
  const clamped = Math.max(0, Math.min(1, phase));
  const wave = Math.sin(clamped * Math.PI);
  const pointerX = 22 + clamped * 56;
  const pointerY = 28 + Math.sin(clamped * Math.PI * 2) * 18 + 18;
  const bgX = 37 + clamped * 26;
  const bgY = 33 + wave * 34;

  return {
    rotation: {
      x: Number((wave * 11).toFixed(2)),
      y: Number((Math.cos(clamped * Math.PI) * 13).toFixed(2)),
    },
    styleVars: {
      '--pointer-x': `${pointerX.toFixed(1)}%`,
      '--pointer-y': `${pointerY.toFixed(1)}%`,
      '--pointer-from-center': Number((0.35 + wave * 0.55).toFixed(3)),
      '--pointer-from-top': Number((pointerY / 100).toFixed(3)),
      '--pointer-from-left': Number((pointerX / 100).toFixed(3)),
      '--card-opacity': 1,
      '--background-x': `${bgX.toFixed(1)}%`,
      '--background-y': `${bgY.toFixed(1)}%`,
    },
  };
}
