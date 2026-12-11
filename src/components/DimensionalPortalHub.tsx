import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { Skull, Swords } from 'lucide-react';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import {
  assignPortalEmberZone,
  computePortalCardTilt,
  computePortalStageTilt,
} from '../utils/portalTilt';
import {
  getAdaptiveParticleCount,
  isDocumentVisible,
  SPATIAL_STAGGER_ITEM_VARIANTS,
  SPATIAL_TAB_CONTAINER_VARIANTS,
} from '../utils/spatialHud';

export interface DimensionalPortalHubProps {
  activeDeckCount: number;
  equippedStigmasCount: number;
  maxEquippedStigmas: number;
  pvmVictories: number;
  findMatchLabel?: string;
  pvmHuntLabel?: string;
  onSelectPvP: () => void;
  onSelectPvM: () => void;
}

interface PortalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  kind: 'dust' | 'ember';
  phase: number;
  driftSpeed: number;
  amberTint: boolean;
}

const DESKTOP_PORTAL_PARTICLE_COUNT = 48;

const PortalVoidCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const syncDimensions = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(300, Math.round(rect.height));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      return { w, h };
    };

    let { w: width, h: height } = syncDimensions();

    const spawnParticle = (index: number, randomY: boolean): PortalParticle => {
      const kind: PortalParticle['kind'] = index % 2 === 0 ? 'dust' : 'ember';
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + Math.random() * 28,
        vx: (Math.random() - 0.5) * (kind === 'dust' ? 0.18 : 0.35),
        vy: kind === 'dust' ? -(0.12 + Math.random() * 0.25) : -(0.45 + Math.random() * 0.85),
        radius: kind === 'dust' ? 0.8 + Math.random() * 1.4 : 1.1 + Math.random() * 2.2,
        alpha: kind === 'dust' ? 0.22 + Math.random() * 0.38 : 0.4 + Math.random() * 0.55,
        kind,
        phase: Math.random() * Math.PI * 2,
        driftSpeed: 0.012 + Math.random() * 0.02,
        amberTint: Math.random() > 0.62,
      };
    };

    let targetCount = getAdaptiveParticleCount(
      window.innerWidth,
      DESKTOP_PORTAL_PARTICLE_COUNT,
      30
    );
    const particles: PortalParticle[] = Array.from({ length: targetCount }, (_, idx) =>
      spawnParticle(idx, true)
    );

    const syncParticleBudget = () => {
      targetCount = getAdaptiveParticleCount(
        window.innerWidth,
        DESKTOP_PORTAL_PARTICLE_COUNT,
        30
      );
      while (particles.length > targetCount) particles.pop();
      while (particles.length < targetCount) {
        particles.push(spawnParticle(particles.length, true));
      }
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (animate) {
          p.phase += p.driftSpeed;
          p.x += p.vx + Math.sin(p.phase) * (p.kind === 'dust' ? 0.16 : 0.32);
          p.y += p.vy;

          if (p.y < -18 || p.x < -18 || p.x > width + 18) {
            particles[i] = spawnParticle(i, false);
            continue;
          }
        }

        const pulse = animate ? 0.72 + 0.28 * Math.sin(p.phase * 1.8) : 0.85;
        const finalAlpha = p.alpha * pulse;

        let coreColor: string;
        let haloColor: string;

        if (p.kind === 'dust') {
          coreColor = `rgba(199, 210, 254, ${finalAlpha})`;
          haloColor = `rgba(99, 102, 241, ${finalAlpha * 0.28})`;
        } else {
          const zone = assignPortalEmberZone(p.x, width);
          if (zone === 'cyan') {
            coreColor = p.amberTint
              ? `rgba(165, 243, 252, ${finalAlpha})`
              : `rgba(34, 211, 238, ${finalAlpha})`;
            haloColor = `rgba(6, 182, 212, ${finalAlpha * 0.3})`;
          } else {
            coreColor = p.amberTint
              ? `rgba(251, 191, 36, ${finalAlpha})`
              : `rgba(244, 63, 94, ${finalAlpha})`;
            haloColor = p.amberTint
              ? `rgba(245, 158, 11, ${finalAlpha * 0.28})`
              : `rgba(225, 29, 72, ${finalAlpha * 0.3})`;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (p.kind === 'ember' ? 3.2 : 2.2), 0, Math.PI * 2);
        ctx.fillStyle = haloColor;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = coreColor;
        ctx.fill();
      }
    };

    drawFrame(false);
    if (prefersReducedMotion) return;

    let rafId = 0;
    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = () => {
      if (!isDocumentVisible(document)) {
        rafId = 0;
        return;
      }
      drawFrame(true);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (rafId === 0 && isDocumentVisible(document)) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const handleVisibilityChange = () => {
      if (isDocumentVisible(document)) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    startLoop();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const next = syncDimensions();
            width = next.w;
            height = next.h;
            syncParticleBudget();
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="portal-particles-canvas"
        className="gpu-accelerated w-full h-full block"
      />
    </div>
  );
};

