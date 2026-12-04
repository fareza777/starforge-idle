import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Lock, Navigation, Pickaxe, Radar, ShieldAlert, Sparkles, CheckCircle2, Zap } from 'lucide-react';
import { ENEMY_MAP, SECTORS } from '../data/combat';
import { SECTOR_BONUSES } from '../data/starmapData';
import { ITEMS } from '../data/skills';
import { useGameStore } from '../store/useGameStore';
import { HULL_TIERS } from '../data/shipEvolution';
import { getPlanetVisitReward, UNCHARTED_PLANETS } from '../data/endgameSystems';
import { PART_BLUEPRINT_MAP, RARITY_META } from '../data/shipParts';
import { STRONGHOLD_PLANETS } from '../data/phase5Stronghold';
import { ItemBakedIcon, NavBakedIcon } from '../components/SkillIcon';

// 3 Spacious Galactic Regions spanning ALL 25 Sectors (S01 -> S25) so every 3D Blender planet shines big & clear!
const GALAXY_REGIONS = [
  { id: 0, label: 'Outer Frontier (S01–S09)', short: 'Frontier S1–9', minId: 1, maxId: 9, bg: 'assets/backgrounds/bg_deep_science.webp' },
  { id: 1, label: 'Mid-Rim Nebula (S10–S17)', short: 'Mid-Rim S10–17', minId: 10, maxId: 17, bg: 'assets/backgrounds/bg_cryo_nebula.webp' },
  { id: 2, label: 'Omega Core (S18–S25)', short: 'Omega S18–25', minId: 18, maxId: 25, bg: 'assets/backgrounds/bg_sovereign_core.webp' },
] as const;

function regionForSector(sectorId: number): number {
  if (sectorId <= 9) return 0;
  if (sectorId <= 17) return 1;
  return 2;
}

