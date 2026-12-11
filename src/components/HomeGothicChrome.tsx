import React from 'react';

interface DockIconProps {
  active?: boolean;
  className?: string;
}

/**
 * Ornate metallic gothic icons matching the 4-tab bottom dock layout:
 * 1. Castle Keep (HOME)
 * 2. Crossed Swords (BATTLE)
 * 3. Fanned Playing Cards (DECK)
 * 4. Treasure Chest (MARKET)
 */
export const CastleKeepIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="gothic-iron-castle" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={active ? '#f5e6d3' : '#d4d4d8'} />
        <stop offset="50%" stopColor={active ? '#b89f86' : '#71717a'} />
        <stop offset="100%" stopColor={active ? '#6b5340' : '#3f3f46'} />
      </linearGradient>
    </defs>
    {/* Left & Right Flanking Towers */}
    <path
      d="M5 13h4v-2.5h2V13h1v17H5V13Zm19 0h1v-2.5h2V13h4v17h-7V13Z"
      fill="url(#gothic-iron-castle)"
      stroke="#090a0f"
      strokeWidth="1.1"
    />
    {/* Central Keep + Battlements */}
    <path
      d="M11.5 9.5h2.5V7h2v2.5h4V7h2v2.5h2.5V30h-13V9.5Z"
      fill="url(#gothic-iron-castle)"
      stroke="#090a0f"
      strokeWidth="1.1"
    />
    {/* Central Spire */}
    <path
      d="M18 3l3.2 4h-6.4L18 3Z"
      fill={active ? '#fcd34d' : '#a1a1aa'}
      stroke="#090a0f"
      strokeWidth="1"
    />
    {/* Arched Gatehouse */}
    <path
      d="M14.5 30v-6.5a3.5 3.5 0 0 1 7 0V30h-7Z"
      fill="#090a0f"
      stroke={active ? '#f59e0b' : '#52525b'}
      strokeWidth="1"
    />
    {/* Arrow Slits */}
    <rect x="7.5" y="17" width="1.8" height="4.2" rx="0.9" fill="#090a0f" />
    <rect x="26.7" y="17" width="1.8" height="4.2" rx="0.9" fill="#090a0f" />
  </svg>
);

export const CrossedSwordsIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="gothic-iron-sword" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={active ? '#ffe4e6' : '#e4e4e7'} />
        <stop offset="55%" stopColor={active ? '#fda4af' : '#9ca3af'} />
        <stop offset="100%" stopColor={active ? '#881337' : '#3f3f46'} />
      </linearGradient>
    </defs>
    {/* Back-left to bottom-right sword */}
    <path
      d="M7 6l4.2 1.1 12.6 12.6-2.8 2.8L8.4 9.9 7 6Z"
      fill="url(#gothic-iron-sword)"
      stroke="#090a0f"
      strokeWidth="1.1"
    />
    <path
      d="M20.2 23.6l4.6-4.6 1.5 1.5-1.3 1.3 3.7 3.7-2.2 2.2-3.7-3.7-1.1 1.1-1.5-1.5Z"
      fill={active ? '#fca5a5' : '#71717a'}
      stroke="#090a0f"
      strokeWidth="1"
    />
    {/* Front-right to bottom-left sword */}
    <path
      d="M29 6l-1.4 3.9-12.6 12.6-2.8-2.8L24.8 7.1 29 6Z"
      fill="url(#gothic-iron-sword)"
      stroke="#090a0f"
      strokeWidth="1.1"
    />
    <path
      d="M15.8 23.6l-4.6-4.6-1.5 1.5 1.3 1.3-3.7 3.7 2.2 2.2 3.7-3.7 1.1 1.1 1.5-1.5Z"
      fill={active ? '#fca5a5' : '#71717a'}
      stroke="#090a0f"
      strokeWidth="1"
    />
  </svg>
);

export const FannedCardsIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="gothic-iron-card" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={active ? '#e0f2fe' : '#d4d4d8'} />
        <stop offset="55%" stopColor={active ? '#7dd3fc' : '#71717a'} />
        <stop offset="100%" stopColor={active ? '#0c4a6e' : '#27272a'} />
      </linearGradient>
    </defs>
    {/* Left angled card */}
    <rect
      x="6.5"
      y="8"
      width="12"
      height="18"
      rx="2"
      transform="rotate(-16 12.5 17)"
      fill="#18181b"
      stroke={active ? '#bae6fd' : '#71717a'}
      strokeWidth="1.3"
    />
    {/* Right angled card */}
    <rect
      x="17.5"
      y="8"
      width="12"
      height="18"
      rx="2"
      transform="rotate(16 23.5 17)"
      fill="#18181b"
      stroke={active ? '#bae6fd' : '#71717a'}
      strokeWidth="1.3"
    />
    {/* Center hero card */}
    <rect
      x="11.5"
      y="6"
      width="13"
      height="20"
      rx="2.2"
      fill="url(#gothic-iron-card)"
      stroke="#090a0f"
      strokeWidth="1.3"
    />
    <rect
      x="13.5"
      y="8.2"
      width="9"
      height="15.6"
      rx="1.2"
      fill="#090a0f"
      stroke={active ? '#38bdf8' : '#52525b'}
      strokeWidth="0.9"
    />
    {/* Center Diamond Emblem */}
    <path
      d="M18 11.8l3 4.2-3 4.2-3-4.2 3-4.2Z"
      fill={active ? '#7dd3fc' : '#a1a1aa'}
    />
  </svg>
);

