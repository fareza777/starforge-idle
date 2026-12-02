import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Lock, Navigation, Pickaxe, Radar, ShieldAlert, Sparkles, CheckCircle2, Zap } from 'lucide-react';
import { SECTORS } from '../data/combat';
import { SECTOR_BONUSES } from '../data/starmapData';
import { ITEMS } from '../data/skills';
import { useGameStore } from '../store/useGameStore';
import { HULL_TIERS } from '../data/shipEvolution';
import { ItemBakedIcon } from '../components/SkillIcon';

// Normalized 0..1 constellation positions across the living 60fps Star-Map canvas
const SECTOR_NORM: Record<number, { x: number; y: number }> = {
  1: { x: 0.09, y: 0.72 },
  2: { x: 0.17, y: 0.36 },
  3: { x: 0.27, y: 0.74 },
  4: { x: 0.34, y: 0.24 },
  5: { x: 0.44, y: 0.56 },
  6: { x: 0.52, y: 0.20 },
  7: { x: 0.60, y: 0.74 },
  8: { x: 0.68, y: 0.36 },
  9: { x: 0.76, y: 0.70 },
  10: { x: 0.82, y: 0.24 },
  11: { x: 0.89, y: 0.56 },
  12: { x: 0.92, y: 0.20 },
};

const imgCache: Record<string, HTMLImageElement> = {};
function loadImg(src: string): HTMLImageElement | null {
  if (!src) return null;
  if (!imgCache[src]) {
    const im = new Image();
    im.src = src;
    imgCache[src] = im;
  }
  const im = imgCache[src];
  return im.complete && im.naturalWidth > 0 ? im : null;
}

interface MapParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface MapRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  age: number;
  maxAge: number;
}

/**
 * LIVING 60FPS BLENDER-3D GALACTIC STAR-MAP:
 * Features all 12 sculpted Blender-baked 3D celestial bodies (ringed worlds, Dyson harvesters,
 * black holes, Sovereign megastructures), flowing hyperspace Jump-Lanes, autonomous traffic shuttles,
 * shooting comets, your orbiting 3D Flagship with FTL Warp animations, Sector Passive Location Bonuses,
 * and clickable pulsing Random Sector Anomalies!
 */
