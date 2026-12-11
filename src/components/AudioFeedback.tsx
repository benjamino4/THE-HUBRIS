import React, { useEffect } from 'react';
import { unlockAudioEngine } from '../utils/audioEngine';

/**
 * Headless global audio initializer that unlocks Web Audio playback
 * on the player's first gesture for zero-latency whoosh, clang, and chime cues.
 */
export const AudioFeedback: React.FC = () => {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleFirstGesture = () => {
      unlockAudioEngine();
    };

    window.addEventListener('pointerdown', handleFirstGesture, {
      once: true,
      passive: true,
    });
    window.addEventListener('keydown', handleFirstGesture, {
      once: true,
      passive: true,
    });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  return null;
};
