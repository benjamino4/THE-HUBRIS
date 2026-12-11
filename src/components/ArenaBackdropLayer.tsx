import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArenaBackdropConfig, ArenaOmenMotif } from '../types';

interface ArenaBackdropLayerProps {
  arena: ArenaBackdropConfig;
  compact?: boolean;
}

const renderOmenMotifSvg = (motif: ArenaOmenMotif, accentColor: string) => {
  switch (motif) {
    case 'blood-moon':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <circle
            cx="200"
            cy="165"
            r="96"
            fill="rgba(239,68,68,0.14)"
            stroke={accentColor}
            strokeOpacity="0.48"
            strokeWidth="2.5"
          />
          <circle cx="200" cy="165" r="72" fill="rgba(153,27,27,0.22)" />
          <path
            d="M40 520 L145 430 L185 450 L270 365 L370 500"
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.32"
            strokeWidth="2"
          />
        </svg>
      );
    case 'void-tear':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <path
            d="M210 35 L175 180 L235 280 L162 420 L225 540 L185 690"
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.62"
            strokeWidth="4"
          />
          <path
            d="M210 35 L190 190 L220 285 L178 425 L210 545 L185 690"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'starfall':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <line x1="65" y1="40" x2="215" y2="250" stroke={accentColor} strokeOpacity="0.55" strokeWidth="3" />
          <line x1="330" y1="60" x2="210" y2="290" stroke="#fde047" strokeOpacity="0.45" strokeWidth="2.2" />
          <line x1="120" y1="150" x2="275" y2="395" stroke={accentColor} strokeOpacity="0.4" strokeWidth="2" />
          <circle cx="215" cy="250" r="18" fill="rgba(251,146,60,0.28)" />
        </svg>
      );
    case 'glacial-rift':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <polygon
            points="200,90 250,240 200,390 150,240"
            fill="rgba(56,189,248,0.08)"
            stroke={accentColor}
            strokeOpacity="0.48"
            strokeWidth="2"
          />
          <polygon
            points="95,180 128,285 95,380 62,285"
            fill="rgba(186,230,253,0.06)"
            stroke="#bae6fd"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <polygon
            points="305,180 338,285 305,380 272,285"
            fill="rgba(186,230,253,0.06)"
            stroke="#bae6fd"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'astral-eye':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <path
            d="M45 215 Q200 105 355 215 Q200 325 45 215 Z"
            fill="rgba(250,204,21,0.08)"
            stroke={accentColor}
            strokeOpacity="0.52"
            strokeWidth="2"
          />
          <circle
            cx="200"
            cy="215"
            r="42"
            fill="rgba(244,63,94,0.16)"
            stroke={accentColor}
            strokeOpacity="0.65"
            strokeWidth="2"
          />
          <ellipse cx="200" cy="215" rx="9" ry="30" fill="#fef08a" fillOpacity="0.55" />
        </svg>
      );
    case 'mire-roots':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <path
            d="M15 620 Q95 450 55 280 Q40 190 95 110 M385 620 Q305 460 345 270 Q360 185 305 115"
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.38"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="130" cy="220" r="6" fill={accentColor} fillOpacity="0.45" />
          <circle cx="275" cy="180" r="5" fill={accentColor} fillOpacity="0.4" />
          <circle cx="200" cy="310" r="8" fill={accentColor} fillOpacity="0.25" />
        </svg>
      );
    case 'kraken-tentacles':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <path
            d="M30 560 C100 470, 60 320, 145 220 C165 195, 140 140, 115 160"
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.42"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M370 560 C300 470, 340 320, 255 220 C235 195, 260 140, 285 160"
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.42"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="200" cy="240" r="78" fill="none" stroke={accentColor} strokeOpacity="0.22" strokeDasharray="8 6" strokeWidth="2" />
        </svg>
      );
    case 'chimera-claws':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <path d="M85 115 L260 345" stroke={accentColor} strokeOpacity="0.58" strokeWidth="5" strokeLinecap="round" />
          <path d="M125 90 L300 320" stroke="#e9d5ff" strokeOpacity="0.48" strokeWidth="4" strokeLinecap="round" />
          <path d="M165 75 L340 305" stroke={accentColor} strokeOpacity="0.58" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'lich-crown':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <polygon
            points="125,210 148,130 180,175 200,105 220,175 252,130 275,210"
            fill="rgba(251,191,36,0.1)"
            stroke={accentColor}
            strokeOpacity="0.55"
            strokeWidth="2.5"
          />
          <circle cx="200" cy="245" r="56" fill="none" stroke="#cbd5e1" strokeOpacity="0.28" strokeDasharray="5 5" strokeWidth="1.5" />
        </svg>
      );
    case 'wyrm-wings':
      return (
        <svg viewBox="0 0 400 720" className="w-full h-full" aria-hidden="true">
          <path
            d="M200 220 L55 85 L35 235 L110 215 L155 290 Z"
            fill="rgba(244,63,94,0.14)"
            stroke={accentColor}
            strokeOpacity="0.5"
            strokeWidth="2.5"
          />
          <path
            d="M200 220 L345 85 L365 235 L290 215 L245 290 Z"
            fill="rgba(244,63,94,0.14)"
            stroke={accentColor}
            strokeOpacity="0.5"
            strokeWidth="2.5"
          />
          <circle cx="200" cy="180" r="64" fill="rgba(0,0,0,0.45)" stroke={accentColor} strokeOpacity="0.55" strokeWidth="2" />
        </svg>
      );
    default:
      return null;
  }
};

export const ArenaBackdropLayer: React.FC<ArenaBackdropLayerProps> = ({
  arena,
  compact = false,
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={arena.id}
          initial={{ opacity: 0, scale: compact ? 1.04 : 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 gpu-accelerated"
        >
          {arena.imageUrl && (
            <img
              src={arena.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              style={{ filter: arena.filterCss }}
              className="w-full h-full object-cover object-center"
            />
          )}

          <div
            className="absolute inset-0"
            style={{ background: arena.tintGradient }}
          />

          {arena.omenMotif !== 'none' && (
            <motion.div
              animate={
                compact
                  ? { opacity: [0.65, 0.9, 0.65] }
                  : { opacity: [0.55, 0.95, 0.55], scale: [1, 1.02, 1] }
              }
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0"
            >
              {renderOmenMotifSvg(arena.omenMotif, arena.accentColor)}
            </motion.div>
          )}

          <div
            className="absolute inset-0"
            style={{ background: arena.vignetteGradient }}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
