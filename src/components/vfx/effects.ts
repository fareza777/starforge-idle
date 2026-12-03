import type { SheetKey } from './atlas';
import type { ParticleSystem } from './particles';

/**
 * Composite effects built from the particle pool. Restraint is deliberate: short flares, a few
 * well-placed sparks, real baked fireballs and smoke — readable at small arena sizes, never noisy.
 * `scale` 1 ≈ a regular enemy sprite (~80px); bosses pass ~1.6.
 */
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const FIREBALLS: readonly SheetKey[] = ['explosion_a', 'explosion_b'];

export interface ImpactOpts {
  color: string;
  /** Direction the projectile was travelling (need not be normalised). */
  dirX: number;
  dirY: number;
  scale?: number;
  crit?: boolean;
}

export interface BlastOpts {
  scale?: number;
  debris?: boolean;
  /** Tint for the shockwave ring / sparks; fire itself stays physically coloured. */
  color?: string;
  delay?: number;
}

function sparks(
  ps: ParticleSystem,
  x: number,
  y: number,
  n: number,
  baseAngle: number,
  spread: number,
  speed: [number, number],
  color: string,
  size: number,
  delay = 0,
): void {
  for (let i = 0; i < n; i++) {
    const a = baseAngle + rand(-spread, spread);
    const v = rand(speed[0], speed[1]);
    ps.spawn({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rand(0.18, 0.42),
      size: size * rand(0.7, 1.2),
      drag: 5.5,
      color,
      delay,
    });
  }
}

