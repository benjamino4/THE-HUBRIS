import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Crown,
  Flame,
  HeartHandshake,
  RefreshCw,
  RotateCcw,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  AlignmentState,
  Character,
  StoryState,
  WeeklyBiography,
} from '../types';
import { GIANT_STORIES } from '../data/stories';
import {
  computeAlignmentSliderBaseline,
  evaluateAlignmentMeter,
} from '../utils/alignmentMeter';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import { BUTCHER_THRESHOLD, MERCIFUL_THRESHOLD } from '../utils/survivalSystem';

interface PlayerProfileProps {
  username: string;
  character: Character;
  wins: number;
  losses: number;
  winRate: number;
  xp: number;
  xpPerLevel: number;
  pvmVictories: number;
  activeUnspentStatPoints: number;
  alignment: AlignmentState;
  weeklyBiography: WeeklyBiography;
  storyState?: StoryState;
  onOpenStories?: () => void;
  onRefreshBiography: () => void;
  onOpenStatUpgrade: () => void;
  onClose: () => void;
}

const PARTICLE_SEEDS = [
  { id: 0, left: '12%', delay: 0, duration: 2.1, size: 5 },
  { id: 1, left: '24%', delay: 0.35, duration: 2.5, size: 4 },
  { id: 2, left: '38%', delay: 0.15, duration: 1.9, size: 6 },
  { id: 3, left: '52%', delay: 0.55, duration: 2.3, size: 4 },
  { id: 4, left: '66%', delay: 0.2, duration: 2.0, size: 5 },
  { id: 5, left: '78%', delay: 0.65, duration: 2.4, size: 4 },
  { id: 6, left: '88%', delay: 0.4, duration: 2.2, size: 6 },
];