// Balanced spacious 8–9 node constellation layout within each region
const REGION_SLOT_POS: Array<{ x: number; y: number }> = [
  { x: 0.09, y: 0.72 },
  { x: 0.19, y: 0.28 },
  { x: 0.30, y: 0.72 },
  { x: 0.41, y: 0.24 },
  { x: 0.52, y: 0.62 },
  { x: 0.63, y: 0.22 },
  { x: 0.74, y: 0.70 },
  { x: 0.84, y: 0.30 },
  { x: 0.92, y: 0.66 },
];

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
 * LIVING 60FPS BLENDER-3D 25-SECTOR GALACTIC STAR-MAP:
 * 3 Galactic Regions (Outer Frontier S01–S09, Mid-Rim Nebula S10–S17, Omega Core S18–S25)
 * showcasing all 25 sculpted Blender-baked 3D celestial bodies, flowing hyperspace Jump-Lanes,
 * shooting comets, your orbiting 3D Flagship with FTL Warp trails, 25 Sector Location Buffs,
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
  const exploredPlanets = useGameStore((s) => s.exploredPlanets);
  const planetCooldowns = useGameStore((s) => s.planetCooldowns);
  const discoveredBlueprints = useGameStore((s) => s.discoveredBlueprints);
  const exploreUnchartedPlanet = useGameStore((s) => s.exploreUnchartedPlanet);

  const [regionIdx, setRegionIdx] = useState<number>(() => regionForSector(selectedSectorId));
  const [inspectedId, setInspectedId] = useState<number>(selectedSectorId);
  const [inspectedPlanetId, setInspectedPlanetId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [warpBanner, setWarpBanner] = useState<string | null>(null);
  const [, setClockTick] = useState(0);

  const regionRef = useRef(regionIdx);
  const inspectedRef = useRef(inspectedId);
  const inspectedPlanetRef = useRef<string | null>(inspectedPlanetId);
  const hoveredRef = useRef<number | null>(hoveredId);
  const warpAnimRef = useRef<{ fromId: number; toId: number; t: number; dur: number } | null>(null);
  const scanBurstRef = useRef<{ sectorId: number; color: string } | null>(null);

  regionRef.current = regionIdx;
  inspectedRef.current = inspectedId;
  inspectedPlanetRef.current = inspectedPlanetId;
  hoveredRef.current = hoveredId;

  useEffect(() => {
    const id = window.setInterval(() => setClockTick((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const isSectorUnlocked = (sectorId: number) => sectorId === 1 || sectorId <= highestSectorBossCleared + 1;
  const effectiveStationId = Math.min(selectedSectorId, Math.min(25, highestSectorBossCleared + 1));
  const inspectedSector = SECTORS.find((s) => s.id === inspectedId) ?? SECTORS[0];
  const unlocked = isSectorUnlocked(inspectedSector.id);
  const bossCleared = inspectedSector.id <= highestSectorBossCleared;
  const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, ship.hullTier - 1)];
  const inspectedBonus = SECTOR_BONUSES[inspectedSector.id] ?? SECTOR_BONUSES[1];
  const activeStationBonus = SECTOR_BONUSES[effectiveStationId] ?? SECTOR_BONUSES[1];
  const anomalyOnInspected = sectorAnomalies.find((a) => a.sectorId === inspectedSector.id) ?? null;

  const triggerWarp = (targetId: number) => {
    if (!isSectorUnlocked(targetId)) return;
    const prevId = useGameStore.getState().selectedSectorId;
    const targetRegion = regionForSector(targetId);
    setRegionIdx(targetRegion);
    if (prevId !== targetId && regionForSector(prevId) === targetRegion) {
      warpAnimRef.current = { fromId: prevId, toId: targetId, t: 0, dur: 0.72 };
    } else {
      scanBurstRef.current = { sectorId: targetId, color: '#22d3ee' };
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
    const targetRegion = regionForSector(anom.sectorId);
    setRegionIdx(targetRegion);
    const prevId = useGameStore.getState().selectedSectorId;
    if (prevId !== anom.sectorId && regionForSector(prevId) === targetRegion) {
      warpAnimRef.current = { fromId: prevId, toId: anom.sectorId, t: 0, dur: 0.55 };
    }
    scanBurstRef.current = { sectorId: anom.sectorId, color: anom.color };
    setInspectedId(anom.sectorId);
    scanAnomaly(anomalyId);
    setWarpBanner(`ANOMALY HARVESTED: ${anom.title.toUpperCase()}!`);
    window.setTimeout(() => setWarpBanner(null), 2400);
  };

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

    const getRegionSectorPos = (sid: number, reg: typeof GALAXY_REGIONS[number], w: number, h: number, t: number) => {
      const slot = Math.max(0, Math.min(REGION_SLOT_POS.length - 1, sid - reg.minId));
      const norm = REGION_SLOT_POS[slot];
      const padX = Math.max(48, w * 0.055);
      const padY = Math.max(48, h * 0.09);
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
      const reg = GALAXY_REGIONS[regionRef.current] ?? GALAXY_REGIONS[0];
      const regionSectors = SECTORS.filter((s) => s.id >= reg.minId && s.id <= reg.maxId);

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // 1. Rich Painted Space Nebula Backdrop per Galactic Region
      const bgImg = loadImg(reg.bg);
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
      const vig = ctx.createRadialGradient(w * 0.45, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(12, 26, 52, 0.16)');
      vig.addColorStop(1, 'rgba(3, 6, 15, 0.76)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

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

      // 2. Twinkling Starfield & Passing Comets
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

      if (scanBurstRef.current) {
        if (scanBurstRef.current.sectorId >= reg.minId && scanBurstRef.current.sectorId <= reg.maxId) {
          const p = getRegionSectorPos(scanBurstRef.current.sectorId, reg, w, h, t);
          spawnBurst(p.x, p.y, scanBurstRef.current.color, 34);
        }
        scanBurstRef.current = null;
      }

      // 3. Curved Glowing Hyperspace Jump-Lanes inside this Region
      for (let i = 0; i < regionSectors.length - 1; i++) {
        const s1 = regionSectors[i];
        const s2 = regionSectors[i + 1];
        const p1 = getRegionSectorPos(s1.id, reg, w, h, t);
        const p2 = getRegionSectorPos(s2.id, reg, w, h, t);
        const midX = (p1.x + p2.x) * 0.5;
        const midY = (p1.y + p2.y) * 0.5 + (i % 2 === 0 ? -26 : 26);
        const laneOpen = s2.id <= st.highestSectorBossCleared + 1;

        ctx.save();
        if (laneOpen) {
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
          ctx.stroke();

          const u = (t * 0.35 + i * 0.31) % 1;
          const sx = (1 - u) * (1 - u) * p1.x + 2 * (1 - u) * u * midX + u * u * p2.x;
          const sy = (1 - u) * (1 - u) * p1.y + 2 * (1 - u) * u * midY + u * u * p2.y;
          ctx.fillStyle = '#fde047';
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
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

      // 4. Render Spacious Blender-Baked 3D Celestial Star Systems for this Region!
      const planetBaseSize = Math.max(52, Math.min(82, Math.min(w, h) * 0.175));
      for (const sec of regionSectors) {
        const pos = getRegionSectorPos(sec.id, reg, w, h, t);
        const secUnlocked = sec.id === 1 || sec.id <= st.highestSectorBossCleared + 1;
        const secCleared = sec.id <= st.highestSectorBossCleared;
        const isSel = inspectedRef.current === sec.id;
        const isHov = hoveredRef.current === sec.id;
        const isHere = st.selectedSectorId === sec.id;

        const pSize = planetBaseSize * (isSel ? 1.18 : isHov ? 1.10 : secUnlocked ? 1.02 : 0.86);
        const auraColor = secCleared ? '#34d399' : secUnlocked ? '#38bdf8' : '#64748b';

        const halo = ctx.createRadialGradient(pos.x, pos.y, pSize * 0.14, pos.x, pos.y, pSize * 0.88);
        halo.addColorStop(0, `${auraColor}${secUnlocked ? '52' : '26'}`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pSize * 0.88, 0, Math.PI * 2);
        ctx.fill();

        if (isSel || isHere) {
          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.rotate(t * (isSel ? 0.6 : -0.45));
          ctx.strokeStyle = isSel ? '#f6c445' : '#22d3ee';
          ctx.lineWidth = isSel ? 2.4 : 1.7;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, pSize * 0.62, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const bonusDef = SECTOR_BONUSES[sec.id];
        const secImg = loadImg(bonusDef?.asset ?? 'assets/baked/starmap/sector_01.webp');
        ctx.save();
        ctx.translate(pos.x, pos.y);
        if (!secUnlocked) {
          ctx.globalAlpha = 0.74;
          ctx.filter = 'saturate(0.78) brightness(0.88)';
        }
        if (secImg) {
          ctx.shadowColor = secUnlocked ? `${auraColor}88` : 'rgba(15,23,42,0.75)';
          ctx.shadowBlur = isSel ? 20 : 12;
          ctx.drawImage(secImg, -pSize / 2, -pSize / 2, pSize, pSize);
        }
        ctx.restore();

        const shortName = sec.name.replace(/^Sector\s+\d+:\s*/i, '').replace(/^The\s+/i, '').split(' ')[0];
        const label = `S${String(sec.id).padStart(2, '0')} · ${shortName}`;
        ctx.save();
        ctx.font = '800 12.5px "Exo 2", sans-serif';
        const tw = ctx.measureText(label).width + 16;
        const ly = pos.y + pSize * 0.52 + 10;
        ctx.fillStyle = isSel ? 'rgba(30, 24, 12, 0.92)' : 'rgba(6, 12, 24, 0.88)';
        ctx.strokeStyle = isSel ? '#f6c445' : secCleared ? '#34d399' : secUnlocked ? 'rgba(56, 189, 248, 0.55)' : 'rgba(100, 116, 139, 0.40)';
        ctx.lineWidth = isSel ? 1.5 : 1;
        ctx.beginPath();
        ctx.roundRect(pos.x - tw / 2, ly - 10.5, tw, 21, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isSel ? '#fde047' : secUnlocked ? '#f8fafc' : '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pos.x, ly + 0.5);
        ctx.restore();
      }

      // 5. Live Pulsing Random Sector Anomalies in this Region (tucked tightly above planet to avoid neighbor label collision)
      for (const anom of st.sectorAnomalies) {
        if (anom.sectorId < reg.minId || anom.sectorId > reg.maxId) continue;
        const sPos = getRegionSectorPos(anom.sectorId, reg, w, h, t);
        const ax = sPos.x + Math.cos(t * 1.4) * 14;
        const ay = sPos.y - planetBaseSize * 0.54 + Math.sin(t * 2.0) * 4;

        const pingR = ((t * 36) % 28) + 8;
        ctx.save();
        ctx.strokeStyle = anom.color;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = Math.max(0, 1 - pingR / 36);
        ctx.beginPath();
        ctx.arc(ax, ay, pingR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        const aImg = loadImg(anom.asset);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(Math.sin(t * 3.0) * 0.16);
        if (aImg) {
          ctx.shadowColor = anom.color;
          ctx.shadowBlur = 14;
          ctx.drawImage(aImg, -16, -16, 32, 32);
        }
        ctx.restore();

        const remSec = Math.max(0, Math.ceil((anom.expiresAt - Date.now()) / 1000));
        ctx.save();
        ctx.font = '800 11px "Exo 2", sans-serif';
        const tag = `ANOMALY ${remSec}s`;
        const bw = ctx.measureText(tag).width + 12;
        const tagY = Math.max(14, ay - 28);
        ctx.fillStyle = 'rgba(10, 16, 28, 0.94)';
        ctx.strokeStyle = anom.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(ax - bw / 2, tagY - 9, bw, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = anom.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, ax, tagY);
        ctx.restore();
      }

      // 5.5 Mysterious Uncharted Planets in this Galactic Region (Click to Enter & Discover Ship Blueprints!)
      const regionPlanets = UNCHARTED_PLANETS.filter((p) => p.regionIdx === reg.id);
      const padXMap = Math.max(48, w * 0.055);
      const padYMap = Math.max(48, h * 0.09);
      for (const up of regionPlanets) {
        const px = padXMap + up.x * (w - padXMap * 2);
        const py = padYMap + up.y * (h - padYMap * 2) + Math.sin(t * 1.15 + up.x * 8) * 5;
        const pUnlocked = st.highestSectorBossCleared >= up.minSectorCleared;
        const isSelPlanet = inspectedPlanetRef.current === up.id;
        const upImg = loadImg(up.asset);

        // Pulsing mystery scanner aura
        ctx.save();
        ctx.strokeStyle = isSelPlanet ? '#f6c445' : up.color;
        ctx.lineWidth = isSelPlanet ? 2.6 : 1.8;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(px, py, 33 + Math.sin(t * 3.2) * 3, t * 0.6, t * 0.6 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        if (upImg) {
          ctx.save();
          ctx.translate(px, py);
          if (!pUnlocked) {
            ctx.globalAlpha = 0.68;
            ctx.filter = 'brightness(0.72) saturate(0.8)';
          }
          ctx.shadowColor = up.color;
          ctx.shadowBlur = isSelPlanet ? 22 : 14;
          ctx.drawImage(upImg, -27, -27, 54, 54);
          ctx.restore();
        }

        const pTag = st.exploredPlanets.includes(up.id) ? `✦ ${up.name.replace('??? ', '').split(' ')[0]}` : '??? UNCHARTED';
        const placeAbove = up.y < 0.4;
        const pTagY = placeAbove ? Math.max(14, py - 38) : py + 37;
        ctx.save();
        ctx.font = '800 11px "Exo 2", sans-serif';
        const bw = ctx.measureText(pTag).width + 12;
        ctx.fillStyle = isSelPlanet ? 'rgba(34, 24, 10, 0.94)' : 'rgba(14, 10, 28, 0.92)';
        ctx.strokeStyle = isSelPlanet ? '#f6c445' : up.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(px - bw / 2, pTagY - 9, bw, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isSelPlanet ? '#fde047' : up.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pTag, px, pTagY);
        ctx.restore();
      }

      // 6. Live Evolving 3D Flagship Orbiting Current Active Sector (combat sector takes priority if fighting!)
      const activeCombatSector = st.activeCombat ? ENEMY_MAP[st.activeCombat.enemyId]?.sectorId : undefined;
      const liveStationId = Math.min(activeCombatSector ?? st.selectedSectorId, Math.min(25, st.highestSectorBossCleared + 1));
      if (liveStationId >= reg.minId && liveStationId <= reg.maxId) {
        const shipHull = HULL_TIERS[Math.min(HULL_TIERS.length - 1, st.ship.hullTier - 1)];
        const shipImg = loadImg(shipHull.asset);
        let shipX = 0;
        let shipY = 0;
        let shipAngle = 0;

        if (warpAnimRef.current && warpAnimRef.current.fromId >= reg.minId && warpAnimRef.current.toId <= reg.maxId) {
          const wa = warpAnimRef.current;
          wa.t += dt;
          const u = Math.min(1, wa.t / wa.dur);
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const pFrom = getRegionSectorPos(wa.fromId, reg, w, h, t);
          const pTo = getRegionSectorPos(wa.toId, reg, w, h, t);
          const midX = (pFrom.x + pTo.x) * 0.5;
          const midY = (pFrom.y + pTo.y) * 0.5 - 48;
          shipX = (1 - ease) * (1 - ease) * pFrom.x + 2 * (1 - ease) * ease * midX + ease * ease * pTo.x;
          shipY = (1 - ease) * (1 - ease) * pFrom.y + 2 * (1 - ease) * ease * midY + ease * ease * pTo.y;
          const dx = 2 * (1 - ease) * (midX - pFrom.x) + 2 * ease * (pTo.x - midX);
          const dy = 2 * (1 - ease) * (midY - pFrom.y) + 2 * ease * (pTo.y - midY);
          shipAngle = Math.atan2(dy, dx) + Math.PI / 2;

          particles.push({
            x: shipX, y: shipY, vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 28,
            life: 0, maxLife: 0.42, size: 3.5, color: '#22d3ee',
          });

          if (u >= 1) {
            spawnBurst(pTo.x, pTo.y, '#22d3ee', 24);
            warpAnimRef.current = null;
          }
        } else {
          const hostPos = getRegionSectorPos(liveStationId, reg, w, h, t);
          const orbAng = t * 1.15;
          const orbR = planetBaseSize * 0.66;
          shipX = hostPos.x + Math.cos(orbAng) * orbR;
          shipY = hostPos.y + Math.sin(orbAng) * orbR * 0.62;
          shipAngle = Math.atan2(Math.cos(orbAng) * 0.62, -Math.sin(orbAng)) + Math.PI / 2;
        }

        ctx.save();
        ctx.translate(shipX, shipY);
        ctx.rotate(shipAngle);
        const fl = 13 + Math.sin(t * 32) * 3;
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
          ctx.drawImage(shipImg, -21, -21, 42, 42);
        }
        ctx.restore();
      }

      // 6b. Phase 3 Live Automated Trade Convoys (Retired Hull Freighters + Escorts Flying Trade Lanes!)
      const activeConvoys = st.economy?.convoys ?? [];
      for (const cv of activeConvoys) {
        const fromInReg = cv.fromSectorId >= reg.minId && cv.fromSectorId <= reg.maxId;
        const toInReg = cv.toSectorId >= reg.minId && cv.toSectorId <= reg.maxId;
        if (!fromInReg && !toInReg) continue;

        const pFrom = fromInReg
          ? getRegionSectorPos(cv.fromSectorId, reg, w, h, t)
          : { x: cv.fromSectorId < reg.minId ? 18 : w - 18, y: h * 0.5 };
        const pTo = toInReg
          ? getRegionSectorPos(cv.toSectorId, reg, w, h, t)
          : { x: cv.toSectorId < reg.minId ? 18 : w - 18, y: h * 0.5 };

        // Same-sector local shuttle loops gracefully around the sector
        const isLocal = cv.fromSectorId === cv.toSectorId;
        let cx = 0;
        let cy = 0;
        let ang = 0;

        if (isLocal) {
          const orbAng = cv.progress * Math.PI * 2;
          const orbR = planetBaseSize * 0.92;
          cx = pFrom.x + Math.cos(orbAng) * orbR;
          cy = pFrom.y + Math.sin(orbAng) * orbR * 0.65;
          ang = Math.atan2(Math.cos(orbAng) * 0.65, -Math.sin(orbAng)) + Math.PI / 2;

          ctx.save();
          ctx.strokeStyle = 'rgba(246, 196, 69, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.ellipse(pFrom.x, pFrom.y, orbR, orbR * 0.65, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else {
          const midX = (pFrom.x + pTo.x) * 0.5;
          const midY = (pFrom.y + pTo.y) * 0.5 + (cv.slotIndex % 2 === 0 ? -36 : 36);

          // Glowing golden-emerald trade lane arc
          ctx.save();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 7]);
          ctx.lineDashOffset = -t * 28;
          ctx.beginPath();
          ctx.moveTo(pFrom.x, pFrom.y);
          ctx.quadraticCurveTo(midX, midY, pTo.x, pTo.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          const outbound = cv.progress < 0.5;
          const u = outbound ? cv.progress * 2 : (1 - cv.progress) * 2;
          cx = (1 - u) * (1 - u) * pFrom.x + 2 * (1 - u) * u * midX + u * u * pTo.x;
          cy = (1 - u) * (1 - u) * pFrom.y + 2 * (1 - u) * u * midY + u * u * pTo.y;
          const dx = (2 * (1 - u) * (midX - pFrom.x) + 2 * u * (pTo.x - midX)) * (outbound ? 1 : -1);
          const dy = (2 * (1 - u) * (midY - pFrom.y) + 2 * u * (pTo.y - midY)) * (outbound ? 1 : -1);
          ang = Math.atan2(dy, dx) + Math.PI / 2;
        }

        const cHull = HULL_TIERS[Math.min(HULL_TIERS.length - 1, Math.max(0, cv.hullTier - 1))];
        const cImg = loadImg(cHull.asset);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        // Subtle golden freighter engine glow
        ctx.fillStyle = 'rgba(246, 196, 69, 0.85)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 2.5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        if (cImg) {
          ctx.shadowColor = '#34d399';
          ctx.shadowBlur = 8;
          ctx.drawImage(cImg, -14, -14, 28, 28);
        }
        // Flanking Wingman Escort Chevron Dots when Escorted!
        if (cv.escorted) {
          ctx.fillStyle = '#38bdf8';
          for (const sx of [-16, 16]) {
            ctx.beginPath();
            ctx.moveTo(sx, -5);
            ctx.lineTo(sx - 3.5, 4);
            ctx.lineTo(sx + 3.5, 4);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();

        // Compact floating Convoy Tag
        ctx.save();
        ctx.font = '700 9.5px "Exo 2", sans-serif';
        const cTag = `CV${cv.slotIndex + 1}`;
        const tw = ctx.measureText(cTag).width + 8;
        ctx.fillStyle = 'rgba(6, 14, 26, 0.86)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cx - tw / 2, cy - 24, tw, 13, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#86efac';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cTag, cx, cy - 17.5);
        ctx.restore();
      }

      // 7. Shockwaves & Particles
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

  const findHitTarget = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    const reg = GALAXY_REGIONS[regionRef.current] ?? GALAXY_REGIONS[0];
    const padX = Math.max(48, w * 0.055);
    const padY = Math.max(48, h * 0.09);
    const t = performance.now() * 0.001;

    for (const anom of useGameStore.getState().sectorAnomalies) {
      if (anom.sectorId < reg.minId || anom.sectorId > reg.maxId) continue;
      const slot = Math.max(0, Math.min(REGION_SLOT_POS.length - 1, anom.sectorId - reg.minId));
      const norm = REGION_SLOT_POS[slot];
      const sx = padX + norm.x * (w - padX * 2);
      const sy = padY + norm.y * (h - padY * 2) + Math.sin(t * 1.35 + anom.sectorId * 1.1) * 4.5;
      const ax = sx + Math.cos(t * 1.4) * 38;
      const ay = sy - 28 + Math.sin(t * 2.0) * 8;
      if (Math.hypot(mx - ax, my - ay) <= 30) {
        return { kind: 'anomaly' as const, anomalyId: anom.id, sectorId: anom.sectorId };
      }
    }

    // Check Uncharted Mystery Planets first
    for (const up of UNCHARTED_PLANETS.filter((p) => p.regionIdx === reg.id)) {
      const px = padX + up.x * (w - padX * 2);
      const py = padY + up.y * (h - padY * 2) + Math.sin(t * 1.15 + up.x * 8) * 5;
      if (Math.hypot(mx - px, my - py) <= 38) {
        return { kind: 'uncharted' as const, planetId: up.id, sectorId: 0 };
      }
    }

    let bestId: number | null = null;
    let bestDist = 48;
    for (let sid = reg.minId; sid <= reg.maxId; sid++) {
      const slot = Math.max(0, Math.min(REGION_SLOT_POS.length - 1, sid - reg.minId));
      const norm = REGION_SLOT_POS[slot];
      const sx = padX + norm.x * (w - padX * 2);
      const sy = padY + norm.y * (h - padY * 2);
      const d = Math.hypot(mx - sx, my - sy);
      if (d < bestDist) {
        bestDist = d;
        bestId = sid;
      }
    }
    if (bestId !== null) return { kind: 'sector' as const, sectorId: bestId };
    return null;
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitTarget(e.clientX, e.clientY);
    setHoveredId(hit ? hit.sectorId : null);
    if (canvasRef.current) canvasRef.current.style.cursor = hit ? 'pointer' : 'default';
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitTarget(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.kind === 'anomaly') {
      setInspectedPlanetId(null);
      triggerScanAnomaly(hit.anomalyId);
    } else if (hit.kind === 'uncharted') {
      setInspectedPlanetId(hit.planetId);
    } else {
      setInspectedPlanetId(null);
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
      {/* ==================== LEFT: LIVING 60FPS 25-SECTOR GALACTIC STAR-MAP ==================== */}
      <div className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 800, color: '#ffffff', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Navigation size={17} color="#22d3ee" /> GALACTIC STAR-MAP • 25 ZONES
            </div>
            <div style={{ fontSize: 13, color: '#cbd9ec' }}>
              Active Buff (<strong style={{ color: '#6ee7b7' }}>S{String(effectiveStationId).padStart(2, '0')}</strong>): <strong style={{ color: '#f6c445' }}>{activeStationBonus.label}</strong>
            </div>
          </div>

          <div data-tour="starmap-regions" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {GALAXY_REGIONS.map((r) => {
              const active = regionIdx === r.id;
              const hasAnom = sectorAnomalies.some((a) => a.sectorId >= r.minId && a.sectorId <= r.maxId);
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setRegionIdx(r.id);
                    if (inspectedId < r.minId || inspectedId > r.maxId) setInspectedId(r.minId);
                  }}
                  style={{
                    position: 'relative',
                    padding: '5px 11px',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    clipPath: 'polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)',
                    background: active ? 'rgba(34, 211, 238, 0.24)' : 'rgba(8, 15, 29, 0.84)',
                    border: `1px solid ${active ? '#22d3ee' : 'rgba(56, 189, 248, 0.26)'}`,
                    color: active ? '#ffffff' : '#cbd9ec',
                  }}
                >
                  {r.short}
                  {hasAnom && <span className="live-skill-dot" style={{ background: '#f6c445', width: 7, height: 7, marginLeft: 5 }} />}
                </button>
              );
            })}
            {sectorAnomalies.length > 0 && (
              <button onClick={() => triggerScanAnomaly(sectorAnomalies[0].id)} className="baked-btn baked-btn-gold" style={{ padding: '4px 11px', fontSize: 12.5 }}>
                <Radar size={13} /> Scan S{String(sectorAnomalies[0].sectorId).padStart(2, '0')}
              </button>
            )}
            <button
              onClick={() => setView('ascension')}
              style={{
                padding: '5px 11px',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                clipPath: 'polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)',
                background: 'rgba(126, 34, 206, 0.28)',
                border: '1px solid rgba(192, 132, 252, 0.65)',
                color: '#f3e8ff',
              }}
              title="Open Phase 6 Endgame Hub (Megastructures, Deep-Void S26+, Citadel & Mastery Web)"
            >
              Deep-Void S26+ ✦
            </button>
          </div>
        </div>

        <div
          data-tour="starmap-canvas"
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
            data-onboard="starmap-canvas"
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
                bottom: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
                padding: '6px 18px',
                borderRadius: 99,
                background: 'rgba(6, 20, 38, 0.94)',
                border: '1.5px solid #22d3ee',
                color: '#67e8f9',
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: '0.07em',
                boxShadow: '0 0 22px rgba(34, 211, 238, 0.50)',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
              }}
            >
              {warpBanner}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: '#cbd9ec', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <span><strong style={{ color: '#34d399' }}>●</strong> Cleared</span>
            <span><strong style={{ color: '#38bdf8' }}>●</strong> Unlocked ({Math.min(25, highestSectorBossCleared + 1)}/25)</span>
            <span><strong style={{ color: '#f6c445' }}>◎</strong> Click Anomaly to Harvest</span>
          </div>
          <span>Flagship: <strong style={{ color: '#f0be4a' }}>{hullDef.name}</strong></span>
        </div>
      </div>

      {/* ==================== RIGHT: UNCHARTED MYSTERY PLANET OR SECTOR COMMAND DOSSIER ==================== */}
      {(() => {
        const up = inspectedPlanetId ? UNCHARTED_PLANETS.find((p) => p.id === inspectedPlanetId) : null;
        if (up) {
          const pUnlocked = highestSectorBossCleared >= up.minSectorCleared;
          const cdRem = Math.max(0, Math.ceil(((planetCooldowns[up.id] ?? 0) - Date.now()) / 1000));
          const canEnter = pUnlocked && cdRem <= 0;
          const discoveredHere = up.rewardBlueprintIds.filter((id) => discoveredBlueprints.includes(id)).length;
          const visit = getPlanetVisitReward(up, discoveredBlueprints);
          return (
            <div className="baked-panel-gold" style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: up.color, letterSpacing: '0.08em' }}>
                  ✦ UNCHARTED MYSTERY PLANET
                </span>
                <button
                  onClick={() => setInspectedPlanetId(null)}
                  style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(148,163,184,0.35)', borderRadius: 4, color: '#cbd5e1', fontSize: 11.5, fontWeight: 700, padding: '2px 8px', cursor: 'pointer' }}
                >
                  ← Back to Sector
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="melvor-well" style={{ width: 76, height: 76, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderColor: up.color }}>
                  <img src={up.asset} alt={up.name} style={{ width: 66, height: 66, objectFit: 'contain' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="font-display" style={{ fontSize: 18, fontWeight: 800, color: '#ffffff', lineHeight: 1.15 }}>
                    {exploredPlanets.includes(up.id) ? up.name.replace('??? ', '') : up.name}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 3 }}>{up.subtitle}</div>
                </div>
              </div>

              <div className="text-justified" style={{ fontSize: 12.5, color: '#d5e2f2', lineHeight: 1.45, padding: '8px 10px', borderRadius: 6, background: 'rgba(6,12,24,0.75)' }}>
                {up.lore}
              </div>

              {!pUnlocked ? (
                <div style={{ padding: '10px 12px', borderRadius: 6, background: 'rgba(225,29,72,0.20)', border: '1px solid rgba(244,63,94,0.48)', color: '#fda4af', fontSize: 13, fontWeight: 700 }}>
                  <Lock size={14} style={{ verticalAlign: 'middle' }} /> Clear Sector {up.minSectorCleared} Boss to penetrate this world&apos;s anomaly barrier!
                </div>
              ) : (
                <button
                  className="baked-btn baked-btn-gold"
                  style={{ width: '100%' }}
                  disabled={!canEnter}
                  onClick={() => {
                    if (exploreUnchartedPlanet(up.id)) {
                      setWarpBanner(visit.isDiscovery ? 'PLANETARY EXPEDITION COMPLETE: NEW 3D BLUEPRINT DISCOVERED!' : 'RESURVEY COMPLETE: SUPPLIES RECOVERED');
                      window.setTimeout(() => setWarpBanner(null), 2800);
                    }
                  }}
                >
                  {canEnter ? (
                    <><Sparkles size={15} /> {visit.isDiscovery ? 'Enter Uncharted Planet (Discover Blueprint!)' : 'Resurvey Planet (Supplies)'}</>
                  ) : (
                    <>Orbital Scanner Recharging ({Math.floor(cdRem / 3600) > 0 ? `${Math.floor(cdRem / 3600)}h ` : ''}{Math.floor((cdRem % 3600) / 60)}m {cdRem % 60}s)</>
                  )}
                </button>
              )}

              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#f6c445', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span>+{visit.credits.toLocaleString()} CR</span>
                {up.bonusItems.map((bi) => (
                  <span key={bi.itemId} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: ITEMS[bi.itemId]?.color ?? '#e2e8f0' }}>
                    <ItemBakedIcon itemId={bi.itemId} size={15} /> +{bi.qty} {ITEMS[bi.itemId]?.name}
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#7dd3fc' }}>
                  EXCLUSIVE 3D SHIP PART BLUEPRINTS ({discoveredHere}/{up.rewardBlueprintIds.length} FOUND)
                </div>
                {up.rewardBlueprintIds.map((bid) => {
                  const bp = PART_BLUEPRINT_MAP[bid];
                  if (!bp) return null;
                  const known = discoveredBlueprints.includes(bid);
                  const rm = RARITY_META[bp.rarity];
                  return (
                    <div key={bid} className="melvor-well" style={{ padding: '6px 9px', display: 'flex', alignItems: 'center', gap: 8, borderColor: known ? rm.border : undefined }}>
                      <NavBakedIcon id={`slot_${bp.family}`} size={26} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: rm.color }}>
                          {known ? bp.name : `??? ${rm.label} ${bp.family.toUpperCase()} Blueprint`}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                          {known ? 'Unlocked in 3D Ship Builder Forge!' : 'Enter planet to discover this blueprint!'}
                        </div>
                      </div>
                      {known && <CheckCircle2 size={15} color="#34d399" />}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }
        return (
      <div data-tour="starmap-dossier" className="baked-panel-gold" style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div
            className="melvor-well"
            style={{
              width: 72,
              height: 72,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(5,10,20,0.92) 75%)',
            }}
          >
            <img src={inspectedBonus.asset} alt={inspectedSector.name} style={{ width: 62, height: 62, objectFit: 'contain' }} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 4 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: 4,
                  background: bossCleared ? 'rgba(16, 185, 129, 0.24)' : unlocked ? 'rgba(56, 189, 248, 0.20)' : 'rgba(100, 116, 139, 0.22)',
                  border: `1px solid ${bossCleared ? '#34d399' : unlocked ? '#38bdf8' : '#64748b'}`,
                  color: bossCleared ? '#6ee7b7' : unlocked ? '#7dd3fc' : '#cbd5e1',
                }}
              >
                S{String(inspectedSector.id).padStart(2, '0')} • {bossCleared ? 'CLEARED' : unlocked ? 'OPEN' : 'LOCKED'}
              </span>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#fda4af' }}>
                {inspectedSector.dangerLevel}
              </span>
            </div>
            <div className="font-display" style={{ fontSize: 19, fontWeight: 800, color: '#ffffff', lineHeight: 1.15 }}>
              {inspectedSector.name.replace(/^Sector\s+\d+:\s*/i, '')}
            </div>
            <div style={{ fontSize: 13, color: '#d5e2f2', marginTop: 3 }}>
              {inspectedSector.subtitle}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '8px 10px',
            borderRadius: 5,
            background: effectiveStationId === inspectedSector.id ? 'rgba(16, 185, 129, 0.16)' : 'rgba(14, 165, 233, 0.12)',
            border: `1px solid ${effectiveStationId === inspectedSector.id ? 'rgba(52, 211, 153, 0.50)' : 'rgba(56, 189, 248, 0.35)'}`,
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#e2e8f0', fontWeight: 700 }}>
            <Zap size={14} color="#34d399" /> {inspectedBonus.label}
          </span>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: effectiveStationId === inspectedSector.id ? '#6ee7b7' : unlocked ? '#7dd3fc' : '#f87171', whiteSpace: 'nowrap' }}>
            {effectiveStationId === inspectedSector.id ? 'ACTIVE' : unlocked ? 'WARP TO ACTIVATE' : 'LOCKED'}
          </span>
        </div>

        {anomalyOnInspected && (
          <div
            style={{
              padding: '9px 11px',
              borderRadius: 6,
              background: `linear-gradient(135deg, ${anomalyOnInspected.color}24, rgba(8, 14, 28, 0.90))`,
              border: `1.5px solid ${anomalyOnInspected.color}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <img src={anomalyOnInspected.asset} alt={anomalyOnInspected.title} style={{ width: 40, height: 40, objectFit: 'contain' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: anomalyOnInspected.color }}>
                  <span>RANDOM ANOMALY DETECTED</span>
                  <span>{Math.max(0, Math.ceil((anomalyOnInspected.expiresAt - Date.now()) / 1000))}s</span>
                </div>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#ffffff' }}>
                  {anomalyOnInspected.title}
                </div>
                <div style={{ fontSize: 12.5, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 7, marginTop: 2 }}>
                  <span style={{ color: '#f6c445', fontWeight: 700 }}>+{anomalyOnInspected.rewardCredits} CR</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: ITEMS[anomalyOnInspected.rewardItemId]?.color ?? '#7dd3fc', fontWeight: 700 }}>
                    <ItemBakedIcon itemId={anomalyOnInspected.rewardItemId} size={16} />+{anomalyOnInspected.rewardItemQty} {ITEMS[anomalyOnInspected.rewardItemId]?.name}
                  </span>
                </div>
              </div>
            </div>
            <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={() => triggerScanAnomaly(anomalyOnInspected.id)}>
              <Radar size={14} /> Warp & Scan Anomaly
            </button>
          </div>
        )}

        {inspectedSector.unlockHullBlueprint && (
          <div
            style={{
              padding: '7px 10px',
              borderRadius: 5,
              background: 'rgba(240, 190, 74, 0.14)',
              border: '1px solid rgba(240, 190, 74, 0.38)',
              fontSize: 13,
              color: '#fde047',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={14} /> Boss Clear Unlocks Flagship Hull Tier {inspectedSector.unlockHullBlueprint}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {unlocked ? (
            <>
              {selectedSectorId !== inspectedSector.id && (
                <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={() => triggerWarp(inspectedSector.id)}>
                  <Navigation size={14} /> Warp Flagship Here ({inspectedBonus.shortTag})
                </button>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button className="baked-btn baked-btn-danger" style={{ width: '100%' }} onClick={handleDeployCombat}>
                  <Crosshair size={13} /> Combat
                </button>
                <button
                  className="baked-btn baked-btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    triggerWarp(inspectedSector.id);
                    selectSkill('asteroid_mining');
                  }}
                >
                  <Pickaxe size={13} /> Extract
                </button>
              </div>
              {(() => {
                const shPlanet = STRONGHOLD_PLANETS.find((p) => p.sectorId === inspectedSector.id);
                if (!shPlanet) return null;
                const landed = Boolean(useGameStore.getState().stronghold.colonies[shPlanet.id]?.landed);
                return (
                  <button
                    className="baked-btn baked-btn-gold"
                    style={{ width: '100%', padding: '7px 10px', fontSize: 12.5 }}
                    onClick={() => {
                      useGameStore.getState().selectStrongholdPlanet(shPlanet.id);
                      setView('stronghold');
                    }}
                  >
                    <Sparkles size={13} /> {landed ? `Open Stronghold: ${shPlanet.name.split(' ')[0]}` : `Orbital Drop: ${shPlanet.name.split(' ')[0]}`}
                  </button>
                );
              })()}
            </>
          ) : (
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 5,
                background: 'rgba(225, 29, 72, 0.18)',
                border: '1px solid rgba(244, 63, 94, 0.45)',
                color: '#fda4af',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Lock size={15} /> Defeat Sector {inspectedSector.id - 1} Boss to unlock this Jump-Gate!
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 14 }}>
          {(() => {
            if (!unlocked) {
              return (
                <div className="melvor-well" style={{ padding: '10px 11px', display: 'flex', alignItems: 'center', gap: 9, borderColor: 'rgba(148,163,184,0.22)' }}>
                  <Lock size={16} color="#94a3b8" style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: 12.5, color: '#94a3b8', lineHeight: 1.4 }}>
                    <strong style={{ color: '#cbd5e1' }}>Hostile Roster Classified</strong> — Unlock Jump-Gate S{String(inspectedSector.id).padStart(2, '0')} to scan hostiles in this zone.
                  </div>
                </div>
              );
            }
            const unlockedEnemies = inspectedSector.enemies.filter((en) => isEnemyUnlocked(en.id));
            const nextLockedEnemy = inspectedSector.enemies.find((en) => !isEnemyUnlocked(en.id));
            return (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <ShieldAlert size={14} /> CHARTED HOSTILES
                  </div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8' }}>
                    {unlockedEnemies.length}/{inspectedSector.enemies.length} Revealed
                  </span>
                </div>

                {unlockedEnemies.map((en) => {
                  const kills = enemyKillCounts[en.id] ?? 0;
                  return (
                    <div
                      key={en.id}
                      onClick={() => startCombat(en.id)}
                      className="melvor-well"
                      style={{
                        padding: '6px 9px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        cursor: 'pointer',
                        borderColor: en.isBoss ? 'rgba(240, 190, 74, 0.50)' : undefined,
                      }}
                    >
                      <img src={en.asset} alt={en.name} style={{ width: 30, height: 30, objectFit: 'contain' }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 800, color: en.isBoss ? '#fde047' : '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {en.isBoss ? '★ ' : ''}{en.name}
                        </div>
                        <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                          Lv {en.level} • HP {en.maxHp.toLocaleString()}
                        </div>
                      </div>
                      {kills > 0 ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12.5, fontWeight: 700, color: '#6ee7b7' }}>
                          <CheckCircle2 size={13} /> {kills}
                        </span>
                      ) : (
                        <span style={{ fontSize: 12, fontWeight: 800, color: '#38bdf8' }}>READY</span>
                      )}
                    </div>
                  );
                })}

                {nextLockedEnemy && (
                  <div
                    className="melvor-well"
                    style={{
                      padding: '7px 9px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      opacity: 0.72,
                      borderStyle: 'dashed',
                      borderColor: nextLockedEnemy.isBoss ? 'rgba(246, 196, 69, 0.38)' : 'rgba(148, 163, 184, 0.28)',
                    }}
                  >
                    <div style={{ width: 30, height: 30, borderRadius: 6, background: 'rgba(15, 23, 42, 0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Lock size={14} color={nextLockedEnemy.isBoss ? '#f6c445' : '#94a3b8'} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: nextLockedEnemy.isBoss ? '#fde047' : '#cbd5e1' }}>
                        {nextLockedEnemy.isBoss ? '??? Sector Boss Signal' : '??? Uncharted Hostile'}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                        Defeat previous target to reveal
                      </div>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      </div>
        );
      })()}
    </div>
  );
};
