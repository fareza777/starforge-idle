import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

export interface MegastructureStageCanvasProps {
  asset: string;
  title: string;
  subtitle: string;
  accent: string;
  stage?: number;
  mode?: 'megastructure' | 'void_rift' | 'citadel';
  height?: number;
}

const imgCache: Record<string, HTMLImageElement> = {};
function getCachedImg(src: string): HTMLImageElement | null {
  if (!src) return null;
  if (!imgCache[src]) {
    const img = new Image();
    img.onerror = () => {
      delete imgCache[src];
    };
    img.src = src;
    imgCache[src] = img;
  }
  const el = imgCache[src];
  return el.complete && el.naturalWidth > 0 ? el : null;
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '56, 189, 248';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  twinkle: number;
}

interface Tracer {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  age: number;
  maxAge: number;
  color: string;
}

/**
 * 60FPS ORBITAL MEGASTRUCTURE, DEEP-VOID RIFT & CITADEL DEFENSE STAGE CANVAS.
 * Zero ctx.shadowBlur in the render loop and zero React re-renders during live Endless waves.
 */
export const MegastructureStageCanvas: React.FC<MegastructureStageCanvasProps> = ({
  asset,
  title,
  subtitle,
  accent,
  stage = 0,
  mode = 'megastructure',
  height = 310,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ asset, accent, stage, mode });
  propsRef.current = { asset, accent, stage, mode };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars: Star[] = Array.from({ length: 56 }, (_, i) => ({
      x: ((i * 197.3) % 1000) / 1000,
      y: ((i * 341.7 + 73) % 1000) / 1000,
      r: 0.7 + ((i * 17) % 10) * 0.14,
      a: 0.25 + ((i * 29) % 10) * 0.06,
      twinkle: (i * 0.7) % 6.28,
    }));

    const tracers: Tracer[] = [];
    let rafId = 0;
    let last = performance.now();
    let t = 0;
    let fireCooldown = 0;
    let cssW = 520;
    let cssH = height;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(260, Math.floor(rect.width));
      cssH = Math.max(220, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      t += dt;

      const { asset: curAsset, accent: curAccent, stage: curStage, mode: curMode } = propsRef.current;
      const rgb = hexToRgb(curAccent);
      const w = cssW;
      const h = cssH;
      const cx = w * 0.5;
      const cy = h * 0.52;

      // 1. Deep orbital gradient sky
      const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(w, h) * 0.72);
      if (curMode === 'void_rift') {
        bg.addColorStop(0, 'rgba(76, 29, 149, 0.42)');
        bg.addColorStop(0.45, 'rgba(15, 23, 42, 0.94)');
        bg.addColorStop(1, '#040814');
      } else if (curMode === 'citadel') {
        bg.addColorStop(0, 'rgba(14, 116, 144, 0.34)');
        bg.addColorStop(0.5, 'rgba(12, 22, 42, 0.94)');
        bg.addColorStop(1, '#050a16');
      } else {
        bg.addColorStop(0, `rgba(${rgb}, 0.22)`);
        bg.addColorStop(0.48, 'rgba(10, 18, 34, 0.94)');
        bg.addColorStop(1, '#040914');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Parallax stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const sx = (s.x * w + t * (2 + s.r * 2)) % w;
        const sy = s.y * h;
        const alpha = s.a * (0.65 + 0.35 * Math.sin(t * 1.8 + s.twinkle));
        ctx.fillStyle = `rgba(226, 238, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Subtle orbital telemetry grid ring
      const baseR = Math.min(w, h) * 0.36;
      ctx.save();
      ctx.translate(cx, cy);

      // Outer dashed telemetry ellipse
      ctx.strokeStyle = `rgba(${rgb}, 0.22)`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 6, baseR * 1.22, baseR * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating energy arcs proportional to Stage / Overclock
      const ringCount = curMode === 'megastructure' ? Math.min(3, Math.max(1, Math.ceil((curStage + 1) / 2))) : 2;
      for (let r = 0; r < ringCount; r++) {
        const rad = baseR * (0.76 + r * 0.16);
        const dir = r % 2 === 0 ? 1 : -1;
        const speed = (0.35 + r * 0.18) * (curStage > 5 ? 1.55 : 1);
        const a0 = t * speed * dir + r * 1.4;
        ctx.strokeStyle =
          curStage > 5 && r === ringCount - 1
            ? 'rgba(246, 196, 69, 0.55)'
            : `rgba(${rgb}, ${(0.28 + r * 0.08).toFixed(2)})`;
        ctx.lineWidth = curStage > 5 ? 2.1 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, rad, a0, a0 + Math.PI * 0.65);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, rad, a0 + Math.PI, a0 + Math.PI * 1.65);
        ctx.stroke();
      }

      // Volumetric core glow behind 3D sprite
      const coreGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, baseR * 1.05);
      coreGlow.addColorStop(0, `rgba(${rgb}, ${curStage > 5 ? '0.36' : '0.24'})`);
      coreGlow.addColorStop(0.55, `rgba(${rgb}, 0.08)`);
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.05, 0, Math.PI * 2);
      ctx.fill();

      // 4. Blender 5.3 Baked 3D Hero Sprite with gentle zero-G levitation
      const img = getCachedImg(curAsset);
      const bobY = Math.sin(t * 1.55) * 4.5;
      const spriteSize = Math.min(w * 0.68, h * 0.78);
      if (img) {
        ctx.save();
        if (curMode === 'megastructure' && curStage === 0) {
          // Blueprint hologram tint before Stage 1 is built!
          ctx.globalAlpha = 0.62;
        }
        ctx.drawImage(img, -spriteSize / 2, -spriteSize / 2 + bobY, spriteSize, spriteSize);
        ctx.restore();
      }

      // 5. Orbiting Construction / Escort Micro-Drones when Stage >= 1
      if (curMode === 'megastructure' && curStage >= 1) {
        const droneCount = Math.min(6, 1 + curStage);
        for (let d = 0; d < droneCount; d++) {
          const ang = t * (0.9 + (d % 2) * 0.35) + (d / droneCount) * Math.PI * 2;
          const dx = Math.cos(ang) * baseR * 0.96;
          const dy = Math.sin(ang) * baseR * 0.38;
          ctx.fillStyle = curStage > 5 ? '#f6c445' : '#7dd3fc';
          ctx.beginPath();
          ctx.arc(dx, dy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. Live Citadel Endless Defense Overlay (reads store state directly at 60fps, zero React re-renders!)
      if (curMode === 'citadel') {
        const endless = useGameStore.getState().endgame?.activeEndless;
        if (endless) {
          const overcharged = endless.overchargeUntil > Date.now();
          // Protective Citadel Shield Halo
          const shdRatio = endless.citadelShield / Math.max(1, endless.citadelMaxShield);
          if (shdRatio > 0.02) {
            ctx.strokeStyle = overcharged
              ? `rgba(246, 196, 69, ${(0.35 + shdRatio * 0.45).toFixed(2)})`
              : `rgba(56, 189, 248, ${(0.25 + shdRatio * 0.45).toFixed(2)})`;
            ctx.lineWidth = overcharged ? 3 : 2;
            ctx.beginPath();
            ctx.arc(0, bobY, spriteSize * 0.45, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Orbiting hostile wave ships around perimeter
          const hostiles = Math.min(10, Math.max(1, endless.enemiesRemaining));
          const enemyCoords: Array<{ x: number; y: number }> = [];
          for (let e = 0; e < hostiles; e++) {
            const ang = t * 0.65 + (e / hostiles) * Math.PI * 2;
            const ex = Math.cos(ang) * baseR * 1.18;
            const ey = Math.sin(ang) * baseR * 0.64;
            enemyCoords.push({ x: ex, y: ey });

            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Spawn railgun & hostile tracer fire
          fireCooldown -= dt;
          if (fireCooldown <= 0 && enemyCoords.length > 0 && tracers.length < 28) {
            fireCooldown = overcharged ? 0.12 : 0.22;
            const target = enemyCoords[Math.floor(Math.random() * enemyCoords.length)];
            tracers.push({
              sx: (Math.random() - 0.5) * 34,
              sy: bobY + (Math.random() - 0.5) * 24,
              tx: target.x,
              ty: target.y,
              age: 0,
              maxAge: 0.24,
              color: overcharged ? '#f6c445' : '#38bdf8',
            });
            if (Math.random() < 0.45) {
              tracers.push({
                sx: target.x,
                sy: target.y,
                tx: (Math.random() - 0.5) * 28,
                ty: bobY + (Math.random() - 0.5) * 20,
                age: 0,
                maxAge: 0.28,
                color: '#fb7185',
              });
            }
          }

          for (let i = tracers.length - 1; i >= 0; i--) {
            const tr = tracers[i];
            tr.age += dt;
            if (tr.age >= tr.maxAge) {
              tracers.splice(i, 1);
              continue;
            }
            const p = tr.age / tr.maxAge;
            ctx.strokeStyle = tr.color;
            ctx.globalAlpha = Math.max(0, 1 - p);
            ctx.lineWidth = tr.color === '#f6c445' ? 2.6 : 1.9;
            ctx.beginPath();
            ctx.moveTo(tr.sx, tr.sy);
            ctx.lineTo(tr.tx, tr.ty);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [height]);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        borderRadius: 10,
        overflow: 'hidden',
        border: `1.5px solid ${accent}55`,
        background: '#050a16',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {/* Unified Top Header Bar — zero overlap between Title & Stage Badge at any width */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          left: 10,
          right: 10,
          padding: '6px 10px',
          borderRadius: 7,
          background: 'rgba(6, 12, 24, 0.80)',
          border: `1px solid ${accent}55`,
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            className="font-display"
            style={{
              fontSize: 13.5,
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '0.04em',
              lineHeight: 1.15,
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: 11, color: accent, fontWeight: 700, marginTop: 2, lineHeight: 1.25 }}>
            {subtitle}
          </div>
        </div>

        {mode === 'megastructure' && (
          <div
            style={{
              padding: '3px 9px',
              borderRadius: 99,
              background: stage > 5 ? 'rgba(246, 196, 69, 0.24)' : stage > 0 ? `${accent}26` : 'rgba(15, 23, 42, 0.90)',
              border: `1px solid ${stage > 5 ? '#f6c445' : accent}`,
              color: stage > 5 ? '#fde047' : '#ffffff',
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: '0.05em',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {stage === 0 ? 'BLUEPRINT' : stage <= 5 ? `STAGE ${stage}/5` : `OC +${stage - 5}`}
          </div>
        )}
      </div>
    </div>
  );
};
