import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { getRarityFXProfile, RarityTier } from '../utils/packEffects';

export interface PackBurstCanvasHandle {
  spawnSeamSparks: (cx: number, cy: number) => void;
  spawnAmbientEmbers: (rarity: RarityTier, cx: number, cy: number) => void;
  spawnCardFlipBurst: (rarity: RarityTier, cx: number, cy: number) => void;
  spawnPackBurst: (rarity: RarityTier, cx: number, cy: number) => void;
  spawnGoldenBurst: (cx: number, cy: number) => void;
  clear: () => void;
}

interface FoilConfetti {
  kind: 'foil';
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  vr: number;
  flipPhase: number;
  flipSpeed: number;
  life: number;
  maxLife: number;
  color: string;
}

interface EnergyStreak {
  kind: 'streak';
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

type PackParticle = FoilConfetti | EnergyStreak;

export const PackBurstCanvas = forwardRef<PackBurstCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<PackParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const ensureLoop = () => {
    if (rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.008, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const nextParticles: PackParticle[] = [];

      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        const t = p.life / p.maxLife;

        if (p.kind === 'foil') {
          p.vy += 420 * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.vr * dt;
          p.flipPhase += p.flipSpeed * dt;

          const alpha = Math.max(0, 1 - Math.pow(t, 2.1));
          const flipScale = Math.cos(p.flipPhase);

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.scale(1, Math.abs(flipScale) * 0.85 + 0.15);
          ctx.globalAlpha = alpha * 0.35;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w * 0.72, -p.h * 0.72, p.w * 1.44, p.h * 1.44);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = flipScale > 0 ? p.color : '#ffffff';
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();

          nextParticles.push(p);
        } else {
          p.prevX = p.x;
          p.prevY = p.y;
          p.vy += 180 * dt;
          p.vx *= 0.982;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          const alpha = Math.max(0, 1 - Math.pow(t, 1.5));

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          // Fast additive outer glow pass (avoids CPU shadowBlur bottlenecks)
          ctx.globalAlpha = alpha * 0.32;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 2.8;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          // Crisp hot streak core
          ctx.globalAlpha = alpha;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          nextParticles.push(p);
        }
      }

      ctx.restore();
      particlesRef.current = nextParticles;

