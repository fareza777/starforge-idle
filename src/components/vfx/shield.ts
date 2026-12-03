/**
 * Draws a sleek AAA volumetric Hexagonal Holographic Deflector Shield Dome
 * with Fresnel rim glow, clipped drifting hex honeycomb lattice, subtle energy flow arcs,
 * and a localized directional impact ripple when absorbing hostile weapon hits!
 */
export function drawHexEnergyShield(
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
