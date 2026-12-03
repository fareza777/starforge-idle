import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { HULL_SPRITE_METRICS, HULL_TIERS, moduleSpriteScale, SHIP_MODULES } from '../data/shipEvolution';
import { getCrispShipComposite, getCrispSprite } from './spriteCache';
import { SHIP_PAINT_SCHEMES } from '../data/shipParts';
import { SECTORS } from '../data/combat';
import { resolveCombatEnemy } from '../store/sim/combatStep';
import { SKILL_MAP } from '../data/skills';
import { BOSS_SUBSYSTEMS, computeArmadaBonuses } from '../data/phase4Systems';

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
    img.onerror = () => {
      delete cache[src];
    };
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

  // Whisper-subtle contour shimmer at rest so the detailed 3D ship shines clearly,
  // flaring dramatically into a full glowing hexagonal energy barrier when absorbing impacts!
  const idleAlpha = Math.min(0.22, 0.05 + shieldRatio * 0.12);
  const activeAlpha = idleAlpha + impactFlash * 0.62;

  ctx.save();

  // 1. Directional Front-Arc Energy Barrier (curved bow deflector wave — NOT a heavy full circle!)
  const startAng = impactDirY < 0 ? Math.PI * 1.12 : Math.PI * 0.12;
  const endAng = impactDirY < 0 ? Math.PI * 1.88 : Math.PI * 0.88;
  ctx.save();
  ctx.scale(1, ry / rx);
  ctx.shadowColor = `rgba(${rgb}, 0.85)`;
  ctx.shadowBlur = 10 + impactFlash * 14;
  ctx.strokeStyle = `rgba(${rgb}, ${(0.24 + shieldRatio * 0.24 + impactFlash * 0.48).toFixed(3)})`;
  ctx.lineWidth = 2.0 + impactFlash * 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.96, startAng, endAng);
  ctx.stroke();

  // Secondary crisp inner highlight shimmer arc
  ctx.strokeStyle = `rgba(225, 250, 255, ${(0.14 + impactFlash * 0.65).toFixed(3)})`;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.90, startAng + 0.18, endAng - 0.18);
  ctx.stroke();
  ctx.restore();

  // 2. Hexagonal Honeycomb Barrier (faintly visible along bow at rest, blazing bright on impact!)
  if (impactFlash > 0.03 || shieldRatio > 0.25) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.95, ry * 0.95, 0, 0, Math.PI * 2);
    ctx.clip();

    const hexR = Math.max(11, rx * 0.17);
    const dx = hexR * 1.5;
    const dy = hexR * Math.sqrt(3);
    const driftY = ((t * 12 * -impactDirY) % dy);
    const hexAlpha = (0.04 + shieldRatio * 0.06) + impactFlash * 0.56;

    ctx.strokeStyle = `rgba(${rgb}, ${Math.min(0.90, hexAlpha).toFixed(3)})`;
    ctx.lineWidth = 1.0 + impactFlash * 0.6;

    for (let col = -4; col <= 4; col++) {
      const cx = col * dx;
      const yOff = (col & 1) ? dy * 0.5 : 0;
      for (let row = -4; row <= 4; row++) {
        const cy = row * dy + yOff + driftY;
        const distNorm = Math.hypot(cx / rx, cy / ry);
        const isFrontHemisphere = cy * impactDirY > -ry * 0.15;
        if (distNorm > 1.08 || !isFrontHemisphere) continue;
        if (impactFlash < 0.08 && distNorm < 0.62) continue;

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

        if (impactFlash > 0.06 && distNorm > 0.48) {
          const cellPulse = Math.max(0, Math.sin(t * 20 + col * 1.9 + row * 2.1));
          if (cellPulse > 0.25) {
            ctx.fillStyle = `rgba(215, 248, 255, ${(activeAlpha * 0.42 * cellPulse).toFixed(3)})`;
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }

  // 3. Localized Directional Impact Ripple Wave (flares where enemy beam hits the shield!)
  if (impactFlash > 0.04) {
    const iy = impactDirY * ry * 0.86;
    const rippleR = (1 - impactFlash) * rx * 0.78 + 14;
    ctx.save();
    const impGrad = ctx.createRadialGradient(0, iy, 2, 0, iy, rx * 0.68);
    impGrad.addColorStop(0, `rgba(255, 255, 255, ${(impactFlash * 0.88).toFixed(3)})`);
    impGrad.addColorStop(0.45, `rgba(${rgb}, ${(impactFlash * 0.52).toFixed(3)})`);
    impGrad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = impGrad;
    ctx.beginPath();
    ctx.ellipse(0, iy, rx * 0.64, ry * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(240, 252, 255, ${(impactFlash * 0.92).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, iy, rippleR, rippleR * 0.34, 0, 0, Math.PI * 2);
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
    let hitStop = 0; // seconds of near-frozen time after crits/kills (impact weight)
    let camPunch = 0; // extra camera zoom that decays after big hits
    let visualTime = 0;
    let shipRecoil = 0;
    let enemyHitFlash = 0;
    let shieldDomeFlash = 0;
    let playerMuzzleFlash = 0;
    let enemyMuzzleFlash = 0;
    let bossCallout: { text: string; color: string; age: number; maxAge: number } | null = null;

    const spawnBurst = (x: number, y: number, color: string, n = 18, spd = 175) => {
      const budget = Math.max(0, 90 - parts.length);
      const count = Math.min(n, budget);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = spd * (0.3 + Math.random() * 0.85);
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, maxLife: 0.45 + Math.random() * 0.4, size: 2.2 + Math.random() * 3.2, color });
      }
    };

    let cssW = 1;
    let cssH = 1;
    let curDpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      curDpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, rect.width || canvas.clientWidth || 1);
      cssH = Math.max(1, rect.height || canvas.clientHeight || 1);
      const nextW = Math.max(1, Math.round(cssW * curDpr));
      const nextH = Math.max(1, Math.round(cssH * curDpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    };
    resize();
    window.addEventListener('resize', resize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (
        (canvas.clientWidth > 0 && Math.abs(canvas.clientWidth - cssW) > 1) ||
        (canvas.clientHeight > 0 && Math.abs(canvas.clientHeight - cssH) > 1)
      ) {
        resize();
      }
      ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);

      const realDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Hit-stop: visuals crawl at 6% speed for a few frames so impacts land with weight
      const dt = hitStop > 0 ? realDt * 0.06 : realDt;
      hitStop = Math.max(0, hitStop - realDt);
      visualTime += dt;
      const t = visualTime;

      const st = useGameStore.getState();
      const enemy = st.activeCombat ? resolveCombatEnemy(st.activeCombat.enemyId) : null;
      const sector = SECTORS.find((s) => s.id === (enemy?.sectorId ?? st.selectedSectorId)) ?? SECTORS[SECTORS.length - 1];

      const w = cssW;
      const h = cssH;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (screenShake > 0.4) {
        ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
      }
      if (camPunch > 0.002) {
        ctx.translate(w / 2, h / 2);
        ctx.scale(1 + camPunch, 1 + camPunch);
        ctx.translate(-w / 2, -h / 2);
      }
      camPunch *= Math.pow(0.004, realDt);
      // Sprites carry generous transparent padding, so size them from the arena, not fixed pixels
      const unit = Math.min(w, h * 1.25);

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
      const shipY = h * (enemy ? 0.74 : 0.60) + Math.cos(t * 2.4) * 8 + shipRecoil;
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
          playerMuzzleFlash = 1.0;
          if (ev.kind === 'player_crit') {
            screenShake = 9;
            hitStop = 0.07;
            camPunch = Math.max(camPunch, 0.045);
          }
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
          // Live Wingman Escorts fire synchronized flanking salvos!
          const armB = computeArmadaBonuses(st.armada, st.unlockedHulls, st.ship.hullTier);
          if (armB.wingmanLeftTier) {
            const wx = shipX - Math.max(66, unit * 0.17);
            const wy = shipY + 18;
            projs.push({
              x: wx, y: wy - 18,
              vx: (enemyX - wx) / 0.22, vy: (enemyY - (wy - 18)) / 0.22,
              tx: enemyX - 10, ty: enemyY,
              kind: 'kinetic', color: '#34d399', age: 0, maxAge: 0.22, trail: [],
            });
          }
          if (armB.wingmanRightTier) {
            const wx = shipX + Math.max(66, unit * 0.17);
            const wy = shipY + 18;
            projs.push({
              x: wx, y: wy - 18,
              vx: (enemyX - wx) / 0.22, vy: (enemyY - (wy - 18)) / 0.22,
              tx: enemyX + 10, ty: enemyY,
              kind: 'kinetic', color: '#34d399', age: 0, maxAge: 0.22, trail: [],
            });
          }
          spawnBurst(enemyX, enemyY, ev.color, ev.kind === 'player_crit' ? 24 : 14, 180);
          nums.push({ x: enemyX + (Math.random() - 0.5) * 60, y: enemyY - 14, vy: -86, age: 0, maxAge: 1.05, text: ev.value ?? '', color: ev.color, big: ev.kind === 'player_crit' });
        } else if (ev.kind === 'enemy_hit' || ev.kind === 'shield_absorb') {
          enemyMuzzleFlash = 1.0;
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
          hitStop = 0.12;
          camPunch = Math.max(camPunch, 0.085);
          spawnBurst(enemyX, enemyY, '#f6c445', 42, 260);
          spawnBurst(enemyX, enemyY, '#f45b69', 26, 200);
          // Do NOT draw giant blocking text over ships — CombatView shows a sleek top-edge status pill!
        } else if (ev.kind === 'boss_phase') {
          screenShake = 10;
          spawnBurst(enemyX, enemyY, '#f6c445', 28, 210);
          if (ev.value) {
            bossCallout = { text: ev.value, color: ev.color, age: 0, maxAge: 2.3 };
          }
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
          iconSrc: d.itemId ? `assets/baked/icons/items/${d.itemId}.webp` : 'assets/baked/icons/nav/credits.webp',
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
        const eSize = unit * (enemy.isBoss ? 0.3 : 0.2);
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
          ctx.drawImage(getCrispSprite(eImg, eSize), -eSize / 2, -eSize / 2, eSize, eSize);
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
        // Enemy directional weapon muzzle flash!
        if (enemyMuzzleFlash > 0.04 && respawnTimer <= 0) {
          ctx.globalAlpha = enemyMuzzleFlash;
          const mg = ctx.createRadialGradient(0, eSize * 0.36, 1, 0, eSize * 0.36, 22 * enemyMuzzleFlash);
          mg.addColorStop(0, '#ffffff');
          mg.addColorStop(0.45, '#f45b69');
          mg.addColorStop(1, 'rgba(244,91,105,0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(0, eSize * 0.36, 22 * enemyMuzzleFlash, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Phase 4: Boss Subsystem Target Reticles & Damage State Sparks!
        if (st.activeCombat && respawnTimer <= 0) {
          const eHpRatio = st.activeCombat.enemyHp / Math.max(1, st.activeCombat.enemyMaxHp);
          if (eHpRatio < 0.5 && Math.random() < (eHpRatio < 0.25 ? 0.45 : 0.22)) {
            parts.push({
              x: enemyX + (Math.random() - 0.5) * eSize * 0.48,
              y: enemyY + (Math.random() - 0.5) * eSize * 0.36,
              vx: (Math.random() - 0.5) * 48,
              vy: -22 - Math.random() * 34,
              life: 0,
              maxLife: 0.45 + Math.random() * 0.35,
              size: eHpRatio < 0.25 ? 3.2 : 2.1,
              color: Math.random() < 0.55 ? '#f97316' : '#fbbf24',
            });
          }
          if (enemy.isBoss && st.activeCombat.subsystems) {
            const targeted = st.activeCombat.targetSubsystem ?? 'hull';
            for (const sub of BOSS_SUBSYSTEMS) {
              const subSt = st.activeCombat.subsystems[sub.id];
              if (!subSt) continue;
              const sx = enemyX + sub.offsetX * eSize;
              const sy = enemyY + sub.offsetY * eSize;
              ctx.save();
              ctx.translate(sx, sy);
              if (subSt.destroyed) {
                ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-6, -6); ctx.lineTo(6, 6);
                ctx.moveTo(6, -6); ctx.lineTo(-6, 6);
                ctx.stroke();
              } else if (targeted === sub.id) {
                const pulseR = 13 + Math.sin(t * 9) * 2.2;
                ctx.strokeStyle = sub.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = sub.color;
                ctx.font = '800 9px "Rajdhani", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(sub.shortName, 0, -pulseR - 4);
              }
              ctx.restore();
            }
          }
        }
      }

      if (st.screenShakeUntil > Date.now()) {
        screenShake = Math.max(screenShake, 10);
      }

      // 4.4 Siege Strike wind-up: swelling charge core on the boss + lock-on reticle over the flagship
      if (enemy && enemy.isBoss && st.activeCombat?.bossCharging && respawnTimer <= 0) {
        const c = st.activeCombat;
        const frac = Math.min(1, (c.bossChargeElapsed ?? 0) / Math.max(0.1, c.bossChargeWindup ?? 2.6));
        const col = c.parried ? '56, 189, 248' : '249, 115, 22';
        ctx.save();
        const coreR = 10 + frac * unit * 0.09;
        const g = ctx.createRadialGradient(enemyX, enemyY + 20, 1, enemyX, enemyY + 20, coreR * 2.2);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.35, `rgba(${col}, 0.85)`);
        g.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(enemyX, enemyY + 20, coreR * 2.2, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + t * 3;
          const r0 = unit * 0.2 * (1 - ((t * 1.6 + k * 0.1) % 1));
          ctx.strokeStyle = `rgba(${col}, 0.6)`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(enemyX + Math.cos(a) * (r0 + 14), enemyY + 20 + Math.sin(a) * (r0 + 14));
          ctx.lineTo(enemyX + Math.cos(a) * r0, enemyY + 20 + Math.sin(a) * r0);
          ctx.stroke();
        }
        const retR = unit * (0.22 - frac * 0.12);
        ctx.strokeStyle = `rgba(${col}, ${(0.55 + 0.4 * Math.sin(t * 24)).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(shipX, shipY, retR, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + t;
          ctx.beginPath();
          ctx.moveTo(shipX + Math.cos(a) * retR * 0.7, shipY + Math.sin(a) * retR * 0.7);
          ctx.lineTo(shipX + Math.cos(a) * retR * 1.25, shipY + Math.sin(a) * retR * 1.25);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (enemy && st.activeCombat && (st.activeCombat.enemyStunUntil ?? 0) > Date.now() && respawnTimer <= 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          let x = enemyX - unit * 0.18;
          let y = enemyY - unit * 0.05 + k * 12;
          ctx.moveTo(x, y);
          for (let j = 0; j < 7; j++) {
            x += unit * 0.055;
            y += (Math.random() - 0.5) * 18;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4.5 Boss Phase II / III Warning Telegraph Beam (builds tension right before heavy boss strike!)
      if (enemy && enemy.isBoss && st.activeCombat && respawnTimer <= 0 && st.activeCombat.enemyPhaseIndex >= 1 && !st.activeCombat.bossCharging) {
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
      // Consistency rule: when NOT in Combat and actively working at a Skill, the Flagship is physically at that Skill site — hide it here!
      const flagshipBusyAtSkill = !st.activeCombat && Boolean(st.activeSkillTask);
      const showFlagship = !flagshipBusyAtSkill;

      if (showFlagship) {
        const safeTier = Math.max(1, Math.min(HULL_TIERS.length, Math.round(st.ship.hullTier || 1)));
        const hullDef = HULL_TIERS[safeTier - 1];
        const hullImg = getIm(hullDef.asset);
        const hullMetrics = HULL_SPRITE_METRICS[safeTier] ?? HULL_SPRITE_METRICS[1];
        const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === st.ship.paint);
        const visualTiers = st.getEffectiveModuleVisualTiers();
        const targetHeroLen = Math.max(54, Math.min(92, unit * (0.155 + (safeTier - 1) * 0.006)));
        const sSize = targetHeroLen / hullMetrics.spanY;
        ctx.save();
        ctx.translate(shipX, shipY);
        ctx.rotate(shipBank);

        // Sleek nozzle-aligned Plasma Afterburner Plumes
        const sternY = sSize * (hullMetrics.stern - 0.018);
        const fl = 18 + Math.sin(t * 38) * 5 + safeTier * 0.9;
        const flameHalfW = Math.max(2.0, Math.min(4.2, targetHeroLen * 0.042));
        for (const normX of hullMetrics.thrusters) {
          const tx = normX * sSize;
          const fg = ctx.createLinearGradient(tx, sternY, tx, sternY + fl);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.4, paintDef?.accentSwatch ?? '#38bdf8');
          fg.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(tx, sternY + fl * 0.42, flameHalfW, fl * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (hullImg) {
          const loadedMods: Array<{ family: string; tier: number; img: HTMLImageElement }> = [];
          for (const m of SHIP_MODULES) {
            const vt = visualTiers[m.family] ?? 0;
            if (vt > 0) {
              const mImg = getIm(`assets/baked/ship/mod_${m.family}_${vt}.webp`);
              if (mImg) loadedMods.push({ family: m.family, tier: vt, img: mImg });
            }
          }
          let shipDrawable: CanvasImageSource = hullImg;
          try {
            shipDrawable = getCrispShipComposite({
              hullImg,
              hullTier: safeTier,
              paintId: st.ship.paint,
              paintFilter: paintDef?.canvasFilter ?? 'none',
              modScale: moduleSpriteScale(safeTier),
              modules: loadedMods,
              displayPx: sSize,
            });
          } catch {
            shipDrawable = hullImg;
          }
          ctx.drawImage(shipDrawable, -sSize / 2, -sSize / 2, sSize, sSize);
        }

        // Sleek Volumetric Hexagonal Deflector Shield Dome around Player Flagship!
        const playerStats = st.getShipComputedStats();
        const playerShdRatio = st.ship.currentShield / Math.max(1, playerStats.maxShield);
        if (playerShdRatio > 0.01 || shieldDomeFlash > 0.02) {
          drawHexEnergyShield(
            ctx,
            targetHeroLen * 0.68,
            targetHeroLen * 0.64,
            '56, 189, 248',
            playerShdRatio,
            shieldDomeFlash,
            t,
            -1
          );
        }
        // Player Weapon Bay Muzzle Flashes (twin directional flare bursts on fire!)
        if (playerMuzzleFlash > 0.04) {
          ctx.globalAlpha = playerMuzzleFlash;
          for (const side of [-16, 16]) {
            const mg = ctx.createRadialGradient(side, -targetHeroLen * 0.42, 1, side, -targetHeroLen * 0.42, 18 * playerMuzzleFlash);
            mg.addColorStop(0, '#ffffff');
            mg.addColorStop(0.45, st.combatStyle === 'ordnance' ? '#f6c445' : '#38bdf8');
            mg.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(side, -targetHeroLen * 0.42, 18 * playerMuzzleFlash, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Player Flagship Damage State Sparks (< 50% HP sparks, < 25% critical smoke/flares!)
        const playerHpRatio = st.ship.currentHp / Math.max(1, playerStats.maxHp);
        if (playerHpRatio < 0.5 && Math.random() < (playerHpRatio < 0.25 ? 0.45 : 0.20)) {
          parts.push({
            x: shipX + (Math.random() - 0.5) * targetHeroLen * 0.55,
            y: shipY + (Math.random() - 0.5) * targetHeroLen * 0.35,
            vx: (Math.random() - 0.5) * 42,
            vy: 28 + Math.random() * 34,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.35,
            size: playerHpRatio < 0.25 ? 3.0 : 2.0,
            color: Math.random() < 0.5 ? '#f43f5e' : '#fbbf24',
          });
        }

        // Phase 4: Live Flanking Wingman Escorts (Left & Right Armada Wingmen flying live in formation!)
        const armadaB = computeArmadaBonuses(st.armada, st.unlockedHulls, st.ship.hullTier);
        const wingmen: Array<{ side: -1 | 1; tier: number }> = [];
        if (armadaB.wingmanLeftTier) wingmen.push({ side: -1, tier: armadaB.wingmanLeftTier });
        if (armadaB.wingmanRightTier) wingmen.push({ side: 1, tier: armadaB.wingmanRightTier });
        for (const wm of wingmen) {
          const wDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, wm.tier - 1)];
          const wImg = wDef ? getIm(wDef.asset) : null;
          if (!wImg) continue;
          const wx = shipX + wm.side * Math.max(66, unit * 0.17) + Math.sin(t * 2.2 + wm.side) * 5;
          const wy = shipY + 20 + Math.cos(t * 2.6 + wm.side) * 5;
          const wSize = Math.max(30, targetHeroLen * 0.54);
          ctx.save();
          ctx.translate(wx, wy);
          ctx.rotate(shipBank * 0.85);
          // Subtle green-cyan wingman afterburner trail
          const wg = ctx.createLinearGradient(0, wSize * 0.3, 0, wSize * 0.3 + 14);
          wg.addColorStop(0, '#ffffff');
          wg.addColorStop(0.5, '#34d399');
          wg.addColorStop(1, 'rgba(52,211,153,0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.ellipse(0, wSize * 0.38, 2.2, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(getCrispSprite(wImg, wSize), -wSize / 2, -wSize / 2, wSize, wSize);
          if (playerMuzzleFlash > 0.1) {
            ctx.fillStyle = `rgba(52,211,153,${(playerMuzzleFlash * 0.85).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(0, -wSize * 0.38, 6 * playerMuzzleFlash, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      } else {
        // Flagship is physically away working on a Skill — display a clean tactical patrol-bay telemetry marker
        const skillName = SKILL_MAP[st.activeSkillTask?.skillId ?? '']?.name ?? 'Active Operation';
        ctx.save();
        ctx.translate(w * 0.5, h * 0.58);
        ctx.strokeStyle = 'rgba(246, 196, 69, 0.30)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 38 + Math.sin(t * 2.4) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const pillText = `FLAGSHIP DEPLOYED AT ${skillName.toUpperCase()}`;
        ctx.font = '800 10.5px "Exo 2", sans-serif';
        const pillW = Math.min(w - 28, ctx.measureText(pillText).width + 28);
        ctx.fillStyle = 'rgba(11, 17, 28, 0.86)';
        ctx.strokeStyle = 'rgba(246, 196, 69, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-pillW / 2, -13, pillW, 26, 13);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f6c445';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, 0, 0.5, pillW - 18);

        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
        ctx.fillText('Select a sector target to recall Flagship into Combat', 0, 26);
        ctx.restore();
      }
      playerMuzzleFlash = Math.max(0, playerMuzzleFlash - dt * 6.5);
      enemyMuzzleFlash = Math.max(0, enemyMuzzleFlash - dt * 6.5);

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
        ctx.font = '700 12px "Plus Jakarta Sans", Inter, sans-serif';
        const tw = ctx.measureText(d.label).width;
        const pw = Math.min(w - 16, tw + 36);
        const dx = Math.max(pw / 2 + 8, Math.min(w - pw / 2 - 8, d.x));
        ctx.fillStyle = 'rgba(11, 18, 32, 0.92)';
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(dx - pw / 2, d.y - 13, pw, 26, 7);
        ctx.fill();
        ctx.stroke();
        const ic = getIm(d.iconSrc);
        if (ic) ctx.drawImage(ic, dx - pw / 2 + 5, d.y - 9, 18, 18);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.label, dx - pw / 2 + 27, d.y + 0.5, Math.max(20, pw - 33));
        ctx.restore();
      }

      for (let i = nums.length - 1; i >= 0; i--) {
        const n = nums[i];
        n.age += dt;
        if (n.age >= n.maxAge) { nums.splice(i, 1); continue; }
        n.y += n.vy * dt;
        n.vy *= 0.94;
        ctx.save();
        const life = n.age / n.maxAge;
        ctx.globalAlpha = life > 0.7 ? (1 - life) / 0.3 : 1;
        // Elastic pop-in, then settle (gentle pop for labels so they never blow past edges)
        const isLabel = n.text.length > 8;
        const popPeak = isLabel ? 1.08 : 1.28;
        const pop = n.age < 0.12 ? 0.55 + (n.age / 0.12) * (popPeak - 0.55) : n.age < 0.22 ? popPeak - ((n.age - 0.12) / 0.1) * (popPeak - 1) : 1;
        const basePx = isLabel
          ? Math.min(13.5, Math.max(11, Math.round(unit * 0.032)))
          : Math.min(n.big ? 24 : 16, Math.max(11, Math.round(unit * (n.big ? 0.050 : 0.035))));
        ctx.font = `800 ${basePx}px "Exo 2", sans-serif`;
        const maxTextW = Math.max(80, w - 28);
        const halfW = Math.min(maxTextW, ctx.measureText(n.text).width) * 0.5 + 12;
        const clampedX = Math.max(halfW, Math.min(w - halfW, n.x));
        const clampedY = Math.max(22, Math.min(h - 14, n.y));
        ctx.translate(clampedX, clampedY);
        ctx.scale(pop, pop);
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2.5, basePx * 0.18);
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.94)';
        ctx.strokeText(n.text, 0, 0, maxTextW);
        if (n.big) {
          ctx.shadowColor = n.color;
          ctx.shadowBlur = 12;
        }
        ctx.fillStyle = n.color;
        ctx.fillText(n.text, 0, 0, maxTextW);
        ctx.restore();
      }

      // Compact, clamped Boss Phase / Skill Alert Pill (never overflows the arena box!)
      if (bossCallout) {
        bossCallout.age += dt;
        if (bossCallout.age >= bossCallout.maxAge) {
          bossCallout = null;
        } else {
          const p = bossCallout.age / bossCallout.maxAge;
          const alpha = p < 0.12 ? p / 0.12 : p > 0.78 ? (1 - p) / 0.22 : 1;
          const maxPillW = Math.max(140, w - 24);
          let fontSize = 12;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          ctx.font = `800 ${fontSize}px "Exo 2", sans-serif`;
          while (fontSize > 9.5 && ctx.measureText(bossCallout.text).width > maxPillW - 28) {
            fontSize -= 0.5;
            ctx.font = `800 ${fontSize}px "Exo 2", sans-serif`;
          }
          const innerMax = maxPillW - 26;
          const textW = Math.min(innerMax, ctx.measureText(bossCallout.text).width);
          const pillW = Math.min(maxPillW, textW + 26);
          const pillH = 26;
          const pillY = st.activeCombat?.bossCharging || (st.activeCombat?.respawnTimer ?? 0) > 0 ? 48 : 12;
          const pillX = (w - pillW) / 2;

          ctx.fillStyle = 'rgba(10, 14, 26, 0.92)';
          ctx.strokeStyle = bossCallout.color;
          ctx.lineWidth = 1.5;
          ctx.shadowColor = bossCallout.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.roundRect(pillX, pillY, pillW, pillH, 99);
          ctx.fill();
          ctx.stroke();

          ctx.shadowBlur = 0;
          ctx.fillStyle = bossCallout.color;
          ctx.beginPath();
          ctx.arc(pillX + 10, pillY + pillH / 2, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fefce8';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(bossCallout.text, pillX + pillW / 2 + 4, pillY + pillH / 2 + 0.5, innerMax);
          ctx.restore();
        }
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      resizeObserver?.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', borderRadius: 8 }} />;
};