export const TreasureChestIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="gothic-iron-chest" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={active ? '#fef3c7' : '#d4d4d8'} />
        <stop offset="55%" stopColor={active ? '#d97706' : '#71717a'} />
        <stop offset="100%" stopColor={active ? '#78350f' : '#27272a'} />
      </linearGradient>
    </defs>
    {/* Arched Lid */}
    <path
      d="M6 15.5c0-4.2 2.8-7 6-7h12c3.2 0 6 2.8 6 7H6Z"
      fill="url(#gothic-iron-chest)"
      stroke="#090a0f"
      strokeWidth="1.2"
    />
    {/* Lower Base Box */}
    <rect
      x="6"
      y="16.5"
      width="24"
      height="12.5"
      rx="2.2"
      fill="#18181b"
      stroke={active ? '#fbbf24' : '#71717a'}
      strokeWidth="1.3"
    />
    {/* Iron Vertical Straps */}
    <rect x="9.5" y="8.8" width="2.4" height="20" fill={active ? '#fde68a' : '#a1a1aa'} opacity="0.85" />
    <rect x="24.1" y="8.8" width="2.4" height="20" fill={active ? '#fde68a' : '#a1a1aa'} opacity="0.85" />
    {/* Center Lock Clasp */}
    <rect
      x="15.3"
      y="14"
      width="5.4"
      height="6.4"
      rx="1.2"
      fill={active ? '#fbbf24' : '#d4d4d8'}
      stroke="#090a0f"
      strokeWidth="1.1"
    />
    <circle cx="18" cy="17.2" r="1" fill="#090a0f" />
  </svg>
);

export const GothicSparkleEmblem: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M11 2.5L13.1 8.9L19.5 11L13.1 13.1L11 19.5L8.9 13.1L2.5 11L8.9 8.9L11 2.5Z"
      stroke="#f3d08a"
      strokeWidth="1.4"
      strokeLinejoin="round"
      fill="rgba(243,208,138,0.16)"
    />
    <path
      d="M18.5 15L19.4 17.6L22 18.5L19.4 19.4L18.5 22L17.6 19.4L15 18.5L17.6 17.6L18.5 15Z"
      fill="#f3d08a"
    />
  </svg>
);

export const GothicCornerBracket: React.FC<{
  side: 'left' | 'right';
  className?: string;
}> = ({ side, className = '' }) => (
  <svg
    viewBox="0 0 28 48"
    fill="none"
    aria-hidden="true"
    className={`${side === 'right' ? '-scale-x-100' : ''} ${className}`}
  >
    <path
      d="M27 2H11C6 2 3 6 3 12v24c0 6 3 10 8 10h16"
      stroke="rgba(161,161,170,0.55)"
      strokeWidth="1.5"
    />
    <path
      d="M3 16c4.5-1.5 7-5.5 7-10M3 32c4.5 1.5 7 5.5 7 10M3 24l5-3v6l-5-3Z"
      stroke="rgba(212,212,216,0.42)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const StoryChronicleIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="gothic-iron-tome" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={active ? '#cffafe' : '#d4d4d8'} />
        <stop offset="55%" stopColor={active ? '#38bdf8' : '#71717a'} />
        <stop offset="100%" stopColor={active ? '#1e3a8a' : '#27272a'} />
      </linearGradient>
    </defs>
    <path
      d="M6.5 8.5c3.8-1.5 8.2-1 11.5 1.2 3.3-2.2 7.7-2.7 11.5-1.2V27c-3.8-1.4-8.2-.9-11.5 1.3C14.7 26.1 10.3 25.6 6.5 27V8.5Z"
      fill="url(#gothic-iron-tome)"
      stroke="#090a0f"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <line x1="18" y1="9.7" x2="18" y2="28.3" stroke="#090a0f" strokeWidth="1.2" />
    <path
      d="M10.5 14h4.5M10.5 18h4.5M21 14h4.5M21 18h4.5"
      stroke={active ? '#fef08a' : '#27272a'}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);
