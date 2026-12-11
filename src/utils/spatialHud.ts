import type { Variants } from 'motion/react';
import { PrimaryType } from '../types';

export const MOBILE_PARTICLE_BREAKPOINT_PX = 768;
export const MOBILE_PARTICLE_CAP = 30;

/**
 * Caps particle count at 30 on mobile viewports (< 768px) to sustain 60fps
 * inside low-end Telegram mobile WebViews.
 */
export function getAdaptiveParticleCount(
  viewportWidth: number,
  desktopCap: number,
  mobileCap: number = MOBILE_PARTICLE_CAP
): number {
  const safeDesktop = Math.max(0, Math.floor(desktopCap));
  const safeMobile = Math.max(0, Math.min(MOBILE_PARTICLE_CAP, Math.floor(mobileCap)));
  if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return safeMobile;
  }
  return viewportWidth < MOBILE_PARTICLE_BREAKPOINT_PX
    ? Math.min(safeDesktop, safeMobile)
    : safeDesktop;
}

export interface VisibilityLike {
  hidden?: boolean;
  visibilityState?: string;
}

/**
 * Returns true only when the browser tab / WebView surface is actively visible.
 */
export function isDocumentVisible(doc?: VisibilityLike | null): boolean {
  if (!doc) return true;
  if (typeof doc.visibilityState === 'string') {
    return doc.visibilityState === 'visible';
  }
  return !doc.hidden;
}

export interface HeroRimTheme {
  label: string;
  rimBorderColor: string;
  rimShadow: string;
  rimGlowGradient: string;
  auraColor: string;
  textAccentClass: string;
  badgeClass: string;
}

const HERO_RIM_THEMES: Record<PrimaryType, HeroRimTheme> = {
  PWR: {
    label: 'CRIMSON OVERDRIVE',
    rimBorderColor: 'rgba(244, 63, 94, 0.78)',
    rimShadow:
      '0 0 38px rgba(244, 63, 94, 0.45), inset 0 0 24px rgba(244, 63, 94, 0.35)',
    rimGlowGradient:
      'radial-gradient(ellipse 46% 46% at 50% 48%, rgba(244, 63, 94, 0.48) 0%, rgba(225, 29, 72, 0.16) 54%, transparent 98%)',
    auraColor: 'rgba(244, 63, 94, 0.72)',
    textAccentClass: 'text-rose-300',
    badgeClass: 'border-rose-400/60 bg-rose-950/75 text-rose-200',
  },
  SHD: {
    label: 'AETHER BASTION',
    rimBorderColor: 'rgba(56, 189, 248, 0.78)',
    rimShadow:
      '0 0 38px rgba(56, 189, 248, 0.45), inset 0 0 24px rgba(56, 189, 248, 0.35)',
    rimGlowGradient:
      'radial-gradient(ellipse 46% 46% at 50% 48%, rgba(56, 189, 248, 0.48) 0%, rgba(14, 165, 233, 0.16) 54%, transparent 98%)',
    auraColor: 'rgba(56, 189, 248, 0.72)',
    textAccentClass: 'text-cyan-300',
    badgeClass: 'border-cyan-400/60 bg-cyan-950/75 text-cyan-200',
  },
  GUI: {
    label: 'PHANTOM VEIL',
    rimBorderColor: 'rgba(192, 132, 252, 0.8)',
    rimShadow:
      '0 0 38px rgba(168, 85, 247, 0.46), inset 0 0 24px rgba(192, 132, 252, 0.36)',
    rimGlowGradient:
      'radial-gradient(ellipse 46% 46% at 50% 48%, rgba(168, 85, 247, 0.5) 0%, rgba(126, 34, 206, 0.16) 54%, transparent 98%)',
    auraColor: 'rgba(192, 132, 252, 0.74)',
    textAccentClass: 'text-violet-300',
    badgeClass: 'border-violet-400/60 bg-violet-950/75 text-violet-200',
  },
  WIL: {
    label: 'SOVEREIGN WILL',
    rimBorderColor: 'rgba(52, 211, 153, 0.78)',
    rimShadow:
      '0 0 38px rgba(16, 185, 129, 0.45), inset 0 0 24px rgba(52, 211, 153, 0.34)',
    rimGlowGradient:
      'radial-gradient(ellipse 46% 46% at 50% 48%, rgba(16, 185, 129, 0.48) 0%, rgba(5, 150, 105, 0.16) 54%, transparent 98%)',
    auraColor: 'rgba(52, 211, 153, 0.72)',
    textAccentClass: 'text-emerald-300',
    badgeClass: 'border-emerald-400/60 bg-emerald-950/75 text-emerald-200',
  },
};

export function getHeroRimTheme(primaryType: PrimaryType): HeroRimTheme {
  return HERO_RIM_THEMES[primaryType] ?? HERO_RIM_THEMES.SHD;
}

export const HERO_CARD_DEFAULT_TILT = {
  rotateX: 10,
  rotateY: 15,
} as const;

export const HERO_CARD_MINI_TILT = {
  rotateX: 8,
  rotateY: 16,
} as const;

export const SPATIAL_TAB_CONTAINER_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.985 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.24,
      ease: [0.16, 1, 0.3, 1],
      when: 'beforeChildren',
      staggerChildren: 0.055,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.985,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

export const SPATIAL_STAGGER_ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
  },
};

export const HOME_SPATIAL_STAGE_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.22,
      when: 'beforeChildren',
      staggerChildren: 0.085,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.985,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

export const HOME_SLIDE_LEFT_VARIANTS: Variants = {
  hidden: { opacity: 0, x: -48, scale: 0.94 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.38, ease: [0.16, 1, 0.3, 1] },
  },
};

export const HOME_SLIDE_RIGHT_VARIANTS: Variants = {
  hidden: { opacity: 0, x: 56, scale: 0.95 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] },
  },
};

export const HOME_CENTERPIECE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.44, ease: [0.16, 1, 0.3, 1] },
  },
};

export const HOME_RISE_OBELISK_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 46, scale: 0.92 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.44, ease: [0.16, 1, 0.3, 1] },
  },
};

export const HOME_ORBIT_EMERGE_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.86 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.34, ease: [0.16, 1, 0.3, 1] },
  },
};

export const HOME_DISCS_SLIDE_VARIANTS: Variants = {
  hidden: { opacity: 0, x: 36, y: 24, scale: 0.9 },
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: { duration: 0.36, ease: [0.16, 1, 0.3, 1] },
  },
};

