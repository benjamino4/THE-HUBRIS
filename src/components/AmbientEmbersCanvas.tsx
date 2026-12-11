import React, { useEffect, useRef } from 'react';
import { getAdaptiveParticleCount, isDocumentVisible } from '../utils/spatialHud';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: 'amber' | 'crimson' | 'cyan';
  phase: number;
  driftSpeed: number;
}

const DESKTOP_PARTICLES = 36;

export const AmbientEmbersCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const prefersReducedMotion = Boolean(reducedMotionQuery?.matches);

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const createParticle = (randomY = false): EmberParticle => {
      const roll = Math.random();
      const hue: EmberParticle['hue'] =
        roll < 0.48 ? 'amber' : roll < 0.78 ? 'crimson' : 'cyan';
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + Math.random() * 40,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.22 + Math.random() * 0.55),
        radius: 0.9 + Math.random() * 2.1,
        alpha: 0.25 + Math.random() * 0.55,
        hue,
        phase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.015,
      };
    };

    let targetCount = getAdaptiveParticleCount(width, DESKTOP_PARTICLES, 30);
    const particles: EmberParticle[] = Array.from({ length: targetCount }, () =>
      createParticle(true)
    );

    const syncParticleCount = () => {
      targetCount = getAdaptiveParticleCount(width, DESKTOP_PARTICLES, 30);
      while (particles.length > targetCount) particles.pop();
      while (particles.length < targetCount) particles.push(createParticle(true));
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (animate) {
          p.phase += p.driftSpeed;
          p.x += p.vx + Math.sin(p.phase) * 0.22;
          p.y += p.vy;

          if (p.y < -20 || p.x < -20 || p.x > width + 20) {
            particles[i] = createParticle(false);
            continue;
          }
        }

        const pulse = animate ? 0.75 + 0.25 * Math.sin(p.phase * 1.7) : 0.85;
        const finalAlpha = p.alpha * pulse;

        const coreColor =
          p.hue === 'amber'
            ? `rgba(251, 191, 36, ${finalAlpha})`
            : p.hue === 'crimson'
              ? `rgba(244, 63, 94, ${finalAlpha})`
              : `rgba(56, 189, 248, ${finalAlpha * 0.85})`;
        const haloColor =
          p.hue === 'amber'
            ? `rgba(245, 158, 11, ${finalAlpha * 0.28})`
            : p.hue === 'crimson'
              ? `rgba(225, 29, 72, ${finalAlpha * 0.26})`
              : `rgba(34, 211, 238, ${finalAlpha * 0.22})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2);
        ctx.fillStyle = haloColor;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = coreColor;
        ctx.fill();
      }
    };

    drawFrame(false);
    if (prefersReducedMotion) return;

    let rafId = 0;
    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = () => {
      if (!isDocumentVisible(document)) {
        rafId = 0;
        return;
      }
      drawFrame(true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === 0 && isDocumentVisible(document)) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (isDocumentVisible(document)) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      syncParticleCount();
    };

    startLoop();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('resize', handleResize);

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="ambient-embers-canvas"
      className="gpu-accelerated pointer-events-none fixed inset-0 z-[2] w-full h-full opacity-90"
    />
  );
};
