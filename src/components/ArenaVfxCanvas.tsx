import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface ArenaVfxCanvasHandle {
  spawnCritDebris: (x: number, y: number) => void;
  spawnShieldSparks: (x: number, y: number, shieldRadius?: number) => void;
  spawnGoldenBurst: (x: number, y: number) => void;
}

interface RedShardParticle {
  kind: 'shard';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vr: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'tri' | 'diamond';
}

interface SparkParticle {
  kind: 'spark';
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
  shieldCx: number;
  shieldCy: number;
  shieldRadius: number;
  bounced: boolean;
}

type VfxParticle = RedShardParticle | SparkParticle;

const CRIT_COLORS = ['#ff1e38', '#ef4444', '#dc2626', '#fca5a5', '#991b1b'];
const SPARK_COLORS = ['#ffffff', '#e0f2fe', '#22d3ee', '#67e8f9', '#38bdf8'];
const GOLD_COLORS = ['#fbbf24', '#fef08a', '#f59e0b', '#fde047', '#ffffff'];

export const ArenaVfxCanvas = forwardRef<ArenaVfxCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<VfxParticle[]>([]);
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

      const nextParticles: VfxParticle[] = [];

      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        const t = p.life / p.maxLife;

        if (p.kind === 'shard') {
          p.vy += 760 * dt; // Real gravity physics
          p.vx *= 0.986;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.vr * dt;
          p.alpha = Math.max(0, 1 - Math.pow(t, 1.8));

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.alpha;
          ctx.shadowColor = 'rgba(239, 68, 68, 0.9)';
          ctx.shadowBlur = 10;
          ctx.fillStyle = p.color;

          ctx.beginPath();
          if (p.shape === 'tri') {
            ctx.moveTo(0, -p.size);
            ctx.lineTo(p.size * 0.72, p.size * 0.78);
            ctx.lineTo(-p.size * 0.58, p.size * 0.55);
          } else {
            ctx.moveTo(0, -p.size * 1.15);
            ctx.lineTo(p.size * 0.55, 0);
            ctx.lineTo(0, p.size * 1.15);
            ctx.lineTo(-p.size * 0.55, 0);
          }
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          ctx.restore();

          nextParticles.push(p);
        } else {
          p.prevX = p.x;
          p.prevY = p.y;
          p.vy += 320 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // Bounce off the hexagonal shield boundary
          const dx = p.x - p.shieldCx;
          const dy = p.y - p.shieldCy;
          const dist = Math.hypot(dx, dy);
          if (!p.bounced && dist <= p.shieldRadius && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const dot = p.vx * nx + p.vy * ny;
            if (dot < 0) {
              p.vx = (p.vx - 2 * dot * nx) * 0.92;
              p.vy = (p.vy - 2 * dot * ny) * 0.92;
              p.x = p.shieldCx + nx * (p.shieldRadius + 2);
              p.y = p.shieldCy + ny * (p.shieldRadius + 2);
              p.bounced = true;
            }
          }

          const alpha = Math.max(0, 1 - Math.pow(t, 1.4));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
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
    spawnCritDebris(x: number, y: number) {
      const count = 26;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 150 + Math.random() * 290;
        particlesRef.current.push({
          kind: 'shard',
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 110,
          size: 4 + Math.random() * 7.5,
          angle: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 18,
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          color: CRIT_COLORS[Math.floor(Math.random() * CRIT_COLORS.length)],
          shape: i % 2 === 0 ? 'tri' : 'diamond',
        });
      }
      ensureLoop();
    },

    spawnShieldSparks(x: number, y: number, shieldRadius = 56) {
      const count = 26;
      for (let i = 0; i < count; i += 1) {
        // Strike mostly from the top arc and ricochet outward around the hexagon
        const impactAngle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
        const spawnX = x + Math.cos(impactAngle) * (shieldRadius * 0.9);
        const spawnY = y + Math.sin(impactAngle) * (shieldRadius * 0.9);
        const bounceSpread = impactAngle + (Math.random() - 0.5) * 1.1;
        const speed = 140 + Math.random() * 220;

        particlesRef.current.push({
          kind: 'spark',
          x: spawnX,
          y: spawnY,
          prevX: spawnX,
          prevY: spawnY,
          vx: Math.cos(bounceSpread) * speed,
          vy: Math.sin(bounceSpread) * speed - 40,
          size: 1.6 + Math.random() * 1.8,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.32,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          shieldCx: x,
          shieldCy: y,
          shieldRadius,
          bounced: false,
        });
      }
      ensureLoop();
    },

    spawnGoldenBurst(x: number, y: number) {
      const count = 34;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 135 + Math.random() * 260;
        const color = GOLD_COLORS[Math.floor(Math.random() * GOLD_COLORS.length)];
        if (i % 2 === 0) {
          particlesRef.current.push({
            kind: 'shard',
            x: x + (Math.random() - 0.5) * 16,
            y: y + (Math.random() - 0.5) * 16,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 95,
            size: 3.5 + Math.random() * 5.5,
            angle: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 16,
            alpha: 1,
            life: 0,
            maxLife: 0.52 + Math.random() * 0.38,
            color,
            shape: 'diamond',
          });
        } else {
          const sx = x + (Math.random() - 0.5) * 12;
          const sy = y + (Math.random() - 0.5) * 12;
          particlesRef.current.push({
            kind: 'spark',
            x: sx,
            y: sy,
            prevX: sx,
            prevY: sy,
            vx: Math.cos(angle) * (speed * 1.1),
            vy: Math.sin(angle) * (speed * 1.1) - 65,
            size: 1.8 + Math.random() * 2,
            life: 0,
            maxLife: 0.4 + Math.random() * 0.3,
            color,
            shieldCx: -9999,
            shieldCy: -9999,
            shieldRadius: 0,
            bounced: true,
          });
        }
      }
      ensureLoop();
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
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-[88]"
    />
  );
});

ArenaVfxCanvas.displayName = 'ArenaVfxCanvas';
