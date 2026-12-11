import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, Swords, X } from 'lucide-react';
import { Character } from '../types';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import { CharacterCard } from './CharacterCard';

interface PvpMatchmakingModalProps {
  playerCharacter: Character;
  matchedOpponent: Character;
  onMatchReady: () => void;
  onCancel: () => void;
}

const RuneRingOuterSvg: React.FC = () => (
  <svg
    viewBox="0 0 320 320"
    aria-hidden="true"
    className="w-full h-full overflow-visible"
    style={{
      filter: 'drop-shadow(0 0 18px rgba(0, 229, 255, 0.78))',
    }}
  >
    <circle
      cx="160"
      cy="160"
      r="146"
      fill="none"
      stroke="rgba(0, 229, 255, 0.75)"
      strokeWidth="2.2"
      strokeDasharray="14 6 4 6"
    />
    <circle
      cx="160"
      cy="160"
      r="130"
      fill="none"
      stroke="rgba(165, 243, 252, 0.45)"
      strokeWidth="1"
      strokeDasharray="3 8"
    />
    <polygon
      points="160,12 290,235 30,235"
      fill="none"
      stroke="rgba(34, 211, 238, 0.45)"
      strokeWidth="1.2"
    />
    <polygon
      points="160,308 290,85 30,85"
      fill="none"
      stroke="rgba(34, 211, 238, 0.35)"
      strokeWidth="1.2"
    />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x = 160 + Math.cos(rad) * 146;
      const y = 160 + Math.sin(rad) * 146;
      return (
        <g key={deg} transform={`translate(${x}, ${y}) rotate(${deg})`}>
          <polygon points="0,-6 5,0 0,6 -5,0" fill="#67e8f9" />
        </g>
      );
    })}
  </svg>
);

const RuneRingInnerSvg: React.FC = () => (
  <svg
    viewBox="0 0 260 260"
    aria-hidden="true"
    className="w-full h-full overflow-visible"
    style={{
      filter: 'drop-shadow(0 0 20px rgba(244, 63, 94, 0.85))',
    }}
  >
    <circle
      cx="130"
      cy="130"
      r="116"
      fill="none"
      stroke="rgba(244, 63, 94, 0.85)"
      strokeWidth="2.4"
      strokeDasharray="10 5 2 5"
    />
    <circle
      cx="130"
      cy="130"
      r="102"
      fill="none"
      stroke="rgba(251, 113, 133, 0.45)"
      strokeWidth="1.2"
    />
    <rect
      x="48"
      y="48"
      width="164"
      height="164"
      fill="none"
      stroke="rgba(244, 63, 94, 0.4)"
      strokeWidth="1.2"
    />
    <rect
      x="48"
      y="48"
      width="164"
      height="164"
      transform="rotate(45 130 130)"
      fill="none"
      stroke="rgba(251, 113, 133, 0.35)"
      strokeWidth="1.2"
    />
    {[0, 60, 120, 180, 240, 300].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x = 130 + Math.cos(rad) * 116;
      const y = 130 + Math.sin(rad) * 116;
      return (
        <circle key={deg} cx={x} cy={y} r="3.5" fill="#fb7185" />
      );
    })}
  </svg>
);