export const StarMapView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const enemyKillCounts = useGameStore((s) => s.enemyKillCounts);
  const ship = useGameStore((s) => s.ship);
  const sectorAnomalies = useGameStore((s) => s.sectorAnomalies);
  const isEnemyUnlocked = useGameStore((s) => s.isEnemyUnlocked);
  const selectSector = useGameStore((s) => s.selectSector);
  const startCombat = useGameStore((s) => s.startCombat);
  const setView = useGameStore((s) => s.setView);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const scanAnomaly = useGameStore((s) => s.scanAnomaly);

  const [inspectedId, setInspectedId] = useState<number>(selectedSectorId);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [warpBanner, setWarpBanner] = useState<string | null>(null);
  const [, setClockTick] = useState(0);

  // Refs shared with 60fps canvas animation loop
  const inspectedRef = useRef(inspectedId);
  const hoveredRef = useRef<number | null>(hoveredId);
  const warpAnimRef = useRef<{ fromId: number; toId: number; t: number; dur: number } | null>(null);
  const scanBurstRef = useRef<{ sectorId: number; color: string } | null>(null);

  inspectedRef.current = inspectedId;
  hoveredRef.current = hoveredId;

  useEffect(() => {
    const id = window.setInterval(() => setClockTick((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const isSectorUnlocked = (sectorId: number) => sectorId === 1 || sectorId <= highestSectorBossCleared + 1;
  const inspectedSector = SECTORS.find((s) => s.id === inspectedId) ?? SECTORS[0];
  const unlocked = isSectorUnlocked(inspectedSector.id);
  const bossCleared = inspectedSector.id <= highestSectorBossCleared;
  const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, ship.hullTier - 1)];
  const inspectedBonus = SECTOR_BONUSES[inspectedSector.id] ?? SECTOR_BONUSES[1];
  const activeStationBonus = SECTOR_BONUSES[selectedSectorId] ?? SECTOR_BONUSES[1];

  const anomalyOnInspected = sectorAnomalies.find((a) => a.sectorId === inspectedSector.id) ?? null;

  const triggerWarp = (targetId: number) => {
    if (!isSectorUnlocked(targetId)) return;
    const prevId = useGameStore.getState().selectedSectorId;
    if (prevId !== targetId) {
      warpAnimRef.current = { fromId: prevId, toId: targetId, t: 0, dur: 0.72 };
    }
    selectSector(targetId);
    setInspectedId(targetId);
    const sec = SECTORS.find((s) => s.id === targetId);
    setWarpBanner(`FTL WARP COMPLETE → S${String(targetId).padStart(2, '0')} ${sec?.name.replace(/^Sector\s+\d+:\s*/i, '') ?? ''}`);
    window.setTimeout(() => setWarpBanner(null), 2400);
  };

  const triggerScanAnomaly = (anomalyId: string) => {
    const anom = useGameStore.getState().sectorAnomalies.find((a) => a.id === anomalyId);
    if (!anom) return;
    const prevId = useGameStore.getState().selectedSectorId;
    if (prevId !== anom.sectorId) {
      warpAnimRef.current = { fromId: prevId, toId: anom.sectorId, t: 0, dur: 0.55 };
    }
    scanBurstRef.current = { sectorId: anom.sectorId, color: anom.color };
    setInspectedId(anom.sectorId);
    scanAnomaly(anomalyId);
    setWarpBanner(`ANOMALY HARVESTED: ${anom.title.toUpperCase()}!`);
    window.setTimeout(() => setWarpBanner(null), 2400);
  };

  // ==================== 60FPS LIVING GALACTIC STAR-MAP CANVAS LOOP ====================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const stars = Array.from({ length: 110 }, (_, i) => ({
      x: ((i * 73 + 17) % 1000) / 1000,
      y: ((i * 137 + 41) % 1000) / 1000,
      r: 0.7 + (i % 4) * 0.45,
      twinkle: (i * 0.7) % (Math.PI * 2),
      speed: 1.0 + (i % 5) * 0.45,
      tint: i % 5 === 0 ? '#7dd3fc' : i % 7 === 0 ? '#fde68a' : '#e2e8f0',
    }));

    const comets = [
      { x: 0.2, y: 0.15, vx: 0.11, vy: 0.045, active: true, wait: 0 },
      { x: 0.8, y: 0.82, vx: -0.09, vy: -0.035, active: false, wait: 3.5 },
    ];

    const particles: MapParticle[] = [];
    const rings: MapRing[] = [];

    const spawnBurst = (x: number, y: number, color: string, count = 26) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 35 + Math.random() * 145;
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 0, maxLife: 0.5 + Math.random() * 0.45, size: 2 + Math.random() * 3, color,
        });
      }
      rings.push({ x, y, r: 12, maxR: 78, color, age: 0, maxAge: 0.65 });
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const getSectorPos = (sid: number, w: number, h: number, t: number) => {
      const norm = SECTOR_NORM[sid] ?? { x: 0.5, y: 0.5 };
      const padX = Math.max(44, w * 0.05);
      const padY = Math.max(46, h * 0.08);
      const bob = Math.sin(t * 1.35 + sid * 1.1) * 4.5;
      return {
        x: padX + norm.x * (w - padX * 2),
        y: padY + norm.y * (h - padY * 2) + bob,
      };
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;

      const st = useGameStore.getState();
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // 1. Rich Painted Space Nebula Backdrop + Breathing Cosmic Glow
      const bgImg = loadImg('assets/backgrounds/bg_deep_science.jpg');
      if (bgImg) {
        const iw = bgImg.naturalWidth;
        const ih = bgImg.naturalHeight;
        const sc = Math.max(w / iw, h / ih) * 1.06;
        const dw = iw * sc;
        const dh = ih * sc;
        const panX = Math.sin(t * 0.08) * 10;
        const panY = Math.cos(t * 0.06) * 7;
        ctx.save();
        ctx.globalAlpha = 0.68;
        ctx.drawImage(bgImg, (w - dw) / 2 + panX, (h - dh) / 2 + panY, dw, dh);
        ctx.restore();
      }
      // Subtle galactic vignette & radial nebula glow
      const vig = ctx.createRadialGradient(w * 0.45, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(12, 26, 52, 0.18)');
      vig.addColorStop(1, 'rgba(3, 6, 15, 0.76)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Subtle holographic star-chart coordinate grid
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.065)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 6; gx++) {
        ctx.beginPath();
        ctx.moveTo((w * gx) / 6, 0);
        ctx.lineTo((w * gx) / 6, h);
        ctx.stroke();
      }
      for (let gy = 1; gy < 4; gy++) {
        ctx.beginPath();
        ctx.moveTo(0, (h * gy) / 4);
        ctx.lineTo(w, (h * gy) / 4);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Twinkling Starfield & Passing Shooting Comets
      for (const s of stars) {
        const a = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.speed + s.twinkle));
        ctx.fillStyle = s.tint;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const cm of comets) {
        if (!cm.active) {
          cm.wait -= dt;
          if (cm.wait <= 0) {
            cm.active = true;
            cm.x = cm.vx > 0 ? -0.05 : 1.05;
            cm.y = 0.1 + Math.random() * 0.75;
          }
          continue;
        }
        cm.x += cm.vx * dt;
        cm.y += cm.vy * dt;
        const cx = cm.x * w;
        const cy = cm.y * h;
        const tailX = cx - cm.vx * 260;
        const tailY = cy - cm.vy * 260;
        const cg = ctx.createLinearGradient(cx, cy, tailX, tailY);
        cg.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
        cg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = cg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        if (cm.x < -0.15 || cm.x > 1.15 || cm.y < -0.15 || cm.y > 1.15) {
          cm.active = false;
          cm.wait = 4 + Math.random() * 5;
        }
      }

      // Check pending scan burst VFX
      if (scanBurstRef.current) {
        const p = getSectorPos(scanBurstRef.current.sectorId, w, h, t);
        spawnBurst(p.x, p.y, scanBurstRef.current.color, 34);
        scanBurstRef.current = null;
      }

      // 3. Curved Glowing Hyperspace Jump-Lanes + Flowing Energy Pulses + Autonomous Traffic Shuttles!
      for (let sid = 1; sid < 12; sid++) {
        const p1 = getSectorPos(sid, w, h, t);
        const p2 = getSectorPos(sid + 1, w, h, t);
        const midX = (p1.x + p2.x) * 0.5;
        const midY = (p1.y + p2.y) * 0.5 + (sid % 2 === 0 ? -24 : 24);
        const laneOpen = sid + 1 <= st.highestSectorBossCleared + 1;

        ctx.save();
        if (laneOpen) {
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
          ctx.stroke();

          // Flowing hyperspace light pulses + miniature patrol shuttle cruising along unlocked Jump-Lane!
          const u = (t * 0.35 + sid * 0.31) % 1;
          const sx = (1 - u) * (1 - u) * p1.x + 2 * (1 - u) * u * midX + u * u * p2.x;
          const sy = (1 - u) * (1 - u) * p1.y + 2 * (1 - u) * u * midY + u * u * p2.y;
          ctx.fillStyle = '#fde047';
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 6]);
          ctx.lineDashOffset = -t * 14;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Render ALL 12 Blender-Baked 3D Celestial Star Systems!
      const planetBaseSize = Math.max(46, Math.min(72, Math.min(w, h) * 0.145));
      for (const sec of SECTORS) {
        const pos = getSectorPos(sec.id, w, h, t);
        const secUnlocked = sec.id === 1 || sec.id <= st.highestSectorBossCleared + 1;
        const secCleared = sec.id <= st.highestSectorBossCleared;
        const isSel = inspectedRef.current === sec.id;
        const isHov = hoveredRef.current === sec.id;
        const isHere = st.selectedSectorId === sec.id;

        const pSize = planetBaseSize * (isSel ? 1.18 : isHov ? 1.10 : secUnlocked ? 1.0 : 0.82);
        const auraColor = secCleared ? '#34d399' : secUnlocked ? '#38bdf8' : '#475569';

        // Atmospheric Nebula Halo behind planet
        const halo = ctx.createRadialGradient(pos.x, pos.y, pSize * 0.15, pos.x, pos.y, pSize * 0.88);
        halo.addColorStop(0, `${auraColor}${secUnlocked ? '50' : '22'}`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pSize * 0.88, 0, Math.PI * 2);
        ctx.fill();

        // Rotating Holographic Target Ring on Selected / Stationed System
        if (isSel || isHere) {
          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.rotate(t * (isSel ? 0.6 : -0.45));
          ctx.strokeStyle = isSel ? '#f6c445' : '#22d3ee';
          ctx.lineWidth = isSel ? 2.2 : 1.6;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, pSize * 0.62, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Draw Sculpted Blender-Baked 3D Star System Sprite
        const bonusDef = SECTOR_BONUSES[sec.id];
        const secImg = loadImg(bonusDef?.asset ?? 'assets/baked/starmap/sector_01.png');
        ctx.save();
        ctx.translate(pos.x, pos.y);
        if (!secUnlocked) {
          ctx.globalAlpha = 0.72;
          ctx.filter = 'saturate(0.75) brightness(0.86)';
        }
        if (secImg) {
          ctx.shadowColor = secUnlocked ? `${auraColor}88` : 'rgba(15,23,42,0.75)';
          ctx.shadowBlur = isSel ? 20 : 12;
          ctx.drawImage(secImg, -pSize / 2, -pSize / 2, pSize, pSize);
        }
        ctx.restore();

        // Crisp Pill Sector Label Underneath
        const shortName = sec.name.replace(/^Sector\s+\d+:\s*/i, '').replace(/^The\s+/i, '').split(' ')[0];
        const label = `S${String(sec.id).padStart(2, '0')} · ${shortName}`;
        ctx.save();
        ctx.font = '800 10.5px "Exo 2", sans-serif';
        const tw = ctx.measureText(label).width + 14;
        const ly = pos.y + pSize * 0.52 + 8;
        ctx.fillStyle = isSel ? 'rgba(30, 24, 12, 0.92)' : 'rgba(6, 12, 24, 0.86)';
        ctx.strokeStyle = isSel ? '#f6c445' : secCleared ? '#34d399' : secUnlocked ? 'rgba(56, 189, 248, 0.55)' : 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = isSel ? 1.5 : 1;
        ctx.beginPath();
        ctx.roundRect(pos.x - tw / 2, ly - 9, tw, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isSel ? '#fde047' : secUnlocked ? '#f8fafc' : '#64748b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pos.x, ly + 0.5);
        ctx.restore();
      }

      // 5. Render LIVE PULSING RANDOM SECTOR ANOMALIES (orbiting sectors with sonar ping waves!)
      for (const anom of st.sectorAnomalies) {
        const sPos = getSectorPos(anom.sectorId, w, h, t);
        const ax = sPos.x + Math.cos(t * 1.4) * 34;
        const ay = sPos.y - 26 + Math.sin(t * 2.0) * 8;

        // Expanding Radar Ping Wave
        const pingR = ((t * 48) % 42) + 10;
        ctx.save();
        ctx.strokeStyle = anom.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = Math.max(0, 1 - pingR / 52);
        ctx.beginPath();
        ctx.arc(ax, ay, pingR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 3D Baked Anomaly Beacon
        const aImg = loadImg(anom.asset);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(Math.sin(t * 3.0) * 0.16);
        if (aImg) {
          ctx.shadowColor = anom.color;
          ctx.shadowBlur = 16;
          ctx.drawImage(aImg, -19, -19, 38, 38);
        }
        ctx.restore();

        // Live Anomaly Countdown Pill
        const remSec = Math.max(0, Math.ceil((anom.expiresAt - Date.now()) / 1000));
        ctx.save();
        ctx.font = '800 9.5px "Exo 2", sans-serif';
        const tag = `ANOMALY ${remSec}s`;
        const bw = ctx.measureText(tag).width + 10;
        ctx.fillStyle = 'rgba(10, 16, 28, 0.92)';
        ctx.strokeStyle = anom.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(ax - bw / 2, ay - 29, bw, 15, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = anom.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, ax, ay - 21);
        ctx.restore();
      }

      // 6. Render LIVE EVOLVING 3D FLAGSHIP Orbiting Current Sector (OR Blasting Along FTL Warp Curve!)
      const shipHull = HULL_TIERS[Math.min(HULL_TIERS.length - 1, st.ship.hullTier - 1)];
      const shipImg = loadImg(shipHull.asset);
      let shipX = 0;
      let shipY = 0;
      let shipAngle = 0;

      if (warpAnimRef.current) {
        const wa = warpAnimRef.current;
        wa.t += dt;
        const u = Math.min(1, wa.t / wa.dur);
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const pFrom = getSectorPos(wa.fromId, w, h, t);
        const pTo = getSectorPos(wa.toId, w, h, t);
        const midX = (pFrom.x + pTo.x) * 0.5;
        const midY = (pFrom.y + pTo.y) * 0.5 - 48;
        shipX = (1 - ease) * (1 - ease) * pFrom.x + 2 * (1 - ease) * ease * midX + ease * ease * pTo.x;
        shipY = (1 - ease) * (1 - ease) * pFrom.y + 2 * (1 - ease) * ease * midY + ease * ease * pTo.y;
        const dx = 2 * (1 - ease) * (midX - pFrom.x) + 2 * ease * (pTo.x - midX);
        const dy = 2 * (1 - ease) * (midY - pFrom.y) + 2 * ease * (pTo.y - midY);
        shipAngle = Math.atan2(dy, dx) + Math.PI / 2;

        // Blazing Cyan Warp Trail!
        particles.push({
          x: shipX, y: shipY, vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 28,
          life: 0, maxLife: 0.42, size: 3.5, color: '#22d3ee',
        });

        if (u >= 1) {
          spawnBurst(pTo.x, pTo.y, '#22d3ee', 24);
          warpAnimRef.current = null;
        }
      } else {
        const hostPos = getSectorPos(st.selectedSectorId, w, h, t);
        const orbAng = t * 1.15;
        const orbR = planetBaseSize * 0.66;
        shipX = hostPos.x + Math.cos(orbAng) * orbR;
        shipY = hostPos.y + Math.sin(orbAng) * orbR * 0.62;
        shipAngle = Math.atan2(Math.cos(orbAng) * 0.62, -Math.sin(orbAng)) + Math.PI / 2;
      }

      ctx.save();
      ctx.translate(shipX, shipY);
      ctx.rotate(shipAngle);
      // Mini Thruster Plume
      const fl = 12 + Math.sin(t * 32) * 3;
      const fg = ctx.createLinearGradient(0, 10, 0, 10 + fl);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.5, '#22d3ee');
      fg.addColorStop(1, 'rgba(34,211,238,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, 10 + fl * 0.45, 3.5, fl * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      if (shipImg) {
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 12;
        ctx.drawImage(shipImg, -20, -20, 40, 40);
      }
      ctx.restore();

      // 7. Shockwaves & Warp/Scan Particles
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        if (r.age >= r.maxAge) { rings.splice(i, 1); continue; }
        const f = r.age / r.maxAge;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3 * (1 - f);
        ctx.globalAlpha = 1 - f;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r + (r.maxR - r.r) * f, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        const a = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Pointer hit-testing for clicking/hovering planets & anomalies on the 60fps canvas!
  const findHitTarget = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    const padX = Math.max(44, w * 0.05);
    const padY = Math.max(46, h * 0.08);
    const t = performance.now() * 0.001;

    // Priority 1: Check clickable Live Anomalies first!
    for (const anom of useGameStore.getState().sectorAnomalies) {
      const norm = SECTOR_NORM[anom.sectorId] ?? { x: 0.5, y: 0.5 };
      const sx = padX + norm.x * (w - padX * 2);
      const sy = padY + norm.y * (h - padY * 2) + Math.sin(t * 1.35 + anom.sectorId * 1.1) * 4.5;
      const ax = sx + Math.cos(t * 1.4) * 34;
      const ay = sy - 26 + Math.sin(t * 2.0) * 8;
      if (Math.hypot(mx - ax, my - ay) <= 28) {
        return { kind: 'anomaly' as const, anomalyId: anom.id, sectorId: anom.sectorId };
      }
    }

    // Priority 2: Check 12 Star Systems
    let bestId: number | null = null;
    let bestDist = 44;
    for (const sec of SECTORS) {
      const norm = SECTOR_NORM[sec.id] ?? { x: 0.5, y: 0.5 };
      const sx = padX + norm.x * (w - padX * 2);
      const sy = padY + norm.y * (h - padY * 2);
      const d = Math.hypot(mx - sx, my - sy);
      if (d < bestDist) {
        bestDist = d;
        bestId = sec.id;
      }
    }
    if (bestId !== null) return { kind: 'sector' as const, sectorId: bestId };
    return null;
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitTarget(e.clientX, e.clientY);
    setHoveredId(hit ? hit.sectorId : null);
    if (canvasRef.current) {
      canvasRef.current.style.cursor = hit ? 'pointer' : 'default';
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitTarget(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.kind === 'anomaly') {
      triggerScanAnomaly(hit.anomalyId);
    } else {
      setInspectedId(hit.sectorId);
    }
  };

  const handleDeployCombat = () => {
    if (!unlocked) return;
    triggerWarp(inspectedSector.id);
    const unlockedEnemies = inspectedSector.enemies.filter((e) => isEnemyUnlocked(e.id));
    const target = unlockedEnemies[unlockedEnemies.length - 1] ?? inspectedSector.enemies[0];
    if (target) startCombat(target.id);
    else setView('combat');
  };

  return (
    <div className="starmap-grid">
      {/* ==================== LEFT: LIVING 60FPS BLENDER-3D GALACTIC STAR-MAP ==================== */}
      <div className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <div className="font-display" style={{ fontSize: 16.5, fontWeight: 800, color: '#ffffff', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Navigation size={16} color="#22d3ee" /> GALACTIC STAR-MAP • HORIZON PROTOCOL
            </div>
            <div style={{ fontSize: 11, color: '#9fb4d1' }}>
              Active Location Buff (<strong style={{ color: '#6ee7b7' }}>S{String(selectedSectorId).padStart(2, '0')}</strong>): <strong style={{ color: '#f6c445' }}>{activeStationBonus.label}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {sectorAnomalies.length > 0 && (
              <button
                onClick={() => triggerScanAnomaly(sectorAnomalies[0].id)}
                className="baked-btn baked-btn-gold"
                style={{ padding: '4px 10px', fontSize: 11 }}
              >
                <Radar size={12} /> Scan Anomaly (S{String(sectorAnomalies[0].sectorId).padStart(2, '0')})
              </button>
            )}
            <span
              style={{
                padding: '4px 9px',
                borderRadius: 4,
                background: 'rgba(14, 165, 233, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.40)',
                fontSize: 11,
                fontWeight: 800,
                color: '#7dd3fc',
              }}
            >
              Sectors: {Math.min(12, highestSectorBossCleared + 1)}/12
            </span>
          </div>
        </div>

        {/* 60fps Living Canvas Stage */}
        <div
          style={{
            position: 'relative',
            flex: 1,
            minHeight: 260,
            borderRadius: 6,
            border: '1px solid rgba(56, 189, 248, 0.28)',
            overflow: 'hidden',
            background: '#040813',
          }}
        >
          <canvas
            ref={canvasRef}
            onMouseMove={handleCanvasMove}
            onMouseLeave={() => setHoveredId(null)}
            onClick={handleCanvasClick}
            style={{ width: '100%', height: '100%', display: 'block' }}
          />

          {warpBanner && (
            <div
              className="font-display"
              style={{
                position: 'absolute',
                top: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
                padding: '5px 16px',
                background: 'rgba(6, 20, 38, 0.94)',
                border: '1.5px solid #22d3ee',
                color: '#67e8f9',
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: '0.07em',
                boxShadow: '0 0 22px rgba(34, 211, 238, 0.50)',
                whiteSpace: 'nowrap',
              }}
            >
              {warpBanner}
            </div>
          )}
        </div>

        {/* Bottom Legend Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#9fb4d1', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <span><strong style={{ color: '#34d399' }}>●</strong> Boss Cleared</span>
            <span><strong style={{ color: '#38bdf8' }}>●</strong> Unlocked Sector</span>
            <span><strong style={{ color: '#f6c445' }}>◎</strong> Click Anomaly to Harvest</span>
          </div>
          <span>Flagship: <strong style={{ color: '#f0be4a' }}>{hullDef.name}</strong></span>
        </div>
      </div>

      {/* ==================== RIGHT: SECTOR COMMAND DOSSIER ==================== */}
      <div className="baked-panel-gold" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 9, minHeight: 0, overflowY: 'auto' }}>
        {/* Sculpted 3D Planet Showcase Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="melvor-well"
            style={{
              width: 68,
              height: 68,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(5,10,20,0.92) 75%)',
            }}
          >
            <img src={inspectedBonus.asset} alt={inspectedSector.name} style={{ width: 58, height: 58, objectFit: 'contain' }} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3, gap: 4 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '2px 6px',
                  borderRadius: 3,
                  background: bossCleared ? 'rgba(16, 185, 129, 0.24)' : unlocked ? 'rgba(56, 189, 248, 0.20)' : 'rgba(100, 116, 139, 0.22)',
                  border: `1px solid ${bossCleared ? '#34d399' : unlocked ? '#38bdf8' : '#64748b'}`,
                  color: bossCleared ? '#6ee7b7' : unlocked ? '#7dd3fc' : '#94a3b8',
                }}
              >
                S{String(inspectedSector.id).padStart(2, '0')} • {bossCleared ? 'CLEARED' : unlocked ? 'OPEN' : 'LOCKED'}
              </span>
              <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fda4af' }}>
                {inspectedSector.dangerLevel}
              </span>
            </div>
            <div className="font-display" style={{ fontSize: 16.5, fontWeight: 800, color: '#ffffff', lineHeight: 1.15 }}>
              {inspectedSector.name.replace(/^Sector\s+\d+:\s*/i, '')}
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>
              {inspectedSector.subtitle}
            </div>
          </div>
        </div>

        {/* Sector Passive Location Bonus Card */}
        <div
          style={{
            padding: '7px 9px',
            borderRadius: 5,
            background: selectedSectorId === inspectedSector.id ? 'rgba(16, 185, 129, 0.16)' : 'rgba(14, 165, 233, 0.12)',
            border: `1px solid ${selectedSectorId === inspectedSector.id ? 'rgba(52, 211, 153, 0.50)' : 'rgba(56, 189, 248, 0.35)'}`,
            fontSize: 11.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#e2e8f0', fontWeight: 700 }}>
            <Zap size={13} color="#34d399" /> {inspectedBonus.label}
          </span>
          <span style={{ fontSize: 9.5, fontWeight: 800, color: selectedSectorId === inspectedSector.id ? '#6ee7b7' : '#7dd3fc' }}>
            {selectedSectorId === inspectedSector.id ? 'ACTIVE' : 'WARP TO ACTIVATE'}
          </span>
        </div>

        {/* Live Sector Anomaly Alert Card (when an anomaly is present on inspected sector!) */}
        {anomalyOnInspected && (
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 6,
              background: `linear-gradient(135deg, ${anomalyOnInspected.color}24, rgba(8, 14, 28, 0.90))`,
              border: `1.5px solid ${anomalyOnInspected.color}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={anomalyOnInspected.asset} alt={anomalyOnInspected.title} style={{ width: 36, height: 36, objectFit: 'contain' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 800, color: anomalyOnInspected.color }}>
                  <span>RANDOM ANOMALY DETECTED</span>
                  <span>{Math.max(0, Math.ceil((anomalyOnInspected.expiresAt - Date.now()) / 1000))}s</span>
                </div>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#ffffff' }}>
                  {anomalyOnInspected.title}
                </div>
                <div style={{ fontSize: 10.5, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                  <span style={{ color: '#f6c445', fontWeight: 700 }}>+{anomalyOnInspected.rewardCredits} CR</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: ITEMS[anomalyOnInspected.rewardItemId]?.color ?? '#7dd3fc', fontWeight: 700 }}>
                    <ItemBakedIcon itemId={anomalyOnInspected.rewardItemId} size={14} />+{anomalyOnInspected.rewardItemQty} {ITEMS[anomalyOnInspected.rewardItemId]?.name}
                  </span>
                </div>
              </div>
            </div>
            <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={() => triggerScanAnomaly(anomalyOnInspected.id)}>
              <Radar size={13} /> Warp & Scan Anomaly
            </button>
          </div>
        )}

        {/* Hull Blueprint Milestone Badge */}
        {inspectedSector.unlockHullBlueprint && (
          <div
            style={{
              padding: '6px 9px',
              borderRadius: 5,
              background: 'rgba(240, 190, 74, 0.14)',
              border: '1px solid rgba(240, 190, 74, 0.38)',
              fontSize: 11,
              color: '#fde047',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={13} /> Boss Clear Unlocks Flagship Hull Tier {inspectedSector.unlockHullBlueprint}
          </div>
        )}

        {/* Warp & Tactical Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {unlocked ? (
            <>
              {selectedSectorId !== inspectedSector.id && (
                <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={() => triggerWarp(inspectedSector.id)}>
                  <Navigation size={13} /> Warp Flagship Here ({inspectedBonus.shortTag})
                </button>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button className="baked-btn baked-btn-danger" style={{ width: '100%' }} onClick={handleDeployCombat}>
                  <Crosshair size={12} /> Combat
                </button>
                <button
                  className="baked-btn baked-btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    triggerWarp(inspectedSector.id);
                    selectSkill('asteroid_mining');
                  }}
                >
                  <Pickaxe size={12} /> Extract
                </button>
              </div>
            </>
          ) : (
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 5,
                background: 'rgba(225, 29, 72, 0.18)',
                border: '1px solid rgba(244, 63, 94, 0.45)',
                color: '#fda4af',
                fontSize: 11.5,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Lock size={14} /> Defeat Sector {inspectedSector.id - 1} Boss to unlock this Jump-Gate!
            </div>
          )}
        </div>

        {/* Sector Threat Roster (6 Hostiles + Sector Boss) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingBottom: 14 }}>
          <div className="font-display" style={{ fontSize: 11.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: 5 }}>
            <ShieldAlert size={13} /> HOSTILE ROSTER ({inspectedSector.enemies.length})
          </div>

          {inspectedSector.enemies.map((en) => {
            const enUnlocked = isEnemyUnlocked(en.id);
            const kills = enemyKillCounts[en.id] ?? 0;
            return (
              <div
                key={en.id}
                onClick={() => enUnlocked && startCombat(en.id)}
                className="melvor-well"
                style={{
                  padding: '5px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: enUnlocked ? 'pointer' : 'default',
                  opacity: enUnlocked ? 1 : 0.48,
                  borderColor: en.isBoss ? 'rgba(240, 190, 74, 0.45)' : undefined,
                }}
              >
                <img src={en.asset} alt={en.name} style={{ width: 26, height: 26, objectFit: 'contain' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: en.isBoss ? '#fde047' : '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {en.isBoss ? '★ ' : ''}{en.name}
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>
                    Lv {en.level} • HP {en.maxHp.toLocaleString()}
                  </div>
                </div>
                {kills > 0 ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#6ee7b7' }}>
                    <CheckCircle2 size={12} /> {kills}
                  </span>
                ) : enUnlocked ? (
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#38bdf8' }}>READY</span>
                ) : (
                  <Lock size={12} color="#64748b" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
