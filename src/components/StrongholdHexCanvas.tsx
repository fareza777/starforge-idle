import React, { useEffect, useRef } from 'react';
import {
  canScoutTile,
  computeStrongholdStats,
  STRONGHOLD_BUILDING_MAP,
  STRONGHOLD_PLANET_MAP,
} from '../data/phase5Stronghold';
import { useGameStore } from '../store/useGameStore';

interface StrongholdHexCanvasProps {
  planetId: string;
  selectedHexKey: string | null;
  onSelectHex: (key: string) => void;
}

const imgCache: Record<string, HTMLImageElement> = {};
function loadImg(src: string): HTMLImageElement | null {
  if (!src) return null;
  if (!imgCache[src]) {
    const im = new Image();
    im.onerror = () => {
      delete imgCache[src];
    };
    im.src = src;
    imgCache[src] = im;
  }
  const im = imgCache[src];
  return im.complete && im.naturalWidth > 0 ? im : null;
}

const ISO_Y_SQUASH = 0.565; // matches Blender ISO_CAM_ELEV_DEG = 56 deg!
const SQRT3 = Math.sqrt(3);

function axialToIso(q: number, r: number, hexRadius: number, cx: number, cy: number) {
  // Flat-top hex axial projection (matches Blender hex_prism rotation 30 deg!)
  const x = cx + hexRadius * 1.5 * q;
  const y = cy + hexRadius * SQRT3 * (r + q * 0.5) * ISO_Y_SQUASH;
  return { x, y };
}

function drawIsoHexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const vx = cx + Math.cos(a) * r;
    const vy = cy + Math.sin(a) * r * ISO_Y_SQUASH;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
}

interface TracerBolt {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  age: number;
  maxAge: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  color: string;
  size: number;
}

/**
 * 60FPS INTERACTIVE 3D ISOMETRIC HEX-GRID PLANETARY STRONGHOLD CANVAS
 * Renders Blender-baked 3D terrain hex plinths, resource outcrops, Ancient Vaults,
 * 8 multi-part Stronghold structures, animated Adjacency Synergy conduits,
 * live 6-Wheel Recon Rover scouting, Orbital Mass-Driver launches, and real-time Siege Defense!
 */
