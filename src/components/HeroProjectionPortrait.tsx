import React from 'react';
import { Character } from '../types';
import { getHeroRimTheme } from '../utils/spatialHud';
import { AbyssalKnight3DCanvas } from './AbyssalKnight3D';

interface HeroProjectionPortraitProps {
  character: Character;
  onInspect: () => void;
  className?: string;
}

export const HeroProjectionPortrait: React.FC<HeroProjectionPortraitProps> = React.memo(
  ({ character, onInspect, className = '' }) => {
    const rim = getHeroRimTheme(character.primaryType);

    return (
      <div
        role="region"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onInspect();
          }
        }}
        aria-label={`Hero 3D Projection for ${character.name}. Drag to rotate or press Enter to inspect.`}
        data-testid="home-hero-portrait"
        className={`gpu-accelerated group relative flex flex-col items-center justify-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-full select-none ${className}`}
      >
        {/* Ambient Primary-Type Studio Glow Behind the 3D Rig (Fades cleanly to transparent well inside bounds) */}
        <div
          aria-hidden="true"
          style={{
            background: rim.rimGlowGradient,
          }}
          className="pointer-events-none absolute inset-[-24%] rounded-full opacity-80"
        />

        {/* True 3D Three.js + React Three Fiber Articulated Abyssal Knight Viewport */}
        <div className="relative z-10 w-full h-full">
          <AbyssalKnight3DCanvas onInspect={onInspect} />
        </div>
      </div>
    );
  }
);
