import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { ENEMY_MAP } from '../data/combat';
import { SKILL_MAP } from '../data/skills';

const bgImgCache: Record<string, HTMLImageElement> = {};
function getBgImg(src: string): HTMLImageElement | null {
  if (!bgImgCache[src]) {
    const im = new Image();
    im.src = src;
    bgImgCache[src] = im;
  }
  const im = bgImgCache[src];
  return im.complete && im.naturalWidth > 0 ? im : null;
}

export function pickBiomeBackdrop(
  activeView: string,
  sectorId: number,
  skillId: string
): string {
  if (activeView === 'combat') {
    if (sectorId === 3) return 'assets/backgrounds/bg_cryo_nebula.webp';
    if (sectorId === 5 || sectorId === 10) return 'assets/backgrounds/bg_orbital_foundry.webp';
    if (sectorId >= 9) return 'assets/backgrounds/bg_sovereign_core.webp';
    if (sectorId === 4 || sectorId === 7) return 'assets/backgrounds/bg_deep_science.webp';
    return 'assets/backgrounds/bg_combat_frontier.webp';
  }
  if (activeView === 'shipyard') return 'assets/backgrounds/bg_orbital_foundry.webp';

  const sk = SKILL_MAP[skillId];
  if (!sk) return 'assets/backgrounds/bg_asteroid_belt.webp';
  if (sk.id === 'ice_harvesting' || sk.id === 'cryo_chemistry') return 'assets/backgrounds/bg_cryo_nebula.webp';
  if (sk.id === 'graviton_trapping' || sk.id === 'wormhole_navigation') return 'assets/backgrounds/bg_sovereign_core.webp';
  if (sk.category === 'fabrication') return 'assets/backgrounds/bg_orbital_foundry.webp';
  if (sk.category === 'science') return 'assets/backgrounds/bg_deep_science.webp';
  if (sk.category === 'combat') return 'assets/backgrounds/bg_combat_frontier.webp';
  return 'assets/backgrounds/bg_asteroid_belt.webp';
}

/**
 * Full-bleed Painterly Sci-Fi Galactic Backdrop + 60fps Live Parallax Starfield & Stardust!
 * Zero ugly geometric triangles — renders breathtaking illustrated deep-space vistas per
 * Zone & Skill Discipline with subtle cinematic slow drift and gentle animated stardust.
 */
export const GalacticStageCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const stars = Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random(),
      spd: 0.004 + Math.random() * 0.012,
      size: 0.8 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;

      const st = useGameStore.getState();
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      const activeSectorId = st.activeCombat ? ENEMY_MAP[st.activeCombat.enemyId]?.sectorId ?? 1 : st.selectedSectorId;
      const activeSkillId = st.activeSkillTask?.skillId ?? st.selectedSkillId;
      const bgUrl = pickBiomeBackdrop(st.activeView, activeSectorId, activeSkillId);
      const bgImg = getBgImg(bgUrl);

      if (st.theme === 'light-command') {
        // Luminous AAA Aerospace Daylight Stratosphere Backdrop (crisp ceramic-sky telemetry!)
        const sky = ctx.createLinearGradient(0, 0, w, h);
        sky.addColorStop(0, '#eef4fb');
        sky.addColorStop(0.52, '#dfe9f6');
        sky.addColorStop(1, '#cfdff2');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        if (bgImg) {
          ctx.save();
          ctx.globalAlpha = 0.14;
          const scale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight) * 1.06;
          const dw = bgImg.naturalWidth * scale;
          const dh = bgImg.naturalHeight * scale;
          const ox = (w - dw) * 0.5 + Math.sin(t * 0.08) * 14;
          const oy = (h - dh) * 0.5 + Math.cos(t * 0.06) * 8;
          ctx.drawImage(bgImg, ox, oy, dw, dh);
          ctx.restore();
        }

        // Subtle Aerospace Orbital Grid & Horizon Arcs
        ctx.save();
        ctx.strokeStyle = 'rgba(14, 116, 144, 0.08)';
        ctx.lineWidth = 1;
        const cx = w * 0.52;
        const cy = h * 0.92;
        for (let r = 180; r <= Math.max(w, h) * 1.1; r += 160) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, Math.PI * 1.05, Math.PI * 1.95);
          ctx.stroke();
        }
        ctx.restore();

        // Delicate luminous daylight telemetry motes
        for (const s of stars) {
          s.y = (s.y + dt * s.spd * 0.65) % 1;
          const alpha = 0.12 + 0.25 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.phase));
          ctx.fillStyle = `rgba(2, 132, 199, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.size * 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = st.theme === 'tactical-amber' ? '#0d0906' : '#090d16';
        ctx.fillRect(0, 0, w, h);

        if (bgImg) {
          // Cover-fit with gentle subtle cinematic breathing pan (never clipped!)
          const scale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight) * 1.06;
          const dw = bgImg.naturalWidth * scale;
          const dh = bgImg.naturalHeight * scale;
          const ox = (w - dw) * 0.5 + Math.sin(t * 0.08) * 14;
          const oy = (h - dh) * 0.5 + Math.cos(t * 0.06) * 8;
          ctx.drawImage(bgImg, ox, oy, dw, dh);

          // Soft dark atmospheric vignette for razor-sharp UI readability
          const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
          vig.addColorStop(0, st.theme === 'tactical-amber' ? 'rgba(20, 12, 5, 0.20)' : 'rgba(8, 12, 20, 0.14)');
          vig.addColorStop(1, st.theme === 'tactical-amber' ? 'rgba(13, 8, 4, 0.62)' : 'rgba(6, 9, 16, 0.52)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, w, h);
        }

        // Gentle animated twinkling foreground stardust
        for (const s of stars) {
          s.y = (s.y + dt * s.spd) % 1;
          const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1 + s.phase));
          ctx.fillStyle = `rgba(235, 246, 255, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
};
