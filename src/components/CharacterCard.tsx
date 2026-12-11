import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { Crown, Shield, Skull, Sparkles, Sword } from 'lucide-react';
import {
  CHARACTER_VARIANT_STYLES,
  DEFAULT_VARIANT_BY_TYPE,
} from '../data/characters';
import { Character, PlayerStats } from '../types';
import { shouldHideMonsterInfo } from '../utils/pvmEngine';

const CREST_FRAME_CLIP_PATH =
  'polygon(4.5% 7%, 9% 3.2%, 42.5% 3.2%, 50% 9.5%, 57.5% 3.2%, 91% 3.2%, 95.5% 7%, 95.5% 88.5%, 89.5% 93.8%, 56% 95.4%, 50% 98%, 44% 95.4%, 10.5% 93.8%, 4.5% 88.5%)';

interface CharacterCardProps {
  character: Character;
  stats?: PlayerStats;
  isDefeated?: boolean;
  goldenAura?: boolean;
  overrideHideStats?: boolean;
  overrideFakeStats?: Partial<PlayerStats> & { level?: number };
  className?: string;
}

export const CharacterCard: React.FC<CharacterCardProps> = React.memo(({
  character,
  stats,
  isDefeated = false,
  goldenAura = false,
  overrideHideStats = false,
  overrideFakeStats,
  className = '',
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setImageFailed(false);
  }, [character.imageUrl]);

  const variantKey =
    character.variant ?? DEFAULT_VARIANT_BY_TYPE[character.primaryType];
  const variantStyle = CHARACTER_VARIANT_STYLES[variantKey] ?? CHARACTER_VARIANT_STYLES.obsidian;
  const ambientGlow = goldenAura ? 'rgba(251, 191, 36, 0.85)' : variantStyle.glow;
  const activeStats: PlayerStats = {
    ...(stats ?? character.stats),
    ...(overrideFakeStats?.pwr !== undefined ? { pwr: overrideFakeStats.pwr } : {}),
    ...(overrideFakeStats?.shd !== undefined ? { shd: overrideFakeStats.shd } : {}),
    ...(overrideFakeStats?.gui !== undefined ? { gui: overrideFakeStats.gui } : {}),
    ...(overrideFakeStats?.wil !== undefined ? { wil: overrideFakeStats.wil } : {}),
  };
  const maskText = overrideHideStats
    ? '???'
    : shouldHideMonsterInfo(character)
      ? '??'
      : null;

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 150, damping: 22, mass: 0.55 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(
    smoothY,
    [-0.5, 0.5],
    prefersReducedMotion ? [0, 0] : [22, -22]
  );
  const rotateY = useTransform(
    smoothX,
    [-0.5, 0.5],
    prefersReducedMotion ? [0, 0] : [-22, 22]
  );

  const glarePos = useTransform(
    [smoothX, smoothY],
    ([x, y]: number[]) => 50 + x * 90 + y * 65
  );
  const glareOpacity = useTransform(
    [smoothX, smoothY],
    ([x, y]: number[]) => {
      const dist = Math.hypot(x, y);
      return Math.min(0.95, 0.16 + dist * 1.6);
    }
  );
  const diagonalGlare = useMotionTemplate`linear-gradient(125deg, transparent calc(${glarePos}% - 24%), rgba(255, 255, 255, 0.92) ${glarePos}%, rgba(255, 255, 255, 0.32) calc(${glarePos}% + 9%), transparent calc(${glarePos}% + 26%))`;

  const updatePointerTilt = (clientX: number, clientY: number) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(-0.5, Math.min(0.5, (clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (clientY - rect.top) / rect.height - 0.5));
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const resetPointerTilt = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const leftStats = [
    { label: 'PWR', value: maskText ?? activeStats.pwr, colorClass: 'text-rose-300' },
    { label: 'SHD', value: maskText ?? activeStats.shd, colorClass: 'text-sky-300' },
  ];

  const rightStats = [
    { label: 'GUI', value: maskText ?? activeStats.gui, colorClass: 'text-violet-300' },
    { label: 'WIL', value: maskText ?? activeStats.wil, colorClass: 'text-emerald-300' },
  ];

  const wilRatio = Math.max(
    0,
    Math.min(100, (character.currentWil / Math.max(1, character.maxWil)) * 100)
  );
  const showImage = Boolean(character.imageUrl) && !imageFailed;
  const topRightBadgeLabel = character.isMonster
    ? (character.monsterTier ?? 'MONSTER').toUpperCase()
    : character.isCustom
      ? 'CUSTOM'
      : variantKey === 'prismatic'
        ? 'MYTHIC'
        : null;

  const renderCardBody = (withGlare = false) => (
    <div
      className={`card-container-query relative w-full h-full overflow-hidden ${
        goldenAura ? 'stigma-golden-aura rounded-xl' : ''
      }`}
    >
      {/* Ornate Obsidian-Violet Metallic Die-Cut Crest Backing */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          clipPath: CREST_FRAME_CLIP_PATH,
          background:
            'linear-gradient(158deg, #2d1850 0%, #190c30 42%, #0c0519 82%, #1d1036 100%)',
          boxShadow:
            'inset 0 2px 0 rgba(253,224,71,0.55), inset 0 0 28px rgba(168,85,247,0.35)',
        }}
      />
      {/* Metallic Gold & Violet Inner Bevel Rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2.4%] z-[2]"
        style={{
          clipPath: CREST_FRAME_CLIP_PATH,
          border: '1px solid rgba(251, 191, 36, 0.42)',
          background:
            'radial-gradient(circle at 50% 30%, rgba(139,92,246,0.22), rgba(7,3,16,0.88) 72%)',
        }}
      />

      {/* Unique Character Frame Aura Tint Clipped to Crest Silhouette */}
      {(variantKey !== 'obsidian' || goldenAura) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            clipPath: CREST_FRAME_CLIP_PATH,
            background: goldenAura
              ? 'radial-gradient(circle at 50% 40%, rgba(253,224,71,0.75) 0%, rgba(245,158,11,0.45) 70%)'
              : variantStyle.tintOverlay,
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* Top-Left Level / Primary Psychological Class */}
      <div className="absolute top-[10%] left-[12.5%] z-20 inline-flex flex-col items-center pointer-events-none">
        <span className="font-crest italic text-[19cqw] font-extrabold leading-[0.8] tracking-tight tabular-nums text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.98)] pr-[1.5cqw]">
          {maskText ?? (overrideFakeStats?.level ?? character.level)}
        </span>
        <div className="mt-[1.8cqw] w-[11cqw] h-[2px] bg-white/90" />
        <span
          className={`mt-[1.4cqw] font-crest italic text-[7.4cqw] font-bold tracking-[0.14em] leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)] ${variantStyle.statAccentClass}`}
        >
          {character.primaryType}
        </span>
      </div>

      {/* Top-Right Monster / Custom / Variant Crest Tag */}
      {topRightBadgeLabel && (
        <div className="absolute top-[10.6%] right-[19.5%] z-20 pointer-events-none">
          <span
            className={`px-[1.8cqw] py-[0.5cqw] rounded-[1.2cqw] bg-black/75 border border-white/20 font-crest text-[3.8cqw] font-extrabold uppercase tracking-[0.1em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] ${variantStyle.badgeTextClass}`}
          >
            {topRightBadgeLabel}
          </span>
        </div>
      )}

      {/* Center Character Art Slot */}
      <div
        className={`absolute top-[16%] left-[21%] right-[21%] bottom-[38%] z-10 overflow-hidden border ${
          goldenAura ? 'border-amber-300' : variantStyle.borderAccentClass
        } bg-black/55 shadow-[inset_0_0_24px_rgba(0,0,0,0.9)] pointer-events-none`}
      >
        {showImage ? (
          <>
            <img
              src={character.imageUrl}
              alt={character.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              style={
                character.imageScale || character.imageObjectPosition
                  ? {
                      transform: character.imageScale
                        ? `scale(${character.imageScale})`
                        : undefined,
                      transformOrigin: character.imageObjectPosition ?? '50% 35%',
                      objectPosition: character.imageObjectPosition ?? '50% 25%',
                    }
                  : undefined
              }
              className="w-full h-full object-cover object-top pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35"
            />
          </>
        ) : (
          <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-zinc-900/55 via-[#0b0716]/90 to-black/95">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-75"
              style={{
                background: `radial-gradient(circle at 50% 42%, ${ambientGlow.replace(/[\d.]+\)$/, '0.32)')}, transparent 68%)`,
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-white/10 opacity-60 pointer-events-none"
            />
            <div className="relative z-10 flex flex-col items-center justify-center gap-1">
              {character.isMonster ? (
                <Skull
                  className={`w-[30cqw] h-[30cqw] ${variantStyle.statAccentClass} drop-shadow-[0_0_16px_rgba(0,0,0,0.95)]`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : character.primaryType === 'PWR' ? (
                <Sword
                  className={`w-[28cqw] h-[28cqw] ${variantStyle.statAccentClass} drop-shadow-[0_0_16px_rgba(0,0,0,0.95)]`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : character.primaryType === 'SHD' ? (
                <Shield
                  className={`w-[28cqw] h-[28cqw] ${variantStyle.statAccentClass} drop-shadow-[0_0_16px_rgba(0,0,0,0.95)]`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : character.primaryType === 'GUI' ? (
                <Sparkles
                  className={`w-[28cqw] h-[28cqw] ${variantStyle.statAccentClass} drop-shadow-[0_0_16px_rgba(0,0,0,0.95)]`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : (
                <Crown
                  className={`w-[28cqw] h-[28cqw] ${variantStyle.statAccentClass} drop-shadow-[0_0_16px_rgba(0,0,0,0.95)]`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              )}
              <span className="font-crest text-[7.5cqw] font-black tracking-[0.18em] text-white/75 uppercase">
                {character.name
                  .split(/\s+/)
                  .map((part) => part[0] ?? '')
                  .join('')
                  .slice(0, 2)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Dark Panel: Name + 4 Psychological Stats (PWR / SHD / GUI / WIL) */}
      <div className="absolute top-[66.5%] bottom-[10%] left-[9%] right-[9%] z-20 flex flex-col justify-between px-[3%] pt-[1cqw] pb-[0.8cqw] pointer-events-none">
        <div className="text-center border-b border-white/20 pb-[1cqw]">
          <h2
            className={`font-crest font-extrabold uppercase text-white leading-none truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
              character.name.length > 12
                ? 'text-[5.1cqw] tracking-[0.04em]'
                : 'text-[6.2cqw] tracking-[0.07em]'
            }`}
          >
            {character.name}
          </h2>
          {/* Micro WILL bar */}
          <div className="mt-[1cqw] mx-auto w-[72%] h-[1.4cqw] rounded-full bg-zinc-900/90 overflow-hidden border border-white/15">
            <div
              className="w-full h-full bg-gradient-to-r from-emerald-500 to-cyan-300 origin-left transition-transform duration-300"
              style={{ transform: `scaleX(${(maskText ? 100 : wilRatio) / 100})` }}
            />
          </div>
        </div>

        <div className="relative grid grid-cols-2 gap-x-[8%] pt-[1.4cqw]">
          <div
            className="absolute left-1/2 top-[1.4cqw] bottom-0 w-px bg-white/20 -translate-x-1/2"
            aria-hidden="true"
          />

          <div className="flex flex-col gap-[1.8cqw] pr-[2%]">
            {leftStats.map((stat) => {
              const isPrimary = stat.label === character.primaryType;
              return (
                <div
                  key={stat.label}
                  className="flex items-baseline justify-between"
                >
                  <span
                    className={`font-crest text-[5.4cqw] font-bold tracking-[0.1em] leading-none ${
                      isPrimary ? stat.colorClass : 'text-zinc-300'
                    }`}
                  >
                    {stat.label}
                  </span>
                  <span className="font-crest italic text-[7.4cqw] leading-none font-extrabold tabular-nums text-white">
                    {stat.value}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-[1.8cqw] pl-[2%]">
            {rightStats.map((stat) => {
              const isPrimary = stat.label === character.primaryType;
              return (
                <div
                  key={stat.label}
                  className="flex items-baseline justify-between"
                >
                  <span
                    className={`font-crest text-[5.4cqw] font-bold tracking-[0.1em] leading-none ${
                      isPrimary ? stat.colorClass : 'text-zinc-300'
                    }`}
                  >
                    {stat.label}
                  </span>
                  <span className="font-crest italic text-[7.4cqw] leading-none font-extrabold tabular-nums text-white">
                    {stat.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Holographic Glare Overlay */}
      {withGlare && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40"
          style={{
            clipPath: CREST_FRAME_CLIP_PATH,
            backgroundImage: diagonalGlare,
            mixBlendMode: 'overlay',
            opacity: glareOpacity,
          }}
        />
      )}
    </div>
  );

  return (
    <div
      ref={cardRef}
      onMouseMove={(e) => {
        if (!isDefeated) updatePointerTilt(e.clientX, e.clientY);
      }}
      onMouseLeave={resetPointerTilt}
      onPointerMove={(e) => {
        if (!isDefeated) updatePointerTilt(e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        if (!isDefeated) updatePointerTilt(e.clientX, e.clientY);
      }}
      onPointerLeave={resetPointerTilt}
      onTouchMove={(e) => {
        if (!isDefeated && e.touches[0]) {
          updatePointerTilt(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchEnd={resetPointerTilt}
      onTouchCancel={resetPointerTilt}
      className={`relative aspect-[2/3] select-none touch-manipulation ${
        className || 'w-full'
      }`}
      style={{ perspective: '800px' }}
    >
      {isDefeated ? (
        <>
          <div className="w-full h-full animate-card-shatter">
            {renderCardBody(false)}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 animate-shard-tl">
            {renderCardBody(false)}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 animate-shard-tr">
            {renderCardBody(false)}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 animate-shard-bl">
            {renderCardBody(false)}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 animate-shard-br">
            {renderCardBody(false)}
          </div>
        </>
      ) : (
        <motion.div
          style={{
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
            filter: `drop-shadow(0 22px 34px rgba(0, 0, 0, 0.95)) drop-shadow(0 0 22px ${ambientGlow})`,
          }}
          whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="w-full h-full gpu-accelerated"
        >
          {renderCardBody(true)}
        </motion.div>
      )}
    </div>
  );
});
