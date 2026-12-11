import React from 'react';
import { motion } from 'motion/react';
import { Minus, Square, X } from 'lucide-react';
import { OpponentStigmaBadge } from '../types';
import { StigmaIcon } from './StigmaIcon';

interface OrvSystemWindowLine {
  label?: string;
  value: string;
}

export interface OrvSystemWindowAction {
  id: string;
  label: string;
  sublabel?: string;
  tone?: 'danger' | 'mercy' | 'primary';
  onClick: () => void;
}

export type OrvSystemWindowVariant =
  | 'cyan'
  | 'judgment'
  | 'cursed-stigma'
  | 'blessed-stigma'
  | 'legendary-stigma';

interface OrvSystemWindowProps {
  title?: string;
  systemTag?: string;
  variant?: OrvSystemWindowVariant;
  lines?: OrvSystemWindowLine[];
  buttonLabel?: string;
  onAccept?: () => void;
  onClose?: () => void;
  actions?: OrvSystemWindowAction[];
  requireChoice?: boolean;
  /** Pre-battle opponent Stigma icons ONLY (NO effect descriptions!) */
  stigmaBadges?: OpponentStigmaBadge[];
}

const DEFAULT_LINES: OrvSystemWindowLine[] = [
  { label: 'CATEGORY', value: 'Main' },
  { label: 'CLEAR CONDITION', value: 'Defeat the opponent' },
  { label: 'FAILURE', value: 'Death' },
];