const PortalCornerFiligree: React.FC<{
  variant: 'cyan' | 'crimson';
  position: 'tl' | 'tr' | 'bl' | 'br';
}> = ({ variant, position }) => {
  const strokeMain = variant === 'cyan' ? '#67e8f9' : '#fda4af';
  const strokeAccent = variant === 'cyan' ? '#22d3ee' : '#f43f5e';
  const rotateClass =
    position === 'tl'
      ? 'top-3 left-3'
      : position === 'tr'
        ? 'top-3 right-3 rotate-90'
        : position === 'bl'
          ? 'bottom-3 left-3 -rotate-90'
          : 'bottom-3 right-3 rotate-180';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute ${rotateClass} z-20 w-7 h-7 sm:w-8 sm:h-8 opacity-85`}
    >
      <path
        d="M32 3H10L3 10V32"
        stroke={strokeMain}
        strokeWidth="1.8"
        strokeLinecap="square"
      />
      <path
        d="M24 8H13L8 13V24"
        stroke={strokeAccent}
        strokeOpacity="0.65"
        strokeWidth="1.1"
      />
      <rect x="6.5" y="6.5" width="3.5" height="3.5" transform="rotate(45 8.25 8.25)" fill={strokeMain} />
    </svg>
  );
};

const PortalRiftVortex: React.FC<{ variant: 'pvp' | 'pvm' }> = ({ variant }) => {
  const primary = variant === 'pvp' ? '#22d3ee' : '#f43f5e';
  const secondary = variant === 'pvp' ? '#60a5fa' : '#c084fc';
  const ringGlow =
    variant === 'pvp'
      ? 'radial-gradient(circle, rgba(34,211,238,0.42) 0%, rgba(37,99,235,0.2) 45%, transparent 74%)'
      : 'radial-gradient(circle, rgba(244,63,94,0.42) 0%, rgba(168,85,247,0.2) 45%, transparent 74%)';

  return (
    <div
      aria-hidden="true"
      style={{ transform: 'translateZ(14px)' }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      {/* Pulsing Energy Aura */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.9, 0.4] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        style={{ background: ringGlow }}
        className="w-60 h-60 sm:w-80 sm:h-80 rounded-full"
      />

      {/* Outer Slowly Rotating Arcane Tech Ring */}
      <motion.svg
        viewBox="0 0 280 280"
        animate={{ rotate: 360 }}
        transition={{ duration: variant === 'pvp' ? 24 : 26, repeat: Infinity, ease: 'linear' }}
        className="absolute w-64 h-64 sm:w-80 sm:h-80 opacity-65"
      >
        <circle
          cx="140"
          cy="140"
          r="124"
          fill="none"
          stroke={primary}
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeDasharray="16 8 4 8"
        />
        <circle
          cx="140"
          cy="140"
          r="102"
          fill="none"
          stroke={secondary}
          strokeOpacity="0.35"
          strokeWidth="1"
          strokeDasharray="6 6"
        />
        <polygon
          points="140,18 245,200 35,200"
          fill="none"
          stroke={primary}
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        <polygon
          points="140,262 245,80 35,80"
          fill="none"
          stroke={secondary}
          strokeOpacity="0.2"
          strokeWidth="1"
        />
      </motion.svg>

      {/* Inner Counter-Rotating Rift Ring */}
      <motion.svg
        viewBox="0 0 200 200"
        animate={{ rotate: -360 }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
        className="absolute w-44 h-44 sm:w-56 sm:h-56 opacity-70"
      >
        <circle
          cx="100"
          cy="100"
          r="76"
          fill="none"
          stroke={primary}
          strokeOpacity="0.5"
          strokeWidth="1.5"
          strokeDasharray="24 14"
        />
        <rect
          x="52"
          y="52"
          width="96"
          height="96"
          transform="rotate(45 100 100)"
          fill="none"
          stroke={secondary}
          strokeOpacity="0.28"
          strokeWidth="1"
        />
      </motion.svg>
    </div>
  );
};

interface PortalCardProps {
  variant: 'pvp' | 'pvm';
  kicker: string;
  title: string;
  tagline: string;
  ctaLabel: string;
  testId: string;
  isSurging: boolean;
  disabled: boolean;
  onHoverPortal?: (hovered: boolean) => void;
  onActivate: () => void;
}

const DimensionalPortalCard: React.FC<PortalCardProps> = ({
  variant,
  kicker,
  title,
  tagline,
  ctaLabel,
  testId,
  isSurging,
  disabled,
  onHoverPortal,
  onActivate,
}) => {
  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 240, damping: 20 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 240, damping: 20 });

  const isPvP = variant === 'pvp';

  const handlePointerEnter = () => {
    onHoverPortal?.(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onHoverPortal?.(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const tilt = computePortalCardTilt(e.clientX, e.clientY, rect, 10);
    rotateXRaw.set(tilt.rotateX);
    rotateYRaw.set(tilt.rotateY);
  };

  const handlePointerLeave = () => {
    onHoverPortal?.(false);
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  const frameGradient = isPvP
    ? 'bg-gradient-to-br from-blue-950/90 via-cyan-950/80 to-slate-950/95'
    : 'bg-gradient-to-br from-red-950/90 via-purple-950/80 to-slate-950/95';

  const frameBorder = isPvP
    ? 'border-2 border-cyan-400/55 hover:border-cyan-300/90'
    : 'border-2 border-rose-500/55 hover:border-rose-400/90';

  const boxShadowStyle = isPvP
    ? 'inset 0 0 60px rgba(34, 211, 238, 0.26), 0 25px 60px rgba(0, 0, 0, 0.95)'
    : 'inset 0 0 60px rgba(239, 68, 68, 0.26), 0 25px 60px rgba(0, 0, 0, 0.95)';

  return (
    <div style={{ perspective: 1000 }} className="relative flex flex-col">
      <motion.button
        type="button"
        disabled={disabled}
        data-testid={testId}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onBlur={handlePointerLeave}
        onClick={onActivate}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          boxShadow: boxShadowStyle,
        }}
        whileTap={{ scale: 0.96 }}
        className={`gpu-accelerated group relative flex-1 w-full rounded-3xl ${frameGradient} ${frameBorder} p-3.5 sm:p-7 flex flex-col items-center justify-between text-center overflow-hidden cursor-pointer transition-colors min-h-[215px] sm:min-h-[245px] md:min-h-[380px] disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300`}
      >
        {/* Top Specular Rift Rim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-6 top-0 h-[2px] ${
            isPvP
              ? 'bg-gradient-to-r from-transparent via-cyan-200/80 to-transparent'
              : 'bg-gradient-to-r from-transparent via-rose-200/80 to-transparent'
          }`}
        />

        {/* Metallic/Neon SVG Corner Filigree Brackets */}
        <PortalCornerFiligree variant={isPvP ? 'cyan' : 'crimson'} position="tl" />
        <PortalCornerFiligree variant={isPvP ? 'cyan' : 'crimson'} position="tr" />
        <PortalCornerFiligree variant={isPvP ? 'cyan' : 'crimson'} position="bl" />
        <PortalCornerFiligree variant={isPvP ? 'cyan' : 'crimson'} position="br" />

        {/* Multi-Ring SVG Rift Vortex */}
        <PortalRiftVortex variant={variant} />

        {/* Rift Activation Energy Surge Overlay */}
        {isSurging && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.95, scale: 0.35 }}
            animate={{ opacity: 0, scale: 2.3 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            style={{
              background: isPvP
                ? 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(34,211,238,0.75) 45%, transparent 72%)'
                : 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(244,63,94,0.75) 45%, transparent 72%)',
            }}
            className="pointer-events-none absolute inset-0 z-40 rounded-3xl"
          />
        )}

        {/* Floating 3D Beveled Diamond/Shield Medallion */}
        <div
          style={{ transform: 'translateZ(56px)' }}
          className="relative z-20 pt-0.5 sm:pt-3"
        >
          <motion.div
            animate={{ y: [-5, 5, -5] }}
            transition={{ duration: isPvP ? 3.2 : 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="relative w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 flex items-center justify-center"
          >
            {/* Outer Beveled Diamond Medallion Plate */}
            <div
              style={{
                boxShadow: isPvP
                  ? 'inset 0 2px 10px rgba(165,243,252,0.8), inset 0 -4px 10px rgba(8,51,68,0.9), 0 12px 32px rgba(6,182,212,0.7)'
                  : 'inset 0 2px 10px rgba(253,164,175,0.8), inset 0 -4px 10px rgba(76,5,25,0.9), 0 12px 32px rgba(225,29,72,0.7)',
              }}
              className={`w-10 h-10 sm:w-14 sm:h-14 md:w-[68px] md:h-[68px] rotate-45 rounded-xl sm:rounded-2xl border-2 flex items-center justify-center ${
                isPvP
                  ? 'bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-950 border-cyan-100/80'
                  : 'bg-gradient-to-br from-rose-500 via-red-700 to-purple-950 border-rose-100/80'
              }`}
            >
              <div className="-rotate-45 flex items-center justify-center">
                {isPvP ? (
                  <Swords
                    className="w-5 h-5 sm:w-7 sm:h-7 md:w-9 md:h-9 text-white drop-shadow-[0_2px_10px_rgba(165,243,252,0.95)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Skull
                    className="w-5 h-5 sm:w-7 sm:h-7 md:w-9 md:h-9 text-white drop-shadow-[0_2px_10px_rgba(253,164,175,0.95)]"
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Center Floating Cinematic Title & Poster Subtitle */}
        <div
          style={{ transform: 'translateZ(42px)' }}
          className="relative z-20 space-y-1.5 sm:space-y-2.5 my-1.5 sm:my-3 px-1"
        >
          <span
            className={`block font-mono text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] sm:tracking-[0.24em] whitespace-nowrap ${
              isPvP ? 'text-cyan-300' : 'text-rose-300'
            }`}
          >
            {kicker}
          </span>

          <h2
            style={{
              textShadow: isPvP
                ? '0 0 30px rgba(0,255,255,0.9), 0 4px 18px rgba(0,0,0,0.95)'
                : '0 0 30px rgba(239,68,68,0.9), 0 4px 18px rgba(0,0,0,0.95)',
            }}
            className="font-crest text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black italic uppercase tracking-wider text-white leading-none whitespace-nowrap"
          >
            {title}
          </h2>

          <p
            className={`text-[11px] sm:text-xs tracking-[0.18em] sm:tracking-[0.25em] uppercase font-bold max-w-[330px] mx-auto leading-snug md:min-h-[36px] flex items-center justify-center ${
              isPvP ? 'text-cyan-100/90' : 'text-rose-100/90'
            }`}
          >
            {tagline}
          </p>
        </div>

        {/* Tactile Beveled Gemstone CTA with Light Sheen Sweep */}
        <div
          style={{ transform: 'translateZ(48px)' }}
          className="relative z-20 w-full max-w-[320px]"
        >
          <div
            style={{
              boxShadow: isPvP
                ? 'inset 0 2px 12px rgba(165, 243, 252, 0.8), inset 0 -4px 10px rgba(15, 23, 42, 0.9), 0 12px 30px rgba(6, 182, 212, 0.55)'
                : 'inset 0 2px 12px rgba(253, 164, 175, 0.8), inset 0 -4px 10px rgba(45, 5, 15, 0.9), 0 12px 30px rgba(225, 29, 72, 0.55)',
            }}
            className={`relative w-full py-2.5 sm:py-3.5 px-5 rounded-xl border border-b-4 font-crest text-xs sm:text-sm font-black uppercase tracking-[0.22em] text-white overflow-hidden transition-all ${
              isPvP
                ? 'bg-gradient-to-b from-cyan-500 via-blue-700 to-indigo-950 border-cyan-200/75 border-b-cyan-950 group-hover:brightness-110'
                : 'bg-gradient-to-b from-rose-500 via-red-700 to-rose-950 border-rose-200/75 border-b-rose-950 group-hover:brightness-110'
            }`}
          >
            {/* Top Specular Gem Highlight */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent"
            />
            {/* Animated Hover Sheen Sweep */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-full w-2/3 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-22deg] group-hover:translate-x-[320%] transition-transform duration-700 ease-out"
            />
            <span className="relative z-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              {ctaLabel}
            </span>
          </div>
        </div>
      </motion.button>
    </div>
  );
};

export const DimensionalPortalHub: React.FC<DimensionalPortalHubProps> = ({
  activeDeckCount,
  equippedStigmasCount,
  maxEquippedStigmas,
  pvmVictories,
  findMatchLabel,
  pvmHuntLabel,
  onSelectPvP,
  onSelectPvM,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [surgingPortal, setSurgingPortal] = useState<'pvp' | 'pvm' | null>(null);
  const [hoveredPortal, setHoveredPortal] = useState<'pvp' | 'pvm' | null>(null);
  const activationTimerRef = useRef<number | null>(null);

  const stageTilt = prefersReducedMotion
    ? { rotateX: 0, rotateY: 0 }
    : computePortalStageTilt(hoveredPortal, 2.5);

  useEffect(() => {
    return () => {
      if (activationTimerRef.current !== null) {
        window.clearTimeout(activationTimerRef.current);
      }
    };
  }, []);

  const triggerPortalActivation = (target: 'pvp' | 'pvm') => {
    if (surgingPortal) return;
    triggerHapticImpact('medium');
    playSoundEffect('whoosh');
    setSurgingPortal(target);

    activationTimerRef.current = window.setTimeout(() => {
      setSurgingPortal(null);
      if (target === 'pvp') {
        onSelectPvP();
      } else {
        onSelectPvM();
      }
    }, 210);
  };

  return (
    <motion.section
      key="tab-battle"
      aria-label="Battle Layer Hub"
      variants={SPATIAL_TAB_CONTAINER_VARIANTS}
      initial="hidden"
      animate="visible"
      exit="exit"
      style={{ perspective: 1200 }}
      className="gpu-accelerated relative flex-1 min-h-0 rounded-2xl bg-[#030208] border border-white/15 border-t-white/25 shadow-[0_24px_60px_rgba(0,0,0,0.95)] overflow-y-auto no-scrollbar p-3 sm:p-5 flex flex-col justify-between gap-2 sm:gap-4"
    >
      {/* Deep Cosmic Void Radial Nebula Glows (Cyan Left, Indigo Center, Crimson Right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 52%, rgba(6, 182, 212, 0.28), transparent 54%), radial-gradient(circle at 50% 45%, rgba(79, 70, 229, 0.24), transparent 52%), radial-gradient(circle at 82% 52%, rgba(225, 29, 72, 0.28), transparent 54%)',
        }}
      />

      {/* HTML5 Canvas Nebula Dust + Split Cyan/Crimson Rising Embers Engine */}
      <PortalVoidCanvas />

      {/* Sanctum Header */}
      <motion.header
        variants={SPATIAL_STAGGER_ITEM_VARIANTS}
        className="relative z-10 text-center space-y-0.5 sm:space-y-1 shrink-0 pt-0.5"
      >
        <p className="font-mono text-[9px] sm:text-[10px] font-black uppercase tracking-[0.24em] sm:tracking-[0.28em] text-cyan-300/90">
          Star Stream Combat Sanctum
        </p>
        <h1 className="font-crest text-lg sm:text-3xl md:text-4xl font-black uppercase tracking-[0.06em] sm:tracking-[0.08em] text-white [text-wrap:balance] drop-shadow-[0_2px_16px_rgba(99,102,241,0.5)]">
          Choose Your Dimensional Portal
        </h1>
        <p className="font-mono text-[10px] sm:text-[11px] text-white/65 tabular-nums">
          <span>{activeDeckCount} Skill Cards</span>
          <span aria-hidden="true"> · </span>
          <span>
            {equippedStigmasCount}/{maxEquippedStigmas} Constellation Stigmas
          </span>
        </p>
      </motion.header>

      {/* Full-Width Side-by-Side 3D Perspective Portals + Subtle Screen Tilt Toward Hovered Portal */}
      <motion.div
        variants={SPATIAL_STAGGER_ITEM_VARIANTS}
        animate={{
          rotateX: stageTilt.rotateX,
          rotateY: stageTilt.rotateY,
        }}
        transition={{ type: 'spring', stiffness: 180, damping: 24 }}
        style={{ transformStyle: 'preserve-3d' }}
        data-testid="portal-stage-tilt"
        className="gpu-accelerated relative z-10 flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-7 items-stretch"
      >
        <DimensionalPortalCard
          variant="pvp"
          kicker="PVP Arena · Ranked Contender Duel"
          title={findMatchLabel || 'FIND MATCH'}
          tagline="Duel Incarnations. High Risk, High Reward."
          ctaLabel="ENTER PVP RIFT"
          testId="battle-portal-pvp"
          isSurging={surgingPortal === 'pvp'}
          disabled={surgingPortal !== null}
          onHoverPortal={(hovering) => setHoveredPortal(hovering ? 'pvp' : null)}
          onActivate={() => triggerPortalActivation('pvp')}
        />

        {/* Vertical Energy Laser Beam & Diamond Core Divider (Desktop/Tablet) */}
        <div
          aria-hidden="true"
          className="hidden md:flex pointer-events-none absolute top-4 bottom-4 left-1/2 -translate-x-1/2 z-30 flex-col items-center justify-center"
        >
          <div className="w-4 h-full bg-gradient-to-b from-cyan-400/20 via-indigo-400/45 to-rose-500/20 opacity-80" />
          <div className="absolute inset-y-0 w-[2px] bg-gradient-to-b from-cyan-300/20 via-white/90 to-rose-400/20 shadow-[0_0_16px_rgba(129,140,248,0.95)]" />
          <motion.div
            animate={{ scale: [1, 1.16, 1], rotate: [45, 45, 45] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="gpu-accelerated absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-gradient-to-br from-cyan-300 via-indigo-200 to-rose-400 border-2 border-white shadow-[0_0_24px_rgba(129,140,248,1)] flex items-center justify-center"
          >
            <span className="w-2 h-2 bg-white rounded-xs" />
          </motion.div>
        </div>

        {/* Horizontal Rift Laser Divider (Mobile Stack) */}
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none relative flex items-center justify-center h-3 my-0.5"
        >
          <div className="w-full h-[2px] bg-gradient-to-r from-cyan-400/25 via-indigo-200/85 to-rose-400/25 shadow-[0_0_12px_rgba(129,140,248,0.85)]" />
          <div className="absolute w-3.5 h-3.5 rotate-45 bg-gradient-to-br from-cyan-300 via-white to-rose-400 border border-white shadow-[0_0_14px_rgba(129,140,248,1)]" />
        </div>

        <DimensionalPortalCard
          variant="pvm"
          kicker={`Bad Omen Expeditions · ${pvmVictories} Slain`}
          title={pvmHuntLabel || 'PVM HUNT'}
          tagline="Hunt Monsters. Safe, But Slow."
          ctaLabel="ENTER PVM RIFT"
          testId="battle-portal-pvm"
          isSurging={surgingPortal === 'pvm'}
          disabled={surgingPortal !== null}
          onHoverPortal={(hovering) => setHoveredPortal(hovering ? 'pvm' : null)}
          onActivate={() => triggerPortalActivation('pvm')}
        />
      </motion.div>
    </motion.section>
  );
};
