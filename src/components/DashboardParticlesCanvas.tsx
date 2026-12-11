import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface DustParticle {
  x: number;
  y: number;
  radius: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  rgb: string;
}

const CYAN_RGB = '0, 229, 255';
const MAGENTA_RGB = '255, 51, 204';

export const DashboardParticlesCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const particles: DustParticle[] = Array.from({ length: 44 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.4 + Math.random() * 2.6,
      vy: 0.24 + Math.random() * 0.45,
      swayAmp: 0.16 + Math.random() * 0.35,
      swayFreq: 0.0006 + Math.random() * 0.0009,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.28 + Math.random() * 0.48,
      rgb: idx % 2 === 0 ? CYAN_RGB : MAGENTA_RGB,
    }));

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.y -= p.vy;
          p.x += Math.sin(time * p.swayFreq + p.phase) * p.swayAmp;

          if (p.y < -16) {
            p.y = height + 16;
            p.x = Math.random() * width;
          }
          if (p.x < -16) p.x = width + 16;
          if (p.x > width + 16) p.x = -16;
        }

        const pulse = prefersReducedMotion
          ? p.alpha
          : p.alpha * (0.72 + 0.28 * Math.sin(time * 0.002 + p.phase));

        const glowRadius = p.radius * 4.2;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, pulse * 0.9)})`);
        grad.addColorStop(0.28, `rgba(${p.rgb}, ${pulse})`);
        grad.addColorStop(1, `rgba(${p.rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="dashboard-particles-canvas"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
};