export const OrvSystemWindow: React.FC<OrvSystemWindowProps> = ({
  title = 'MAIN SCENARIO #1',
  systemTag = '<STAR STREAM // SYS>',
  variant = 'cyan',
  lines = DEFAULT_LINES,
  buttonLabel = 'ACCEPT',
  onAccept,
  onClose,
  actions,
  requireChoice = false,
  stigmaBadges,
}) => {
  const handleDismiss = requireChoice ? undefined : (onClose ?? onAccept);
  const isJudgment = variant === 'judgment';
  const isCursed = variant === 'cursed-stigma';
  const isBlessed = variant === 'blessed-stigma';
  const isLegendary = variant === 'legendary-stigma';

  const outerDropShadow = isCursed
    ? 'drop-shadow(0 0 26px rgba(255, 255, 255, 0.55))'
    : isBlessed
      ? 'drop-shadow(0 0 28px rgba(251, 191, 36, 0.85)) drop-shadow(0 0 54px rgba(245, 158, 11, 0.55))'
      : isLegendary
        ? 'drop-shadow(0 0 26px rgba(236, 72, 153, 0.72)) drop-shadow(0 0 48px rgba(34, 211, 238, 0.65))'
        : isJudgment
          ? 'drop-shadow(0 0 24px rgba(244, 63, 94, 0.55)) drop-shadow(0 0 46px rgba(0, 200, 255, 0.4))'
          : 'drop-shadow(0 0 24px rgba(0, 200, 255, 0.65)) drop-shadow(0 0 50px rgba(0, 200, 255, 0.45))';

  const outerBorderColor = isBlessed
    ? 'bg-amber-300'
    : isLegendary
      ? 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-200'
      : 'bg-white/90';

  const bodyBgClass = isCursed
    ? 'bg-black border-white text-white'
    : isBlessed
      ? 'bg-gradient-to-br from-amber-950 via-yellow-900/95 to-amber-950 border-amber-300 text-amber-50'
      : isLegendary
        ? 'bg-slate-950 border-cyan-300 text-white'
        : isJudgment
          ? 'bg-slate-950/95 border-white/80 text-white'
          : 'bg-cyan-950/92 border-white/80 text-white';

  const bodyShadow = isCursed
    ? '0 0 42px rgba(255, 255, 255, 0.35), inset 0 0 24px rgba(255, 255, 255, 0.12)'
    : isBlessed
      ? '0 0 54px rgba(251, 191, 36, 0.68), inset 0 0 28px rgba(254, 240, 138, 0.36)'
      : isLegendary
        ? '0 0 48px rgba(34, 211, 238, 0.65), 0 0 70px rgba(232, 121, 249, 0.4), inset 0 0 24px rgba(34, 211, 238, 0.3)'
        : isJudgment
          ? '0 0 50px rgba(244, 63, 94, 0.45), inset 0 0 22px rgba(255, 255, 255, 0.22), inset 0 0 48px rgba(0, 200, 255, 0.25)'
          : '0 0 50px rgba(0, 200, 255, 0.6), inset 0 0 20px rgba(255, 255, 255, 0.3), inset 0 0 44px rgba(0, 200, 255, 0.28)';

  const tagColor = isCursed
    ? 'text-white'
    : isBlessed
      ? 'text-amber-200'
      : isLegendary
        ? 'text-fuchsia-200'
        : isJudgment
          ? 'text-rose-200'
          : 'text-cyan-100';

  const controlBtnClass = isCursed
    ? 'bg-black border-white text-white'
    : isBlessed
      ? 'bg-amber-500/25 border-amber-200 text-amber-100'
      : isLegendary
        ? 'bg-fuchsia-500/25 border-cyan-200 text-white'
        : 'bg-cyan-400/20 border-white/80 text-white';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      className="fixed inset-0 z-[120] bg-slate-950/90 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="orv-scenario-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: 1,
          scale: 1,
          x: isCursed
            ? [-18, 18, -14, 14, -8, 8, 0]
            : [-15, 15, -10, 10, -5, 5, 0],
        }}
        exit={{
          opacity: 0,
          scale: 0.92,
          x: [0, -14, 14, 0],
          transition: { duration: 0.16, ease: 'linear' },
        }}
        transition={{
          opacity: { duration: 0.18, ease: 'easeOut' },
          scale: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
          x: {
            duration: 0.4,
            times: [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1],
            ease: 'linear',
          },
        }}
        className={`relative w-full max-w-[366px] ${
          isLegendary ? 'stigma-legendary-jitter' : ''
        }`}
      >
        <div className="relative" style={{ filter: outerDropShadow }}>
          <div className={`orv-window-clip p-[2px] ${outerBorderColor}`}>
            <div
              className={`relative orv-window-clip border-2 px-5 pt-4 pb-5 overflow-hidden ${bodyBgClass}`}
              style={{ boxShadow: bodyShadow }}
            >
              {/* Scanline / Corrupted Texture Overlay */}
              {!isCursed && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 z-0 ${
                    isLegendary ? 'stigma-corrupted-scanlines' : ''
                  }`}
                  style={
                    isLegendary
                      ? undefined
                      : isBlessed
                        ? {
                            backgroundImage:
                              'linear-gradient(135deg, rgba(254,240,138,0.22) 0%, rgba(245,158,11,0.14) 50%, rgba(120,53,15,0.28) 100%)',
                          }
                        : {
                            backgroundImage: isJudgment
                              ? 'linear-gradient(135deg, rgba(244,63,94,0.18) 0%, rgba(0,210,255,0.12) 48%, rgba(15,23,42,0.4) 100%), repeating-linear-gradient(0deg, rgba(165,243,252,0.06) 0px, rgba(165,243,252,0.06) 1px, transparent 1px, transparent 4px)'
                              : 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(0,210,255,0.08) 38%, rgba(6,78,120,0.18) 100%), repeating-linear-gradient(0deg, rgba(165,243,252,0.06) 0px, rgba(165,243,252,0.06) 1px, transparent 1px, transparent 4px)',
                          }
                  }
                />
              )}

              {/* Brief Flash Overlay Upon Materialization */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.85, 0] }}
                transition={{
                  duration: 0.24,
                  times: [0, 0.25, 1],
                  ease: 'easeOut',
                }}
                className={`pointer-events-none absolute inset-0 z-30 ${
                  isBlessed ? 'bg-amber-200' : 'bg-white'
                }`}
              />

              {/* Top Bar */}
              <div className="relative z-10 flex items-center justify-between gap-2 pb-2">
                <span
                  className={`font-mono text-[10px] font-bold uppercase tracking-[0.22em] ${tagColor} ${
                    isLegendary ? 'stigma-chromatic-text' : ''
                  }`}
                >
                  {systemTag}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!handleDismiss}
                    onClick={handleDismiss}
                    aria-label="Minimize system window"
                    className={`w-6 h-6 rounded-none border flex items-center justify-center transition-all ${controlBtnClass} ${
                      handleDismiss ? 'hover:opacity-80 cursor-pointer' : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden="true" />
                  </button>
                  <div
                    aria-hidden="true"
                    className={`w-6 h-6 rounded-none border flex items-center justify-center ${controlBtnClass}`}
                  >
                    <Square className="w-3 h-3" strokeWidth={2.4} />
                  </div>
                  <button
                    type="button"
                    disabled={!handleDismiss}
                    onClick={handleDismiss}
                    aria-label="Close system window"
                    className={`w-6 h-6 rounded-none border flex items-center justify-center transition-all ${controlBtnClass} ${
                      handleDismiss ? 'hover:opacity-80 cursor-pointer' : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Cinematic Title */}
              <h2
                id="orv-scenario-title"
                className={`relative z-10 mt-2 font-crest text-[20px] font-black uppercase tracking-[0.2em] text-left leading-tight ${
                  isBlessed ? 'text-amber-200' : 'text-white'
                } ${isLegendary ? 'stigma-chromatic-text' : ''}`}
              >
                {title}
              </h2>

              <div
                className={`relative z-10 my-3.5 h-[3px] w-full ${
                  isBlessed
                    ? 'bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : isLegendary
                      ? 'bg-gradient-to-r from-cyan-300 via-white to-fuchsia-400'
                      : 'bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]'
                }`}
              />

              {/* Structured Lines */}
              <div className="relative z-10 space-y-2.5 text-left font-mono text-xs text-white leading-relaxed">
                {lines.map((line, index) => (
                  <p key={index} className="tracking-wide">
                    {line.label ? (
                      <>
                        <span className="font-bold uppercase tracking-[0.08em]">
                          {line.label}:
                        </span>{' '}
                        <span className="font-semibold">{line.value}</span>
                      </>
                    ) : (
                      <span className="font-bold">{line.value}</span>
                    )}
                  </p>
                ))}
              </div>

              {/* Opponent Stigma Icons ONLY (Pre-Battle System Warning — Zero Effect Descriptions) */}
              {stigmaBadges && stigmaBadges.length > 0 && (
                <div className="relative z-10 mt-3.5 pt-3 border-t border-white/20">
                  <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-200 mb-2">
                    DETECTED OPPONENT STIGMA SEALS
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {stigmaBadges.map((badge) => (
                      <div
                        key={badge.id}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/25"
                      >
                        <StigmaIcon iconKey={badge.iconKey} type={badge.type} size="sm" />
                        <span className="font-crest text-xs font-extrabold uppercase tracking-wider text-white">
                          {badge.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              {actions && actions.length > 0 ? (
                <div className="relative z-10 mt-5 grid grid-cols-2 gap-2.5">
                  {actions.map((action) => {
                    const toneClass =
                      action.tone === 'danger'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-200 shadow-[0_0_24px_rgba(244,63,94,0.65)]'
                        : action.tone === 'mercy'
                          ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 border-white shadow-[0_0_24px_rgba(34,211,238,0.55)]'
                          : 'bg-white hover:bg-cyan-50 text-black border-white shadow-[0_0_24px_rgba(255,255,255,0.55)]';

                    return (
                      <motion.button
                        key={action.id}
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ y: 2, scale: 0.97 }}
                        onClick={action.onClick}
                        className={`py-3 px-2 rounded-none border-2 font-mono flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${toneClass}`}
                      >
                        <span className="text-xs font-black uppercase tracking-[0.26em] leading-none">
                          {action.label}
                        </span>
                        {action.sublabel && (
                          <span className="text-[9px] font-bold tracking-wide opacity-90 leading-tight text-center">
                            {action.sublabel}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ y: 2, scale: 0.98 }}
                  onClick={onAccept}
                  className={`relative z-10 mt-6 w-full py-3 rounded-none font-mono text-xs font-black uppercase tracking-[0.3em] border-2 cursor-pointer ${
                    isCursed
                      ? 'bg-white text-black border-white'
                      : isBlessed
                        ? 'bg-amber-300 text-amber-950 border-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.7)]'
                        : isLegendary
                          ? 'bg-cyan-300 text-slate-950 border-white shadow-[0_0_24px_rgba(34,211,238,0.7)]'
                          : 'bg-white text-black border-white shadow-[0_0_24px_rgba(255,255,255,0.55)]'
                  }`}
                >
                  {buttonLabel}
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
