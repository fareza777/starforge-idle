import type { CameraRig } from '../vfx/camera';
import { fx } from '../vfx/effects';
import type { ParticleSystem } from '../vfx/particles';

/**
 * Signature effects for the 14 skill-stage scene modes, built on the shared VFX kit.
 * Continuous helpers take `dt` and spawn at a rate, so they look identical at any frame rate.
 */
export type StageMode =
  | 'bounty_hunt'
  | 'gunnery_kinetic'
  | 'gunnery_energy'
  | 'gunnery_missile'
  | 'drone_swarm'
  | 'mining_extraction'
  | 'gas_siphon'
  | 'salvage_excavate'
  | 'orbital_foundry'
  | 'shield_reactor'
  | 'nanite_bio'
  | 'radar_science'
  | 'warp_convoy'
  | 'evasive_slalom';

export interface Pt {
  x: number;
  y: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Poisson-ish emission: spawn ~rate per second regardless of frame time. */
const emit = (rate: number, dt: number) => Math.random() < rate * dt;

/** The payoff moment when an action cycle completes. */
export function completionBurst(
  vfx: ParticleSystem,
  cam: CameraRig,
  mode: StageMode,
  target: Pt,
  ship: Pt,
  color: string,
  s: number,
): void {
  switch (mode) {
    case 'bounty_hunt':
      fx.deathChain(vfx, target.x, target.y, 34 * s, { scale: 0.62 * s });
      cam.addTrauma(0.45);
      cam.punch(0.03);
      break;
    case 'gunnery_kinetic':
    case 'gunnery_energy':
    case 'gunnery_missile':
    case 'drone_swarm':
      fx.explosion(vfx, target.x, target.y, { scale: 0.42 * s, color, debris: true });
      cam.addTrauma(0.28);
      break;
    case 'mining_extraction':
      fx.dustBurst(vfx, target.x - 14 * s, target.y, '#8a7f72', color, s);
      cam.addTrauma(0.2);
      break;
    case 'salvage_excavate':
      fx.explosion(vfx, target.x - 10 * s, target.y, { scale: 0.28 * s, color: '#f59e0b', debris: true });
      cam.addTrauma(0.18);
      break;
    case 'orbital_foundry':
      fx.impact(vfx, target.x, target.y, { color: '#fbbf24', dirX: 1, dirY: -0.4, scale: 1.3 * s, crit: true });
      weldShower(vfx, target.x, target.y, s, 22);
      cam.addTrauma(0.15);
      break;
    case 'gas_siphon':
      for (let i = 0; i < 6; i++) {
        vfx.spawn({
          kind: 'smoke', sheet: 'smoke', x: target.x + rand(-20, 20) * s, y: target.y + rand(-20, 20) * s,
          vx: rand(-40, 0), vy: rand(-30, 30), life: rand(0.9, 1.3), size: 44 * s, growth: 30 * s,
          rot: rand(0, 6.28), color, alpha: 0.6,
        });
      }
      vfx.spawn({ kind: 'glow', x: target.x, y: target.y, life: 0.5, size: 90 * s, color, alpha: 0.6 });
      break;
    case 'shield_reactor':
      vfx.spawn({ kind: 'flipbook', sheet: 'shockwave', x: ship.x, y: ship.y, life: 0.6, size: 210 * s, color, alpha: 0.7 });
      vfx.spawn({ kind: 'glow', x: ship.x, y: ship.y, life: 0.45, size: 80 * s, color, alpha: 0.7 });
      break;
    case 'nanite_bio':
      for (let i = 0; i < 14; i++) {
        const a = rand(0, Math.PI * 2);
        const r = rand(10, 46) * s;
        vfx.spawn({ kind: 'ember', x: ship.x + Math.cos(a) * r, y: ship.y + Math.sin(a) * r, vy: rand(-50, -20), life: rand(0.6, 1.1), size: rand(4, 7) * s, drag: 1, color });
      }
      vfx.spawn({ kind: 'glow', x: ship.x, y: ship.y, life: 0.5, size: 70 * s, color, alpha: 0.5 });
      break;
    case 'radar_science':
      vfx.spawn({ kind: 'flipbook', sheet: 'shockwave', x: target.x, y: target.y, life: 0.7, size: 230 * s, color, alpha: 0.6 });
      vfx.spawn({ kind: 'flare', sheet: 'flare', x: target.x, y: target.y, life: 0.2, size: 110 * s, color });
      break;
    case 'warp_convoy':
      fx.warpFlash(vfx, target.x, target.y, color, 0.9 * s);
      cam.addTrauma(0.15);
      break;
    case 'evasive_slalom':
      vfx.spawn({ kind: 'flare', sheet: 'flare', x: ship.x - 30 * s, y: ship.y, life: 0.22, size: 130 * s, color });
      vfx.spawn({ kind: 'glow', x: ship.x - 30 * s, y: ship.y, life: 0.3, size: 50 * s, color, alpha: 0.7 });
      break;
  }
}

/** Mining/cutting contact point: hot sparks spraying back toward the emitter plus rock-dust puffs. */
export function cuttingContact(vfx: ParticleSystem, at: Pt, from: Pt, color: string, dust: string, dt: number, s: number, rich: boolean): void {
  const back = Math.atan2(from.y - at.y, from.x - at.x);
  if (emit(rich ? 38 : 26, dt)) {
    const a = back + rand(-1.1, 1.1);
    const v = rand(140, 380) * s;
    vfx.spawn({ kind: 'spark', x: at.x, y: at.y + rand(-6, 6) * s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.2, 0.42), size: 2.6 * s, drag: 4.5, color: rich ? '#ffd36b' : color });
  }
  if (emit(4, dt)) {
    vfx.spawn({
      kind: 'smoke', sheet: 'smoke', x: at.x + rand(-6, 6) * s, y: at.y + rand(-10, 10) * s,
      vx: Math.cos(back) * 20 + rand(-10, 10), vy: rand(-18, 18), life: rand(0.8, 1.2), size: 18 * s, growth: 26 * s,
      rot: rand(0, 6.28), color: dust, alpha: 0.45, layer: 'back',
    });
  }
  if (emit(3, dt)) {
    vfx.spawn({ kind: 'ember', x: at.x, y: at.y, vx: rand(-40, 20), vy: rand(-40, 40), life: rand(0.4, 0.8), size: 4 * s, drag: 2, color: '#ff9a3c' });
  }
}

