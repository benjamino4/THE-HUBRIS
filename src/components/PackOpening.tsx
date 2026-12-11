import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import PackOpener, {
  type PackOpenerHandle,
  type PackOpenerOptions,
} from 'pack-opener-js/react';
import {
  ArrowLeft,
  Coins,
  Eye,
  RotateCcw,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { SkillCard3D } from './SkillCard3D';
import { SkillCardData } from '../types';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact, triggerPackSliceHaptic } from '../utils/haptics';
import {
  buildDarkFantasyPackArtworkUrl,
  buildDarkFantasySliceTheme,
  buildRevealedCardArtworkUrl,
  selectFeaturedPackCard,
} from '../utils/packArtwork';
import { getRarityFXProfile, normalizeRarity } from '../utils/packEffects';
import { getTcgSkillMetadata } from '../utils/skillCardVisuals';

interface PackOpeningProps {
  onRipPack: () => Promise<SkillCardData[]> | SkillCardData[];
  onInspectCard?: (card: SkillCardData) => void;
}

type CeremonyPhase = 'idle' | 'slicing' | 'revealed' | 'fallback';

export const PackOpening: React.FC<PackOpeningProps> = ({
  onRipPack,
  onInspectCard,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const packOpenerRef = useRef<PackOpenerHandle>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [ceremonyPhase, setCeremonyPhase] = useState<CeremonyPhase>('idle');
  const [ceremonyRunId, setCeremonyRunId] = useState(0);
  const [sliceProgress, setSliceProgress] = useState(0);
  const [pulledCards, setPulledCards] = useState<SkillCardData[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isDraggingSlice, setIsDraggingSlice] = useState(false);

  const pullPromiseRef = useRef<Promise<SkillCardData[]> | null>(null);
  const lastHapticProgressRef = useRef(0);
  const soundUnlockedRef = useRef(false);

  const packArtworkUrl = useMemo(() => buildDarkFantasyPackArtworkUrl(), []);

  const featuredCard = useMemo(() => {
    if (pulledCards.length === 0) return null;
    if (selectedCardId) {
      const explicit = pulledCards.find((c) => c.id === selectedCardId);
      if (explicit) return explicit;
    }
    return selectFeaturedPackCard(pulledCards) ?? pulledCards[0];
  }, [pulledCards, selectedCardId]);

  const peakRarity = useMemo(() => {
    if (!featuredCard) return 'Mythic';
    return featuredCard.isCursed
      ? 'Mythic'
      : normalizeRarity(featuredCard.rarity);
  }, [featuredCard]);

  const peakFx = useMemo(() => getRarityFXProfile(peakRarity), [peakRarity]);

  const revealedCardAsset = useMemo(() => {
    if (!featuredCard) {
      return { timeoutMs: 2500 };
    }
    const meta = getTcgSkillMetadata(featuredCard);
    const badgeLabel = featuredCard.isCursed
      ? 'CURSED'
      : normalizeRarity(featuredCard.rarity).toUpperCase();
    return {
      url: buildRevealedCardArtworkUrl(featuredCard),
      timeoutMs: 2500,
      badge: {
        label: badgeLabel,
        color: peakFx.primaryColor,
      },
      facts: [
        { label: 'Skill', value: featuredCard.name },
        { label: 'Tier', value: badgeLabel },
        { label: 'Impact', value: meta.impactStat },
      ],
    };
  }, [featuredCard, peakFx.primaryColor]);

  const sliceTheme = useMemo(
    () => buildDarkFantasySliceTheme(featuredCard ? peakRarity : undefined),
    [featuredCard, peakRarity]
  );

  const packOpenerOptions = useMemo<PackOpenerOptions>(
    () => ({
      variant: 'slice',
      preset: 'classic',
      assets: {
        pack: { url: packArtworkUrl },
        card: revealedCardAsset,
      },
      theme: sliceTheme,
      motion: {
        speed: prefersReducedMotion ? 1.85 : 1,
        reveal: {
          badgeWord: true,
          beamStyle: 'ribbon',
        },
      },
      interaction: {
        tickStep: 0.08,
        completeFraction: 0.56,
      },
      layout: {
        stage: {
          reserveTop: 68,
          reserveBottom: 184,
        },
      },
      performance: {
        maxFps: 60,
        idleFps: 24,
        sleepFps: 1,
        resolutionCap: 2,
        antialias: true,
      },
      sound: {
        enabled: false,
      },
    }),
    [packArtworkUrl, prefersReducedMotion, revealedCardAsset, sliceTheme]
  );

  const ensurePackPulled = useCallback(() => {
    if (pullPromiseRef.current) return pullPromiseRef.current;
    const req = Promise.resolve(onRipPack())
      .then((cards) => {
        const safeCards = Array.isArray(cards) ? cards : [];
        setPulledCards(safeCards);
        const top = selectFeaturedPackCard(safeCards) ?? safeCards[0] ?? null;
        if (top) setSelectedCardId(top.id);
        return safeCards;
      })
      .catch((err) => {
        console.error('Failed to open pack:', err);
        return [] as SkillCardData[];
      });
    pullPromiseRef.current = req;
    return req;
  }, [onRipPack]);

  const openPackStage = () => {
    triggerHapticImpact('medium');
    triggerPackSliceHaptic('tick');
    if (!soundUnlockedRef.current) {
      soundUnlockedRef.current = true;
      playSoundEffect('whoosh');
    }
    pullPromiseRef.current = null;
    lastHapticProgressRef.current = 0;
    setPulledCards([]);
    setSelectedCardId(null);
    setSliceProgress(0);
    setWebglError(null);
    setIsDraggingSlice(false);
    setCeremonyPhase('idle');
    setCeremonyRunId((n) => n + 1);
    setIsOpen(true);
  };

  const handleCloseStage = () => {
    triggerPackSliceHaptic('tick');
    setIsOpen(false);
    setCeremonyPhase('idle');
    setSliceProgress(0);
    setIsDraggingSlice(false);
  };

  const handleRipAnother = () => {
    triggerPackSliceHaptic('tick');
    pullPromiseRef.current = null;
    lastHapticProgressRef.current = 0;
    setPulledCards([]);
    setSelectedCardId(null);
    setSliceProgress(0);
    setWebglError(null);
    setIsDraggingSlice(false);
    setCeremonyPhase('idle');
    if (packOpenerRef.current && ceremonyPhase !== 'fallback') {
      packOpenerRef.current.reset();
    } else {
      setCeremonyRunId((n) => n + 1);
    }
  };

  const handleAutoSlice = () => {
    if (ceremonyPhase !== 'idle') return;
    setCeremonyPhase('slicing');
    setSliceProgress(1);
    triggerPackSliceHaptic('slice');
    playSoundEffect('clang');
    void ensurePackPulled();
    if (packOpenerRef.current && !webglError) {
      packOpenerRef.current.autoSlice();
    } else {
      setCeremonyPhase('fallback');
    }
  };

  // Prevent body scroll while full-screen slice portal is mounted
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const statusText = useMemo(() => {
    if (ceremonyPhase === 'fallback') {
      return `${pulledCards.length} Skills Manifested`;
    }
    if (ceremonyPhase === 'revealed') {
      return featuredCard
        ? `${featuredCard.name} Unveiled · ${pulledCards.length} Pulled`
        : `${pulledCards.length} Skills Unveiled`;
    }
    if (ceremonyPhase === 'slicing') {
      return 'SEAL RUPTURED · SUMMONING RELIC...';
    }
    if (isDraggingSlice && sliceProgress > 0.04) {
      return `SLICING FOIL SEAL · ${Math.round(sliceProgress * 100)}%`;
    }
    return 'SWIPE ACROSS PACK SEAL TO SLICE OPEN';
  }, [ceremonyPhase, featuredCard, isDraggingSlice, pulledCards.length, sliceProgress]);

  const ceremonyOverlay = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          data-testid="pack-slice-ceremony"
          data-ceremony-phase={ceremonyPhase}
          className="fixed inset-0 z-[120] bg-[#05030b] text-white select-none overflow-hidden flex flex-col"
        >
          {/* Obsidian, Crimson & Gold Radial Atmosphere */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(220,38,38,0.22) 0%, rgba(127,29,29,0.12) 38%, rgba(5,3,11,0.98) 76%), radial-gradient(circle at 50% 18%, rgba(251,191,36,0.12) 0%, transparent 45%)',
            }}
          />

          {/* Top Ceremony Header */}
          <header className="relative z-30 shrink-0 px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleCloseStage}
              aria-label="Back from Pack Opening"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#140814]/90 hover:bg-[#230b19] border border-amber-400/35 text-xs font-bold uppercase tracking-wider text-amber-100 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              Back
            </button>

            <div className="min-w-0 text-center">
              <p className="font-crest text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-amber-300 truncate">
                ABYSSAL SLICE RITUAL
              </p>
              <p className="font-mono text-[10px] text-rose-200/75 truncate">
                {statusText}
              </p>
            </div>

            <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#160711] border border-red-500/45 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
              {pulledCards.length > 0 ? `${pulledCards.length} Cards` : '3 Skills'}
            </span>
          </header>

          {/* Main Slice Canvas Stage */}
          <main className="relative z-20 flex-1 min-h-0 w-full">
            {ceremonyPhase === 'fallback' ? (
              <div className="h-full w-full flex flex-col items-center justify-center px-4 pb-28">
                <div className="flex items-center justify-center gap-3 flex-wrap max-w-[780px]">
                  {pulledCards.map((card) => (
                    <div key={card.id} className="flex flex-col items-center gap-2">
                      <SkillCard3D
                        skill={card}
                        isRevealed
                        showControls={false}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div
                data-testid="pack-opener-slice-stage"
                className="relative w-full h-full"
              >
                <PackOpener
                  key={ceremonyRunId}
                  ref={packOpenerRef}
                  options={packOpenerOptions}
                  onInteractionStart={() => {
                    setIsDraggingSlice(true);
                    lastHapticProgressRef.current = 0;
                    triggerPackSliceHaptic('tick');
                  }}
                  onProgress={(progress) => {
                    const clamped = Math.max(0, Math.min(1, progress));
                    setSliceProgress(clamped);
                    if (clamped - lastHapticProgressRef.current >= 0.16) {
                      lastHapticProgressRef.current = clamped;
                      triggerPackSliceHaptic('tick');
                    }
                  }}
                  onCommitted={() => {
                    setIsDraggingSlice(false);
                    setSliceProgress(1);
                    setCeremonyPhase('slicing');
                    triggerPackSliceHaptic('slice');
                    playSoundEffect('clang');
                    void ensurePackPulled();
                  }}
                  onOpenComplete={() => {
                    triggerPackSliceHaptic('slice');
                    playSoundEffect('whoosh');
                    void ensurePackPulled();
                  }}
                  onRevealComplete={() => {
                    triggerPackSliceHaptic('reveal');
                    playSoundEffect('chime');
                    setCeremonyPhase('revealed');
                  }}
                  onInteractionCancel={() => {
                    setIsDraggingSlice(false);
                    setSliceProgress(0);
                    lastHapticProgressRef.current = 0;
                  }}
                  onError={(message) => {
                    console.warn('pack-opener-js WebGL fallback:', message);
                    setWebglError(message);
                    void ensurePackPulled().then(() => {
                      triggerPackSliceHaptic('reveal');
                      setCeremonyPhase('fallback');
                    });
                  }}
                />
              </div>
            )}
          </main>

          {/* Bottom Action & Pulled Trio Dock */}
          <footer className="relative z-30 shrink-0 px-3 sm:px-6 pb-4 pt-2 bg-gradient-to-t from-[#05030b] via-[#08040f]/95 to-transparent">
            <div className="mx-auto max-w-[540px] flex flex-col items-center gap-2.5">
              {ceremonyPhase === 'idle' && (
                <>
                  <div className="w-full max-w-[280px] h-1.5 rounded-full bg-white/10 border border-amber-400/25 overflow-hidden">
                    <div
                      style={{ transform: `scaleX(${sliceProgress})` }}
                      className="w-full h-full rounded-full bg-gradient-to-r from-red-600 via-amber-400 to-yellow-200 origin-left transition-transform duration-75"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoSlice}
                    data-testid="stage-rip-seal-button"
                    className="w-full max-w-[290px] py-3 rounded-full bg-gradient-to-r from-red-700 via-red-600 to-amber-500 text-white text-xs font-black uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 border border-amber-300/45 shadow-[0_0_26px_rgba(220,38,38,0.65)] hover:brightness-110 cursor-pointer whitespace-nowrap"
                  >
                    <Scissors className="w-4 h-4 text-amber-200" aria-hidden="true" />
                    Slice Crimson Seal
                  </button>
                </>
              )}

              {ceremonyPhase === 'slicing' && (
                <p className="py-2 font-crest text-xs font-black uppercase tracking-[0.22em] text-amber-300 animate-pulse">
                  Unsealing Constellation Grimoire...
                </p>
              )}

              {(ceremonyPhase === 'revealed' || ceremonyPhase === 'fallback') && (
                <>
                  {/* Pulled 3-Card Selection Bar */}
                  {pulledCards.length > 0 && (
                    <div
                      role="group"
                      aria-label="Pulled skill cards"
                      className="w-full grid grid-cols-3 gap-1.5 sm:gap-2"
                    >
                      {pulledCards.map((card) => {
                        const active = featuredCard?.id === card.id;
                        const cFx = getRarityFXProfile(card.rarity);
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => {
                              triggerPackSliceHaptic('tick');
                              setSelectedCardId(card.id);
                              onInspectCard?.(card);
                            }}
                            className={`rounded-xl px-2 py-2 border text-left transition-all cursor-pointer bg-[#120715]/95 ${
                              active
                                ? 'border-amber-300/80 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                                : 'border-white/15 hover:border-red-400/55'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                style={{ color: cFx.primaryColor }}
                                className="font-mono text-[9px] font-black uppercase tracking-wider truncate"
                              >
                                {card.isCursed ? 'CURSED' : card.rarity ?? 'Common'}
                              </span>
                              <Eye className="w-3 h-3 text-amber-200/75 shrink-0" aria-hidden="true" />
                            </div>
                            <p className="mt-0.5 text-[11px] font-extrabold text-white truncate">
                              {card.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="w-full flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleRipAnother}
                      className="flex-1 max-w-[200px] py-2.5 rounded-full bg-[#1a0918] hover:bg-[#2a0c21] border border-amber-400/45 text-xs font-black uppercase tracking-[0.14em] text-amber-100 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      Rip Another
                    </button>

                    <button
                      type="button"
                      onClick={handleCloseStage}
                      className="flex-1 max-w-[200px] py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 hover:brightness-105 text-black text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(251,191,36,0.4)] cursor-pointer whitespace-nowrap"
                    >
                      Collect Cards
                    </button>
                  </div>
                </>
              )}
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* Market Inline Dokkaebi Bags Dark Fantasy Pack Card */}
      <section
        aria-label="Dokkaebi Bags"
        className="gpu-accelerated rounded-3xl bg-gradient-to-b from-[#160714]/92 via-[#0b0610]/95 to-[#050308] backdrop-blur-md border border-amber-400/30 border-t border-t-amber-300/45 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.88),0_0_28px_rgba(220,38,38,0.16)] relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(220,38,38,0.28) 0%, transparent 72%)',
          }}
          className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-60 h-36 rounded-full"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300">
            DOKKAEBI BAGS
          </span>
          <h2 className="mt-0.5 font-crest text-base font-black tracking-wide text-white">
            Abyssal Foil Skill Pack
          </h2>
          <p className="mt-1 text-[11px] text-rose-100/70 max-w-[280px] leading-snug">
            Slice the crimson seal open in real time to reveal 3 tactical skills.
          </p>

          {/* Dark Fantasy Pack Artwork Preview + 3s Metallic Sheen Sweep */}
          <div className="relative mt-4 mb-3 flex items-center justify-center">
            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      scale: [0.94, 1.12, 0.94],
                      opacity: [0.35, 0.7, 0.35],
                    }
              }
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                background:
                  'radial-gradient(circle, rgba(220,38,38,0.45) 0%, transparent 72%)',
              }}
              className="gpu-accelerated pointer-events-none absolute w-44 h-56 rounded-full"
            />
            <motion.button
              type="button"
              onClick={openPackStage}
              whileHover={{ scale: 1.04, y: -4 }}
              whileTap={{ scale: 0.96, y: 3 }}
              aria-label="Open Abyssal Foil Skill Pack slice ritual"
              data-testid="market-pack-preview-btn"
              className="gpu-accelerated relative w-[150px] sm:w-[164px] aspect-[2/3] rounded-2xl overflow-hidden border border-amber-400/55 shadow-[0_18px_42px_rgba(0,0,0,0.92),0_0_22px_rgba(220,38,38,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <img
                src={packArtworkUrl}
                alt="THE TIDE Abyssal Foil Booster Pack"
                className="w-full h-full object-cover pointer-events-none"
              />
              {/* 3-Second Metallic Sheen Sweep */}
              <span
                aria-hidden="true"
                data-testid="pack-metallic-sheen"
                className="pack-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-amber-100/55 to-transparent"
              />
            </motion.button>
          </div>
        </div>

        <div className="relative z-10 mt-2 flex items-center justify-between gap-3 pt-3 border-t border-amber-400/20">
          <div className="flex items-center gap-1.5 text-xs font-black italic text-amber-200 tabular-nums">
            <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            Free · 0 Coins
          </div>
          <motion.button
            type="button"
            data-testid="market-rip-pack-btn"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95, y: 5 }}
            onClick={openPackStage}
            className="gpu-accelerated px-4 py-2.5 rounded-full bg-gradient-to-r from-red-700 via-red-600 to-amber-500 text-white text-xs font-black uppercase tracking-[0.16em] inline-flex items-center gap-1.5 border border-amber-300/45 shadow-[0_6px_0_rgba(69,10,10,0.95),0_0_20px_rgba(220,38,38,0.45)] hover:brightness-110 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
            Rip Pack
          </motion.button>
        </div>
      </section>

      {typeof document !== 'undefined'
        ? createPortal(ceremonyOverlay, document.body)
        : null}
    </>
  );
};
