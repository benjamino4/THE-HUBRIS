import React from 'react';

interface IconProps {
  className?: string;
  active?: boolean;
}

/**
 * Dimensional Navigation Icons (clean white SVG silhouettes with crisp depth & highlights)
 */
export const NavHomeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <path
      d="M3 10.6L12 3l9 7.6v9.1a1.8 1.8 0 0 1-1.8 1.8H15v-5.8a1.2 1.2 0 0 0-1.2-1.2h-3.6A1.2 1.2 0 0 0 9 15.7v5.8H4.8A1.8 1.8 0 0 1 3 19.7v-9.1z"
      fill={active ? '#ffffff' : 'rgba(255,255,255,0.88)'}
    />
    <path
      d="M12 3l9 7.6-1.4 1.3L12 5.4 4.4 11.9 3 10.6 12 3z"
      fill="#ffffff"
      fillOpacity={active ? 1 : 0.95}
    />
    <rect x="10.2" y="15.8" width="3.6" height="5.7" rx="0.8" fill="#0e7490" fillOpacity={active ? 0.55 : 0.35} />
  </svg>
);

export const NavDeckIcon: React.FC<IconProps> = ({ className = 'w-5 h-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <rect
      x="5.5"
      y="6.2"
      width="13"
      height="15"
      rx="2.2"
      transform="rotate(9 12 13)"
      fill="#ffffff"
      fillOpacity={active ? 0.45 : 0.32}
    />
    <rect
      x="5"
      y="3.5"
      width="13"
      height="16"
      rx="2.4"
      fill={active ? '#ffffff' : 'rgba(255,255,255,0.9)'}
    />
    <path
      d="M11.5 7.5l2.3 4-2.3 4-2.3-4 2.3-4z"
      fill="#0891b2"
      fillOpacity={active ? 0.72 : 0.42}
    />
  </svg>
);

export const NavStoreIcon: React.FC<IconProps> = ({ className = 'w-5 h-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <path
      d="M8.5 7.5V6a3.5 3.5 0 0 1 7 0v1.5"
      stroke="#ffffff"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M4.6 8.2h14.8l1.1 11.2a2 2 0 0 1-2 2.2H5.5a2 2 0 0 1-2-2.2L4.6 8.2z"
      fill={active ? '#ffffff' : 'rgba(255,255,255,0.9)'}
    />
    <circle cx="9.2" cy="12" r="1.1" fill="#0891b2" fillOpacity={active ? 0.7 : 0.45} />
    <circle cx="14.8" cy="12" r="1.1" fill="#0891b2" fillOpacity={active ? 0.7 : 0.45} />
    <path d="M5 17.8h14" stroke="#0891b2" strokeOpacity={active ? 0.4 : 0.25} strokeWidth="1.4" />
  </svg>
);

export const NavExchangeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <path
      d="M12 3.5v16M7 20.5h10"
      stroke="#ffffff"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path d="M5 7.2h14" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M5 7.2L2.8 13.5a3.1 3.1 0 0 0 4.4 0L5 7.2zM19 7.2l-2.2 6.3a3.1 3.1 0 0 0 4.4 0L19 7.2z"
      fill={active ? '#ffffff' : 'rgba(255,255,255,0.88)'}
    />
    <circle cx="12" cy="7.2" r="1.7" fill="#ffffff" />
  </svg>
);

export const NavSpectateIcon: React.FC<IconProps> = ({ className = 'w-5 h-5', active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <path
      d="M2.2 12C4.5 7.4 8 5.2 12 5.2s7.5 2.2 9.8 6.8c-2.3 4.6-5.8 6.8-9.8 6.8S4.5 16.6 2.2 12z"
      fill={active ? '#ffffff' : 'rgba(255,255,255,0.9)'}
    />
    <circle cx="12" cy="12" r="3.4" fill="#0e7490" fillOpacity={active ? 0.85 : 0.55} />
    <circle cx="11" cy="11" r="1.2" fill="#ffffff" />
  </svg>
);

/**
 * Dimensional Game Action & HUD Emblems (Metallic Gold Coins, Crossed Blades, Monster Skull, Shield, Scroll)
 */
export const CoinMedallionIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  const uid = React.useId().replace(/:/g, '');
  const gradId = `sc-coin-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10" fill="#78350f" />
      <circle cx="12" cy="11.4" r="9.2" fill={`url(#${gradId})`} stroke="#fef9c3" strokeWidth="1" />
      <circle cx="12" cy="11.4" r="6.5" fill="none" stroke="#92400e" strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M12 6.8l1.6 3.1 3.3.5-2.4 2.3.6 3.3L12 14.4l-3.1 1.6.6-3.3-2.4-2.3 3.3-.5L12 6.8z" fill="#fef9c3" />
    </svg>
  );
};

export const SwordEmblemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <path
      d="M19.5 3.5l-5.8 1.1-7.4 7.4 4.7 4.7 7.4-7.4 1.1-5.8z"
      fill="#ffffff"
      fillOpacity="0.96"
    />
    <path d="M19.5 3.5l-9.2 9.2" stroke="#bae6fd" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M4.8 13.5l5.7 5.7" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M5.4 18.6l-1.9 1.9" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="18" cy="5" r="1" fill="#ffffff" />
  </svg>
);

export const SkullEmblemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <path
      d="M12 3C7.3 3 4 6.2 4 10.6c0 2.5 1.1 4.5 2.8 5.8v2.7c0 .8.6 1.4 1.4 1.4h7.6c.8 0 1.4-.6 1.4-1.4v-2.7c1.7-1.3 2.8-3.3 2.8-5.8C20 6.2 16.7 3 12 3z"
      fill="#ffffff"
      fillOpacity="0.96"
    />
    <path d="M7.5 10.8c0-1.2 1-2.1 2.2-2.1s2.1.9 2.1 2.1c0 1.1-.9 2-2.1 2s-2.2-.9-2.2-2z" fill="#4c0519" />
    <path d="M12.2 10.8c0-1.2 1-2.1 2.1-2.1 1.2 0 2.2.9 2.2 2.1s-1 2-2.2 2c-1.1 0-2.1-.9-2.1-2z" fill="#4c0519" />
    <path d="M11 14.2h2l-.4 1.6h-1.2L11 14.2z" fill="#4c0519" />
    <path d="M9.6 18.2v2.3M12 18.2v2.3M14.4 18.2v2.3" stroke="#881337" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const ShieldEmblemIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <path
      d="M12 2.5L4.5 5.6v5.8c0 5 3.2 9.1 7.5 10.4 4.3-1.3 7.5-5.4 7.5-10.4V5.6L12 2.5z"
      fill="#38bdf8"
      stroke="#e0f2fe"
      strokeWidth="1.4"
    />
    <path d="M12 4.5v15.1c3.1-1.2 5.4-4.5 5.4-8.2V6.7L12 4.5z" fill="#0284c7" fillOpacity="0.6" />
    <path d="M12 7.5l3.2 3.2-3.2 4.6-3.2-4.6L12 7.5z" fill="#ffffff" fillOpacity="0.9" />
  </svg>
);

export const ScenarioScrollIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} sc-icon-drop`} aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="4" fill="#083344" stroke="#22d3ee" strokeWidth="1.5" />
    <path d="M8.5 12l2.3 2.4 4.8-5" stroke="#67e8f9" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