/** Welding sparks with weight: they arc and fall, cooling from white to amber. */
export function weldShower(vfx: ParticleSystem, x: number, y: number, s: number, n = 1): void {
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI, 0);
    const v = rand(60, 220) * s;
    vfx.spawn({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.35, 0.7), size: 1.6 * s, drag: 1.2, gravity: 420 * s, color: '#fbbf24' });
  }
}

/** Gas / plasma drawn into the intake: tinted smoke puffs that spiral in and compress. */
export function siphonStream(vfx: ParticleSystem, from: Pt, to: Pt, color: string, dt: number, s: number, t: number): void {
  if (!emit(24, dt)) return;
  const life = rand(0.8, 1.1);
  const swirl = Math.sin(t * 3 + Math.random() * 6) * 30 * s;
  vfx.spawn({
    kind: 'smoke', sheet: 'smoke', x: from.x + rand(-16, 16) * s, y: from.y + rand(-26, 26) * s,
    vx: (to.x - from.x) / life, vy: (to.y - from.y) / life + swirl, life, size: 36 * s, growth: -24 * s,
    rot: rand(0, 6.28), spin: rand(-2.5, 2.5), color, alpha: 0.75,
  });
  if (Math.random() < 0.5) {
    vfx.spawn({ kind: 'ember', x: from.x, y: from.y + rand(-20, 20) * s, vx: (to.x - from.x) / life, vy: (to.y - from.y) / life, life, size: 5 * s, color });
  }
}

/** Repair nanites: glowing motes streaming from source to the hull. */
export function naniteStream(vfx: ParticleSystem, from: Pt, to: Pt, color: string, dt: number, s: number): void {
  if (!emit(18, dt)) return;
  const life = rand(0.7, 1.0);
  vfx.spawn({
    kind: 'ember', x: from.x + rand(-10, 10) * s, y: from.y + rand(-24, 24) * s,
    vx: (to.x - from.x) / life + rand(-20, 20), vy: (to.y - from.y) / life + rand(-30, 30),
    life, size: rand(3, 5.5) * s, color,
  });
}