export const fx = {
  /** Projectile hit on hull or armour. */
  impact(ps: ParticleSystem, x: number, y: number, o: ImpactOpts): void {
    const s = o.scale ?? 1;
    const back = Math.atan2(-o.dirY, -o.dirX);
    ps.spawn({ kind: 'flare', sheet: 'flare', x, y, life: o.crit ? 0.16 : 0.1, size: (o.crit ? 120 : 70) * s, color: o.color, rot: rand(-0.4, 0.4) });
    ps.spawn({ kind: 'glow', x, y, life: 0.22, size: (o.crit ? 46 : 28) * s, color: o.color, alpha: 0.9 });
    sparks(ps, x, y, o.crit ? 12 : 7, back, 1.0, [160 * s, 420 * s], o.color, 2.2 * s);
    for (let i = 0; i < (o.crit ? 4 : 2); i++) {
      ps.spawn({ kind: 'ember', x, y, vx: rand(-60, 60) * s, vy: rand(-60, 60) * s, life: rand(0.3, 0.6), size: rand(4, 7) * s, drag: 3, color: '#ffb35a' });
    }
    if (o.crit) {
      ps.spawn({ kind: 'flipbook', sheet: 'shockwave', x, y, life: 0.32, size: 90 * s, color: o.color, rot: rand(0, 6.28) });
      ps.spawn({ kind: 'smoke', sheet: 'smoke', x, y, vx: rand(-12, 12), vy: rand(-12, 12), life: 0.9, size: 36 * s, growth: 18 * s, color: '#6b7280', alpha: 0.55, layer: 'back' });
    }
  },

  /** Weapon discharge at a hardpoint, aimed along `angle`. */
  muzzle(ps: ParticleSystem, x: number, y: number, angle: number, color: string, scale = 1): void {
    ps.spawn({ kind: 'flare', sheet: 'flare', x, y, life: 0.07, size: 44 * scale, color, rot: angle });
    ps.spawn({ kind: 'glow', x, y, life: 0.1, size: 18 * scale, color, alpha: 0.85 });
    sparks(ps, x, y, 2, angle, 0.25, [220 * scale, 380 * scale], color, 1.4 * scale);
  },

  /** Full fireball: flash, baked volumetric fireball, tinted shockwave, sparks, embers, debris, lingering smoke. */
  explosion(ps: ParticleSystem, x: number, y: number, o: BlastOpts = {}): void {
    const s = o.scale ?? 1;
    const d = o.delay ?? 0;
    const tint = o.color ?? '#ffb35a';
    ps.spawn({ kind: 'glow', x, y, life: 0.32, size: 70 * s, color: '#ffcf8a', alpha: 0.8, delay: d });
    ps.spawn({ kind: 'flare', sheet: 'flare', x, y, life: 0.14, size: 140 * s, color: '#fff1d6', rot: rand(-0.3, 0.3), delay: d });
    ps.spawn({ kind: 'flipbook', sheet: pick(FIREBALLS), x, y, life: rand(0.95, 1.15), size: 150 * s, rot: rand(0, 6.28), delay: d });
    ps.spawn({ kind: 'flipbook', sheet: 'shockwave', x, y, life: 0.45, size: 185 * s, color: tint, rot: rand(0, 6.28), alpha: 0.5, delay: d });
    sparks(ps, x, y, 14, 0, Math.PI, [220 * s, 560 * s], '#ffb35a', 2.6 * s, d);
    for (let i = 0; i < 8; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(40, 150) * s;
      ps.spawn({ kind: 'ember', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.6, 1.3), size: rand(3, 6) * s, drag: 1.6, color: '#ff8a2a', delay: d });
    }
    if (o.debris) {
      for (let i = 0; i < 5; i++) {
        const a = rand(0, Math.PI * 2);
        const v = rand(70, 190) * s;
        ps.spawn({
          kind: 'debris',
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: rand(1.1, 1.8),
          size: rand(18, 30) * s,
          drag: 0.9,
          rot: rand(0, 6.28),
          spin: rand(-5, 5),
          variant: Math.floor(rand(0, 8)),
          delay: d,
        });
      }
    }
    for (let i = 0; i < 2; i++) {
      ps.spawn({
        kind: 'smoke',
        sheet: 'smoke',
        x: x + rand(-14, 14) * s,
        y: y + rand(-14, 14) * s,
        vx: rand(-14, 14),
        vy: rand(-14, 14),
        life: rand(1.1, 1.5),
        size: 50 * s,
        growth: 24 * s,
        rot: rand(0, 6.28),
        spin: rand(-0.5, 0.5),
        color: '#5b6170',
        alpha: 0.55,
        layer: 'back',
        delay: d + 0.22,
      });
    }
  },

  /** Ship destruction: staggered secondary blasts across the hull, then the main detonation. */
  deathChain(ps: ParticleSystem, x: number, y: number, radius: number, o: BlastOpts = {}): number {
    const s = o.scale ?? 1;
    const steps = [0, 0.11, 0.24, 0.36];
    steps.forEach((delay) => {
      const a = rand(0, Math.PI * 2);
      const r = rand(0.25, 0.75) * radius;
      fx.explosion(ps, x + Math.cos(a) * r, y + Math.sin(a) * r, { scale: s * rand(0.38, 0.5), color: o.color, delay });
    });
    const finale = 0.5;
    fx.explosion(ps, x, y, { scale: s * 1.25, debris: true, color: o.color, delay: finale });
    return finale;
  },

  /** Energy deflected by a shield: tinted flash, small ripple, sparks skating along the surface. */
  shieldHit(ps: ParticleSystem, x: number, y: number, color: string, scale = 1): void {
    ps.spawn({ kind: 'flare', sheet: 'flare', x, y, life: 0.12, size: 80 * scale, color });
    ps.spawn({ kind: 'flipbook', sheet: 'shockwave', x, y, life: 0.3, size: 70 * scale, color, alpha: 0.8 });
    sparks(ps, x, y, 4, 0, Math.PI, [120 * scale, 260 * scale], color, 1.6 * scale);
  },

  /** Hull breach smoke + an occasional spark, for ships below half health. */
  damageSmoke(ps: ParticleSystem, x: number, y: number, driftX: number, driftY: number, heavy: boolean, scale = 1): void {
    ps.spawn({
      kind: 'smoke',
      sheet: 'smoke',
      x,
      y,
      vx: driftX + rand(-8, 8),
      vy: driftY + rand(-8, 8),
      life: rand(0.9, 1.4),
      size: (heavy ? 26 : 18) * scale,
      growth: 22 * scale,
      rot: rand(0, 6.28),
      spin: rand(-0.8, 0.8),
      color: heavy ? '#3f434c' : '#6b7280',
      alpha: heavy ? 0.75 : 0.5,
      layer: 'back',
    });
    if (heavy && Math.random() < 0.5) {
      ps.spawn({ kind: 'ember', x, y, vx: driftX + rand(-30, 30), vy: driftY + rand(-30, 30), life: 0.5, size: 5 * scale, drag: 2, color: '#ff7a1a' });
    }
  },

  /** Hyperspace jump / warp-in flash. */
  warpFlash(ps: ParticleSystem, x: number, y: number, color: string, scale = 1): void {
    ps.spawn({ kind: 'flare', sheet: 'flare', x, y, life: 0.28, size: 200 * scale, color });
    ps.spawn({ kind: 'glow', x, y, life: 0.4, size: 70 * scale, color, alpha: 0.9 });
    ps.spawn({ kind: 'flipbook', sheet: 'shockwave', x, y, life: 0.45, size: 160 * scale, color, alpha: 0.85 });
  },

  /** Rock / ice / salvage chunk breaking free: dust cloud, grit sparks and a few tumbling fragments. */
  dustBurst(ps: ParticleSystem, x: number, y: number, dust: string, grit: string, scale = 1): void {
    for (let i = 0; i < 3; i++) {
      ps.spawn({
        kind: 'smoke',
        sheet: 'smoke',
        x: x + rand(-10, 10) * scale,
        y: y + rand(-10, 10) * scale,
        vx: rand(-30, 10),
        vy: rand(-24, 24),
        life: rand(0.9, 1.4),
        size: 40 * scale,
        growth: 40 * scale,
        rot: rand(0, 6.28),
        color: dust,
        alpha: 0.65,
      });
    }
    sparks(ps, x, y, 9, Math.PI, 1.1, [120 * scale, 330 * scale], grit, 2 * scale);
    ps.spawn({ kind: 'glow', x, y, life: 0.3, size: 40 * scale, color: grit, alpha: 0.7 });
  },
};
