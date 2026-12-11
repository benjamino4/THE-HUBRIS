import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type LiquidBarVariant = 'hp' | 'stamina' | 'unknown';

interface LiquidBarProps {
  value: number;
  max: number;
  variant: LiquidBarVariant;
  heightClassName?: string;
  testId?: string;
  ariaLabel?: string;
}

const VARIANT_STYLES: Record<
  LiquidBarVariant,
  {
    gradient: string;
    waveFill: string;
    glow: string;
  }
> = {
  hp: {
    gradient:
      'linear-gradient(90deg, #9f1239 0%, #ef4444 52%, #fb7185 88%, #fecdd3 100%)',
    waveFill: '#fda4af',
    glow: '0 0 14px rgba(244, 63, 94, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.55)',
  },
  stamina: {
    gradient:
      'linear-gradient(90deg, #0369a1 0%, #00E5FF 55%, #38bdf8 86%, #cffafe 100%)',
    waveFill: '#a5f3fc',
    glow: '0 0 14px rgba(0, 229, 255, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.55)',
  },
  unknown: {
    gradient:
      'linear-gradient(90deg, #7e22ce 0%, #f43f5e 52%, #fbbf24 100%)',
    waveFill: '#fde68a',
    glow: '0 0 14px rgba(244, 63, 94, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
  },
};

export const LiquidBar: React.FC<LiquidBarProps> = ({
  value,
  max,
  variant,
  heightClassName = 'h-2.5',
  testId,
  ariaLabel,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const safeMax = Math.max(1, max);
  const clampedValue = Math.max(0, Math.min(safeMax, value));
  const pct = variant === 'unknown' ? 100 : Math.round((clampedValue / safeMax) * 100);

  const prevValueRef = useRef<number>(clampedValue);
  const [sloshSeq, setSloshSeq] = useState(0);

  useEffect(() => {
    if (clampedValue < prevValueRef.current) {
      setSloshSeq((s) => s + 1);
    }
    prevValueRef.current = clampedValue;
  }, [clampedValue]);

  const palette = VARIANT_STYLES[variant];

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={variant === 'unknown' ? undefined : clampedValue}
      data-testid={testId}
      data-sloshing={sloshSeq > 0 ? String(sloshSeq) : '0'}
      className={`relative w-full ${heightClassName} sc-well-inset rounded-full overflow-hidden p-[1.5px]`}
    >
      <motion.div
        key={`liquid-fill-${variant}`}
        initial={false}
        animate={
          prefersReducedMotion
            ? { width: `${pct}%` }
            : {
                width: `${pct}%`,
                skewX: sloshSeq > 0 ? [0, -16, 13, -8, 4, 0] : 0,
                scaleY: sloshSeq > 0 ? [1, 1.28, 0.84, 1.12, 1] : 1,
              }
        }
        transition={{
          width: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
          skewX: { duration: 0.56, ease: 'easeInOut' },
          scaleY: { duration: 0.56, ease: 'easeInOut' },
        }}
        style={{
          background: palette.gradient,
          boxShadow: palette.glow,
          transformOrigin: 'left center',
        }}
        className="relative h-full rounded-full overflow-hidden"
      >
        {/* Continuous Liquid Shimmer & Potion Bubbles */}
        {!prefersReducedMotion && pct > 0 && (
          <motion.div
            aria-hidden="true"
            animate={{ x: ['-100%', '140%'] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg]"
          />
        )}

        {/* Wavy Sloshing Meniscus Crest along Top Edge */}
        {!prefersReducedMotion && pct > 0 && (
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 120 12"
            preserveAspectRatio="none"
            animate={{ x: [0, -40] }}
            transition={{
              duration: sloshSeq > 0 ? 0.55 : 1.8,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="pointer-events-none absolute -top-0.5 left-0 w-[200%] h-2 opacity-65"
          >
            <path
              d="M0 6 Q 15 1, 30 6 T 60 6 T 90 6 T 120 6 L120 0 L0 0 Z"
              fill={palette.waveFill}
            />
          </motion.svg>
        )}
      </motion.div>
    </div>
  );
};
