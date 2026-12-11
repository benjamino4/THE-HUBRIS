import React, { useEffect, useState } from 'react';
import { motion, PanInfo } from 'motion/react';
import { RegularHolo, Rotator, StyleVariables } from '@aufe/card-animation-react';
import { Flame, Shield, Skull, Sparkles, Zap } from 'lucide-react';
import { SkillCardData, SkillType } from '../types';
import { clampSkillCardLevel, getCardLevelTierVisuals } from '../utils/cardForge';
import { computeDrawHoloPulse } from '../utils/cardDealAnimation';
import { getTcgSkillMetadata } from '../utils/skillCardVisuals';

interface TcgCardTheme {
  cardStockBg: string;
  artFallbackBg: string;
  artFrameBg: string;
  specStripBg: string;
  orbBg: string;
  stageTagBg: string;
  shadowTint: string;
  OrbIcon: typeof Flame;
}

const TCG_THEMES: Record<SkillType, TcgCardTheme> = {
  attack: {
    cardStockBg:
      'linear-gradient(165deg, #fee2e2 0%, #fca5a5 32%, #f87171 68%, #fecaca 100%)',
    artFallbackBg:
      'linear-gradient(145deg, #dc2626 0%, #991b1b 60%, #450a0a 100%)',
    artFrameBg:
      'linear-gradient(135deg, #fef08a 0%, #ca8a04 42%, #fde047 68%, #a16207 100%)',
    specStripBg:
      'linear-gradient(90deg, rgba(254,240,138,0.85) 0%, rgba(253,224,71,0.95) 50%, rgba(234,179,8,0.85) 100%)',
    orbBg:
      'radial-gradient(circle at 32% 28%, #fde047 0%, #ef4444 52%, #7f1d1d 100%)',
    stageTagBg: 'linear-gradient(180deg, #f4f4f5 0%, #a1a1aa 100%)',
    shadowTint: 'rgba(239, 68, 68, 0.42)',
    OrbIcon: Flame,
  },
  guard: {
    cardStockBg:
      'linear-gradient(165deg, #e0f2fe 0%, #93c5fd 35%, #60a5fa 70%, #bae6fd 100%)',
    artFallbackBg:
      'linear-gradient(145deg, #2563eb 0%, #1e3a8a 60%, #0f172a 100%)',
    artFrameBg:
      'linear-gradient(135deg, #e2e8f0 0%, #94a3b8 42%, #f8fafc 68%, #64748b 100%)',
    specStripBg:
      'linear-gradient(90deg, rgba(226,232,240,0.9) 0%, rgba(248,250,252,0.95) 50%, rgba(148,163,184,0.9) 100%)',
    orbBg:
      'radial-gradient(circle at 32% 28%, #bae6fd 0%, #2563eb 52%, #1e3a8a 100%)',
    stageTagBg: 'linear-gradient(180deg, #f4f4f5 0%, #a1a1aa 100%)',
    shadowTint: 'rgba(59, 130, 246, 0.42)',
    OrbIcon: Shield,
  },
  utility: {
    cardStockBg:
      'linear-gradient(165deg, #d1fae5 0%, #6ee7b7 35%, #34d399 70%, #a7f3d0 100%)',
    artFallbackBg:
      'linear-gradient(145deg, #059669 0%, #065f46 60%, #022c22 100%)',
    artFrameBg:
      'linear-gradient(135deg, #fef08a 0%, #ca8a04 42%, #fde047 68%, #a16207 100%)',
    specStripBg:
      'linear-gradient(90deg, rgba(254,240,138,0.85) 0%, rgba(253,224,71,0.95) 50%, rgba(234,179,8,0.85) 100%)',
    orbBg:
      'radial-gradient(circle at 32% 28%, #fef08a 0%, #10b981 52%, #064e3b 100%)',
    stageTagBg: 'linear-gradient(180deg, #f4f4f5 0%, #a1a1aa 100%)',
    shadowTint: 'rgba(16, 185, 129, 0.42)',
    OrbIcon: Zap,
  },
};

