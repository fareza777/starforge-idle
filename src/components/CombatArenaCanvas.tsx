import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { HULL_SPRITE_METRICS, HULL_TIERS, moduleSpriteScale, SHIP_MODULES } from '../data/shipEvolution';
import { getCrispShipComposite, getCrispSprite } from './spriteCache';
import { SHIP_PAINT_SCHEMES } from '../data/shipParts';
import { SECTORS } from '../data/combat';
import { resolveCombatEnemy } from '../store/sim/combatStep';
import { SKILL_MAP } from '../data/skills';
import { BOSS_SUBSYSTEMS, computeArmadaBonuses } from '../data/phase4Systems';
import { CameraRig } from './vfx/camera';
import { ParticleSystem } from './vfx/particles';
import { drawParticles } from './vfx/render';
import { fx } from './vfx/effects';
import { drawBeam, drawGlow, drawPlume, rgbOf } from './vfx/glow';
import { preloadSheets } from './vfx/atlas';
import { drawHexEnergyShield } from './vfx/shield';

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
  /** Impact flavour when it lands: crits flare bigger. */
  crit?: boolean;
  /** Spawn an impact on arrival (energy beams impact instantly instead). */
  impacts: boolean;
  /** Hostile shot absorbed by the hero's shield. */
  shield?: boolean;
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
export const CombatArenaCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    // Three parallax depth layers: far stars barely move and are dim, near streaks are long and bright
    const STAR_LAYERS = [
      { n: 70, spd: 0.035, len: 1.0, size: 0.8, alpha: 0.32 },
      { n: 40, spd: 0.09, len: 2.0, size: 1.0, alpha: 0.42 },
      { n: 14, spd: 0.22, len: 3.6, size: 1.2, alpha: 0.5 },
    ];
    const stars = STAR_LAYERS.flatMap((layer, li) =>
      Array.from({ length: layer.n }, () => ({ x: Math.random(), y: Math.random(), layer: li })),
    );

    preloadSheets();
    const vfx = new ParticleSystem(320);
    const cam = new CameraRig({ maxOffset: 10, maxRoll: 0.014 });
    const projs: Projectile[] = [];
    const nums: FloatingNum[] = [];
    const drops: FloatingDrop[] = [];
    const seenVfx = new Set<string>();
    const seenDrops = new Set<string>();

    let visualTime = 0;
    let shipRecoil = 0;
    let enemyHitFlash = 0;
    let shieldDomeFlash = 0;
    let playerHitFlash = 0;
    let smokeAccum = 0;
    let playerSmokeAccum = 0;
    let warpArmed = true; // fire the warp-in flash once per enemy spawn
    let finaleIn = 0; // countdown to the main detonation of a death chain
    let finaleTrauma = 0;
    let bossCallout: { text: string; color: string; age: number; maxAge: number } | null = null;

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
      // Hit-stop: the camera rig slows simulated time for a few frames so impacts land with weight
      const dt = realDt * cam.step(realDt);
      visualTime += dt;
      const t = visualTime;

      const st = useGameStore.getState();
      const enemy = st.activeCombat ? resolveCombatEnemy(st.activeCombat.enemyId) : null;
      const sector = SECTORS.find((s) => s.id === (enemy?.sectorId ?? st.selectedSectorId)) ?? SECTORS[SECTORS.length - 1];

      const w = cssW;
      const h = cssH;

      // Clear in screen space BEFORE the camera transform, so shake/zoom never leave stale edges
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      cam.apply(ctx, w, h);
      // Sprites carry generous transparent padding, so size them from the arena, not fixed pixels
      const unit = Math.min(w, h * 1.25);
      // Effect scale: 1 at a ~400px arena
      const fs = Math.max(0.55, Math.min(1.35, unit / 400));

      // 1. Transparent Arena Backdrop so the painted Sector nebula shines through (oversized for shake)
      const arenaTint = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      arenaTint.addColorStop(0, 'rgba(10, 16, 28, 0.12)');
      arenaTint.addColorStop(1, 'rgba(6, 10, 18, 0.55)');
      ctx.fillStyle = arenaTint;
      ctx.fillRect(-30, -30, w + 60, h + 60);

      // Parallax star layers: pursuit speed when engaged, slow drift when idle
      const pursuit = enemy ? 2.2 : 0.6;
      for (const s of stars) {
        const L = STAR_LAYERS[s.layer];
        s.y += dt * L.spd * pursuit;
        if (s.y > 1) { s.y = 0; s.x = Math.random(); }
        ctx.fillStyle = `rgba(220, 235, 255, ${L.alpha})`;
        ctx.fillRect(s.x * w, s.y * h, L.size, L.size * (enemy ? L.len * 2.2 : L.len * 0.6));
      }

      // 2. Dynamic Strafing Positions!
      const shipX = w * 0.5 + Math.sin(t * 1.65) * (w * 0.14);
      const shipY = h * (enemy ? 0.74 : 0.60) + Math.cos(t * 2.4) * 8 + shipRecoil;
      const shipBank = Math.cos(t * 1.65) * 0.14;

      const enemyX = w * 0.5 + Math.sin(t * 1.25 + 1.1) * (w * 0.16);
      const enemyY = h * 0.25 + Math.sin(t * 2.1) * 9;
      const enemyBank = -Math.cos(t * 1.25 + 1.1) * 0.10;

      // Consume Combat VFX & Loot Drops
      const heroNose = Math.max(26, unit * 0.085);
      const enemySizeNow = unit * (enemy?.isBoss ? 0.3 : 0.2);
      for (const ev of st.vfxQueue) {
        if (seenVfx.has(ev.id)) continue;
        seenVfx.add(ev.id);
        if (ev.kind === 'player_hit' || ev.kind === 'player_crit') {
          const crit = ev.kind === 'player_crit';
          shipRecoil = crit ? 13 : 9;
          if (crit) {
            cam.addTrauma(0.42);
            cam.hitStop(0.07);
            cam.punch(0.035);
          } else {
            cam.addTrauma(0.06);
          }
          const style = st.combatStyle;
          const boltCol = crit ? '#f6c445' : style === 'energy' ? '#7dd3fc' : '#38bdf8';
          if (style === 'ordnance') {
            for (const side of [-1, 1]) {
              const mx = shipX + side * 30;
              const my = shipY - 14;
              fx.muzzle(vfx, mx, my, -Math.PI / 2 + side * 0.7, '#f6c445', 0.8 * fs);
              projs.push({
                x: mx, y: my, vx: side * 150, vy: -170, tx: enemyX, ty: enemyY,
                kind: 'missile', color: '#f6c445', age: 0, maxAge: 0.42, trail: [], crit, impacts: true,
              });
            }
          } else {
            for (const side of [-18, 18]) {
              const mx = shipX + side;
              const my = shipY - heroNose;
              const tx = enemyX + side * 0.5;
              fx.muzzle(vfx, mx, my, Math.atan2(enemyY - my, tx - mx), boltCol, 0.75 * fs);
              if (style === 'energy') {
                projs.push({ x: mx, y: my, vx: 0, vy: 0, tx, ty: enemyY + 6, kind: 'energy', color: boltCol, age: 0, maxAge: 0.22, trail: [], crit, impacts: false });
                fx.impact(vfx, tx, enemyY + 6, { color: boltCol, dirX: tx - mx, dirY: enemyY - my, scale: fs, crit });
                enemyHitFlash = 1;
              } else {
                projs.push({
                  x: mx, y: my, vx: (tx - mx) / 0.16, vy: (enemyY - my) / 0.16, tx, ty: enemyY + 6,
                  kind: 'kinetic', color: boltCol, age: 0, maxAge: 0.16, trail: [], crit, impacts: true,
                });
              }
            }
          }
          // Live Wingman Escorts fire synchronized flanking salvos!
          const armB = computeArmadaBonuses(st.armada, st.unlockedHulls, st.ship.hullTier);
          for (const [tier, side] of [[armB.wingmanLeftTier, -1], [armB.wingmanRightTier, 1]] as const) {
            if (!tier) continue;
            const wx = shipX + side * Math.max(66, unit * 0.17);
            const wy = shipY;
            fx.muzzle(vfx, wx, wy, Math.atan2(enemyY - wy, enemyX - wx), '#34d399', 0.55 * fs);
            projs.push({
              x: wx, y: wy, vx: (enemyX + side * 10 - wx) / 0.2, vy: (enemyY - wy) / 0.2,
              tx: enemyX + side * 10, ty: enemyY, kind: 'kinetic', color: '#34d399', age: 0, maxAge: 0.2, trail: [], impacts: true,
            });
          }
          nums.push({ x: enemyX + (Math.random() - 0.5) * 60, y: enemyY - 14, vy: -86, age: 0, maxAge: 1.05, text: ev.value ?? '', color: ev.color, big: crit });
        } else if (ev.kind === 'enemy_hit' || ev.kind === 'shield_absorb') {
          const ex = enemyX;
          const ey = enemyY + enemySizeNow * 0.34;
          const absorbed = ev.kind === 'shield_absorb';
          fx.muzzle(vfx, ex, ey, Math.atan2(shipY - ey, shipX - ex), '#f45b69', 0.8 * fs);
          projs.push({
            x: ex, y: ey, vx: (shipX - ex) / 0.2, vy: (shipY - ey) / 0.2,
            tx: shipX, ty: absorbed ? shipY - heroNose * 1.15 : shipY,
            kind: 'enemy', color: '#f45b69', age: 0, maxAge: 0.2, trail: [], impacts: true, shield: absorbed,
          });
          nums.push({ x: shipX + (Math.random() - 0.5) * 38, y: shipY - 34, vy: -58, age: 0, maxAge: 0.95, text: ev.value ?? '', color: ev.color, big: false });
        } else if (ev.kind === 'enemy_kill') {
          const boss = Boolean(enemy?.isBoss);
          finaleIn = fx.deathChain(vfx, enemyX, enemyY, enemySizeNow * 0.32, { scale: fs * (boss ? 1.3 : 0.62) });
          finaleTrauma = boss ? 0.85 : 0.6;
          cam.addTrauma(boss ? 0.55 : 0.4);
          cam.hitStop(0.1);
          cam.punch(boss ? 0.05 : 0.035);
          // Do NOT draw giant blocking text over ships — CombatView shows a sleek top-edge status pill!
        } else if (ev.kind === 'boss_phase') {
          cam.addTrauma(0.5);
          cam.punch(0.04);
          fx.explosion(vfx, enemyX, enemyY, { scale: fs * 0.75, color: '#f6c445' });
          if (ev.value) {
            bossCallout = { text: ev.value, color: ev.color, age: 0, maxAge: 2.3 };
          }
        } else if (ev.kind === 'repair') {
          for (let k = 0; k < 10; k++) {
            const a = Math.random() * Math.PI * 2;
            const r = heroNose * (0.4 + Math.random() * 0.8);
            vfx.spawn({ kind: 'ember', x: shipX + Math.cos(a) * r, y: shipY + Math.sin(a) * r, vy: -40 - Math.random() * 40, life: 0.7 + Math.random() * 0.5, size: 6 * fs, drag: 1.2, color: '#34d399' });
          }
          vfx.spawn({ kind: 'glow', x: shipX, y: shipY, life: 0.5, size: heroNose * 1.8, color: '#34d399', alpha: 0.55 });
          nums.push({ x: shipX, y: shipY - 40, vy: -50, age: 0, maxAge: 1.0, text: ev.value ?? '', color: '#34d399', big: false });
        }
      }
      if (finaleIn > 0) {
        finaleIn -= dt;
        if (finaleIn <= 0) {
          cam.addTrauma(finaleTrauma);
          cam.punch(0.05);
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

      shipRecoil *= Math.pow(0.002, dt);
      enemyHitFlash = Math.max(0, enemyHitFlash - dt * 6);
      playerHitFlash = Math.max(0, playerHitFlash - dt * 6);
      shieldDomeFlash = Math.max(0, shieldDomeFlash - dt * 3.0);
      vfx.update(dt);

      // Smoke, dust and other back-layer effects sit behind the ships
      drawParticles(ctx, vfx, 'back');

      // 3. Orbiting Escort Drones when Drone Style or Drone Module active
      if (enemy && (st.combatStyle === 'drone' || st.ship.modules.drone > 0)) {
        const count = Math.max(2, Math.min(5, 2 + Math.floor(st.ship.modules.drone / 5)));
        for (let i = 0; i < count; i++) {
          const ang = t * 2.2 + (i * Math.PI * 2) / count;
          const dx = enemyX + Math.cos(ang) * 76 * fs;
          const dy = enemyY + Math.sin(ang) * 38 * fs;
          const heading = Math.atan2(Math.cos(ang) * 38, -Math.sin(ang) * 76);
          drawPlume(ctx, dx - Math.cos(heading) * 5 * fs, dy - Math.sin(heading) * 5 * fs, heading + Math.PI, 12 * fs, 2.2 * fs, '#34d399', t, i);
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(heading);
          ctx.fillStyle = '#1f2937';
          ctx.strokeStyle = 'rgba(167, 243, 208, 0.85)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(8 * fs, 0);
          ctx.lineTo(-5 * fs, -5 * fs);
          ctx.lineTo(-2.5 * fs, 0);
          ctx.lineTo(-5 * fs, 5 * fs);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          if (Math.sin(t * 9 + i * 2.3) > 0.9) {
            drawBeam(ctx, dx, dy, enemyX, enemyY, { color: '#34d399', width: 1.4 * fs, t, intensity: 0.7, phase: i });
          }
        }
      }

      // 4. Draw Enemy / Multi-Phase Sector Boss (hidden during respawn delay; warps in during final 0.45s!)
      const respawnTimer = st.activeCombat?.respawnTimer ?? 0;
      if (respawnTimer > 0.45) warpArmed = true;
      if (enemy && respawnTimer <= 0.45) {
        const eImg = getIm(enemy.asset);
        const eSize = unit * (enemy.isBoss ? 0.3 : 0.2);
        const warpT = respawnTimer > 0 ? 1 - respawnTimer / 0.45 : 1; // 0 -> 1 warp-in ease
        const easedWarp = 1 - Math.pow(1 - warpT, 3);
        const drawY = enemyY - (1 - easedWarp) * 95;
        if (warpArmed && respawnTimer > 0) {
          warpArmed = false;
          fx.warpFlash(vfx, enemyX, enemyY, enemy.isBoss ? '#f6c445' : '#7dd3fc', fs * (enemy.isBoss ? 1.3 : 0.9));
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, easedWarp);
        ctx.translate(enemyX, drawY);
        ctx.scale(0.6 + 0.4 * easedWarp, 1.35 - 0.35 * easedWarp);
        ctx.rotate(enemyBank);
        if (eImg) {
          const sprite = getCrispSprite(eImg, eSize);
          // faction-coloured bounce light under the hull instead of a shadowBlur halo
          drawGlow(ctx, 0, 0, eSize * 0.62, enemy.isBoss ? '#f6c445' : '#f45b69', 0.16);
          ctx.drawImage(sprite, -eSize / 2, -eSize / 2, eSize, eSize);
          if (enemyHitFlash > 0.04) {
            // hit flash: re-draw the hull additively so the ship itself flares, not a white disc
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = enemyHitFlash * 0.42;
            ctx.drawImage(sprite, -eSize / 2, -eSize / 2, eSize, eSize);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = Math.max(0.15, easedWarp);
          }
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
        ctx.restore();

        // Phase 4: Boss Subsystem Target Reticles & hull-breach smoke below half health
        if (st.activeCombat && respawnTimer <= 0) {
          const eHpRatio = st.activeCombat.enemyHp / Math.max(1, st.activeCombat.enemyMaxHp);
          if (eHpRatio < 0.5) {
            smokeAccum += dt * (eHpRatio < 0.25 ? 14 : 7);
            while (smokeAccum >= 1) {
              smokeAccum -= 1;
              fx.damageSmoke(
                vfx,
                enemyX + (Math.random() - 0.5) * eSize * 0.42,
                enemyY + (Math.random() - 0.5) * eSize * 0.3,
                0,
                -40 * fs,
                eHpRatio < 0.25,
                fs,
              );
            }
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
        cam.addTrauma(dt * 3.5); // sustained rumble while the sim requests shake
      }

      // 4.4 Siege Strike wind-up: energy drawn into a swelling core, lock-on reticle over the flagship
      if (enemy && enemy.isBoss && st.activeCombat?.bossCharging && respawnTimer <= 0) {
        const c = st.activeCombat;
        const frac = Math.min(1, (c.bossChargeElapsed ?? 0) / Math.max(0.1, c.bossChargeWindup ?? 2.6));
        const hex = c.parried ? '#38bdf8' : '#f97316';
        const col = rgbOf(hex);
        const cx = enemyX;
        const cy = enemyY + 20;
        const coreR = 8 + frac * unit * 0.07;
        // particles of energy spiralling inward
        if (Math.random() < 0.6 + frac * 0.4) {
          const a = Math.random() * Math.PI * 2;
          const r = unit * (0.16 + Math.random() * 0.08);
          vfx.spawn({
            kind: 'ember',
            x: cx + Math.cos(a) * r,
            y: cy + Math.sin(a) * r,
            vx: -Math.cos(a) * r * 2.6,
            vy: -Math.sin(a) * r * 2.6,
            life: 0.36,
            size: (4 + frac * 4) * fs,
            color: hex,
          });
        }
        drawGlow(ctx, cx, cy, coreR * 3.2, hex, 0.5 + frac * 0.4);
        drawGlow(ctx, cx, cy, coreR * 1.3, '#ffffff', 0.55 + frac * 0.4);
        ctx.save();
        const retR = unit * (0.22 - frac * 0.12);
        ctx.strokeStyle = `rgba(${col}, ${(0.5 + 0.4 * Math.sin(t * (10 + frac * 22))).toFixed(2)})`;
        ctx.lineWidth = 1.6 + frac;
        ctx.beginPath();
        ctx.arc(shipX, shipY, retR, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + t * (0.6 + frac * 2);
          ctx.beginPath();
          ctx.moveTo(shipX + Math.cos(a) * retR * 0.72, shipY + Math.sin(a) * retR * 0.72);
          ctx.lineTo(shipX + Math.cos(a) * retR * 1.22, shipY + Math.sin(a) * retR * 1.22);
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

        // Nozzle-aligned plasma exhaust plumes (additive, turbulent flicker)
        const sternY = sSize * (hullMetrics.stern - 0.018);
        const fl = (24 + safeTier * 1.2) * (enemy ? 1.15 : 0.8);
        const flameHalfW = Math.max(2.4, Math.min(5, targetHeroLen * 0.05));
        hullMetrics.thrusters.forEach((normX, ti) => {
          drawPlume(ctx, normX * sSize, sternY, Math.PI / 2, fl, flameHalfW, paintDef?.accentSwatch ?? '#38bdf8', t, ti * 1.7);
        });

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
          if (playerHitFlash > 0.04) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = playerHitFlash * 0.38;
            ctx.drawImage(shipDrawable, -sSize / 2, -sSize / 2, sSize, sSize);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;
          }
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
        ctx.restore();

        // Hull-breach smoke trailing behind the flagship below half health
        const playerHpRatio = st.ship.currentHp / Math.max(1, playerStats.maxHp);
        if (playerHpRatio < 0.5 && enemy) {
          playerSmokeAccum += dt * (playerHpRatio < 0.25 ? 12 : 6);
          while (playerSmokeAccum >= 1) {
            playerSmokeAccum -= 1;
            fx.damageSmoke(
              vfx,
              shipX + (Math.random() - 0.5) * targetHeroLen * 0.5,
              shipY + (Math.random() - 0.2) * targetHeroLen * 0.3,
              0,
              60 * fs,
              playerHpRatio < 0.25,
              fs * 0.85,
            );
          }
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
          drawPlume(ctx, 0, wSize * 0.3, Math.PI / 2, 16 * fs, 2.2 * fs, '#34d399', t, wm.side * 3);
          ctx.drawImage(getCrispSprite(wImg, wSize), -wSize / 2, -wSize / 2, wSize, wSize);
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

      // 6. Projectiles (tracers, beams, missiles) — impacts spawn on arrival
      for (let i = projs.length - 1; i >= 0; i--) {
        const p = projs[i];
        p.age += dt;
        if (p.age >= p.maxAge) {
          if (p.impacts) {
            const dirX = p.tx - (p.x - p.vx * 0.02);
            const dirY = p.ty - (p.y - p.vy * 0.02);
            if (p.kind === 'enemy') {
              if (p.shield) {
                fx.shieldHit(vfx, p.tx, p.ty, '#38bdf8', fs * 0.9);
                shieldDomeFlash = 1;
              } else {
                fx.impact(vfx, p.tx, p.ty, { color: '#f45b69', dirX, dirY, scale: fs * 0.9 });
                playerHitFlash = 1;
                cam.addTrauma(0.2);
              }
            } else if (p.kind === 'missile') {
              fx.explosion(vfx, p.tx + (Math.random() - 0.5) * 14, p.ty, { scale: fs * 0.32, color: '#f6c445' });
              enemyHitFlash = 1;
              cam.addTrauma(0.12);
            } else {
              fx.impact(vfx, p.tx, p.ty, { color: p.color, dirX, dirY, scale: fs * 0.8, crit: p.crit });
              enemyHitFlash = 1;
            }
          }
          projs.splice(i, 1);
          continue;
        }
        if (p.kind === 'missile') {
          p.vx += (p.tx - p.x) * 16 * dt;
          p.vy += (p.ty - p.y) * 16 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const ang = Math.atan2(p.vy, p.vx);
          vfx.spawn({
            kind: 'smoke', sheet: 'smoke', x: p.x - Math.cos(ang) * 6, y: p.y - Math.sin(ang) * 6,
            life: 0.55, size: 8 * fs, growth: 22 * fs, rot: Math.random() * 6.28, color: '#9ca3af', alpha: 0.5, layer: 'back',
          });
          drawPlume(ctx, p.x - Math.cos(ang) * 4 * fs, p.y - Math.sin(ang) * 4 * fs, ang + Math.PI, 14 * fs, 2.6 * fs, '#ffb35a', t, i);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.fillStyle = '#e5e7eb';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5 * fs, 1.8 * fs, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'energy') {
          const life = 1 - p.age / p.maxAge;
          drawBeam(ctx, p.x, p.y, p.tx, p.ty, {
            color: p.color, width: (p.crit ? 4.6 : 3.2) * fs, t, intensity: Math.min(1, life * 1.6), phase: p.x,
          });
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const sp = Math.hypot(p.vx, p.vy) || 1;
          const ux = p.vx / sp;
          const uy = p.vy / sp;
          const tail = (p.kind === 'enemy' ? 18 : 30) * fs;
          const rgb = rgbOf(p.color);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.strokeStyle = `rgba(${rgb}, 0.55)`;
          ctx.lineWidth = (p.kind === 'enemy' ? 5 : 3.6) * fs;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - ux * tail, p.y - uy * tail);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 250, 240, 0.95)';
          ctx.lineWidth = 1.5 * fs;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - ux * tail * 0.55, p.y - uy * tail * 0.55);
          ctx.stroke();
          ctx.restore();
          drawGlow(ctx, p.x, p.y, (p.kind === 'enemy' ? 12 : 8) * fs, p.color, 0.85);
        }
      }

      // Front-layer effects (fireballs, flares, sparks, debris) over ships and projectiles
      drawParticles(ctx, vfx, 'front');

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