      if (nextParticles.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useImperativeHandle(ref, () => ({
    spawnSeamSparks(cx: number, cy: number) {
      const colors = ['#ffffff', '#fca5a5', '#ef4444', '#67e8f9'];
      for (let i = 0; i < 18; i += 1) {
        const offsetX = (Math.random() - 0.5) * 140;
        const vx = offsetX * 2.2 + (Math.random() - 0.5) * 140;
        const vy = -80 - Math.random() * 190;
        const sx = cx + offsetX;
        const sy = cy;
        particlesRef.current.push({
          kind: 'streak',
          x: sx,
          y: sy,
          prevX: sx,
          prevY: sy,
          vx,
          vy,
          size: 1.5 + Math.random() * 1.8,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.26,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
      ensureLoop();
    },

    spawnAmbientEmbers(rarity: RarityTier, cx: number, cy: number) {
      const profile = getRarityFXProfile(rarity);
      const colors = ['#ffffff', profile.primaryColor, profile.secondaryColor];
      for (let i = 0; i < 8; i += 1) {
        const sx = cx + (Math.random() - 0.5) * 110;
        const sy = cy + (Math.random() - 0.5) * 16;
        particlesRef.current.push({
          kind: 'streak',
          x: sx,
          y: sy,
          prevX: sx,
          prevY: sy,
          vx: (Math.random() - 0.5) * 80,
          vy: -140 - Math.random() * 180,
          size: 1.4 + Math.random() * 1.9,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
      ensureLoop();
    },

    spawnCardFlipBurst(rarity: RarityTier, cx: number, cy: number) {
      const profile = getRarityFXProfile(rarity);
      const colors = [profile.primaryColor, profile.secondaryColor, '#ffffff'];
      const count = Math.round(profile.particleCount * 0.65);

      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 110 + Math.random() * 270;
        const color = colors[Math.floor(Math.random() * colors.length)];
        if (i % 2 === 0) {
          particlesRef.current.push({
            kind: 'foil',
            x: cx + (Math.random() - 0.5) * 28,
            y: cy + (Math.random() - 0.5) * 28,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 65,
            w: 4 + Math.random() * 5,
            h: 2.5 + Math.random() * 4,
            angle: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 14,
            flipPhase: Math.random() * Math.PI * 2,
            flipSpeed: 10 + Math.random() * 10,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.4,
            color,
          });
        } else {
          const sx = cx + (Math.random() - 0.5) * 22;
          const sy = cy + (Math.random() - 0.5) * 22;
          particlesRef.current.push({
            kind: 'streak',
            x: sx,
            y: sy,
            prevX: sx,
            prevY: sy,
            vx: Math.cos(angle) * (speed * 1.1),
            vy: Math.sin(angle) * (speed * 1.1) - 40,
            size: 1.6 + Math.random() * 2.1,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.3,
            color,
          });
        }
      }
      ensureLoop();
    },

    spawnPackBurst(rarity: RarityTier, cx: number, cy: number) {
      const profile = getRarityFXProfile(rarity);
      const colors = [
        profile.primaryColor,
        profile.secondaryColor,
        '#ffffff',
        '#ef4444',
      ];
      const count = profile.particleCount;

      for (let i = 0; i < count; i += 1) {
        const isFoil = i % 2 === 0;
        // Bias upward fountain + radial burst out of the pack mouth
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45;
        const speed = 180 + Math.random() * 440;
        const color = colors[Math.floor(Math.random() * colors.length)];

        if (isFoil) {
          particlesRef.current.push({
            kind: 'foil',
            x: cx + (Math.random() - 0.5) * 80,
            y: cy + (Math.random() - 0.5) * 16,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 60,
            w: 5 + Math.random() * 7,
            h: 3 + Math.random() * 5,
            angle: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 16,
            flipPhase: Math.random() * Math.PI * 2,
            flipSpeed: 10 + Math.random() * 14,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.55,
            color,
          });
        } else {
          const sx = cx + (Math.random() - 0.5) * 70;
          const sy = cy + (Math.random() - 0.5) * 14;
          particlesRef.current.push({
            kind: 'streak',
            x: sx,
            y: sy,
            prevX: sx,
            prevY: sy,
            vx: Math.cos(angle) * (speed * 1.18),
            vy: Math.sin(angle) * (speed * 1.18) - 80,
            size: 1.8 + Math.random() * 2.4,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.42,
            color,
          });
        }
      }
      ensureLoop();
    },

    spawnGoldenBurst(cx: number, cy: number) {
      const goldColors = ['#fbbf24', '#fef08a', '#f59e0b', '#fde047', '#ffffff'];
      const count = 42;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 130 + Math.random() * 340;
        const color = goldColors[Math.floor(Math.random() * goldColors.length)];

        if (i % 2 === 0) {
          particlesRef.current.push({
            kind: 'foil',
            x: cx + (Math.random() - 0.5) * 28,
            y: cy + (Math.random() - 0.5) * 28,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 70,
            w: 5 + Math.random() * 6,
            h: 3 + Math.random() * 4,
            angle: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 18,
            flipPhase: Math.random() * Math.PI * 2,
            flipSpeed: 12 + Math.random() * 14,
            life: 0,
            maxLife: 0.68 + Math.random() * 0.45,
            color,
          });
        } else {
          const sx = cx + (Math.random() - 0.5) * 22;
          const sy = cy + (Math.random() - 0.5) * 22;
          particlesRef.current.push({
            kind: 'streak',
            x: sx,
            y: sy,
            prevX: sx,
            prevY: sy,
            vx: Math.cos(angle) * (speed * 1.15),
            vy: Math.sin(angle) * (speed * 1.15) - 55,
            size: 1.8 + Math.random() * 2.2,
            life: 0,
            maxLife: 0.42 + Math.random() * 0.36,
            color,
          });
        }
      }
      ensureLoop();
    },

    clear() {
      particlesRef.current = [];
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
    },
  }));

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="pack-burst-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-30"
    />
  );
});

PackBurstCanvas.displayName = 'PackBurstCanvas';