const COMMON_MATTE_THEME: Record<SkillType, { stock: string; frame: string; strip: string }> = {
  attack: {
    stock: 'linear-gradient(180deg, #f1e6e4 0%, #e4d4d1 100%)',
    frame: 'linear-gradient(180deg, #71717a 0%, #52525b 100%)',
    strip: '#d4d4d8',
  },
  guard: {
    stock: 'linear-gradient(180deg, #e5ebf1 0%, #d3dde8 100%)',
    frame: 'linear-gradient(180deg, #71717a 0%, #52525b 100%)',
    strip: '#cbd5e1',
  },
  utility: {
    stock: 'linear-gradient(180deg, #e4efe9 0%, #d1e3d9 100%)',
    frame: 'linear-gradient(180deg, #71717a 0%, #52525b 100%)',
    strip: '#d4e4da',
  },
};

const BatSilhouetteSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 64 36"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M32 14c2.5-3.2 4-5.2 4-7.5 0 2.5 1.8 4.4 3.4 4.8 4.2-4.8 11.4-6.8 20.6-3.8-4.8 3.6-6.2 7.2-5 11.8-4.5-1.2-8 .2-10.8 3.4-2.8-2-5.4-1.8-8.2.4L32 28l-4-4.9c-2.8-2.2-5.4-2.4-8.2-.4-2.8-3.2-6.3-4.6-10.8-3.4 1.2-4.6-.2-8.2-5-11.8 9.2-3 16.4-1 20.6 3.8 1.6-.4 3.4-2.3 3.4-4.8 0 2.3 1.5 4.3 4 7.5z" />
    <circle cx="29.5" cy="14.5" r="1.2" fill="#fb7185" />
    <circle cx="34.5" cy="14.5" r="1.2" fill="#fb7185" />
  </svg>
);

interface SkillCardProps {
  skill: SkillCardData;
  isPopped?: boolean;
  isDrawn?: boolean;
  interactiveMode?: 'arena' | 'showcase';
  disabled?: boolean;
  showReflection?: boolean;
  hideEffectText?: boolean;
  onCardClick?: () => void;
  onPop?: () => void;
  onUnpop?: () => void;
  onDragStartCard?: () => void;
  onDragMoveCard?: (point: { x: number; y: number }) => void;
  onDragEndCard?: (point: { x: number; y: number }) => void;
  fanAngle?: number;
  fanOffsetY?: number;
  zIndex?: number;
}

