import React, { useEffect, useRef } from 'react';
import { getNationalTeamColors } from '../../data/nationalTeamColors';

interface NationClassyFireworksCanvasProps {
  isOpen: boolean;
  championId: string | null;
  salvoNonce: number;
  onShellLaunch?: () => void;
  onShellBurst?: (isGrand: boolean) => void;
}

interface TrailPoint {
  x: number;
  y: number;
}

interface ClassySpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  style: 'chrysanthemum' | 'willow' | 'star' | 'glitter';
  twinklePhase: number;
  trail: TrailPoint[];
}

interface MortarRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: TrailPoint[];
  shellKind: 'ring' | 'chrysanthemum' | 'willow';
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 245, g: 184, b: 0 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function ensureLuminousFireworkColor(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  // Lift very dark flag colors (e.g., black, deep navy) so sparks look radiant on night sky
  if (lum < 0.14) {
    const lift = lum < 0.03 ? 0.82 : 0.45;
    const nr = Math.round(r + (240 - r) * lift);
    const ng = Math.round(g + (244 - g) * lift);
    const nb = Math.round(b + (255 - b) * lift);
    return `rgb(${nr}, ${ng}, ${nb})`;
  }
  return hex;
}

function buildClassyNationPalette(nationId: string): {
  primaryPalette: string[];
  champagneGold: string;
  crispWhite: string;
} {
  const tc = getNationalTeamColors(nationId);
  const raw = [
    ...tc.flagColors,
    tc.accent,
    tc.primary,
    tc.secondary,
    tc.tertiary,
  ].filter(Boolean);

  const unique = Array.from(new Set(raw.map((c) => ensureLuminousFireworkColor(c))));
  return {
    primaryPalette: unique.length > 0 ? unique : ['#38BDF8', '#F5B800', '#FFFFFF'],
    champagneGold: '#FDE68A',
    crispWhite: '#FFFFFF',
  };
}

