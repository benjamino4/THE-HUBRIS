import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { RotateCw } from 'lucide-react';
import { SkillCardData } from '../types';
import { getRarityFXProfile } from '../utils/packEffects';
import { getTcgSkillMetadata } from '../utils/skillCardVisuals';
import { SkillCard } from './SkillCard';



export interface SkillCard3DProps {
  skill: SkillCardData;
  /** Whether the card starts flipped face-down (false) or face-up (true). */
  isRevealed?: boolean;
  /** Called when the user flips a face-down card to reveal it, passing viewport center coordinates. */
  onRevealCard?: (rect?: DOMRect) => void;
  /** Optional inspect trigger when tapping a revealed card (when not dragging). */
  onInspect?: () => void;
  /** Show compact Flip / Face helper controls below the card. */
  showControls?: boolean;
  /** Optional className for sizing/layout. */
  className?: string;
}

export const StarStreamCardBack: React.FC<{
  rarity?: SkillCardData['rarity'];
  isCursed?: boolean;
  collectorNumber?: string;
}> = ({ rarity = 'Rare', isCursed = false, collectorNumber = 'SS-00' }) => {
  const fx = getRarityFXProfile(rarity);
  const borderAccent = isCursed ? '#fb7185' : fx.primaryColor;

  return (
    <div
      style={{
        backgroundColor: '#090910',
        backgroundImage: isCursed
          ? 'radial-gradient(circle at 50% 45%, rgba(190, 18, 60, 0.42) 0%, rgba(28, 7, 36, 0.85) 55%, #07040e 100%)'
          : 'radial-gradient(circle at 50% 45%, rgba(88, 28, 135, 0.45) 0%, rgba(15, 23, 42, 0.88) 58%, #07040e 100%)',
        boxShadow: `inset 0 0 18px rgba(0,0,0,0.85), 0 0 18px ${
          isCursed ? 'rgba(244,63,94,0.55)' : fx.glowRgba
        }`,
      }}
      className="relative w-full h-full rounded-[11px] overflow-hidden border border-amber-200/45 select-none"
    >
      {/* Obsidian Tint & Metallic Outer Trim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/55"
      />
      <div
        aria-hidden="true"
        style={{
          borderColor: `${borderAccent}90`,
        }}
        className="absolute inset-[4px] rounded-[8px] border pointer-events-none"
      />

      {/* Embossed Star Stream Constellation & Dokkaebi Crest SVG */}
      <svg
        viewBox="0 0 128 176"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id="foilTrimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="50%" stopColor={borderAccent} stopOpacity="0.9" />
            <stop offset="100%" stopColor="#f8fafc" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Ornate Runic Corner Brackets */}
        <path d="M10 22 L10 10 L22 10" stroke="url(#foilTrimGrad)" strokeWidth="1.5" fill="none" />
        <path d="M118 22 L118 10 L106 10" stroke="url(#foilTrimGrad)" strokeWidth="1.5" fill="none" />
        <path d="M10 154 L10 166 L22 166" stroke="url(#foilTrimGrad)" strokeWidth="1.5" fill="none" />
        <path d="M118 154 L118 166 L106 166" stroke="url(#foilTrimGrad)" strokeWidth="1.5" fill="none" />

        {/* Central Constellation Orbit Rings */}
        <circle
          cx="64"
          cy="88"
          r="34"
          stroke="url(#foilTrimGrad)"
          strokeWidth="1.2"
          fill="rgba(5, 6, 12, 0.56)"
        />
        <circle
          cx="64"
          cy="88"
          r="26"
          stroke={borderAccent}
          strokeWidth="0.8"
          strokeDasharray="3 3"
          fill="none"
          opacity="0.8"
        />
        {/* Four-Pointed Star Stream Emblem */}
        <path
          d="M64 60 L69 83 L92 88 L69 93 L64 116 L59 93 L36 88 L59 83 Z"
          fill="url(#foilTrimGrad)"
          opacity="0.92"
        />
        <circle cx="64" cy="88" r="5" fill="#090910" stroke="#fef08a" strokeWidth="1.2" />
      </svg>

      {/* Top & Bottom Embossed Labels */}
      <div className="relative z-10 h-full flex flex-col justify-between items-center py-2.5 px-2 pointer-events-none">
        <span className="font-mono text-[6px] font-bold uppercase tracking-[0.26em] text-amber-200/90 drop-shadow">
          STAR STREAM
        </span>
        <div className="text-center">
          <span className="block font-mono text-[5.5px] font-bold uppercase tracking-[0.22em] text-white/80">
            DOKKAEBI SEAL
          </span>
          <span
            style={{ color: borderAccent }}
            className="block font-mono text-[5px] font-bold tracking-widest mt-0.5"
          >
            {collectorNumber}
          </span>
        </div>
      </div>
    </div>
  );
};

