import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { HULL_TIERS, SHIP_MODULES } from '../data/shipEvolution';
import { SHIP_PAINT_SCHEMES } from '../data/shipParts';
import { ENEMY_MAP, SECTORS } from '../data/combat';

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  kind: 'kinetic' | 'energy' | 'missile' | 'enemy';
  color: string;
  age: number;
  maxAge: number;
  trail: { x: number; y: number }[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingNum {
  x: number;
  y: number;
  vy: number;
  age: number;
  maxAge: number;
  text: string;
  color: string;
  big: boolean;
}

interface FloatingDrop {
  iconSrc: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  label: string;
  color: string;
}

const cache: Record<string, HTMLImageElement> = {};
function getIm(src: string): HTMLImageElement | null {
  if (!src) return null;
  if (!cache[src]) {
    const img = new Image();
    img.src = src;
    cache[src] = img;
  }
  const img = cache[src];
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * DEDICATED UNOBSTRUCTED KINETIC SPACE BATTLE ARENA (60fps).
 * Both Flagship and Enemy/Boss actively bank, strafe, recoil, fire kinetic/energy/homing-missile/drone
 * volleys, deflect hits with hexagonal shield flashes, trigger screen shake & explosions,
 * and burst out 3D-icon floating drop-loot chips on every kill!
 */
/**
 * Draws a sleek AAA volumetric Hexagonal Holographic Deflector Shield Dome
 * with Fresnel rim glow, clipped drifting hex honeycomb lattice, subtle energy flow arcs,
 * and a localized directional impact ripple when absorbing hostile weapon hits!
 */
function drawHexEnergyShield(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rgb: string,
  shieldRatio: number,
  impactFlash: number,
  t: number,
  impactDirY: number // -1 = top/nose (hero), +1 = bottom/front (enemy)
) {
  if (shieldRatio <= 0.005 && impactFlash <= 0.02) return;

  const baseAlpha = Math.min(0.62, 0.14 + shieldRatio * 0.24) + impactFlash * 0.42;

  ctx.save();

  // 1. Volumetric Fresnel Plasma Dome (transparent core -> glowing refractive rim)
  ctx.save();
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.36, 0, 0, rx);
  grad.addColorStop(0, `rgba(${rgb}, 0)`);
  grad.addColorStop(0.68, `rgba(${rgb}, ${(baseAlpha * 0.14).toFixed(3)})`);
  grad.addColorStop(0.89, `rgba(${rgb}, ${(baseAlpha * 0.46).toFixed(3)})`);
  grad.addColorStop(0.97, `rgba(224, 248, 255, ${(baseAlpha * 0.82).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Clipped Hexagonal Honeycomb Energy Lattice drifting across shield surface
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.clip();

  const hexR = Math.max(12, rx * 0.19);
  const dx = hexR * 1.5;
  const dy = hexR * Math.sqrt(3);
  const driftY = ((t * 14 * -impactDirY) % dy);
  const hexAlpha = (0.09 + shieldRatio * 0.14 + impactFlash * 0.38);

  ctx.strokeStyle = `rgba(${rgb}, ${Math.min(0.85, hexAlpha).toFixed(3)})`;
  ctx.lineWidth = 1.1;

  for (let col = -4; col <= 4; col++) {
    const cx = col * dx;
    const yOff = (col & 1) ? dy * 0.5 : 0;
    for (let row = -4; row <= 4; row++) {
      const cy = row * dy + yOff + driftY;
      const distNorm = Math.hypot(cx / rx, cy / ry);
      if (distNorm > 1.15) continue;
      // Emphasize outer rim curvature + impact hemisphere!
      const isImpactZone = cy * impactDirY > 0;
      if (!isImpactZone && distNorm < 0.45 && impactFlash < 0.2) continue;

      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const hx = cx + Math.cos(a) * (hexR - 1.2);
        const hy = cy + Math.sin(a) * (hexR - 1.2);
        if (k === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();

      // Highlight individual hex cells pulsing near impact point!
      if (impactFlash > 0.08 && isImpactZone && distNorm > 0.45) {
        const cellPulse = Math.max(0, Math.sin(t * 18 + col * 1.7 + row * 2.3));
        if (cellPulse > 0.35) {
          ctx.fillStyle = `rgba(210, 246, 255, ${(impactFlash * 0.28 * cellPulse).toFixed(3)})`;
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();

  // 3. Sleek Luminous Dual Energy Flow Arcs gliding around dome rim
  ctx.save();
  ctx.scale(1, ry / rx);
  ctx.shadowColor = `rgba(${rgb}, 0.85)`;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = `rgba(215, 248, 255, ${(0.28 + shieldRatio * 0.36 + impactFlash * 0.32).toFixed(3)})`;
  ctx.lineWidth = 1.8 + impactFlash * 1.4;
  for (let i = 0; i < 2; i++) {
    const start = t * 1.15 + i * Math.PI;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 0.96, start, start + Math.PI * 0.52);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Localized Directional Impact Ripple Wave (flares where enemy beam hits the shield!)
  if (impactFlash > 0.04) {
    const iy = impactDirY * ry * 0.84;
    const rippleR = (1 - impactFlash) * rx * 0.72 + 12;
    ctx.save();
    const impGrad = ctx.createRadialGradient(0, iy, 2, 0, iy, rx * 0.65);
    impGrad.addColorStop(0, `rgba(255, 255, 255, ${(impactFlash * 0.82).toFixed(3)})`);
    impGrad.addColorStop(0.45, `rgba(${rgb}, ${(impactFlash * 0.48).toFixed(3)})`);
    impGrad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = impGrad;
    ctx.beginPath();
    ctx.ellipse(0, iy, rx * 0.62, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(240, 252, 255, ${(impactFlash * 0.90).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, iy, rippleR, rippleR * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export const CombatArenaCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const stars = Array.from({ length: 90 }, () => ({
      x: Math.random(),
      y: Math.random(),
      spd: 0.06 + Math.random() * 0.16,
      size: 1 + Math.random() * 2,
    }));

    const projs: Projectile[] = [];
    const parts: Particle[] = [];
    const nums: FloatingNum[] = [];
    const drops: FloatingDrop[] = [];
    const seenVfx = new Set<string>();
    const seenDrops = new Set<string>();

    let screenShake = 0;
    let shipRecoil = 0;
    let enemyHitFlash = 0;
    let shieldDomeFlash = 0;

    const spawnBurst = (x: number, y: number, color: string, n = 18, spd = 175) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = spd * (0.3 + Math.random() * 0.85);
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, maxLife: 0.45 + Math.random() * 0.4, size: 2.2 + Math.random() * 3.2, color });
      }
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

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;

      const st = useGameStore.getState();
      const enemy = st.activeCombat ? ENEMY_MAP[st.activeCombat.enemyId] : null;
      const sector = SECTORS.find((s) => s.id === (enemy?.sectorId ?? st.selectedSectorId)) ?? SECTORS[0];

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      ctx.save();
      if (screenShake > 0.4) {
        ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
      }

      // 1. Transparent Arena Backdrop so the breathtaking painted Sector nebula shines through!
      ctx.clearRect(0, 0, w, h);
      const arenaTint = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      arenaTint.addColorStop(0, 'rgba(10, 16, 28, 0.12)');
      arenaTint.addColorStop(1, 'rgba(6, 10, 18, 0.55)');
      ctx.fillStyle = arenaTint;
      ctx.fillRect(0, 0, w, h);

      // Speeding vertical star streaks (high-speed space pursuit feel!)
      for (const s of stars) {
        s.y += dt * s.spd * (enemy ? 2.2 : 0.6);
        if (s.y > 1) { s.y = 0; s.x = Math.random(); }
        ctx.fillStyle = 'rgba(235, 245, 255, 0.72)';
        ctx.fillRect(s.x * w, s.y * h, s.size * 0.9, enemy ? s.size * 4.5 : s.size * 1.4);
      }

      // 2. Dynamic Strafing Positions!
      const shipX = w * 0.5 + Math.sin(t * 1.65) * (w * 0.14);
      const shipY = h * 0.75 + Math.cos(t * 2.4) * 8 + shipRecoil;
      const shipBank = Math.cos(t * 1.65) * 0.14;

      const enemyX = w * 0.5 + Math.sin(t * 1.25 + 1.1) * (w * 0.16);
      const enemyY = h * 0.25 + Math.sin(t * 2.1) * 9;
      const enemyBank = -Math.cos(t * 1.25 + 1.1) * 0.10;

      // Consume Combat VFX & Loot Drops
      for (const ev of st.vfxQueue) {
        if (seenVfx.has(ev.id)) continue;
        seenVfx.add(ev.id);
        if (ev.kind === 'player_hit' || ev.kind === 'player_crit') {
          shipRecoil = 11;
          enemyHitFlash = 1.0;
          if (ev.kind === 'player_crit') screenShake = 9;
          const style = st.combatStyle;
          if (style === 'ordnance') {
            for (const side of [-1, 1]) {
              projs.push({
                x: shipX + side * 34, y: shipY - 20,
                vx: side * 140, vy: -180, tx: enemyX, ty: enemyY,
                kind: 'missile', color: '#f6c445', age: 0, maxAge: 0.36, trail: [],
              });
            }
          } else {
            for (const side of [-22, 22]) {
              projs.push({
                x: shipX + side, y: shipY - 36,
                vx: (enemyX - (shipX + side)) / 0.18, vy: (enemyY - (shipY - 36)) / 0.18,
                tx: enemyX, ty: enemyY,
                kind: style === 'energy' ? 'energy' : 'kinetic',
                color: ev.kind === 'player_crit' ? '#f6c445' : '#38bdf8',
                age: 0, maxAge: 0.20, trail: [],
              });
            }
          }
          spawnBurst(enemyX, enemyY, ev.color, ev.kind === 'player_crit' ? 24 : 14, 180);
          nums.push({ x: enemyX + (Math.random() - 0.5) * 44, y: enemyY - 14, vy: -72, age: 0, maxAge: 1.0, text: ev.value ?? '', color: ev.color, big: ev.kind === 'player_crit' });
        } else if (ev.kind === 'enemy_hit' || ev.kind === 'shield_absorb') {
          if (ev.kind === 'shield_absorb') shieldDomeFlash = 1.0;
          else screenShake = 5;
          projs.push({
            x: enemyX, y: enemyY + 32,
            vx: (shipX - enemyX) / 0.20, vy: (shipY - (enemyY + 32)) / 0.20,
            tx: shipX, ty: shipY, kind: 'enemy', color: '#f45b69', age: 0, maxAge: 0.22, trail: [],
          });
          spawnBurst(shipX, shipY - 10, ev.color, 12, 130);
          nums.push({ x: shipX + (Math.random() - 0.5) * 38, y: shipY - 34, vy: -58, age: 0, maxAge: 0.95, text: ev.value ?? '', color: ev.color, big: false });
        } else if (ev.kind === 'enemy_kill') {
          screenShake = 14;
          spawnBurst(enemyX, enemyY, '#f6c445', 42, 260);
          spawnBurst(enemyX, enemyY, '#f45b69', 26, 200);
          // Do NOT draw giant blocking text over ships — CombatView shows a sleek top-edge status pill!
        } else if (ev.kind === 'boss_phase') {
          screenShake = 10;
          spawnBurst(enemyX, enemyY, '#f6c445', 28, 210);
          nums.push({ x: enemyX, y: Math.max(36, enemyY - 56), vy: -32, age: 0, maxAge: 1.25, text: ev.value ?? '', color: ev.color, big: true });
        } else if (ev.kind === 'repair') {
          spawnBurst(shipX, shipY, '#34d399', 18, 120);
          nums.push({ x: shipX, y: shipY - 40, vy: -50, age: 0, maxAge: 1.0, text: ev.value ?? '', color: '#34d399', big: false });
        }
      }

      for (const d of st.stageLootDrops) {
        if (seenDrops.has(d.id) || d.source !== 'combat') continue;
        seenDrops.add(d.id);
        let spawnY = enemyY - 24;
        for (const ex of drops) {
          if (Math.abs(ex.y - spawnY) < 32) spawnY = Math.min(spawnY, ex.y - 34);
        }
        drops.push({
          iconSrc: d.itemId ? `assets/baked/icons/items/${d.itemId}.png` : 'assets/baked/icons/nav/credits.png',
          x: Math.max(84, Math.min(w - 84, enemyX)),
          y: Math.max(22, spawnY),
          vx: 0,
          vy: -42,
          age: 0,
          maxAge: 1.65,
          label: `+${d.qty} ${d.label}`,
          color: d.color,
        });
      }
      if (seenVfx.size > 140) seenVfx.clear();
      if (seenDrops.size > 140) seenDrops.clear();

      screenShake *= Math.pow(0.001, dt);
      shipRecoil *= Math.pow(0.002, dt);
      enemyHitFlash = Math.max(0, enemyHitFlash - dt * 4.5);
      shieldDomeFlash = Math.max(0, shieldDomeFlash - dt * 3.0);

      // 3. Draw Orbiting Escort Drones when Drone Style or Drone Module active!
      if (enemy && (st.combatStyle === 'drone' || st.ship.modules.drone > 0)) {
        const count = Math.max(2, Math.min(5, 2 + Math.floor(st.ship.modules.drone / 5)));
        for (let i = 0; i < count; i++) {
          const ang = t * 2.8 + (i * Math.PI * 2) / count;
          const dx = enemyX + Math.cos(ang) * 76;
          const dy = enemyY + Math.sin(ang) * 38;
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          if (Math.sin(t * 14 + i * 2) > 0.72) {
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(dx, dy);
            ctx.lineTo(enemyX, enemyY);
            ctx.stroke();
          }
        }
      }

      // 4. Draw Enemy / Multi-Phase Sector Boss (hidden during respawn delay; warps in during final 0.45s!)
      const respawnTimer = st.activeCombat?.respawnTimer ?? 0;
      if (enemy && respawnTimer <= 0.45) {
        const eImg = getIm(enemy.asset);
        const eSize = enemy.isBoss ? 185 : 132;
        const warpT = respawnTimer > 0 ? 1 - respawnTimer / 0.45 : 1; // 0 -> 1 warp-in ease
        const easedWarp = 1 - Math.pow(1 - warpT, 3);
        const drawY = enemyY - (1 - easedWarp) * 95;
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, easedWarp);
        ctx.translate(enemyX, drawY);
        ctx.scale(0.6 + 0.4 * easedWarp, 1.35 - 0.35 * easedWarp);
        ctx.rotate(enemyBank);
        if (respawnTimer > 0) {
          // Sleek warp-in cyan/crimson jump flash ring
          ctx.strokeStyle = enemy.isBoss ? 'rgba(246,196,69,0.75)' : 'rgba(56,189,248,0.75)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, eSize * (0.7 - 0.25 * easedWarp), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (eImg) {
          ctx.shadowColor = enemy.isBoss ? 'rgba(246,196,69,0.55)' : 'rgba(244,91,105,0.45)';
          ctx.shadowBlur = 22;
          ctx.drawImage(eImg, -eSize / 2, -eSize / 2, eSize, eSize);
        }
        // Sleek Volumetric Hexagonal Energy Shield on Bosses / Shielded Hostiles (replaces old dashed circle!)
        if (st.activeCombat && respawnTimer <= 0 && st.activeCombat.enemyMaxShield > 0) {
          const eShdRatio = st.activeCombat.enemyShield / Math.max(1, st.activeCombat.enemyMaxShield);
          if (eShdRatio > 0.005) {
            drawHexEnergyShield(
              ctx,
              eSize * 0.56,
              eSize * 0.50,
              enemy.isBoss ? '246, 196, 69' : '192, 132, 252',
              eShdRatio,
              enemyHitFlash * 0.85,
              t,
              1
            );
          }
        }
        if (enemyHitFlash > 0.05) {
          ctx.globalAlpha = enemyHitFlash * 0.55;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, eSize * 0.34, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (st.screenShakeUntil > Date.now()) {
        screenShake = Math.max(screenShake, 10);
      }

      // 4.5 Boss Phase II / III Warning Telegraph Beam (builds tension right before heavy boss strike!)
      if (enemy && enemy.isBoss && st.activeCombat && respawnTimer <= 0 && st.activeCombat.enemyPhaseIndex >= 1) {
        const chargeFrac = st.activeCombat.enemyAttackElapsed / Math.max(0.1, st.activeCombat.enemyAttackInterval);
        if (chargeFrac > 0.68) {
          const warnAlpha = Math.min(0.85, (chargeFrac - 0.68) / 0.32) * (0.6 + 0.4 * Math.sin(t * 28));
          ctx.save();
          ctx.strokeStyle = st.activeCombat.enemyPhaseIndex >= 2 ? `rgba(244, 63, 94, ${warnAlpha.toFixed(2)})` : `rgba(246, 196, 69, ${warnAlpha.toFixed(2)})`;
          ctx.lineWidth = st.activeCombat.enemyPhaseIndex >= 2 ? 5 : 3;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.moveTo(enemyX, enemyY + 38);
          ctx.lineTo(shipX, shipY - 20);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // 5. Draw Player Flagship (EXACT Built Silhouette + Live Paint Coating + ALL 14 Equipped 3D Parts!)
      const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, st.ship.hullTier - 1)];
      const hullImg = getIm(hullDef.asset);
      const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === st.ship.paint);
      const visualTiers = st.getEffectiveModuleVisualTiers();
      const sSize = 158;
      ctx.save();
      ctx.translate(shipX, shipY);
      ctx.rotate(shipBank);

      // Bright Plasma Afterburner Plume
      const fl = 36 + Math.sin(t * 38) * 10 + st.ship.hullTier * 2.5;
      const fg = ctx.createLinearGradient(0, sSize * 0.22, 0, sSize * 0.22 + fl);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.4, paintDef?.accentSwatch ?? '#38bdf8');
      fg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, sSize * 0.28 + fl * 0.35, 11 + st.ship.hullTier * 1.8, fl * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      if (hullImg) {
        ctx.save();
        if (paintDef && paintDef.canvasFilter !== 'none') ctx.filter = paintDef.canvasFilter;
        ctx.shadowColor = `${paintDef?.accentSwatch ?? '#38bdf8'}88`;
        ctx.shadowBlur = 20;
        ctx.drawImage(hullImg, -sSize / 2, -sSize / 2, sSize, sSize);
        ctx.restore();
      }
      const modFit = Math.min(1, (0.66 + (st.ship.hullTier - 1) * 0.038) * 1.06);
      ctx.save();
      ctx.scale(modFit, modFit);
      for (const m of SHIP_MODULES) {
        const vt = visualTiers[m.family] ?? 0;
        if (vt > 0) {
          const mImg = getIm(`assets/baked/ship/mod_${m.family}_${vt}.png`);
          if (mImg) ctx.drawImage(mImg, -sSize / 2, -sSize / 2, sSize, sSize);
        }
      }
      ctx.restore();

      // Sleek Volumetric Hexagonal Deflector Shield Dome around Player Flagship!
      const playerStats = st.getShipComputedStats();
      const playerShdRatio = st.ship.currentShield / Math.max(1, playerStats.maxShield);
      if (playerShdRatio > 0.01 || shieldDomeFlash > 0.02) {
        drawHexEnergyShield(
          ctx,
          sSize * 0.56,
          sSize * 0.52,
          '56, 189, 248',
          playerShdRatio,
          shieldDomeFlash,
          t,
          -1
        );
      }
      ctx.restore();

      // 6. Projectiles, Missiles, Particles, Damage Numbers & 3D Loot Drops
      for (let i = projs.length - 1; i >= 0; i--) {
        const p = projs[i];
        p.age += dt;
        if (p.age >= p.maxAge) { projs.splice(i, 1); continue; }
        if (p.kind === 'missile') {
          p.vx += (p.tx - p.x) * 16 * dt;
          p.vy += (p.ty - p.y) * 16 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 8) p.trail.shift();
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          p.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'energy') {
          const a = 1 - p.age / p.maxAge;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.tx, p.ty);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.tx, p.ty);
          ctx.stroke();
          ctx.restore();
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
          ctx.stroke();
        }
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const pt = parts[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) { parts.splice(i, 1); continue; }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        const a = 1 - pt.life / pt.maxLife;
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.age += dt;
        if (d.age >= d.maxAge) { drops.splice(i, 1); continue; }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= Math.pow(0.25, dt);
        d.vy = d.vy * Math.pow(0.32, dt) - 14 * dt;
        const p = d.age / d.maxAge;
        const alpha = p < 0.14 ? p / 0.14 : p > 0.72 ? (1 - p) / 0.28 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.font = '700 13px Inter, sans-serif';
        const tw = ctx.measureText(d.label).width;
        const pw = tw + 38;
        ctx.fillStyle = 'rgba(11, 18, 32, 0.92)';
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(d.x - pw / 2, d.y - 14, pw, 28, 7);
        ctx.fill();
        ctx.stroke();
        const ic = getIm(d.iconSrc);
        if (ic) ctx.drawImage(ic, d.x - pw / 2 + 5, d.y - 10, 20, 20);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.label, d.x - pw / 2 + 29, d.y + 0.5);
        ctx.restore();
      }

      for (let i = nums.length - 1; i >= 0; i--) {
        const n = nums[i];
        n.age += dt;
        if (n.age >= n.maxAge) { nums.splice(i, 1); continue; }
        n.y += n.vy * dt;
        n.vy *= 0.94;
        ctx.save();
        ctx.globalAlpha = 1 - n.age / n.maxAge;
        ctx.font = n.big ? '700 24px Rajdhani, sans-serif' : '700 18px Rajdhani, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(n.text, n.x + 2, n.y + 2);
        ctx.fillStyle = n.color;
        ctx.fillText(n.text, n.x, n.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', borderRadius: 8 }} />;
};
