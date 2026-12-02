import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ShipModuleFamily, ShipPaintScheme } from '../../types/game';
import { moduleSpriteScale, SHIP_MODULES } from '../../data/shipEvolution';
import { SHIP_PAINT_SCHEMES } from '../../data/shipParts';
import { applyPaint, disposeInstance, loadModelInstance, tameEmissive } from './hangarScene';

/**
 * Renders the player's ACTUAL flagship (hull + mounted parts + paint) from the baked 3D models into
 * a 2D canvas at the exact pixel size it is shown at, nose pointing up. Canvas scenes (skill stage,
 * combat arena) draw this instead of the pre-baked 1024px sprites, so the hero is crisp and matches
 * the Ship Builder 1:1. Results are cached per loadout + size.
 */

export interface HeroLoadout {
  hullTier: number;
  visualTiers: Partial<Record<ShipModuleFamily, number>>;
  paint: ShipPaintScheme;
}

const SIZE_BUCKET = 16;
const MAX_CACHE = 12;
const cache = new Map<string, HTMLCanvasElement>();
const pending = new Set<string>();

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.OrthographicCamera | null = null;

function ensureRenderer(): { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.OrthographicCamera } | null {
  if (renderer && scene && camera) return { renderer, scene, camera };
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    return null; // no WebGL: callers keep using the 2D sprites
  }
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.75;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f1a2c, 0.7));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
  key.position.set(-4, 10, -3); // top-left light, as in the baked sprites
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7dd3fc, 0.9);
  rim.position.set(5, 4, 6);
  scene.add(rim);
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  return { renderer, scene, camera };
}

function loadoutKey(l: HeroLoadout, px: number): string {
  const mods = SHIP_MODULES.map((m) => l.visualTiers[m.family] ?? 0).join('');
  return `${l.hullTier}|${mods}|${l.paint}|${px}`;
}

async function renderSnapshot(l: HeroLoadout, px: number, key: string): Promise<void> {
  const ctx = ensureRenderer();
  if (!ctx) return;
  const families = SHIP_MODULES.filter((m) => (l.visualTiers[m.family] ?? 0) > 0).map((m) => m.family);
  const [hull, ...mods] = await Promise.all([
    loadModelInstance(`assets/models/ship/hull_t${l.hullTier}.glb`),
    ...families.map((f) => loadModelInstance(`assets/models/ship/mod_${f}_${Math.min(3, l.visualTiers[f] ?? 1)}.glb`)),
  ]);
  if (!hull) return;

  const root = new THREE.Group();
  const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === l.paint);
  applyPaint(hull, paintDef?.threeTintHex != null ? new THREE.Color(paintDef.threeTintHex) : null);
  tameEmissive(hull);
  root.add(hull);
  for (const m of mods) {
    if (!m) continue;
    m.scale.setScalar(moduleSpriteScale(l.hullTier));
    tameEmissive(m);
    root.add(m);
  }
  ctx.scene.add(root);

  // Top-down framing (slight tilt like the sprite camera); glTF nose points to -Z => image up.
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const half = Math.max(size.x, size.z) / 2 * 1.06;
  const cam = ctx.camera;
  cam.left = -half;
  cam.right = half;
  cam.top = half;
  cam.bottom = -half;
  cam.position.set(center.x, center.y + 20, center.z + 1.4);
  cam.up.set(0, 0, -1);
  cam.lookAt(center);
  cam.updateProjectionMatrix();

  ctx.renderer.setSize(px, px, false);
  ctx.renderer.render(ctx.scene, cam);
  const out = document.createElement('canvas');
  out.width = px;
  out.height = px;
  out.getContext('2d')?.drawImage(ctx.renderer.domElement, 0, 0);

  ctx.scene.remove(root);
  disposeInstance(hull);
  mods.forEach((m) => m && disposeInstance(m));

  cache.set(key, out);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value as string);
}

/**
 * Returns the crisp hero snapshot for this loadout at `displayPx` CSS pixels (the image is tightly
 * framed: the ship spans the whole square), or null while it is being rendered.
 */
export function getHeroSnapshot(l: HeroLoadout, displayPx: number): HTMLCanvasElement | null {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.max(64, Math.min(1024, Math.ceil((displayPx * dpr) / SIZE_BUCKET) * SIZE_BUCKET));
  const key = loadoutKey(l, px);
  const hit = cache.get(key);
  if (hit) return hit;
  if (!pending.has(key)) {
    pending.add(key);
    renderSnapshot(l, px, key).finally(() => pending.delete(key));
  }
  // While the new size renders, reuse any snapshot of the same loadout
  const prefix = key.slice(0, key.lastIndexOf('|') + 1);
  for (const [k, v] of cache) if (k.startsWith(prefix)) return v;
  return null;
}
