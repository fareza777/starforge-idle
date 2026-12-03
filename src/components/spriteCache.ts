/**
 * Crisp sprite downscaling & micro-sharpening for 2D canvas scenes.
 * Baked Blender sprites are 1024px; drawing them straight to ~100-220px in one drawImage call
 * aliases and blurs. Each sprite is halved progressively with high-quality smoothing down to a
 * supersampled mip for rotated draws, then lightly alpha-safe sharpened so ink outlines and
 * panel lines stay razor-sharp.
 */
const cache = new Map<string, HTMLCanvasElement>();
const SIZE_BUCKET = 8; // px; avoids re-rendering for tiny size jitter
const MAX_CACHE = 220;

function sharpenAlphaSafe(canvas: HTMLCanvasElement, strength: number): void {
  if (strength <= 0) return;
  try {
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    const w = canvas.width;
    const h = canvas.height;
    if (w < 4 || h < 4) return;
    const imgData = g.getImageData(0, 0, w, h);
    const src = imgData.data;
    const out = new Uint8ClampedArray(src);

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = (row + x) * 4;
        const a = src[i + 3];
        if (a < 16) continue;

        // Alpha-weighted 4-neighbor average prevents dark/bright halos along transparent edges
        const iL = i - 4;
        const iR = i + 4;
        const iU = i - w * 4;
        const iD = i + w * 4;
        const aL = src[iL + 3];
        const aR = src[iR + 3];
        const aU = src[iU + 3];
        const aD = src[iD + 3];
        const wSum = aL + aR + aU + aD;
        if (wSum < 64) continue;

        const inv = 1 / wSum;
        for (let c = 0; c < 3; c++) {
          const avg = (src[iL + c] * aL + src[iR + c] * aR + src[iU + c] * aU + src[iD + c] * aD) * inv;
          const val = src[i + c] + (src[i + c] - avg) * strength;
          out[i + c] = val < 0 ? 0 : val > 255 ? 255 : val;
        }
      }
    }
    imgData.data.set(out);
    g.putImageData(imgData, 0, 0);
  } catch {
    // Gracefully skip pixel sharpening if canvas readback is restricted (e.g. file:// origin)
  }
}

export function getCrispSprite(
  img: HTMLImageElement | HTMLCanvasElement,
  displayPx: number,
  options?: { key?: string; supersample?: number; sharpen?: number }
): CanvasImageSource {
  const isImage = img instanceof HTMLImageElement;
  const srcW = isImage ? img.naturalWidth : img.width;
  const srcH = isImage ? img.naturalHeight : img.height;
  if (srcW === 0 || srcH === 0) return img;
  if (isImage && !img.complete) return img;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const ss = options?.supersample ?? (dpr < 1.5 ? 1.5 : 1);
  const sharpenAmt = options?.sharpen ?? 0.28;
  const target = Math.max(SIZE_BUCKET, Math.ceil((displayPx * dpr * ss) / SIZE_BUCKET) * SIZE_BUCKET);
  if (target >= srcW) return img;

  const baseKey = options?.key ?? (isImage ? img.src : '');
  if (!baseKey) return img;
  const key = `${baseKey}|${target}|${sharpenAmt.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit) return hit;

  let src: CanvasImageSource = img;
  let w = srcW;
  let h = srcH;
  while (w / 2 >= target) {
    const c = document.createElement('canvas');
    c.width = Math.round(w / 2);
    c.height = Math.round(h / 2);
    const g = c.getContext('2d');
    if (!g) return img;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, c.width, c.height);
    src = c;
    w = c.width;
    h = c.height;
  }

  const out = document.createElement('canvas');
  out.width = target;
  out.height = Math.max(1, Math.round((target * srcH) / srcW));
  const g = out.getContext('2d');
  if (!g) return img;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, out.width, out.height);

  if (sharpenAmt > 0 && target < srcW * 0.85) {
    sharpenAlphaSafe(out, sharpenAmt);
  }

  cache.set(key, out);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value as string);
  return out;
}

const shipCompositeCache = new Map<string, HTMLCanvasElement>();

/**
 * Composites the Blender-baked hull sprite (with optional paint filter) and all equipped
 * modular attachment sprites into a single supersampled, alpha-safe sharpened offscreen canvas.
 * Avoids per-frame CSS filters & multi-layer overdraw while keeping crisp Blender ink outlines.
 */
export function getCrispShipComposite(params: {
  hullImg: HTMLImageElement;
  hullTier: number;
  paintId: string;
  paintFilter: string;
  modScale: number;
  modules: Array<{ family: string; tier: number; img: HTMLImageElement }>;
  displayPx: number;
}): HTMLCanvasElement {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  // Keep a crisp high-resolution composite (at least 384px, up to 1024px) so rotated 2D canvas
  // draws NEVER suffer double-resampling blur on hull panel lines or mounted 3D weapons!
  const ss = dpr < 1.5 ? 2.5 : 1.75;
  const target = Math.min(
    1024,
    Math.max(384, Math.ceil((params.displayPx * dpr * ss) / SIZE_BUCKET) * SIZE_BUCKET)
  );
  const modKey = params.modules.map((m) => `${m.family}:${m.tier}`).join(',');
  const key = `ship|t${params.hullTier}|${params.paintId}|${modKey}|${target}`;
  const hit = shipCompositeCache.get(key);
  if (hit) return hit;

  // Composite at full 1024px first so modules align & overlap cleanly, then downscale & sharpen once
  const fullSize = params.hullImg.naturalWidth || 1024;
  const full = document.createElement('canvas');
  full.width = fullSize;
  full.height = fullSize;
  const fg = full.getContext('2d');
  if (fg) {
    fg.imageSmoothingEnabled = true;
    fg.imageSmoothingQuality = 'high';
    fg.save();
    if (params.paintFilter && params.paintFilter !== 'none') {
      fg.filter = params.paintFilter;
    }
    fg.drawImage(params.hullImg, 0, 0, fullSize, fullSize);
    fg.restore();

    if (params.modules.length > 0) {
      fg.save();
      fg.translate(fullSize / 2, fullSize / 2);
      fg.scale(params.modScale, params.modScale);
      for (const m of params.modules) {
        if (m.img && m.img.complete && m.img.naturalWidth > 0) {
          fg.drawImage(m.img, -fullSize / 2, -fullSize / 2, fullSize, fullSize);
        }
      }
      fg.restore();
    }
  }

  // Step down progressively to target and apply gentle alpha-safe sharpening
  let src: HTMLCanvasElement = full;
  let w = fullSize;
  while (w / 2 >= target) {
    const nextW = Math.round(w / 2);
    const c = document.createElement('canvas');
    c.width = nextW;
    c.height = nextW;
    const g = c.getContext('2d');
    if (!g) break;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, nextW, nextW);
    src = c;
    w = nextW;
  }

  const out = document.createElement('canvas');
  out.width = target;
  out.height = target;
  const og = out.getContext('2d');
  if (og) {
    og.imageSmoothingEnabled = true;
    og.imageSmoothingQuality = 'high';
    og.drawImage(src, 0, 0, target, target);
    if (target < fullSize * 0.92) {
      sharpenAlphaSafe(out, 0.42);
    }
  }

  shipCompositeCache.set(key, out);
  if (shipCompositeCache.size > 24) {
    shipCompositeCache.delete(shipCompositeCache.keys().next().value as string);
  }
  return out;
}