export const SkillCard3D: React.FC<SkillCard3DProps> = ({
  skill,
  isRevealed = true,
  onRevealCard,
  onInspect,
  showControls = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const meta = getTcgSkillMetadata(skill);
  const fx = getRarityFXProfile(skill.rarity);

  // Rotation motion values with heavy spring inertia physics
  const rawRotateY = useMotionValue(isRevealed ? 0 : 180);
  const rawRotateX = useMotionValue(0);
  const rotateY = useSpring(rawRotateY, { stiffness: 150, damping: 22, mass: 1.0 });
  const rotateX = useSpring(rawRotateX, { stiffness: 150, damping: 22, mass: 0.95 });

  const [showingBack, setShowingBack] = useState(!isRevealed);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startRotY: isRevealed ? 0 : 180,
    startRotX: 0,
    movedDistance: 0,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
  });

  const prevRevealedRef = useRef(isRevealed);

  // Sync external reveal transitions (e.g., Reveal All or auto flip)
  useEffect(() => {
    if (prevRevealedRef.current === isRevealed) return;
    prevRevealedRef.current = isRevealed;
    const currentY = rawRotateY.get();
    const nearestFront = Math.round(currentY / 360) * 360;
    const nearestBack = nearestFront + 180;
    const targetY = isRevealed ? nearestFront : nearestBack;
    rawRotateY.set(targetY);
    rawRotateX.set(0);
    setShowingBack((prev) => (prev === !isRevealed ? prev : !isRevealed));
  }, [isRevealed, rawRotateY, rawRotateX]);

  // Dynamic Specular Sheen Driven Live by 3D Card Angles
  const glareBackgroundPosition = useTransform(
    [rotateY, rotateX],
    ([ry, rx]: number[]) => {
      const gx = 50 + Math.sin((ry * Math.PI) / 180) * 55;
      const gy = 50 - Math.sin((rx * Math.PI) / 180) * 55;
      return `${gx}% ${gy}%`;
    }
  );

  const syncBackState = (ry: number) => {
    const wrapped = ((ry % 360) + 360) % 360;
    setShowingBack(wrapped > 90 && wrapped < 270);
  };

  const triggerRevealIfHidden = (targetNextRotY: number) => {
    const wrapped = ((targetNextRotY % 360) + 360) % 360;
    const facingFront = wrapped <= 90 || wrapped >= 270;
    if (!isRevealed && facingFront) {
      const rect = containerRef.current?.getBoundingClientRect();
      onRevealCard?.(rect);
    }
  };

  const handleFlipToggle = () => {
    if (!isRevealed) {
      const rect = containerRef.current?.getBoundingClientRect();
      rawRotateY.set(0);
      rawRotateX.set(0);
      setShowingBack(false);
      onRevealCard?.(rect);
      return;
    }
    const nextY = rawRotateY.get() + 180;
    rawRotateY.set(nextY);
    syncBackState(nextY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startRotY: rawRotateY.get(),
      startRotX: rawRotateX.get(),
      movedDistance: 0,
      lastX: e.clientX,
      lastY: e.clientY,
      vx: 0,
      vy: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    const stepX = e.clientX - dragStateRef.current.lastX;
    const stepY = e.clientY - dragStateRef.current.lastY;

    dragStateRef.current.vx = stepX;
    dragStateRef.current.vy = stepY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    dragStateRef.current.movedDistance = Math.hypot(dx, dy);

    const nextY = dragStateRef.current.startRotY + dx * 0.9;
    const nextX = Math.max(-42, Math.min(42, dragStateRef.current.startRotX - dy * 0.55));
    rawRotateY.set(nextY);
    rawRotateX.set(nextX);
    syncBackState(nextY);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current.active = false;
    setIsDragging(false);

    const moved = dragStateRef.current.movedDistance;
    if (moved < 8) {
      // Tap interaction: if face-down, flip to reveal; otherwise inspect or flip
      if (!isRevealed) {
        handleFlipToggle();
      } else if (onInspect) {
        onInspect();
      } else {
        handleFlipToggle();
      }
      return;
    }

    // Apply subtle inertia glide when releasing a spin
    const inertiaY = rawRotateY.get() + dragStateRef.current.vx * 2.8;
    // Snap pitch gently toward neutral while preserving Y spin angle
    rawRotateY.set(inertiaY);
    rawRotateX.set(0);
    syncBackState(inertiaY);
    triggerRevealIfHidden(inertiaY);
  };

  const bodyShadow = useMotionTemplate`0 22px 42px rgba(0, 0, 0, 0.88), 0 0 26px ${
    skill.isCursed ? 'rgba(244,63,94,0.5)' : fx.glowRgba
  }`;

  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        role="group"
        aria-label={`3D Collectible Card ${skill.name}, drag to rotate front and back`}
        style={{ perspective: '1100px' }}
        className={`relative w-32 h-44 touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <motion.div
          style={{
            rotateY,
            rotateX,
            transformStyle: 'preserve-3d',
            boxShadow: bodyShadow,
          }}
          whileHover={isDragging ? undefined : { scale: 1.03 }}
          className="relative w-full h-full rounded-[11px]"
        >
          {/* Inner Metallic Card Stock Core Thickness Slice */}
          <div
            aria-hidden="true"
            style={{ transform: 'translateZ(0px)' }}
            className="absolute inset-0 rounded-[11px] bg-gradient-to-br from-zinc-300 via-zinc-500 to-zinc-800 pointer-events-none"
          />

          {/* FRONT FACE (+2px Z) */}
          <div
            data-testid={`card-3d-front-${skill.id}`}
            style={{
              transform: 'translateZ(2px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="absolute inset-0 rounded-[11px]"
          >
            <div className="pointer-events-none w-full h-full">
              <SkillCard
                skill={skill}
                interactiveMode="showcase"
                showReflection={false}
              />
            </div>

            {/* Dynamic Foil Sheen on Front */}
            <motion.div
              aria-hidden="true"
              style={{
                backgroundImage:
                  'linear-gradient(115deg, transparent 18%, rgba(255,255,255,0.42) 34%, rgba(56,189,248,0.22) 48%, transparent 64%)',
                backgroundSize: '230% 230%',
                backgroundPosition: glareBackgroundPosition,
                mixBlendMode: 'screen',
              }}
              className="pointer-events-none absolute inset-0 rounded-[11px]"
            />
          </div>

          {/* BACK FACE (Rotated 180deg, +2px Z along back normal) */}
          <div
            data-testid={`card-3d-back-${skill.id}`}
            style={{
              transform: 'rotateY(180deg) translateZ(2px)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="absolute inset-0 rounded-[11px]"
          >
            <StarStreamCardBack
              rarity={skill.rarity}
              isCursed={Boolean(skill.isCursed)}
              collectorNumber={meta.collectorNumber}
            />
            <motion.div
              aria-hidden="true"
              style={{
                backgroundImage:
                  'linear-gradient(120deg, transparent 20%, rgba(253,224,71,0.34) 36%, rgba(244,63,94,0.26) 50%, transparent 66%)',
                backgroundSize: '230% 230%',
                backgroundPosition: glareBackgroundPosition,
                mixBlendMode: 'screen',
              }}
              className="pointer-events-none absolute inset-0 rounded-[11px]"
            />
          </div>
        </motion.div>
      </div>

      {showControls && (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={handleFlipToggle}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[10px] font-mono font-bold uppercase tracking-wider text-white/90 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCw className="w-3 h-3 text-amber-300" aria-hidden="true" />
            {!isRevealed ? 'Tap to Reveal' : showingBack ? 'Flip Front' : 'Flip Back'}
          </button>
          <span className="font-mono text-[9px] uppercase tracking-wider text-white/45 whitespace-nowrap">
            {showingBack ? 'Back Seal' : 'Front Art'}
          </span>
        </div>
      )}
    </div>
  );
};