export const PlayerProfile: React.FC<PlayerProfileProps> = ({
  username,
  character,
  wins,
  losses,
  winRate,
  xp,
  xpPerLevel,
  pvmVictories,
  activeUnspentStatPoints,
  alignment,
  weeklyBiography,
  storyState,
  onOpenStories,
  onRefreshBiography,
  onOpenStatUpgrade,
  onClose,
}) => {
  const baselineVal = useMemo(
    () => computeAlignmentSliderBaseline(alignment),
    [alignment]
  );
  const [sliderValue, setSliderValue] = useState<number>(baselineVal);
  const [shiftPulse, setShiftPulse] = useState(0);

  const meter = useMemo(
    () => evaluateAlignmentMeter(sliderValue, alignment),
    [sliderValue, alignment]
  );

  const isCustomPreview = sliderValue !== baselineVal;

  const handleSliderChange = (nextVal: number) => {
    setSliderValue(nextVal);
    setShiftPulse((n) => n + 1);
    triggerHapticImpact('light');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[115] bg-black/92 backdrop-blur-md flex items-center justify-center px-3 py-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Contender Profile and Judgment Alignment"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 14 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 14 }}
        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto no-scrollbar rounded-3xl bg-[#140724]/[0.98] backdrop-blur-2xl border border-white/20 border-t-white/35 text-white shadow-[0_24px_60px_rgba(0,0,0,0.95)] flex flex-col"
      >
        {/* ================================================================ */}
        {/* SPLIT-SCREEN TOP HALF: Glowing Circular Avatar + Gold Cinzel Name */}
        {/* ================================================================ */}
        <section
          aria-label="Incarnation Avatar and Identity"
          data-testid="profile-top-hero"
          className="relative px-4 pt-4 pb-5 bg-gradient-to-b from-[#2b124c]/95 via-[#1A0B2E]/90 to-[#110722]/95 border-b border-white/15 overflow-hidden shrink-0"
        >
          {/* Halo Backdrop Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl opacity-75"
            style={{
              background:
                meter.particleTone === 'crimson'
                  ? 'radial-gradient(circle, rgba(244,63,94,0.42) 0%, rgba(168,85,247,0.22) 48%, transparent 75%)'
                  : meter.particleTone === 'azure'
                    ? 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, rgba(168,85,247,0.22) 48%, transparent 75%)'
                    : 'radial-gradient(circle, rgba(251,191,36,0.36) 0%, rgba(56,189,248,0.25) 48%, transparent 75%)',
            }}
          />

          {/* Floating Back + Level Row */}
          <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                triggerHapticImpact('light');
                onClose();
              }}
              aria-label="Back from profile modal"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </motion.button>

            <span className="px-3 py-1 rounded-full bg-black/50 border border-amber-300/40 font-mono text-[10px] font-black uppercase tracking-[0.16em] text-amber-200 tabular-nums">
              Lv. {character.level} · {character.name}
            </span>
          </div>

          {/* Massive Glowing Circular Avatar Frame */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="relative flex items-center justify-center">
              {/* Outer Rotating Runic Halo Ring */}
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-dashed border-amber-300/60 shadow-[0_0_32px_rgba(34,211,238,0.35)] flex items-center justify-center"
              />
              {/* Glowing Circular Frame */}
              <div
                className="absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full p-[3px] shadow-[0_0_28px_rgba(251,191,36,0.45),0_0_46px_rgba(56,189,248,0.3)]"
                style={{
                  background:
                    'conic-gradient(from 0deg, #fde047, #38bdf8, #c084fc, #fb7185, #fde047)',
                }}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-violet-950 via-[#120726] to-black border-2 border-black/80 flex flex-col items-center justify-center">
                  <Crown className="w-7 h-7 sm:w-8 sm:h-8 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.75)]" aria-hidden="true" />
                  <span className="font-crest text-sm sm:text-base font-black uppercase tracking-[0.16em] text-white mt-0.5">
                    {username.slice(0, 2).toUpperCase() || 'KT'}
                  </span>
                </div>
              </div>
            </div>

            {/* Bold Gold Cinzel Display Name & Alignment Title */}
            <h2 className="mt-3 font-crest text-2xl sm:text-[26px] font-black uppercase tracking-[0.1em] text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 drop-shadow-[0_3px_14px_rgba(245,158,11,0.4)] truncate max-w-full">
              {username}
            </h2>
            <p className="mt-0.5 font-crest text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-200 drop-shadow-[0_2px_8px_rgba(34,211,238,0.45)]">
              {alignment.title}
            </p>
          </div>

          {/* Sleek 4-Metric Ribbon Inside Top Half */}
          <div className="relative z-10 mt-4 grid grid-cols-4 gap-1.5 text-center tabular-nums">
            <div className="rounded-xl bg-black/45 border border-white/15 px-1.5 py-2">
              <div className="flex items-center justify-center gap-1 text-[9px] font-bold uppercase text-white/55">
                <Trophy className="w-3 h-3 text-amber-300" aria-hidden="true" />
                WIN
              </div>
              <p className="mt-0.5 font-crest text-sm font-black text-white">
                {winRate}%
              </p>
            </div>

            <div className="rounded-xl bg-black/45 border border-white/15 px-1.5 py-2">
              <div className="flex items-center justify-center gap-1 text-[9px] font-bold uppercase text-white/55">
                <Award className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                W·L
              </div>
              <p className="mt-0.5 font-crest text-sm font-black text-white">
                {wins}-{losses}
              </p>
            </div>

            <div className="rounded-xl bg-black/45 border border-white/15 px-1.5 py-2">
              <div className="flex items-center justify-center gap-1 text-[9px] font-bold uppercase text-white/55">
                <Swords className="w-3 h-3 text-rose-400" aria-hidden="true" />
                PVM
              </div>
              <p className="mt-0.5 font-crest text-sm font-black text-white">
                {pvmVictories}
              </p>
            </div>

            <div className="rounded-xl bg-black/45 border border-white/15 px-1.5 py-2">
              <div className="flex items-center justify-center gap-1 text-[9px] font-bold uppercase text-white/55">
                <Flame className="w-3 h-3 text-orange-400" aria-hidden="true" />
                XP
              </div>
              <p className="mt-0.5 font-crest text-[11px] font-black text-white leading-tight pt-0.5">
                {xp}/{xpPerLevel}
              </p>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SPLIT-SCREEN BOTTOM HALF: Kill vs. Mercy Interactive Sword Scale */}
        {/* ================================================================ */}
        <div className="p-4 space-y-3.5 bg-gradient-to-b from-[#150926]/95 to-[#0b0518]/98">
          <section
            aria-label="Kill versus Mercy Alignment Meter"
            data-testid="profile-alignment-meter"
            className="relative rounded-2xl overflow-hidden border border-white/20 p-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.65)]"
            style={{
              background: `linear-gradient(90deg, rgba(14,116,144,0.85) 0%, rgba(12,74,110,0.72) ${Math.max(12, meter.azureRatioPct - 10)}%, rgba(136,19,55,0.82) ${Math.min(88, 100 - meter.crimsonRatioPct + 12)}%, rgba(153,27,27,0.92) 100%)`,
            }}
          >
            {/* Dynamic Reactive Embers / Mist Particles When Slider Shifts */}
            <div
              key={`particles-${shiftPulse}-${meter.particleTone}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              {PARTICLE_SEEDS.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{ y: 26, opacity: 0.9, scale: 0.8 }}
                  animate={{ y: -28, opacity: 0, scale: 1.35 }}
                  transition={{
                    duration: p.duration,
                    delay: p.delay * 0.4,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                  style={{
                    left: p.left,
                    bottom: '6px',
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    background:
                      meter.particleTone === 'crimson'
                        ? '#fb7185'
                        : meter.particleTone === 'azure'
                          ? '#67e8f9'
                          : '#fde047',
                    boxShadow:
                      meter.particleTone === 'crimson'
                        ? '0 0 12px rgba(251,113,133,0.95)'
                        : meter.particleTone === 'azure'
                          ? '0 0 12px rgba(103,232,249,0.95)'
                          : '0 0 12px rgba(253,224,71,0.9)',
                  }}
                  className="absolute rounded-full"
                />
              ))}
            </div>

            {/* Meter Header + Reset Sync Pill */}
            <div className="relative z-10 flex items-center justify-between gap-2 mb-2.5">
              <div>
                <span className="block font-mono text-[9px] font-black uppercase tracking-[0.2em] text-white/75">
                  JUDGMENT ALIGNMENT
                </span>
                <p className="font-crest text-sm font-black uppercase tracking-wider text-amber-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                  {meter.stanceTitle}
                </p>
              </div>

              {isCustomPreview ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticImpact('light');
                    setSliderValue(baselineVal);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 hover:bg-black/80 border border-amber-300/50 text-[9px] font-black uppercase tracking-wider text-amber-200 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
                  Sync Record
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-black/45 border border-white/20 font-mono text-[9px] font-bold uppercase tracking-wider text-white/85 shrink-0">
                  Live Stance
                </span>
              )}
            </div>

            {/* Recorded Counts Row */}
            <div className="relative z-10 flex items-center justify-between text-[11px] font-bold mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-950/75 border border-cyan-300/40 text-cyan-100">
                <HeartHandshake className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                MERCY · <strong className="font-mono">{alignment.mercies}</strong>
              </span>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-950/75 border border-rose-300/40 text-rose-100">
                KILL · <strong className="font-mono">{alignment.kills}</strong>
                <Skull className="w-3.5 h-3.5 text-rose-300" aria-hidden="true" />
              </span>
            </div>

            {/* Interactive Physical Sword / Balance Scale Slider */}
            <div className="relative z-10 py-3">
              {/* Glowing Split Track */}
              <div className="relative h-3 rounded-full bg-black/65 border border-white/25 overflow-hidden shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)]">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-400 via-sky-500 to-indigo-400 transition-all duration-150"
                  style={{ width: `${meter.azureRatioPct}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0 bg-gradient-to-l from-rose-500 via-red-600 to-amber-500 transition-all duration-150"
                  style={{ width: `${meter.crimsonRatioPct}%` }}
                />
              </div>

              {/* Balancing Physical Sword / Scale Fulcrum Thumb */}
              <div
                aria-hidden="true"
                style={{ left: `calc(${meter.sliderValue}% - 22px)` }}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center transition-[left] duration-100"
              >
                <div
                  style={{ transform: `rotate(${meter.swordTiltDeg}deg)` }}
                  className="w-10 h-10 rounded-full bg-[#1A0B2E] border-2 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.8),inset_0_0_10px_rgba(255,255,255,0.25)] flex items-center justify-center transition-transform duration-150"
                >
                  {/* Custom Glowing Balancing Sword SVG */}
                  <svg
                    viewBox="0 0 36 36"
                    className="w-7 h-7"
                    fill="none"
                  >
                    <path
                      d="M18 4 L21 18 L18 22 L15 18 Z"
                      fill={
                        meter.particleTone === 'crimson'
                          ? '#fda4af'
                          : meter.particleTone === 'azure'
                            ? '#a5f3fc'
                            : '#fef08a'
                      }
                    />
                    <path
                      d="M7 20 H29"
                      stroke="#fbbf24"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="7" cy="24" r="2.2" fill="#38bdf8" />
                    <circle cx="29" cy="24" r="2.2" fill="#fb7185" />
                    <path
                      d="M18 22 V31"
                      stroke="#fbbf24"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Real Accessible Range Control Overlay */}
              <input
                type="range"
                min={0}
                max={100}
                value={sliderValue}
                data-testid="kill-mercy-slider"
                aria-label="Kill versus Mercy balance meter"
                onChange={(e) => handleSliderChange(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
              />
            </div>

            <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-white/75">
              <span>{MERCIFUL_THRESHOLD} Mercy → The Merciful</span>
              <span>{BUTCHER_THRESHOLD} Kills → The Butcher</span>
            </div>
          </section>

          {/* WEEKLY BIOGRAPHY AS TORN GLOWING PARCHMENT */}
          <section
            aria-label="Weekly System Biography"
            data-testid="profile-weekly-biography"
            className="torn-parchment p-4 text-slate-900"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <BookOpen className="w-3.5 h-3.5 text-amber-900 shrink-0" aria-hidden="true" />
                <span className="font-crest text-[11px] font-black uppercase tracking-[0.14em] text-amber-950 truncate">
                  WEEKLY CHRONICLE
                </span>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  triggerHapticImpact('light');
                  playSoundEffect('chime');
                  onRefreshBiography();
                }}
                aria-label="Regenerate weekly biography"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-950/90 hover:bg-amber-900 text-amber-100 text-[9px] font-bold uppercase tracking-wider cursor-pointer shrink-0 shadow-sm"
              >
                <RefreshCw className="w-2.5 h-2.5" aria-hidden="true" />
                Season Sync
              </motion.button>
            </div>

            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-amber-900/75">
              {weeklyBiography.seasonLabel}
            </p>
            <p className="mt-1 font-crest text-xs font-black uppercase tracking-wider text-rose-950">
              {weeklyBiography.headline}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-900 font-semibold italic">
              “{weeklyBiography.text}”
            </p>
          </section>

          {/* Giant Stories (Fables) Accumulated */}
          {storyState && (
            <section
              aria-label="Giant Stories Accumulated"
              className="rounded-2xl bg-[#22103c]/75 border border-amber-400/35 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-crest text-[11px] font-black uppercase tracking-[0.14em] text-amber-200">
                  GIANT STORIES ({storyState.unlockedGiantStoryIds.length}/{GIANT_STORIES.length})
                </span>
                {onOpenStories && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticImpact('light');
                      onClose();
                      onOpenStories();
                    }}
                    className="text-[10px] font-bold uppercase tracking-wider text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                  >
                    Open Archive
                  </button>
                )}
              </div>
              {storyState.unlockedGiantStoryIds.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {storyState.unlockedGiantStoryIds.map((id) => {
                    const found = GIANT_STORIES.find((g) => g.id === id);
                    if (!found) return null;
                    return (
                      <li
                        key={id}
                        className="text-[11px] font-semibold text-white/90 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{found.title}</span>
                        <span className="shrink-0 font-mono text-[9px] text-emerald-300">
                          {found.grade}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-1 text-[11px] text-white/65">
                  Collect 5 matching Story Fragments from victories to awaken a Giant Story.
                </p>
              )}
            </section>
          )}

          {/* Recent Shattered / Spared Judgment Fates */}
          {alignment.recentJudgments.length > 0 && (
            <section
              aria-label="Recent Judgment Fates"
              className="rounded-2xl bg-black/40 border border-white/15 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.14em] text-white/70">
                <span>RECENT JUDGMENT LEDGER</span>
                <span className="font-mono text-rose-300">
                  {alignment.shatteredNftIds.length} Shattered
                </span>
              </div>
              {alignment.recentJudgments.slice(0, 3).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 text-[11px] py-1 border-t border-white/10 first:border-t-0"
                >
                  <span className="truncate text-white/90 font-semibold">
                    {entry.opponentName}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                      entry.choice === 'kill'
                        ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                        : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    }`}
                  >
                    {entry.choice === 'kill' ? 'NFT SHATTERED' : 'SPARED · +MERCY'}
                  </span>
                </div>
              ))}
            </section>
          )}

          {activeUnspentStatPoints > 0 && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                triggerHapticImpact('medium');
                onOpenStatUpgrade();
              }}
              className="w-full py-3 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-black font-crest text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_10px_28px_rgba(251,191,36,0.45)]"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Spend {activeUnspentStatPoints} Stat Points
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
