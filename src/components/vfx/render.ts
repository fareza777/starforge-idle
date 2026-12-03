import { SHEETS, drawFrame, frameIndex, getSheet, getTintedSheet } from './atlas';
import { drawGlow, rgbOf } from './glow';
import type { Particle, ParticleLayer, ParticleSystem } from './particles';

const NEUTRAL = '#ffffff';

function sheetFor(p: Particle) {
  if (!p.sheet) return null;
  return p.color === NEUTRAL ? getSheet(p.sheet) : getTintedSheet(p.sheet, p.color);
}

/** Draw one layer of a particle system. Each kind picks its own blend mode. */
export function drawParticles(ctx: CanvasRenderingContext2D, ps: ParticleSystem, layer: ParticleLayer): void {
  const prevOp = ctx.globalCompositeOperation;
  const prevA = ctx.globalAlpha;
  for (const p of ps.alive()) {
    if (p.delay > 0 || p.layer !== layer) continue;
    const prog = p.age / p.life;
    const fade = 1 - prog;
    switch (p.kind) {
      case 'spark': {
        // hot streak stretched along velocity, cooling from white to its colour
        const speed = Math.hypot(p.vx, p.vy);
        if (speed < 1) break;
        const tail = Math.min(42, speed * 0.045) * (0.4 + 0.6 * fade);
        const ux = p.vx / speed;
        const uy = p.vy / speed;
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.globalAlpha = p.alpha * fade;
        ctx.strokeStyle = `rgba(${rgbOf(p.color)}, 0.9)`;
        ctx.lineWidth = p.size * (0.5 + 0.5 * fade);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - ux * tail, p.y - uy * tail);
        ctx.stroke();
        if (prog < 0.5) {
          ctx.strokeStyle = 'rgba(255, 250, 235, 0.95)';
          ctx.lineWidth = Math.max(0.6, p.size * 0.4);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - ux * tail * 0.5, p.y - uy * tail * 0.5);
          ctx.stroke();
        }
        break;
      }
      case 'ember':
        drawGlow(ctx, p.x, p.y, p.size * (0.6 + 0.4 * fade), p.color, p.alpha * Math.pow(fade, 1.3));
        break;
      case 'glow':
        drawGlow(ctx, p.x, p.y, p.size, p.color, p.alpha * fade * fade);
        break;
      case 'flare': {
        const src = sheetFor(p);
        if (!src) break;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = p.alpha * Math.pow(fade, 1.6);
        drawFrame(ctx, src, SHEETS.flare, 0, p.x, p.y, p.size, p.rot);
        break;
      }
      case 'smoke':
      case 'flipbook': {
        const src = sheetFor(p);
        if (!src || !p.sheet) break;
        const def = SHEETS[p.sheet];
        ctx.globalCompositeOperation = def.additive ? 'lighter' : 'source-over';
        // smoke eases in; fireballs thin out over their last 45% so spent smoke never reads as a hole
        const env = p.kind === 'smoke' ? Math.min(1, prog * 6) : prog > 0.55 ? 1 - ((prog - 0.55) / 0.45) * 0.65 : 1;
        ctx.globalAlpha = p.alpha * env;
        drawFrame(ctx, src, def, frameIndex(def, prog), p.x, p.y, p.size, p.rot);
        break;
      }
      case 'debris': {
        const src = getSheet('debris');
        if (!src) break;
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = p.alpha * (prog > 0.7 ? (1 - prog) / 0.3 : 1);
        drawFrame(ctx, src, SHEETS.debris, p.variant, p.x, p.y, p.size, p.rot);
        // glowing torn edge cools over the first half of its life
        if (prog < 0.55) drawGlow(ctx, p.x, p.y, p.size * 0.55, '#ff7a1a', 0.35 * (1 - prog / 0.55));
        break;
      }
    }
  }
  ctx.globalCompositeOperation = prevOp;
  ctx.globalAlpha = prevA;
}