export const PvpMatchmakingModal: React.FC<PvpMatchmakingModalProps> = ({
  playerCharacter,
  matchedOpponent,
  onMatchReady,
  onCancel,
}) => {
  const [phase, setPhase] = useState<'searching' | 'found'>('searching');
  const [clashFlash, setClashFlash] = useState(false);
  const [clashShake, setClashShake] = useState(false);

  useEffect(() => {
    const foundTimer = window.setTimeout(() => {
      setPhase('found');
      setClashFlash(true);
      setClashShake(true);
      playSoundEffect('clang');
      triggerHapticImpact('heavy');
    }, 1850);

    const flashOffTimer = window.setTimeout(() => {
      setClashFlash(false);
    }, 2180);

    const shakeOffTimer = window.setTimeout(() => {
      setClashShake(false);
    }, 2480);

    return () => {
      window.clearTimeout(foundTimer);
      window.clearTimeout(flashOffTimer);
      window.clearTimeout(shakeOffTimer);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Star Stream Matchmaking Summoning"
      data-testid="pvp-matchmaking-modal"
      data-phase={phase}
      className="fixed inset-0 z-[125] bg-[#05030b] flex items-center justify-center overflow-hidden"
    >
      {/* Dark Dungeon Background + Heavy Vignette Edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 scale-105 opacity-90"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(124, 58, 237, 0.28) 0%, rgba(14, 165, 233, 0.12) 45%, #05030b 90%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(26, 11, 46, 0.35) 12%, rgba(5, 3, 12, 0.88) 65%, rgba(0, 0, 0, 0.99) 100%)',
        }}
      />

      {/* Full-Screen White Impact Flash When Match Found */}
      <AnimatePresence>
        {clashFlash && (
          <motion.div
            key="matchmaking-white-flash"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32, times: [0, 0.2, 1], ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-[160] bg-white"
          />
        )}
      </AnimatePresence>

      {/* Main Summoning / Clash Stage with Massive Screen Shake on Slam */}
      <motion.div
        animate={
          clashShake
            ? {
                x: [0, -16, 16, -13, 12, -8, 6, 0],
                y: [0, 12, -11, 10, -8, 5, -3, 0],
                scale: [1.03, 0.98, 1.02, 1],
              }
            : { x: 0, y: 0, scale: 1 }
        }
        transition={{ duration: 0.56, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-[430px] h-[100dvh] sm:h-auto sm:min-h-[680px] px-4 py-6 flex flex-col items-center justify-between text-center"
      >
        {/* Top Minimal Title + Cancel */}
        <div className="w-full flex items-center justify-between gap-2">
          <div className="text-left">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-cyan-300/90">
              STAR STREAM ARENA
            </p>
            <h2 className="font-crest text-lg font-extrabold uppercase tracking-[0.14em] text-amber-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              {phase === 'searching' ? 'SUMMONING RITE' : 'CHALLENGER CLASH'}
            </h2>
          </div>

          {phase === 'searching' && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                triggerHapticImpact('light');
                onCancel();
              }}
              aria-label="Cancel matchmaking"
              className="w-10 h-10 rounded-full bg-[#1A0B2E]/80 backdrop-blur-xl border border-white/20 flex items-center justify-center text-white hover:bg-white/15 cursor-pointer shadow-[0_10px_28px_rgba(0,0,0,0.75)]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </motion.button>
          )}
        </div>

        {/* Center Summoning Circle & Opponent Top-Slam Duel */}
        <div className="relative flex-1 w-full flex flex-col items-center justify-center my-2">
          {phase === 'searching' ? (
            <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[320px] sm:h-[320px]">
              {/* Massive Counter-Rotating Cyan & Crimson SVG Runes (10s infinite loop) */}
              <motion.div
                data-testid="rune-ring-cyan"
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute inset-0"
              >
                <RuneRingOuterSvg />
              </motion.div>

              <motion.div
                data-testid="rune-ring-crimson"
                animate={{ rotate: -360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute inset-6 sm:inset-7"
              >
                <RuneRingInnerSvg />
              </motion.div>

              {/* Ambient Pulsing Aura Behind Floating Player Card */}
              <motion.div
                aria-hidden="true"
                animate={{ scale: [0.95, 1.12, 0.95], opacity: [0.65, 0.98, 0.65] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute w-40 h-56 rounded-full blur-2xl bg-gradient-to-tr from-cyan-500/45 via-fuchsia-500/30 to-rose-500/45"
              />

              {/* Floating Pulsing Player Character Card */}
              <motion.div
                animate={{ y: [0, -8, 0], scale: [1, 1.025, 1] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                className="relative z-20 w-[112px] sm:w-[128px] shadow-[0_20px_50px_rgba(0,0,0,0.9)]"
              >
                <CharacterCard character={playerCharacter} />
              </motion.div>
            </div>
          ) : (
            <div className="relative w-full flex flex-col items-center justify-center gap-3">
              {/* Frozen Halted Runes Background */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-45"
              >
                <div className="w-[300px] h-[300px] relative">
                  <div className="absolute inset-0">
                    <RuneRingOuterSvg />
                  </div>
                  <div className="absolute inset-7">
                    <RuneRingInnerSvg />
                  </div>
                </div>
              </div>

              {/* Opponent Card Violently Slams Down From Top of Screen */}
              <motion.div
                data-testid="matchmaking-opponent-slam"
                initial={{ y: -420, scale: 1.45, opacity: 0, rotate: -6 }}
                animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 560,
                  damping: 22,
                  mass: 0.9,
                }}
                className="relative z-30 flex flex-col items-center"
              >
                <div className="w-[116px] sm:w-[128px] shadow-[0_24px_60px_rgba(244,63,94,0.65)]">
                  <CharacterCard character={matchedOpponent} />
                </div>
                <div className="mt-1.5 px-3 py-1 rounded-full bg-[#1A0B2E]/85 backdrop-blur-xl border border-rose-400/50 shadow-[0_12px_30px_rgba(0,0,0,0.85)]">
                  <p className="font-crest text-xs font-extrabold uppercase tracking-wider text-rose-200">
                    {matchedOpponent.name}
                  </p>
                </div>
              </motion.div>

              {/* Center VS Shock Emblem */}
              <motion.div
                initial={{ scale: 2.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.12, type: 'spring', stiffness: 460, damping: 18 }}
                className="relative z-40 my-0.5 flex items-center gap-3"
              >
                <span className="h-[1px] w-12 bg-gradient-to-r from-transparent via-amber-300 to-transparent" />
                <span className="font-crest italic text-3xl font-black tracking-[0.18em] text-amber-300 drop-shadow-[0_0_24px_rgba(251,191,36,0.95)]">
                  VS
                </span>
                <span className="h-[1px] w-12 bg-gradient-to-r from-transparent via-amber-300 to-transparent" />
              </motion.div>

              {/* Player Card Grounded Below Clash */}
              <motion.div
                initial={{ y: 40, opacity: 0.7 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="relative z-30 flex flex-col items-center"
              >
                <div className="w-[104px] sm:w-[116px] shadow-[0_20px_50px_rgba(0,229,255,0.45)]">
                  <CharacterCard character={playerCharacter} />
                </div>
                <div className="mt-1.5 px-3 py-0.5 rounded-full bg-[#1A0B2E]/85 backdrop-blur-xl border border-cyan-400/45">
                  <p className="font-crest text-[11px] font-extrabold uppercase tracking-wider text-cyan-200">
                    {playerCharacter.name}
                  </p>
                </div>
              </motion.div>
            </div>
          )}
        </div>

        {/* Bottom System Message (No Loading Bar!) OR Clash Proceed Actions */}
        <div className="w-full space-y-3">
          {phase === 'searching' ? (
            <>
              <motion.div
                animate={{ opacity: [0.78, 1, 0.78] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full rounded-2xl bg-[#1A0B2E]/80 backdrop-blur-xl border border-cyan-300/45 px-4 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_26px_rgba(0,229,255,0.28)]"
              >
                <p
                  data-testid="matchmaking-system-msg"
                  className="font-mono text-xs font-bold tracking-wide text-cyan-200 drop-shadow-[0_0_12px_rgba(34,211,238,0.85)]"
                >
                  [SYSTEM]: Scanning the Star Stream for an opponent...
                </p>
              </motion.div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  triggerHapticImpact('light');
                  onCancel();
                }}
                className="px-6 min-h-[42px] rounded-full bg-[#1A0B2E]/80 backdrop-blur-xl hover:bg-white/15 border border-white/20 text-xs font-bold uppercase tracking-widest text-white/90 cursor-pointer shadow-[0_12px_30px_rgba(0,0,0,0.8)]"
              >
                Abort Summon
              </motion.button>
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-2.5 w-full"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  triggerHapticImpact('light');
                  onCancel();
                }}
                className="px-5 min-h-[48px] rounded-full bg-[#1A0B2E]/80 backdrop-blur-xl hover:bg-white/15 border border-white/20 text-xs font-bold uppercase tracking-wider text-white cursor-pointer shadow-[0_16px_36px_rgba(0,0,0,0.85)]"
              >
                Back
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  triggerHapticImpact('light');
                  onMatchReady();
                }}
                className="flex-1 min-h-[48px] px-5 rounded-full bg-gradient-to-r from-[#00E5FF] via-cyan-300 to-sky-400 text-slate-950 font-crest text-xs font-black uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 shadow-[0_16px_40px_rgba(0,229,255,0.45)] cursor-pointer"
              >
                <Swords className="w-4 h-4" aria-hidden="true" />
                <span>Enter Scenario</span>
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              </motion.button>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
