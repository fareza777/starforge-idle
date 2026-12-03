/**
 * Trauma-based camera rig (the standard "trauma squared" shake model):
 * impacts add trauma, shake magnitude is trauma², motion is smooth layered sines instead of
 * per-frame random jitter, plus hit-stop (brief time dilation) and zoom punch.
 */
export interface CameraRigOptions {
  seed?: number;
  /** Max positional shake in CSS px at full trauma. */
  maxOffset?: number;
  /** Max roll in radians at full trauma. */
  maxRoll?: number;
  /** Trauma lost per second. */
  decay?: number;
}

export interface CameraShake {
  x: number;
  y: number;
  roll: number;
}

const HIT_STOP_SCALE = 0.06;

export class CameraRig {
  trauma = 0;
  private stopLeft = 0;
  private punchAmt = 0;
  private time = 0;
  private readonly seed: number;
  private readonly maxOffset: number;
  private readonly maxRoll: number;
  private readonly decay: number;

  constructor(opts: CameraRigOptions = {}) {
    this.seed = opts.seed ?? Math.random() * 100;
    this.maxOffset = opts.maxOffset ?? 9;
    this.maxRoll = opts.maxRoll ?? 0.012;
    this.decay = opts.decay ?? 1.4;
  }

  addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  hitStop(seconds: number): void {
    this.stopLeft = Math.max(this.stopLeft, seconds);
  }

  punch(amount: number): void {
    this.punchAmt = Math.max(this.punchAmt, amount);
  }

  /** Advance with real (unscaled) time; returns the time scale the scene should simulate at. */
  step(realDt: number): number {
    const scale = this.stopLeft > 0 ? HIT_STOP_SCALE : 1;
    this.stopLeft = Math.max(0, this.stopLeft - realDt);
    this.time += realDt;
    this.trauma = Math.max(0, this.trauma - this.decay * realDt);
    this.punchAmt *= Math.pow(0.002, realDt);
    if (this.punchAmt < 1e-4) this.punchAmt = 0;
    return scale;
  }

  shake(): CameraShake {
    const k = this.trauma * this.trauma;
    if (k <= 0) return { x: 0, y: 0, roll: 0 };
    const t = this.time * 26;
    return {
      x: this.maxOffset * k * smoothNoise(t, this.seed),
      y: this.maxOffset * k * smoothNoise(t, this.seed + 17.3),
      roll: this.maxRoll * k * smoothNoise(t * 0.7, this.seed + 41.9),
    };
  }

  zoom(): number {
    return 1 + this.punchAmt;
  }

  /** Apply shake + zoom around the viewport centre (call inside ctx.save/restore). */
  apply(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const s = this.shake();
    const z = this.zoom();
    ctx.translate(w / 2 + s.x, h / 2 + s.y);
    if (s.roll) ctx.rotate(s.roll);
    if (z !== 1) ctx.scale(z, z);
    ctx.translate(-w / 2, -h / 2);
  }
}

/** Smooth pseudo-noise in [-1, 1]: three incommensurate sines. */
function smoothNoise(t: number, seed: number): number {
  return (
    Math.sin(t * 1.0 + seed) * 0.5 +
    Math.sin(t * 2.31 + seed * 1.7) * 0.3 +
    Math.sin(t * 4.17 + seed * 2.9) * 0.2
  );
}