export const StrongholdHexCanvas: React.FC<StrongholdHexCanvasProps> = ({
  planetId,
  selectedHexKey,
  onSelectHex,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoverKeyRef = useRef<string | null>(null);
  const selectedRef = useRef<string | null>(selectedHexKey);
  selectedRef.current = selectedHexKey;
  const layoutRef = useRef<{ cx: number; cy: number; hexR: number }>({ cx: 300, cy: 240, hexR: 48 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let cssW = 1;
    let cssH = 1;
    let dpr = 1;

    const tracers: TracerBolt[] = [];
    const sparks: Spark[] = [];
    const dust = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0.008 + Math.random() * 0.015,
      size: 1.0 + Math.random() * 1.8,
      alpha: 0.16 + Math.random() * 0.25,
    }));
    let turretFireAccum = 0;
    let lastOrbitalStrikeAt = 0;
    let orbitalFlash = 0;

    const spawnSparks = (x: number, y: number, color: string, count = 8) => {
      const budget = Math.max(0, 75 - sparks.length);
      const n = Math.min(count, budget);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 68;
        sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, age: 0, maxAge: 0.35 + Math.random() * 0.3, color, size: 1.8 + Math.random() * 2.0 });
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, rect.width || canvas.clientWidth || 1);
      cssH = Math.max(1, rect.height || canvas.clientHeight || 1);
      const nw = Math.max(1, Math.round(cssW * dpr));
      const nh = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    };
    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const t = now * 0.001;

      const st = useGameStore.getState();
      const planet = STRONGHOLD_PLANET_MAP[planetId];
      const col = st.stronghold.colonies[planetId];
      if (!planet || !col) return;

      const w = cssW;
      const h = cssH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Fit 7-hex width (10.5 * hexR) & 7-hex isometric height cleanly with headroom for tall buildings
      const hexR = Math.max(24, Math.min(w / 11.4, (h - 42) / (7.6 * SQRT3 * ISO_Y_SQUASH), 62));
      const cx = w * 0.5;
      const cy = h * 0.54;
      layoutRef.current = { cx, cy, hexR };

      // 1. Atmospheric Planetary Backdrop Glow + Drifting Surface Dust
      const bgImg = loadImg(planet.skyBackdropAsset);
      if (bgImg) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        const scale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
        const bw = bgImg.naturalWidth * scale;
        const bh = bgImg.naturalHeight * scale;
        ctx.drawImage(bgImg, (w - bw) * 0.5, (h - bh) * 0.5, bw, bh);
        ctx.restore();
      }
      const vignette = ctx.createRadialGradient(cx, cy, hexR * 1.4, cx, cy, Math.max(w, h) * 0.72);
      vignette.addColorStop(0, `${planet.accent}18`);
      vignette.addColorStop(0.58, 'rgba(6, 12, 24, 0.35)');
      vignette.addColorStop(1, 'rgba(4, 8, 16, 0.82)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);

      for (const p of dust) {
        p.x = (p.x + p.vx * dt) % 1;
        ctx.fillStyle = `rgba(226, 238, 255, ${p.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      const stats = computeStrongholdStats(col, Date.now(), 1.0);
      const tiles = Object.values(col.tiles);

      // Depth sort back-to-front (top-of-screen -> bottom-of-screen) for authentic 3D architectural overlap!
      const sorted = tiles
        .map((tile) => {
          const pos = axialToIso(tile.q, tile.r, hexR, cx, cy);
          return { tile, x: pos.x, y: pos.y };
        })
        .sort((a, b) => a.y - b.y || a.x - b.x);

      const posMap: Record<string, { x: number; y: number }> = {};
      for (const item of sorted) posMap[item.tile.key] = { x: item.x, y: item.y };

      const tileImg = loadImg(planet.hexTileAsset);
      const fogImg = loadImg('assets/baked/stronghold/feat_fog_cloud.webp');
      const veinImg = loadImg('assets/baked/stronghold/feat_ore_vein.webp');
      const ventImg = loadImg('assets/baked/stronghold/feat_thermal_vent.webp');
      const vaultImg = loadImg('assets/baked/stronghold/feat_ancient_vault.webp');

      const tileSpriteW = hexR * 2.58; // calibrated to Blender ortho_scale=2.55 vs hex radius 0.985!
      const bldgSpriteW = hexR * 2.48;

      // 2. Render All 37 Isometric 3D Hex Terrain Plinths + Features (Pass 1)
      for (const { tile, x, y } of sorted) {
        const isSel = selectedRef.current === tile.key;
        const isHov = hoverKeyRef.current === tile.key;
        const liftY = isSel ? -4 : isHov ? -2 : 0;

        if (!tile.revealed) {
          const scoutable = canScoutTile(col, tile.key);
          if (fogImg) {
            ctx.save();
            ctx.globalAlpha = scoutable ? 0.96 : 0.72;
            ctx.drawImage(fogImg, x - tileSpriteW * 0.5, y - tileSpriteW * 0.5 + liftY, tileSpriteW, tileSpriteW);
            ctx.restore();
          } else {
            drawIsoHexPath(ctx, x, y + liftY, hexR * 0.95);
            ctx.fillStyle = 'rgba(10, 18, 34, 0.88)';
            ctx.fill();
          }
          if (scoutable && (isHov || isSel)) {
            drawIsoHexPath(ctx, x, y + liftY - hexR * 0.09, hexR * 0.92);
            ctx.strokeStyle = isSel ? '#34d399' : 'rgba(52, 211, 153, 0.72)';
            ctx.lineWidth = isSel ? 2.4 : 1.6;
            ctx.stroke();
          }
          continue;
        }

        // Draw Blender 3D Biome Hex Plinth
        if (tileImg) {
          ctx.drawImage(tileImg, x - tileSpriteW * 0.5, y - tileSpriteW * 0.5 + liftY, tileSpriteW, tileSpriteW);
        } else {
          drawIsoHexPath(ctx, x, y + liftY, hexR * 0.95);
          ctx.fillStyle = '#1e293b';
          ctx.fill();
        }

        // Subtle selection / hover hex rim
        if (isSel || isHov) {
          drawIsoHexPath(ctx, x, y + liftY - hexR * 0.08, hexR * 0.92);
          ctx.strokeStyle = isSel ? '#f6c445' : 'rgba(56, 189, 248, 0.78)';
          ctx.lineWidth = isSel ? 2.6 : 1.6;
          ctx.stroke();
        }

        // Draw Surface Feature if no building covers it (or keep subtle feature glow under building!)
        if (!tile.building) {
          const featIm =
            tile.feature === 'ore_vein'
              ? veinImg
              : tile.feature === 'thermal_vent'
              ? ventImg
              : tile.feature === 'ancient_vault'
              ? vaultImg
              : null;
          if (featIm) {
            ctx.save();
            if (tile.feature === 'ancient_vault' && tile.vaultClaimed) ctx.globalAlpha = 0.55;
            const fw = hexR * 2.25;
            ctx.drawImage(featIm, x - fw * 0.5, y - fw * 0.57 + liftY, fw, fw);
            ctx.restore();

            if (tile.feature === 'ancient_vault' && !tile.vaultClaimed) {
              // Pulsing gold excavation indicator above unclaimed Ancient Vault
              const pulse = 0.65 + 0.35 * Math.sin(t * 4.2);
              ctx.save();
              ctx.strokeStyle = `rgba(246, 196, 69, ${pulse.toFixed(2)})`;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(x, y - hexR * 0.34 + liftY, hexR * 0.28 + Math.sin(t * 3) * 2, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }

      // 3. Animated Adjacency Synergy Energy Conduits between connected buildings!
      for (const link of stats.adjacencyLinks) {
        const p0 = posMap[link.fromKey];
        const p1 = posMap[link.toKey];
        if (!p0 || !p1) continue;
        const yOff = -hexR * 0.14;
        ctx.save();
        ctx.strokeStyle = `${link.color}66`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -t * 18;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y + yOff);
        ctx.lineTo(p1.x, p1.y + yOff);
        ctx.stroke();
        ctx.setLineDash([]);
        // Traveling energy packet bead
        const u = (t * 0.65) % 1;
        const px = p0.x + (p1.x - p0.x) * u;
        const py = p0.y + yOff + (p1.y - p0.y) * u;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Render All 3D Architectural Stronghold Buildings (Pass 2, depth-sorted!)
      const turretPositions: Array<{ x: number; y: number }> = [];
      const badgeDrawQueue: Array<{ x: number; y: number; label: string; accent: string; highlight: boolean }> = [];
      for (const { tile, x, y } of sorted) {
        if (!tile.revealed || !tile.building) continue;
        const def = STRONGHOLD_BUILDING_MAP[tile.building.kind];
        const isSel = selectedRef.current === tile.key;
        const isHov = hoverKeyRef.current === tile.key;
        const liftY = isSel ? -4 : isHov ? -2 : 0;

        if (tile.building.kind === 'railgun_turret') {
          turretPositions.push({ x, y: y - hexR * 0.32 });
        }

        // Shield Pylon active dome aura during Siege or normal operation
        if (tile.building.kind === 'shield_pylon') {
          const siegeBoost = col.activeSiege ? 1.0 : 0.38;
          ctx.save();
          ctx.strokeStyle = `rgba(34, 211, 238, ${(0.32 * siegeBoost + 0.14 * Math.sin(t * 4)).toFixed(2)})`;
          ctx.lineWidth = col.activeSiege ? 2.2 : 1.3;
          ctx.beginPath();
          ctx.ellipse(x, y - hexR * 0.18 + liftY, hexR * 1.15, hexR * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const bImg = loadImg(def.asset);
        if (bImg) {
          const bw = tile.building.kind === 'orbital_elevator' ? bldgSpriteW * 1.08 : bldgSpriteW;
          ctx.drawImage(bImg, x - bw * 0.5, y - bw * 0.60 + liftY, bw, bw);
        }

        // Orbital Mass-Driver vertical launch light beam pulse!
        if (tile.building.kind === 'orbital_elevator') {
          const beamPulse = (t * 0.8) % 1;
          ctx.save();
          const grad = ctx.createLinearGradient(x, y - hexR * 0.85, x, y - hexR * 2.8);
          grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(x, y - hexR * 0.85 + liftY);
          ctx.lineTo(x, y - hexR * 2.8 + liftY);
          ctx.stroke();
          // Ascending cargo spark
          const podY = y - hexR * 0.85 - beamPulse * hexR * 1.9 + liftY;
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(x, podY, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Queue crisp Level + Synergy badge for Pass 3 so foreground structures NEVER clip badges!
        const bonus = stats.tileBonuses[tile.key];
        const showMult = (isSel || isHov) && bonus && bonus.mult > 1.05;
        const lvlLabel = showMult ? `L${tile.building.level} · ×${bonus.mult.toFixed(1)}` : `L${tile.building.level}`;
        badgeDrawQueue.push({
          x,
          y: y + hexR * 0.25 + liftY,
          label: lvlLabel,
          accent: showMult ? '#f6c445' : def.accent,
          highlight: Boolean(isSel || isHov),
        });
      }

      // Pass 3: Crisp non-occluded building level badges
      for (const b of badgeDrawQueue) {
        ctx.save();
        ctx.font = '800 9px "Rajdhani", sans-serif';
        const tw = ctx.measureText(b.label).width + 9;
        ctx.fillStyle = b.highlight ? 'rgba(11, 20, 38, 0.96)' : 'rgba(7, 13, 25, 0.82)';
        ctx.strokeStyle = `${b.accent}cc`;
        ctx.lineWidth = b.highlight ? 1.4 : 1;
        ctx.beginPath();
        ctx.roundRect(b.x - tw * 0.5, b.y, tw, 13, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.highlight ? '#fde68a' : '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.x, b.y + 7);
        ctx.restore();
      }

      // 5. Live 6-Wheel Surface Recon Rover (Drives + Emits Emerald Scanning Cone!)
      const roverImg = loadImg('assets/baked/stronghold/unit_rover.webp');
      const homePos = posMap[col.rover.hexKey] ?? posMap['0,0'];
      if (homePos) {
        let rx = homePos.x + hexR * 0.36;
        let ry = homePos.y + hexR * 0.08;
        const mission = col.rover.mission;
        if (mission && posMap[mission.targetKey]) {
          const tp = posMap[mission.targetKey];
          const prog = Math.min(1, mission.elapsed / Math.max(0.1, mission.duration));
          const driveFrac = Math.min(1, prog / 0.42);
          const ease = 1 - Math.pow(1 - driveFrac, 2);
          rx = homePos.x + (tp.x - homePos.x) * ease;
          ry = homePos.y + (tp.y - homePos.y) * ease - hexR * 0.14;

          // Emerald/Gold Scanning Laser Beam + Progress Ring when scanning!
          if (prog >= 0.35) {
            ctx.save();
            const scanCol = mission.mode === 'excavate' ? '#f6c445' : '#34d399';
            ctx.strokeStyle = scanCol;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(rx, ry - hexR * 0.14);
            ctx.lineTo(tp.x + Math.sin(t * 14) * hexR * 0.25, tp.y);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y - hexR * 0.24, 15, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = scanCol;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y - hexR * 0.24, 15, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        } else {
          ry += Math.sin(t * 2.5) * 1.5;
        }
        const rw = hexR * 1.22;
        if (roverImg) {
          ctx.drawImage(roverImg, rx - rw * 0.5, ry - rw * 0.58, rw, rw);
        }
      }

      // 6. Live Base Siege Defense Raiders + Railgun Turret Volleys + Orbital Bombardment!
      if (col.activeSiege) {
        const s = col.activeSiege;
        const raiderImg = loadImg('assets/baked/stronghold/unit_siege_raider.webp');
        const visibleCount = Math.min(5, s.raidersRemaining);
        const raiderCoords: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < visibleCount; i++) {
          const ang = (i * Math.PI * 2) / Math.max(1, visibleCount) + t * 0.18;
          const distR = hexR * (3.7 - Math.sin(t * 1.4 + i) * 0.22);
          const ex = cx + Math.cos(ang) * distR;
          const ey = cy + Math.sin(ang) * distR * ISO_Y_SQUASH;
          raiderCoords.push({ x: ex, y: ey });
          const ew = hexR * 1.28;
          if (raiderImg) {
            ctx.drawImage(raiderImg, ex - ew * 0.5, ey - ew * 0.56, ew, ew);
          }
          // Compact crimson HP bar over front raider
          if (i === 0) {
            const hpRatio = Math.max(0, s.raiderHp / Math.max(1, s.raiderMaxHp));
            ctx.fillStyle = 'rgba(10, 14, 24, 0.86)';
            ctx.fillRect(ex - 20, ey - hexR * 0.58, 40, 5);
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(ex - 19, ey - hexR * 0.58 + 1, 38 * hpRatio, 3);
          }
        }

        // Detect Orbital Strike activation for dramatic laser pillar!
        if (s.orbitalStrikeReadyAt > lastOrbitalStrikeAt && s.orbitalStrikeReadyAt > Date.now()) {
          lastOrbitalStrikeAt = s.orbitalStrikeReadyAt;
          orbitalFlash = 1.0;
          if (raiderCoords[0]) spawnSparks(raiderCoords[0].x, raiderCoords[0].y, '#f6c445', 22);
        }

        // Fire live glowing cyan railgun tracers from turrets (or HQ) to Raiders!
        turretFireAccum += dt;
        if (turretFireAccum >= 0.42 && raiderCoords.length > 0) {
          turretFireAccum = 0;
          const shooters = turretPositions.length > 0 ? turretPositions : [posMap['0,0']].filter(Boolean);
          for (let si = 0; si < Math.min(4, shooters.length); si++) {
            const src = shooters[si];
            const tgt = raiderCoords[si % raiderCoords.length];
            tracers.push({ x0: src.x, y0: src.y, x1: tgt.x, y1: tgt.y, age: 0, maxAge: 0.20, color: '#38bdf8' });
            spawnSparks(tgt.x, tgt.y, '#38bdf8', 4);
          }
          // Raider return crimson bolt hitting HQ shield dome
          const hqPos = posMap['0,0'];
          if (hqPos) {
            const rSrc = raiderCoords[Math.floor(Math.random() * raiderCoords.length)];
            tracers.push({ x0: rSrc.x, y0: rSrc.y, x1: hqPos.x, y1: hqPos.y - hexR * 0.25, age: 0, maxAge: 0.26, color: '#f43f5e' });
          }
        }

        // Central Stronghold Hexagonal Shield Dome during Siege
        const shdRatio = s.strongholdShield / Math.max(1, s.strongholdMaxShield);
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.25 + shdRatio * 0.45).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy - hexR * 0.12, hexR * 2.65, hexR * 1.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Orbital Bombardment Sky Pillar FX
      if (orbitalFlash > 0.02) {
        orbitalFlash = Math.max(0, orbitalFlash - dt * 1.8);
        ctx.save();
        ctx.globalAlpha = orbitalFlash;
        const bx = cx + hexR * 2.2;
        ctx.strokeStyle = '#f6c445';
        ctx.lineWidth = 18 * orbitalFlash;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, cy);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6 * orbitalFlash;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, cy);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Render Tracers & Sparks
      for (let i = tracers.length - 1; i >= 0; i--) {
        const tr = tracers[i];
        tr.age += dt;
        if (tr.age >= tr.maxAge) {
          tracers.splice(i, 1);
          continue;
        }
        const a = 1 - tr.age / tr.maxAge;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(tr.x0, tr.y0);
        ctx.lineTo(tr.x1, tr.y1);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tr.x0, tr.y0);
        ctx.lineTo(tr.x1, tr.y1);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.age += dt;
        if (sp.age >= sp.maxAge) {
          sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.92;
        sp.vy *= 0.92;
        const a = 1 - sp.age / sp.maxAge;
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, [planetId]);

  const pickHexAt = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const { cx, cy, hexR } = layoutRef.current;
    const col = useGameStore.getState().stronghold.colonies[planetId];
    if (!col) return null;

    let bestKey: string | null = null;
    let bestDist = hexR * 0.96;
    for (const tile of Object.values(col.tiles)) {
      const p = axialToIso(tile.q, tile.r, hexR, cx, cy);
      // Account for isometric Y squash so clicking anywhere on the hex face hits accurately!
      const dx = mx - p.x;
      const dy = (my - p.y) / ISO_Y_SQUASH;
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        bestKey = tile.key;
      }
    }
    return bestKey;
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={(e) => {
        const k = pickHexAt(e.clientX, e.clientY);
        hoverKeyRef.current = k;
        if (canvasRef.current) canvasRef.current.style.cursor = k ? 'pointer' : 'default';
      }}
      onMouseLeave={() => {
        hoverKeyRef.current = null;
      }}
      onClick={(e) => {
        const k = pickHexAt(e.clientX, e.clientY);
        if (k) onSelectHex(k);
      }}
      style={{ width: '100%', height: '100%', display: 'block', borderRadius: 10 }}
    />
  );
};
