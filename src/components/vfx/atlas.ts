/**
 * Blender-baked VFX sprite sheets (blender/scripts/bake_vfx.py) and helpers to draw / tint them.
 */
export type SheetKey = 'explosion_a' | 'explosion_b' | 'smoke' | 'shockwave' | 'flare' | 'debris';

export interface SheetDef {
  src: string;
  cols: number;
  rows: number;
  frames: number;
  /** Emissive light sprite (alpha = brightness), composited with 'lighter' instead of source-over. */
  additive: boolean;
}

export const SHEETS: Record<SheetKey, SheetDef> = {
  explosion_a: { src: 'assets/baked/vfx/explosion_a.webp', cols: 6, rows: 6, frames: 36, additive: false },
  explosion_b: { src: 'assets/baked/vfx/explosion_b.webp', cols: 6, rows: 6, frames: 36, additive: false },
  smoke: { src: 'assets/baked/vfx/smoke.webp', cols: 4, rows: 4, frames: 16, additive: false },
  shockwave: { src: 'assets/baked/vfx/shockwave.webp', cols: 4, rows: 4, frames: 16, additive: true },
  flare: { src: 'assets/baked/vfx/flare.webp', cols: 1, rows: 1, frames: 1, additive: true },
  debris: { src: 'assets/baked/vfx/debris.webp', cols: 4, rows: 2, frames: 8, additive: false },
};

export function frameIndex(def: SheetDef, progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  return Math.min(def.frames - 1, Math.floor(p * def.frames));
}

export interface FrameRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function frameRect(def: SheetDef, index: number, imgW: number, imgH: number): FrameRect {
  const sw = imgW / def.cols;
  const sh = imgH / def.rows;
  const i = Math.max(0, Math.min(def.frames - 1, index));
  return { sx: (i % def.cols) * sw, sy: Math.floor(i / def.cols) * sh, sw, sh };
}

const images: Partial<Record<SheetKey, HTMLImageElement>> = {};

export function getSheet(key: SheetKey): HTMLImageElement | null {
  let img = images[key];
  if (!img) {
    img = new Image();
    img.onerror = () => {
      delete images[key];
    };
    img.src = SHEETS[key].src;
    images[key] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Start downloading every sheet so the first explosion never pops in late. */
export function preloadSheets(): void {
  (Object.keys(SHEETS) as SheetKey[]).forEach((k) => getSheet(k));
}

const tinted = new Map<string, HTMLCanvasElement>();

/**
 * Colour-graded copy of a sheet, tinted on its visible pixels only ('source-atop') so transparent
 * areas stay transparent. Additive sheets get a share of the original added back to keep a white-hot core.
 */
export function getTintedSheet(key: SheetKey, color: string): HTMLCanvasElement | HTMLImageElement | null {
  const img = getSheet(key);
  if (!img) return null;
  const id = `${key}|${color}`;
  const hit = tinted.get(id);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d');
  if (!g) return img;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  g.globalAlpha = SHEETS[key].additive ? 0.82 : 0.72;
  g.fillRect(0, 0, c.width, c.height);
  if (SHEETS[key].additive) {
    // keep the white-hot core: add back a fraction of the original luminance
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.35;
    g.drawImage(img, 0, 0);
  }
  tinted.set(id, c);
  return c;
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource & { width: number; height: number },
  def: SheetDef,
  index: number,
  x: number,
  y: number,
  size: number,
  rot = 0,
): void {
  const r = frameRect(def, index, source.width, source.height);
  if (rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.drawImage(source, r.sx, r.sy, r.sw, r.sh, -size / 2, -size / 2, size, size);
    ctx.restore();
  } else {
    ctx.drawImage(source, r.sx, r.sy, r.sw, r.sh, x - size / 2, y - size / 2, size, size);
  }
}