export const SkillCard: React.FC<SkillCardProps> = React.memo(({
  skill,
  isPopped = false,
  isDrawn = false,
  interactiveMode = 'arena',
  disabled = false,
  showReflection,
  hideEffectText = false,
  onCardClick,
  onPop,
  onUnpop,
  onDragStartCard,
  onDragMoveCard,
  onDragEndCard,
  fanAngle = 0,
  fanOffsetY = 0,
  zIndex = 10,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [isPointerHovering, setIsPointerHovering] = useState(false);
  const [drawHoloPulse, setDrawHoloPulse] = useState<{
    rotation: { x: number; y: number };
    styleVars: StyleVariables;
  } | null>(null);

  const isCursed = Boolean(skill.isCursed);
  const rarity = skill.rarity ?? 'Common';
  const isCommon = !isCursed && rarity === 'Common';
  const isRare = !isCursed && rarity === 'Rare';
  const isMythic = !isCursed && (rarity === 'Mythic' || rarity === 'God-Tier');
  const isGodTier = !isCursed && rarity === 'God-Tier';

  const artScale =
    typeof skill.artScale === 'number' && Number.isFinite(skill.artScale)
      ? Math.max(0.6, Math.min(2.2, skill.artScale))
      : 1;
  const artPosX =
    typeof skill.artPositionX === 'number' && Number.isFinite(skill.artPositionX)
      ? Math.max(0, Math.min(100, skill.artPositionX))
      : 50;
  const artPosY =
    typeof skill.artPositionY === 'number' && Number.isFinite(skill.artPositionY)
      ? Math.max(0, Math.min(100, skill.artPositionY))
      : 50;

  const displayedEffectText = hideEffectText ? 'Unknown Effect' : skill.effect;
  const theme = TCG_THEMES[skill.type];
  const commonMatte = COMMON_MATTE_THEME[skill.type];
  const OrbIcon = isCursed ? Skull : theme.OrbIcon;
  const meta = getTcgSkillMetadata(skill);
  const hasCost = typeof skill.cost === 'number';
  const isShowcase = interactiveMode === 'showcase';
  const canDrag = !isShowcase && !disabled;
  const renderReflection = showReflection ?? isShowcase;
  const cardLevel = clampSkillCardLevel(skill.level ?? 1);
  const tierVisuals = getCardLevelTierVisuals(cardLevel);
  const isLongName = skill.name.length > 14;

  useEffect(() => {
    setImgFailed(false);
  }, [meta.artworkUrl]);

  // Trigger a smooth Rotator 3D tilt + RegularHolo rainbow light sweep when a card is drawn
  useEffect(() => {
    if (!isDrawn) {
      setDrawHoloPulse(null);
      return;
    }

    let rafId = 0;
    const durationMs = 950;
    const startAt = performance.now();

    const step = (now: number) => {
      const elapsed = now - startAt;
      const progress = Math.min(1, elapsed / durationMs);
      setDrawHoloPulse(computeDrawHoloPulse(progress));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDrawHoloPulse(null);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      setDrawHoloPulse(null);
    };
  }, [isDrawn, skill.id]);

  const isHoloActive = Boolean(drawHoloPulse) || isPointerHovering || isPopped;

  const handleDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const viewportX = info.point.x - window.scrollX;
    const viewportY = info.point.y - window.scrollY;
    onDragMoveCard?.({ x: viewportX, y: viewportY });
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsPointerHovering(false);
    onDragEndCard?.({
      x: info.point.x - window.scrollX,
      y: info.point.y - window.scrollY,
    });
  };

  // ============================================================================
  // CURSED CARD: BORDERLESS DARK GOTHIC LAYOUT + SPLIT PENALTY PLAQUE
  // ============================================================================
  const renderCursedCardLayout = (withAnimatedEffects: boolean) => (
    <div
      data-card-tier="cursed"
      style={{
        background:
          'radial-gradient(circle at 50% 24%, #3b0724 0%, #16051c 48%, #050208 100%)',
      }}
      className="relative w-full h-full rounded-[12px] flex flex-col justify-between overflow-hidden shadow-[0_10px_24px_rgba(0,0,0,0.85)]"
    >
      {/* Subtle Gothic Corner Micro-Filigree */}
      <svg
        viewBox="0 0 120 168"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
      >
        <path d="M5 14 L5 5 L14 5" stroke="#fb7185" strokeWidth="1" fill="none" />
        <path d="M115 14 L115 5 L106 5" stroke="#fb7185" strokeWidth="1" fill="none" />
        <path d="M5 154 L5 163 L14 163" stroke="#c084fc" strokeWidth="1" fill="none" />
        <path d="M115 154 L115 163 L106 163" stroke="#c084fc" strokeWidth="1" fill="none" />
        <circle cx="60" cy="48" r="38" stroke="rgba(244,63,94,0.18)" strokeWidth="0.8" fill="none" strokeDasharray="3 4" />
      </svg>

      {/* Top Cursed Relic Ribbon */}
      <div className="relative z-10 px-1.5 pt-[4px] pb-[3px] bg-gradient-to-r from-rose-950/90 via-black/85 to-purple-950/90 flex items-center justify-between gap-1 pointer-events-none">
        <div className="flex items-center gap-[3px] min-w-0">
          <span className="shrink-0 px-[3px] py-[1px] rounded-[2px] bg-rose-600 text-[4.5px] font-black tracking-widest text-white leading-none">
            HEX·1X
          </span>
          <span
            className={`font-black tracking-tight text-rose-100 truncate leading-none ${
              isLongName ? 'text-[6.5px]' : 'text-[7.3px]'
            }`}
          >
            {skill.name}
          </span>
        </div>
        <div className="shrink-0 flex items-center gap-[2px]">
          {hasCost && (
            <span className="font-crest text-[9px] font-black text-rose-300 leading-none tabular-nums">
              {skill.cost}
            </span>
          )}
          <span className="w-3 h-3 rounded-full bg-gradient-to-br from-rose-500 to-black flex items-center justify-center shadow-[0_0_6px_rgba(244,63,94,0.7)]">
            <Skull className="w-[7px] h-[7px] text-rose-100" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Borderless Arched Cathedral Portrait Window */}
      <div className="relative z-10 mx-1.5 mt-[2px] rounded-t-[26px] rounded-b-[4px] overflow-hidden bg-black shadow-[0_4px_12px_rgba(225,29,72,0.35)] pointer-events-none">
        <div className="relative w-full aspect-[4/3] overflow-hidden bg-black">
          {meta.artworkUrl && !imgFailed ? (
            <img
              key={meta.artworkUrl}
              src={meta.artworkUrl}
              alt={skill.name}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setImgFailed(true)}
              style={{
                objectPosition: `${artPosX}% ${artPosY}%`,
                transform: `scale(${withAnimatedEffects ? artScale * 1.05 : artScale})`,
              }}
              className="w-full h-full object-cover select-none pointer-events-none transition-transform duration-500"
            />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(225,29,72,0.45)_0%,rgba(59,7,100,0.45)_52%,rgba(9,3,18,0.98)_100%)]">
              <div
                aria-hidden="true"
                className="w-14 h-14 rounded-full border border-rose-400/45 flex items-center justify-center shadow-[0_0_24px_rgba(244,63,94,0.45)]"
              >
                <Skull className="w-7 h-7 text-rose-200 drop-shadow-[0_0_8px_rgba(244,63,94,0.9)]" aria-hidden="true" />
              </div>
            </div>
          )}
          {/* Emitting Abyssal Bottom Fog Inside Art */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-purple-950/25"
          />
        </div>
      </div>

      {/* Split Buff vs Curse Penalty Plaque */}
      <div className="relative z-10 flex-1 mx-1.5 my-[3px] flex flex-col justify-between gap-[2px] pointer-events-none">
        <div className="rounded-[4px] bg-black/70 px-1.5 py-[2.5px]">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[5px] font-black uppercase tracking-widest text-amber-300">
              CURSED BUFF · LV.{cardLevel}
            </span>
            <span className="font-crest text-[9px] font-black text-amber-200 leading-none tabular-nums">
              {hideEffectText ? '???' : meta.impactStat}
            </span>
          </div>
          <p className="mt-[1px] text-[6.8px] font-bold text-white leading-[1.15] line-clamp-1">
            {displayedEffectText}
          </p>
        </div>

        <div className="rounded-[4px] bg-rose-950/70 px-1.5 py-[2px]">
          <p className="text-[5.5px] font-bold text-rose-200 leading-[1.15] line-clamp-2">
            {skill.cursePenaltyText ?? 'Penalty: Self-recoil on activation (1 use/duel).'}
          </p>
        </div>
      </div>

      {/* Dark Gothic Seal Footer */}
      <div className="relative z-10 px-1.5 py-[3px] bg-black/85 flex items-center justify-between text-[4.8px] font-black uppercase tracking-wider text-rose-300 pointer-events-none">
        <span>{meta.collectorNumber} · CURSED</span>
        <span>☠ FORBIDDEN</span>
      </div>
    </div>
  );

  // ============================================================================
  // STANDARD / RARE / EPIC / MYTHIC LAYOUT (Edge-to-Edge Borderless Cardstock)
  // ============================================================================
  const renderStandardTierLayout = (withInteractiveOverlay: boolean) => (
    <div
      data-card-tier={rarity.toLowerCase()}
      style={{
        background: isGodTier
          ? 'linear-gradient(155deg, #0f172a 0%, #3b0764 42%, #0e7490 78%, #1e1b4b 100%)'
          : isCommon
            ? commonMatte.stock
            : theme.cardStockBg,
      }}
      className={`relative w-full h-full rounded-[11px] flex flex-col justify-between overflow-hidden ${
        isGodTier
          ? 'card-rarity-godtier'
          : isCommon
            ? 'shadow-[0_6px_14px_rgba(0,0,0,0.6)]'
            : isRare
              ? 'shadow-[0_6px_18px_rgba(2,132,199,0.35)]'
              : isMythic
                ? 'shadow-[0_8px_22px_rgba(245,158,11,0.45)]'
                : 'shadow-[0_6px_18px_rgba(0,0,0,0.65)]'
      }`}
    >
      {/* Mythic Animated Iridescent Surface Sweep (No Thick Bezel) */}
      {isMythic && withInteractiveOverlay && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[50%] z-0 opacity-25 animate-mythic-frame"
          style={{
            background:
              'conic-gradient(from 0deg, #fde047, #f43f5e, #38bdf8, #a855f7, #fef08a, #fde047)',
            mixBlendMode: 'overlay',
          }}
        />
      )}

      {/* Diagonal Texture ONLY on Rare / Epic / Mythic (Common is static & basic matte) */}
      {!isCommon && (
        <div
          aria-hidden="true"
          style={{
            backgroundImage: isRare
              ? 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.35) 0%, transparent 45%), repeating-linear-gradient(45deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 1px, transparent 1px, transparent 5px)'
              : 'repeating-linear-gradient(135deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 2px, transparent 2px, transparent 6px)',
          }}
          className="pointer-events-none absolute inset-0 z-0"
        />
      )}

      {/* Rare Unique Corner Diamond Glints (Borderless) */}
      {isRare && (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute top-[3px] left-[3px] w-[4px] h-[4px] rotate-45 bg-sky-100/90 z-20" />
          <span aria-hidden="true" className="pointer-events-none absolute top-[3px] right-[3px] w-[4px] h-[4px] rotate-45 bg-sky-100/90 z-20" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-[3px] left-[3px] w-[4px] h-[4px] rotate-45 bg-sky-100/90 z-20" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-[3px] right-[3px] w-[4px] h-[4px] rotate-45 bg-sky-100/90 z-20" />
        </>
      )}

      {/* 1. TCG HEADER */}
      <div className="relative z-10 flex items-center justify-between gap-[2px] px-1.5 pt-[4px] pb-[2px] pointer-events-none">
        <div className="flex items-center gap-[3px] min-w-0">
          <span
            style={{
              background: isCommon
                ? '#e4e4e7'
                : isRare
                  ? 'linear-gradient(180deg, #e0f2fe 0%, #38bdf8 100%)'
                  : isMythic
                    ? 'linear-gradient(180deg, #fef08a 0%, #f59e0b 100%)'
                    : theme.stageTagBg,
            }}
            className="shrink-0 px-[3px] py-[1px] rounded-[2px] text-[4.5px] font-black tracking-tight text-zinc-950 leading-none shadow-sm"
          >
            {meta.stageTag}
          </span>
          <span
            className={`font-extrabold tracking-[-0.025em] leading-none truncate ${
              isGodTier ? 'text-white drop-shadow-[0_1px_4px_rgba(34,211,238,0.85)]' : 'text-zinc-950'
            } ${isLongName ? 'text-[6.75px]' : 'text-[7.5px]'}`}
          >
            {skill.name}
          </span>
        </div>

        <div className="shrink-0 flex items-center gap-[2px]">
          {hasCost && (
            <span
              className={`font-crest text-[9.5px] font-extrabold tabular-nums leading-none ${
                isGodTier ? 'text-amber-200' : 'text-zinc-950'
              }`}
            >
              {skill.cost}
            </span>
          )}
          <span
            style={{
              background: isCommon ? '#52525b' : theme.orbBg,
            }}
            className="w-3 h-3 rounded-full flex items-center justify-center shrink-0 shadow-sm"
          >
            <OrbIcon
              className="w-[7px] h-[7px] text-white"
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </span>
        </div>
      </div>

      {/* 2. ARTWORK WINDOW (Clean Borderless Edge) */}
      <div
        style={{ background: theme.artFallbackBg }}
        className={`relative z-10 mx-1.5 aspect-[4/3] overflow-hidden pointer-events-none ${
          isRare ? 'rounded-[6px] shadow-[0_2px_8px_rgba(2,132,199,0.35)]' : 'rounded-[4px]'
        }`}
      >
        {meta.artworkUrl && !imgFailed ? (
          <img
            key={meta.artworkUrl}
            src={meta.artworkUrl}
            alt={skill.name}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgFailed(true)}
            style={{
              objectPosition: `${artPosX}% ${artPosY}%`,
              transform: `scale(${artScale})`,
            }}
            className={`w-full h-full object-cover select-none pointer-events-none ${
              isMythic && withInteractiveOverlay && artScale === 1 ? 'animate-mythic-art' : ''
            }`}
          />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            <div
              aria-hidden="true"
              className="w-12 h-12 rounded-full border border-white/25 bg-black/25 flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.22)]"
            >
              <OrbIcon className="w-6 h-6 text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]" aria-hidden="true" />
            </div>
          </div>
        )}

        {/* Vignette & Animated Mythic / Epic Holo Glaze */}
        {!isCommon && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/15"
          />
        )}
        {isMythic && withInteractiveOverlay && (
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.35, 0.78, 0.35] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(253,224,71,0.38) 0%, rgba(56,189,248,0.22) 55%, transparent 80%)',
              mixBlendMode: 'screen',
            }}
            className="absolute inset-0"
          />
        )}
      </div>

      {/* 3. SPEC RIBBON */}
      <div
        style={{
          background: isCommon
            ? commonMatte.strip
            : isRare
              ? 'linear-gradient(90deg, #bae6fd 0%, #f0f9ff 50%, #7dd3fc 100%)'
              : theme.specStripBg,
        }}
        className="relative z-10 mx-1.5 mt-[2px] px-1 py-[1.5px] rounded-[2px] pointer-events-none"
      >
        <p className="text-[5px] font-bold uppercase tracking-[0.02em] text-center leading-none truncate text-zinc-900">
          LV.{cardLevel} · {meta.typeLabel} · {meta.rarityLabel}
        </p>
      </div>

      {/* 4. MOVE / EFFECT RULES BOX */}
      <div
        className={`relative z-10 flex-1 mx-1.5 my-[3px] px-1.5 py-[3px] rounded-[5px] flex flex-col justify-center gap-[2px] pointer-events-none ${
          isCommon
            ? 'bg-white/75'
            : isRare
              ? 'bg-sky-50/85'
              : 'bg-white/65'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-[2px] min-w-0">
            <div className="flex items-center gap-[1.5px] shrink-0">
              {Array.from({ length: meta.energyOrbCount }).map((_, idx) => (
                <span
                  key={idx}
                  style={{ background: isCommon ? '#52525b' : theme.orbBg }}
                  className="w-[9px] h-[9px] rounded-full flex items-center justify-center shadow-sm"
                >
                  <OrbIcon
                    className="w-[5.5px] h-[5.5px] text-white"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </span>
              ))}
            </div>
            <span className="text-[7.5px] font-black tracking-tight leading-none truncate ml-[2px] text-zinc-950">
              {meta.moveLabel}
            </span>
          </div>
          <span className="font-crest text-[9.5px] font-black tabular-nums leading-none shrink-0 text-zinc-950">
            {hideEffectText ? '???' : meta.impactStat}
          </span>
        </div>
        <div className="h-[1px] w-full bg-zinc-950/10" />
        <p className="text-[7px] font-bold leading-[1.15] line-clamp-2 text-left text-zinc-900">
          {displayedEffectText}
        </p>
      </div>

      {/* 5. COLLECTOR FOOTER STRIP */}
      <div
        className={`relative z-10 px-1.5 pb-[3.5px] pt-[1px] flex items-center justify-between text-[5px] font-extrabold uppercase tracking-[0.03em] tabular-nums pointer-events-none ${
          isGodTier ? 'text-cyan-100/90' : 'text-zinc-900/80'
        }`}
      >
        <span>
          {meta.collectorNumber} · LV.{cardLevel}
        </span>
        <span className="inline-flex items-center gap-0.5">
          {isMythic && (
            <Sparkles
              className={`w-[6px] h-[6px] ${isGodTier ? 'text-cyan-300' : 'text-amber-700'}`}
              aria-hidden="true"
            />
          )}
          {meta.raritySymbol} {meta.rarityLabel}
        </span>
      </div>
    </div>
  );

  const renderCardContent = (withInteractiveOverlay: boolean) =>
    isCursed
      ? renderCursedCardLayout(withInteractiveOverlay)
      : renderStandardTierLayout(withInteractiveOverlay);

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-pressed={isPopped}
      aria-label={`${skill.name}${hasCost ? `, Cost ${skill.cost}` : ''}: ${displayedEffectText}`}
      drag={canDrag}
      dragSnapToOrigin={canDrag}
      dragElastic={0.18}
      onDragStart={() => {
        if (!canDrag) return;
        setIsPointerHovering(true);
        onPop?.();
        onDragStartCard?.();
      }}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      onClick={() => {
        if (onCardClick) {
          onCardClick();
        } else if (!isShowcase) {
          onPop?.();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (onCardClick) {
            onCardClick();
          } else if (!isShowcase) {
            onPop?.();
          }
        }
      }}
      onMouseEnter={() => {
        setIsPointerHovering(true);
        if (!isShowcase) onPop?.();
      }}
      onMouseLeave={() => {
        setIsPointerHovering(false);
        if (!isShowcase) onUnpop?.();
      }}
      onTouchStart={() => {
        setIsPointerHovering(true);
        if (!isShowcase) onPop?.();
      }}
      onTouchEnd={() => setIsPointerHovering(false)}
      onTouchCancel={() => setIsPointerHovering(false)}
      initial={false}
      animate={
        isShowcase
          ? { rotate: 0, y: 0, scale: 1 }
          : {
              rotate: isPopped ? 0 : fanAngle,
              y: isPopped ? -38 : fanOffsetY,
              scale: isPopped ? 1.1 : 1,
            }
      }
      whileHover={
        isShowcase
          ? { y: -4, scale: 1.03 }
          : {
              rotate: 0,
              y: -38,
              scale: 1.1,
            }
      }
      whileDrag={
        canDrag
          ? {
              rotate: 0,
              scale: 1.1,
            }
          : undefined
      }
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      style={{
        zIndex: isPopped ? 80 : zIndex,
        transformOrigin: isShowcase ? 'center center' : 'bottom center',
        perspective: '1000px',
      }}
      className={`relative w-32 h-44 aspect-[5/7] shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-[11px] overflow-visible ${
        isShowcase
          ? 'cursor-pointer'
          : canDrag
            ? 'cursor-grab active:cursor-grabbing touch-none'
            : 'cursor-default opacity-85'
      }`}
    >
      {/* CURSED CARD: RADIATING FLARE BEAMS, BILLOWING SHADOW PLUMES & OUTWARD BAT SWARM */}
      {isCursed && (
        <div
          aria-hidden="true"
          data-cursed-fx="active"
          className="pointer-events-none absolute -inset-10 z-0 overflow-visible"
        >
          {/* Layer 1: Starburst Crimson/Violet/Black Flare Rays (Projects Beyond Card Edges) */}
          <div
            className="animate-cursed-flare-rays absolute inset-0 rounded-full blur-[3px]"
            style={{
              background:
                'conic-gradient(from 10deg, transparent 0deg 14deg, rgba(244,63,94,0.92) 22deg, transparent 32deg 60deg, rgba(0,0,0,0.96) 72deg, transparent 84deg 112deg, rgba(168,85,247,0.85) 122deg, transparent 132deg 168deg, rgba(244,63,94,0.9) 178deg, transparent 190deg 224deg, rgba(0,0,0,0.95) 236deg, transparent 248deg 282deg, rgba(225,29,72,0.88) 294deg, transparent 308deg 360deg)',
              maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 42%, rgba(0,0,0,0.8) 64%, transparent 94%)',
              WebkitMaskImage:
                'radial-gradient(circle, rgba(0,0,0,1) 42%, rgba(0,0,0,0.8) 64%, transparent 94%)',
            }}
          />

          {/* Layer 2: Counter-Rotating Jagged Ember Flare Spikes */}
          <div
            className="animate-cursed-flare-rays-rev absolute inset-0 rounded-full blur-[1.5px]"
            style={{
              background:
                'conic-gradient(from 45deg, transparent 0deg 26deg, rgba(251,113,133,0.88) 32deg, transparent 38deg 94deg, rgba(192,132,252,0.8) 100deg, transparent 106deg 162deg, rgba(244,63,94,0.9) 169deg, transparent 176deg 240deg, rgba(251,113,133,0.82) 247deg, transparent 254deg 310deg, rgba(168,85,247,0.84) 317deg, transparent 324deg 360deg)',
              maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 38%, rgba(0,0,0,0.75) 60%, transparent 92%)',
              WebkitMaskImage:
                'radial-gradient(circle, rgba(0,0,0,1) 38%, rgba(0,0,0,0.75) 60%, transparent 92%)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Layer 3: Asymmetric Organic Smoke & Crimson Flare Plumes */}
          <div
            className="animate-cursed-flare-plume-a absolute top-0 left-3 w-32 h-24 rounded-full blur-xl"
            style={{
              background:
                'radial-gradient(circle, rgba(244,63,94,0.72) 0%, rgba(0,0,0,0.9) 55%, transparent 78%)',
            }}
          />
          <div
            className="animate-cursed-flare-plume-b absolute top-8 -right-2 w-28 h-28 rounded-full blur-xl"
            style={{
              background:
                'radial-gradient(circle, rgba(168,85,247,0.68) 0%, rgba(0,0,0,0.9) 52%, transparent 78%)',
            }}
          />
          <div
            className="animate-cursed-flare-plume-a absolute bottom-0 left-0 w-32 h-24 rounded-full blur-xl"
            style={{
              background:
                'radial-gradient(circle, rgba(225,29,72,0.62) 0%, rgba(0,0,0,0.88) 52%, transparent 78%)',
            }}
          />

          {/* Layer 4: 6-Bat Outward Emitting Swarm */}
          <BatSilhouetteSvg className="animate-cursed-bat-1 absolute left-5 top-8 w-8 h-4.5 text-[#120416] drop-shadow-[0_0_8px_rgba(244,63,94,1)]" />
          <BatSilhouetteSvg className="animate-cursed-bat-2 absolute right-5 top-9 w-8 h-4.5 text-[#120416] drop-shadow-[0_0_8px_rgba(192,132,252,1)]" />
          <BatSilhouetteSvg className="animate-cursed-bat-3 absolute left-1/2 -translate-x-1/2 top-6 w-7 h-4 text-[#120416] drop-shadow-[0_0_8px_rgba(244,63,94,1)]" />
          <BatSilhouetteSvg className="animate-cursed-bat-4 absolute left-6 top-1/2 w-6 h-3.5 text-[#120416] drop-shadow-[0_0_7px_rgba(251,113,133,0.95)]" />
          <BatSilhouetteSvg className="animate-cursed-bat-5 absolute right-6 top-1/2 w-6 h-3.5 text-[#120416] drop-shadow-[0_0_7px_rgba(192,132,252,0.95)]" />
          <BatSilhouetteSvg className="animate-cursed-bat-6 absolute left-8 bottom-8 w-5 h-3 text-[#120416] drop-shadow-[0_0_7px_rgba(244,63,94,0.95)]" />
        </div>
      )}

      {/* @aufe/card-animation-react Rotator + RegularHolo wrapping Dark Fantasy Borders (Zero Canvas) */}
      <div
        data-cursed={isCursed ? 'true' : 'false'}
        data-holo-active={isHoloActive ? 'true' : 'false'}
        className="skill-card-aufe-shell relative z-10 w-full h-full"
      >
        <Rotator rotationProps={drawHoloPulse?.rotation}>
          <div
            data-level-tier={tierVisuals.tier}
            style={{
              boxShadow:
                tierVisuals.tier === 'standard'
                  ? `inset 0 1px 0 rgba(255, 255, 255, 0.45), inset 0 -1px 0 rgba(0, 0, 0, 0.55), 0 12px 24px rgba(0, 0, 0, 0.82), 0 6px 18px ${
                      isCursed
                        ? 'rgba(190, 18, 60, 0.65)'
                        : isMythic
                          ? 'rgba(245, 158, 11, 0.58)'
                          : theme.shadowTint
                    }`
                  : undefined,
            }}
            className={`relative w-full h-full rounded-[11px] border ${
              tierVisuals.tier === 'standard'
                ? isCursed
                  ? 'border-rose-500/55'
                  : 'border-slate-900/85'
                : tierVisuals.cardFrameClass
            }`}
          >
            <RegularHolo
              styleVarProps={drawHoloPulse?.styleVars}
              rainbow
              mask
              shine
            >
              {renderCardContent(true)}
            </RegularHolo>

            {/* Level 10 Cosmic God-Tier Floating MAX Badge & Subtle Particles */}
            {tierVisuals.isMaxLevel && (
              <>
                <span
                  data-testid="skillcard-max-badge"
                  className={`pointer-events-none absolute -top-2 -right-2 z-40 px-1.5 py-[2px] rounded-full border text-[7px] font-black uppercase tracking-widest leading-none ${tierVisuals.badgeClass}`}
                >
                  MAX
                </span>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 overflow-visible"
                >
                  <span className="animate-cosmic-particle absolute top-3 left-2 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.95)]" />
                  <span
                    className="animate-cosmic-particle absolute top-8 right-2 w-1 h-1 rounded-full bg-fuchsia-300 shadow-[0_0_8px_rgba(232,121,249,0.95)]"
                    style={{ animationDelay: '0.7s' }}
                  />
                  <span
                    className="animate-cosmic-particle absolute bottom-6 left-4 w-1 h-1 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.95)]"
                    style={{ animationDelay: '1.35s' }}
                  />
                </div>
              </>
            )}
          </div>
        </Rotator>
      </div>

      {/* Blurred Glossy Table Reflection (Omitted on static Common cards) */}
      {renderReflection && !isCommon && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-[calc(100%+4px)] h-9 overflow-hidden opacity-20 blur-[2px]"
          style={{
            transform: 'scaleY(-1)',
            maskImage:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0) 15%, rgba(0, 0, 0, 0.9) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0) 15%, rgba(0, 0, 0, 0.9) 100%)',
          }}
        >
          <div className="w-32 h-44">{renderCardContent(false)}</div>
        </div>
      )}
    </motion.div>
  );
});