export const NationClassyFireworksCanvas: React.FC<NationClassyFireworksCanvasProps> = ({
  isOpen,
  championId,
  salvoNonce,
  onShellLaunch,
  onShellBurst,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerSalvoRef = useRef<(() => void) | null>(null);
  const launchCbRef = useRef(onShellLaunch);
  const burstCbRef = useRef(onShellBurst);

  launchCbRef.current = onShellLaunch;
  burstCbRef.current = onShellBurst;

  useEffect(() => {
    if (salvoNonce > 0) {
      triggerSalvoRef.current?.();
    }
  }, [salvoNonce]);

  useEffect(() => {
    // Strictly do not run for France, Portugal, or Spain (those remain untouched)
    if (
      !isOpen ||
      !championId ||
      championId === 'fra' ||
      championId === 'por' ||
      championId === 'esp'
    ) {
      return;
    }
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { primaryPalette, champagneGold, crispWhite } = buildClassyNationPalette(championId);
    const pickNationColor = () =>
      primaryPalette[Math.floor(Math.random() * primaryPalette.length)];

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: ClassySpark[] = [];
    const rockets: MortarRocket[] = [];

    const spawnShellBurst = (
      cx: number,
      cy: number,
      kind: MortarRocket['shellKind'],
      scale = 1,
      isGrand = false
    ) => {
      const colorA = pickNationColor();
      let colorB = pickNationColor();
      if (primaryPalette.length > 1 && colorB === colorA) {
        colorB = primaryPalette[(primaryPalette.indexOf(colorA) + 1) % primaryPalette.length];
      }

      burstCbRef.current?.(isGrand);

      if (kind === 'ring') {
        // Classy concentric double-ring shell in primary & secondary nation flag colors
        const outerCount = 44;
        for (let i = 0; i < outerCount; i += 1) {
          const angle = (Math.PI * 2 * i) / outerCount;
          const speed = (4.8 + Math.random() * 0.45) * scale;
          sparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 2 === 0 ? colorA : colorB,
            size: 2.3,
            alpha: 1,
            decay: 0.012 + Math.random() * 0.004,
            gravity: 0.052,
            drag: 0.968,
            style: 'chrysanthemum',
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
        const innerCount = 24;
        for (let i = 0; i < innerCount; i += 1) {
          const angle = (Math.PI * 2 * i) / innerCount + 0.12;
          const speed = (2.6 + Math.random() * 0.35) * scale;
          sparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 3 === 0 ? champagneGold : crispWhite,
            size: 2.0,
            alpha: 1,
            decay: 0.015 + Math.random() * 0.005,
            gravity: 0.048,
            drag: 0.965,
            style: 'star',
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
        return;
      }

      if (kind === 'willow') {
        // Graceful champagne-gold & nation-accent weeping willow cascade
        const count = 52;
        for (let i = 0; i < count; i += 1) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
          const speed = (2.4 + Math.random() * 3.8) * scale;
          sparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            color: i % 3 === 0 ? colorA : champagneGold,
            size: 2.0,
            alpha: 1,
            decay: 0.0085 + Math.random() * 0.004,
            gravity: 0.088,
            drag: 0.962,
            style: 'willow',
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
        return;
      }

      // Silky chrysanthemum burst in full nation color palette
      const count = 58;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = (2.2 + Math.random() * 4.9) * scale;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 5 === 0 ? champagneGold : i % 2 === 0 ? colorA : colorB,
          size: 2.2 + Math.random() * 1.1,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.005,
          gravity: 0.058,
          drag: 0.966,
          style: i % 6 === 0 ? 'glitter' : 'chrysanthemum',
          twinklePhase: Math.random() * Math.PI * 2,
          trail: [],
        });
      }
    };

    const launchRocket = (startX?: number, targetY?: number, shellKind?: MortarRocket['shellKind']) => {
      if (sparks.length > 520) return;
      const x = startX ?? width * (0.1 + Math.random() * 0.8);
      const tY = targetY ?? height * (0.12 + Math.random() * 0.24);
      const kinds: MortarRocket['shellKind'][] = ['chrysanthemum', 'ring', 'willow'];
      rockets.push({
        x,
        y: height + 8,
        vx: (width * 0.5 - x) * 0.002 + (Math.random() - 0.5) * 1.4,
        vy: -(11.5 + Math.random() * 3.8),
        targetY: tY,
        color: pickNationColor(),
        trail: [],
        shellKind: shellKind ?? kinds[Math.floor(Math.random() * kinds.length)],
      });
      launchCbRef.current?.();
    };

    const launchClassySalvo = () => {
      spawnShellBurst(width * 0.18, height * 0.22, 'ring', 1.15, true);
      spawnShellBurst(width * 0.82, height * 0.2, 'chrysanthemum', 1.15, true);
      window.setTimeout(() => {
        spawnShellBurst(width * 0.5, height * 0.14, 'willow', 1.2, true);
      }, 220);
      window.setTimeout(() => {
        spawnShellBurst(width * 0.3, height * 0.18, 'chrysanthemum', 1.0, false);
        spawnShellBurst(width * 0.7, height * 0.19, 'ring', 1.0, false);
      }, 480);
    };

    triggerSalvoRef.current = launchClassySalvo;
    launchClassySalvo();

    const rocketTimer = window.setInterval(() => {
      launchRocket();
    }, 820);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      // Render ascending mortar rockets
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 8) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.11;

        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let j = 1; j < r.trail.length; j += 1) {
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
          }
          ctx.strokeStyle = champagneGold;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.globalAlpha = 0.95;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1.4) {
          spawnShellBurst(r.x, r.y, r.shellKind, 1.02, false);
          rockets.splice(i, 1);
        }
      }

      // Render silky firework blooms
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const p = sparks[i];
        p.trail.push({ x: p.x, y: p.y });
        const maxTrail = p.style === 'willow' ? 9 : 6;
        if (p.trail.length > maxTrail) p.trail.shift();

        p.vx *= p.drag;
        p.vy *= p.drag;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        p.twinklePhase += 0.28;

        if (p.alpha <= 0 || p.y > height + 40) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker =
          p.style === 'glitter' ? 0.55 + 0.45 * Math.sin(p.twinklePhase) : 1;
        const alpha = Math.max(0, Math.min(1, p.alpha * flicker));

        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let j = 1; j < p.trail.length; j += 1) {
            ctx.lineTo(p.trail[j].x, p.trail[j].y);
          }
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = alpha * 0.52;
          ctx.lineWidth = p.size * 0.72;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Soft outer halo
        ctx.globalAlpha = alpha * 0.28;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Bright core tip
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(rocketTimer);
      window.removeEventListener('resize', resize);
      triggerSalvoRef.current = null;
    };
  }, [isOpen, championId]);

  if (
    !isOpen ||
    !championId ||
    championId === 'fra' ||
    championId === 'por' ||
    championId === 'esp'
  ) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      data-testid="nation-classy-fireworks-canvas"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-10"
    />
  );
};
