import React from 'react';
import { StigmaDefinition, StigmaType } from '../types';

interface StigmaIconProps {
  iconKey: StigmaDefinition['iconKey'];
  type: StigmaType;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StigmaIconProps['size']>, string> = {
  xs: 'w-4 h-4',
  sm: 'w-5 h-5',
  md: 'w-7 h-7',
  lg: 'w-10 h-10',
};

const TYPE_STYLE: Record<
  StigmaType,
  { ring: string; stroke: string; glow: string; bg: string }
> = {
  cursed: {
    ring: 'border-rose-400/70',
    stroke: 'text-white',
    glow: 'shadow-[0_0_12px_rgba(244,63,94,0.65)]',
    bg: 'bg-black',
  },
  blessed: {
    ring: 'border-amber-300/85',
    stroke: 'text-amber-200',
    glow: 'shadow-[0_0_14px_rgba(251,191,36,0.7)]',
    bg: 'bg-amber-950/90',
  },
  legendary: {
    ring: 'border-cyan-300/85',
    stroke: 'text-cyan-200',
    glow: 'shadow-[0_0_14px_rgba(34,211,238,0.7),0_0_24px_rgba(232,121,249,0.45)]',
    bg: 'bg-slate-950',
  },
};

export const StigmaIcon: React.FC<StigmaIconProps> = ({
  iconKey,
  type,
  size = 'md',
  className = '',
}) => {
  const palette = TYPE_STYLE[type];
  const dimClass = SIZE_CLASSES[size];

  const renderGlyph = () => {
    switch (iconKey) {
      case 'abyssal-eye':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[70%] h-[70%]">
            <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3" />
          </svg>
        );
      case 'pale-blade':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[70%] h-[70%]">
            <path d="M18 3l3 3-9.5 9.5-3-3L18 3z" />
            <path d="M7.5 13.5L3 21l7.5-4.5" />
            <path d="M10 10l4 4" />
          </svg>
        );
      case 'emerald-halo':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[70%] h-[70%]">
            <path d="M12 3l7 3.5v5.8c0 4.3-2.9 7.8-7 9.2-4.1-1.4-7-4.9-7-9.2V6.5L12 3z" />
            <path d="M9.5 12.2l1.8 1.8 3.6-3.8" />
          </svg>
        );
      case 'dawn-star':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[70%] h-[70%]">
            <path d="M12 2l2.3 6.7L21 11l-6.7 2.3L12 20l-2.3-6.7L3 11l6.7-2.3L12 2z" />
            <circle cx="12" cy="11" r="2" />
          </svg>
        );
      case 'chronos-crack':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[70%] h-[70%]">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 6.5v5.2l3.4 2.3" />
            <path d="M6.5 4.5l3 3.5-2 2.5" />
          </svg>
        );
      case 'fourth-wall':
      default:
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[70%] h-[70%]">
            <rect x="4" y="4" width="16" height="16" rx="1.5" />
            <path d="M4 9h16M9 4v16" />
            <circle cx="15" cy="15" r="2" />
          </svg>
        );
    }
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg border ${palette.ring} ${palette.bg} ${palette.stroke} ${palette.glow} ${dimClass} shrink-0 ${className}`}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
};
