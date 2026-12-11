import React from 'react';

interface TarotCardBackProps {
  className?: string;
  accent?: 'crimson' | 'cyan';
}

export const TarotCardBack: React.FC<TarotCardBackProps> = ({
  className = '',
  accent = 'crimson',
}) => {
  const strokeColor = accent === 'cyan' ? '#38bdf8' : '#ef4444';
  const glowColor =
    accent === 'cyan' ? 'rgba(56,189,248,0.45)' : 'rgba(239,68,68,0.45)';

  return (
    <div
      aria-hidden="true"
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{
        background:
          accent === 'cyan'
            ? 'radial-gradient(circle at 50% 45%, #0c2d48 0%, #070b14 68%, #020306 100%)'
            : 'radial-gradient(circle at 50% 45%, #3b0816 0%, #10050b 68%, #040205 100%)',
        boxShadow: `inset 0 0 18px ${glowColor}`,
      }}
    >
      <svg
        viewBox="0 0 100 140"
        className="w-full h-full"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect
          x="6"
          y="6"
          width="88"
          height="128"
          rx="6"
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.6"
          strokeWidth="1.4"
        />
        <rect
          x="11"
          y="11"
          width="78"
          height="118"
          rx="4"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.8"
          strokeDasharray="3 2"
        />
        <polygon
          points="50,20 82,70 50,120 18,70"
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        <circle
          cx="50"
          cy="70"
          r="20"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.32"
          strokeWidth="1"
        />
        <circle
          cx="50"
          cy="70"
          r="10"
          fill={strokeColor}
          fillOpacity="0.28"
          stroke={strokeColor}
          strokeWidth="1.2"
        />
        <path
          d="M50 32 L54 66 L50 108 L46 66 Z M24 70 L46 66 L76 70 L46 74 Z"
          fill="#ffffff"
          fillOpacity="0.4"
        />
      </svg>
    </div>
  );
};
