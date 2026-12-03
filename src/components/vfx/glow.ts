/**
 * Cheap additive light primitives. Everything here draws with 'lighter' compositing from cached
 * gradient sprites, so glows stack like real light without Canvas shadowBlur's per-frame Gaussian cost.
 */

const glowCache = new Map<string, HTMLCanvasElement>();
const GLOW_RES = 128;

/** Parse #rgb / #rrggbb into an "r, g, b" string for rgba(). */
export function rgbOf(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return '255, 255, 255';
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function glowSprite(color: string): HTMLCanvasElement {
  const hit = glowCache.get(color);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = GLOW_RES;
  const g = c.getContext('2d');
  if (g) {
    const r = GLOW_RES / 2;
    const rgb = rgbOf(color);
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.12, `rgba(${rgb}, 0.9)`);
    grad.addColorStop(0.4, `rgba(${rgb}, 0.32)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, GLOW_RES, GLOW_RES);
  }
  glowCache.set(color, c);
  return c;
}

export function drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha = 1): void {
  if (radius <= 0.5 || alpha <= 0.01) return;
  const prevOp = ctx.globalCompositeOperation;
  const prevA = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(glowSprite(color), x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalCompositeOperation = prevOp;
  ctx.globalAlpha = prevA;
}

export interface BeamStyle {
  color: string;
  /** Core width in px. */
  width: number;
  /** Seconds, for flicker. */
  t: number;
  intensity?: number;
  /** Transverse wobble amplitude in px (0 = rigid laser). */
  wobble?: number;
  /** Phase offset so twin beams don't flicker in sync. */
  phase?: number;
}

/** Layered additive beam: wide bloom, coloured body, white-hot core, glows at muzzle and impact. */
export function drawBeam(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, s: BeamStyle): void {
  const k = s.intensity ?? 1;
  const ph = s.phase ?? 0;
  const flick = 0.86 + 0.14 * Math.sin(s.t * 47 + ph) * Math.sin(s.t * 23 + ph * 1.7);
  const wob = s.wobble ?? 0;
  const rgb = rgbOf(s.color);
  const path = () => {
    ctx.beginPath();
    if (!wob) {
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      return;
    }
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const segs = 16;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const off = Math.sin(f * Math.PI) * wob * (Math.sin(s.t * 29 + f * 13 + ph) * 0.6 + Math.sin(s.t * 11 + f * 5) * 0.4);
      const px = x0 + dx * f + nx * off;
      const py = y0 + dy * f + ny * off;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  };
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Additive layers sum, so the coloured body stays moderate and the white core thin;
  // otherwise everything saturates to a colourless white line.
  const layers: Array<[number, string]> = [
    [s.width * 5, `rgba(${rgb}, ${(0.08 * k).toFixed(3)})`],
    [s.width * 2.2, `rgba(${rgb}, ${(0.24 * k * flick).toFixed(3)})`],
    [s.width * 1.05, `rgba(${rgb}, ${(0.5 * k).toFixed(3)})`],
    [Math.max(0.8, s.width * 0.28), `rgba(255, 250, 235, ${(0.7 * k * flick).toFixed(3)})`],
  ];
  for (const [lw, style] of layers) {
    ctx.lineWidth = lw * flick;
    ctx.strokeStyle = style;
    path();
    ctx.stroke();
  }
  ctx.restore();
  drawGlow(ctx, x0, y0, s.width * 3.2, s.color, 0.8 * k);
  drawGlow(ctx, x1, y1, s.width * (4.2 + 1.2 * flick), s.color, 0.95 * k);
}

/**
 * Engine exhaust plume pointing along `angle` (radians, 0 = +x): additive teardrop body, hot white
 * core and a soft nozzle glow, with subtle turbulence flicker.
 */
export function drawPlume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  color: string,
  t: number,
  seed = 0,
): void {
  const rgb = rgbOf(color);
  const flick = 0.9 + 0.1 * Math.sin(t * 41 + seed) + 0.05 * Math.sin(t * 97 + seed * 3);
  const len = length * flick;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';
  const body = ctx.createLinearGradient(0, 0, len, 0);
  body.addColorStop(0, `rgba(${rgb}, 0.85)`);
  body.addColorStop(0.45, `rgba(${rgb}, 0.32)`);
  body.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -width);
  ctx.quadraticCurveTo(len * 0.35, -width * 0.9, len, 0);
  ctx.quadraticCurveTo(len * 0.35, width * 0.9, 0, width);
  ctx.closePath();
  ctx.fill();
  const core = ctx.createLinearGradient(0, 0, len * 0.45, 0);
  core.addColorStop(0, 'rgba(255, 255, 250, 0.95)');
  core.addColorStop(1, 'rgba(255, 255, 250, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(0, -width * 0.45);
  ctx.quadraticCurveTo(len * 0.2, -width * 0.4, len * 0.45, 0);
  ctx.quadraticCurveTo(len * 0.2, width * 0.4, 0, width * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawGlow(ctx, x, y, width * 3.4, color, 0.55 * flick);
}
