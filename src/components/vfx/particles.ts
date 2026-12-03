import type { SheetKey } from './atlas';

/**
 * Bounded particle pool shared by the battle arena and skill stages.
 * Simulation is pure data (testable); drawing lives in render.ts.
 */
export type ParticleKind =
  | 'spark' // hot streak stretched along velocity (additive)
  | 'ember' // soft glowing mote (additive)
  | 'smoke' // smoke flipbook puff (alpha)
  | 'debris' // tumbling hull-plate sprite (alpha)
  | 'flipbook' // one-shot sheet animation, e.g. explosion (alpha or additive per sheet)
  | 'flare' // star flare flash (additive)
  | 'glow'; // big soft light bloom (additive)

export type ParticleLayer = 'back' | 'front';

export interface ParticleSpec {
  kind: ParticleKind;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  life: number;
  size: number;
  /** px per second added to size (smoke billows, flares shrink with negative values). */
  growth?: number;
  /** Exponential velocity damping per second. */
  drag?: number;
  gravity?: number;
  rot?: number;
  spin?: number;
  color?: string;
  alpha?: number;
  sheet?: SheetKey;
  /** Fixed frame for static atlases (debris shard index). */
  variant?: number;
  layer?: ParticleLayer;
  /** Seconds to wait before appearing (staggered chain explosions). */
  delay?: number;
}

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  growth: number;
  drag: number;
  gravity: number;
  rot: number;
  spin: number;
  color: string;
  alpha: number;
  sheet?: SheetKey;
  variant: number;
  layer: ParticleLayer;
  delay: number;
}

const HERO_KINDS: ReadonlySet<ParticleKind> = new Set<ParticleKind>(['flipbook', 'flare', 'debris', 'glow']);

export class ParticleSystem {
  private readonly pool: Particle[] = [];

  constructor(private readonly capacity: number) {}

  get count(): number {
    return this.pool.length;
  }

  alive(): readonly Particle[] {
    return this.pool;
  }

  /** Returns false when the pool is full and nothing cheaper could be evicted. */
  spawn(spec: ParticleSpec): boolean {
    if (this.pool.length >= this.capacity) {
      if (!HERO_KINDS.has(spec.kind) || !this.evictCosmetic()) return false;
    }
    this.pool.push({
      kind: spec.kind,
      x: spec.x,
      y: spec.y,
      vx: spec.vx ?? 0,
      vy: spec.vy ?? 0,
      age: 0,
      life: Math.max(0.01, spec.life),
      size: spec.size,
      growth: spec.growth ?? 0,
      drag: spec.drag ?? 0,
      gravity: spec.gravity ?? 0,
      rot: spec.rot ?? 0,
      spin: spec.spin ?? 0,
      color: spec.color ?? '#ffffff',
      alpha: spec.alpha ?? 1,
      sheet: spec.sheet,
      variant: spec.variant ?? 0,
      layer: spec.layer ?? 'front',
      delay: spec.delay ?? 0,
    });
    return true;
  }

  update(dt: number): void {
    for (let i = this.pool.length - 1; i >= 0; i--) {
      const p = this.pool[i];
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.age += dt;
      if (p.age >= p.life) {
        this.removeAt(i);
        continue;
      }
      if (p.drag) {
        const k = Math.exp(-p.drag * dt);
        p.vx *= k;
        p.vy *= k;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.size = Math.max(0, p.size + p.growth * dt);
    }
  }

  clear(): void {
    this.pool.length = 0;
  }

  private evictCosmetic(): boolean {
    let victim = -1;
    let oldest = -1;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (HERO_KINDS.has(p.kind)) continue;
      const progress = p.age / p.life;
      if (progress > oldest) {
        oldest = progress;
        victim = i;
      }
    }
    if (victim < 0) return false;
    this.removeAt(victim);
    return true;
  }

  private removeAt(i: number): void {
    const last = this.pool.pop();
    if (last && i < this.pool.length) this.pool[i] = last;
  }
}
