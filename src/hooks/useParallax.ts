import { useEffect } from 'react';
import { useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import {
  computeParallaxOffset,
  mapOrientationToParallax,
} from '../utils/parallax';

export function useParallax(rangePx: number = 10, enabled: boolean = true) {
  const prefersReducedMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const x = useSpring(rawX, { stiffness: 120, damping: 24, mass: 0.8 });
  const y = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.8 });

  useEffect(() => {
    if (!enabled || prefersReducedMotion || typeof window === 'undefined') {
      rawX.set(0);
      rawY.set(0);
      return;
    }

    const updateFromClient = (clientX: number, clientY: number) => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const normX = (clientX / vw) * 2 - 1;
      const normY = (clientY / vh) * 2 - 1;
      const offset = computeParallaxOffset(normX, normY, rangePx);
      rawX.set(offset.x);
      rawY.set(offset.y);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateFromClient(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      updateFromClient(touch.clientX, touch.clientY);
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null && e.beta === null) return;
      const norm = mapOrientationToParallax(e.gamma, e.beta);
      const offset = computeParallaxOffset(norm.x, norm.y, rangePx);
      rawX.set(offset.x);
      rawY.set(offset.y);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('deviceorientation', handleOrientation, {
      passive: true,
    });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [enabled, prefersReducedMotion, rangePx, rawX, rawY]);

  return { x, y };
}
