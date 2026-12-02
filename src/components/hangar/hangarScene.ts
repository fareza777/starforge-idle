import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const PAD_Y = -1.95;

/** Disposable drydock: renderer, post FX, lighting rig, gantry and animated props. */
export interface HangarStage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  rimLight: THREE.DirectionalLight;
  flashLight: THREE.PointLight;
  shipRoot: THREE.Group;
  shieldDome: THREE.Group;
  scanRing: THREE.Mesh;
  sparks: { pts: THREE.Points; vels: Float32Array; age: number };
  exhaust: THREE.Points;
  beacons: THREE.Mesh[];
  pad: THREE.Group;
  resize: (w: number, h: number) => void;
  dispose: () => void;
}

function makeBackdropTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 512;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#04070e');
  grad.addColorStop(0.55, '#0b1628');
  grad.addColorStop(1, '#03060c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPad(scene: THREE.Scene): { pad: THREE.Group; beacons: THREE.Mesh[] } {
  const pad = new THREE.Group();
  pad.position.y = PAD_Y;

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x0a111e, metalness: 0.75, roughness: 0.38 });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.35, 0.24, 6), deckMat);
  deck.receiveShadow = true;
  pad.add(deck);

  // Recessed inner plate with radial panel seams
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.05, 6), new THREE.MeshStandardMaterial({ color: 0x111c2e, metalness: 0.6, roughness: 0.45 }));
  inner.position.y = 0.13;
  inner.receiveShadow = true;
  pad.add(inner);
  for (let i = 0; i < 6; i++) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 2.2), new THREE.MeshBasicMaterial({ color: 0x1e3a5f }));
    seam.position.y = 0.16;
    seam.rotation.y = (i * Math.PI) / 3;
    pad.add(seam);
  }

  // Emissive trim ring (blooms softly)
  const trim = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0x1f6f99 }));
  trim.rotation.x = Math.PI / 2;
  trim.rotation.z = Math.PI / 6;
  trim.position.y = 0.13;
  pad.add(trim);

  const beacons: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + Math.PI / 6;
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.12), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xf6c445, transparent: true }));
    beacon.position.set(Math.cos(ang) * 2.86, 0.16, Math.sin(ang) * 2.86);
    beacon.rotation.y = -ang + Math.PI / 2;
    pad.add(beacon);
    beacons.push(beacon);
  }

  // Shadow catcher just above the deck
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.ShadowMaterial({ opacity: 0.55 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = 0.17;
  catcher.receiveShadow = true;
  pad.add(catcher);

  // Holographic floor grid fading into the dark
  const grid = new THREE.GridHelper(26, 52, 0x1d4ed8, 0x0f2747);
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.22;
  grid.position.y = -0.12;
  pad.add(grid);

  scene.add(pad);
  return { pad, beacons };
}

/** Twin maintenance gantries flanking the pad, with clamp arms and warning lamps. */
function buildGantry(scene: THREE.Scene): void {
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a3547, metalness: 0.85, roughness: 0.32 });
  const hazardMat = new THREE.MeshStandardMaterial({ color: 0xc28b19, metalness: 0.4, roughness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x9a3d0c });
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(side * 4.3, PAD_Y, -0.6);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.6, 0.34), frameMat);
    pillar.position.y = 2.3;
    pillar.castShadow = true;
    g.add(pillar);
    for (let k = 0; k < 5; k++) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), frameMat);
      brace.position.set(side * -0.17, 0.6 + k * 0.85, 0.17);
      brace.rotation.z = side * 0.5;
      g.add(brace);
    }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.26), frameMat);
    arm.position.set(side * -0.8, 3.1, 0);
    arm.castShadow = true;
    g.add(arm);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.27), hazardMat);
    stripe.position.set(side * -0.9, 3.0, 0);
    g.add(stripe);
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.5, 10), frameMat);
    clamp.position.set(side * -1.55, 2.82, 0);
    g.add(clamp);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lampMat);
    lamp.position.set(0, 4.66, 0);
    g.add(lamp);
    const spot = new THREE.SpotLight(0x9bd4ff, 2.5, 12, 0.5, 0.6, 1.4);
    spot.position.set(side * -1.5, 3.0, 0.4);
    spot.target.position.set(0, -1.3, 0);
    g.add(spot);
    g.add(spot.target);
    scene.add(g);
  }
}

function buildShieldDome(): THREE.Group {
  const shieldGroup = new THREE.Group();
  shieldGroup.visible = false;
  const domeGeo = new THREE.IcosahedronGeometry(1, 3);
  const shell = new THREE.Mesh(
    domeGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3, roughness: 0.1, transparent: true, opacity: 0.025, depthWrite: false })
  );
  shell.scale.set(1, 1, 1);
  shieldGroup.add(shell);
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(domeGeo, 1),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending })
  );
  wire.scale.set(1.005, 1.005, 1.005);
  shieldGroup.add(wire);
  return shieldGroup;
}

export function createHangarStage(container: HTMLElement): HangarStage {
  const w = Math.max(1, container.clientWidth);
  const h = Math.max(1, container.clientHeight);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = makeBackdropTexture();
  scene.fog = new THREE.Fog(0x050a14, 14, 30);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  room.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.6;

  const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
  camera.position.set(0, 3.9, 7.8);

  // Studio rig: warm key with soft shadows, cool fill, paint-coloured rim
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x0b1626, 0.55));
  const key = new THREE.DirectionalLight(0xfff4e6, 1.8);
  key.position.set(5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x7dd3fc, 1.1);
  fill.position.set(-7, 4, -4);
  scene.add(fill);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
  rimLight.position.set(0, 3, -8);
  scene.add(rimLight);
  const flashLight = new THREE.PointLight(0x38bdf8, 0, 14);
  flashLight.position.set(0, 1.8, 0);
  scene.add(flashLight);

  const { pad, beacons } = buildPad(scene);
  buildGantry(scene);

  const shipRoot = new THREE.Group();
  scene.add(shipRoot);
  const shieldDome = buildShieldDome();
  scene.add(shieldDome);

  // Scan sweep ring (plays on every assembly change)
  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 2.75, 64),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scanRing.rotation.x = Math.PI / 2;
  scene.add(scanRing);

  // Engine exhaust motes
  const exCount = 70;
  const exPos = new Float32Array(exCount * 3);
  for (let i = 0; i < exCount; i++) {
    exPos[i * 3] = (Math.random() - 0.5) * 1.2;
    exPos[i * 3 + 1] = (Math.random() - 0.5) * 0.2;
    exPos[i * 3 + 2] = 1.6 + Math.random() * 2.4;
  }
  const exGeo = new THREE.BufferGeometry();
  exGeo.setAttribute('position', new THREE.BufferAttribute(exPos, 3));
  const exhaust = new THREE.Points(exGeo, new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.05, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(exhaust);

  // Welding sparks
  const spCount = 110;
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(spCount * 3), 3));
  const sparkPts = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xfde047, size: 0.09, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(sparkPts);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.12, 0.3, 0.985);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = (nw: number, nh: number) => {
    if (nw < 2 || nh < 2) return;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
    composer.setSize(nw, nh);
  };

  const dispose = () => {
    // Detach shipRoot first so we NEVER dispose shared BufferGeometries held in glbCache!
    scene.remove(shipRoot);
    disposeInstance(shipRoot);
    shipRoot.clear();

    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    });
    (scene.background as THREE.Texture | null)?.dispose();
    envRT.dispose();
    pmrem.dispose();
    composer.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
  };

  return {
    scene,
    camera,
    renderer,
    composer,
    bloom,
    rimLight,
    flashLight,
    shipRoot,
    shieldDome,
    scanRing,
    sparks: { pts: sparkPts, vels: new Float32Array(spCount * 3), age: 99 },
    exhaust,
    beacons,
    pad,
    resize,
    dispose,
  };
}

// ---------------- GLB cache: each model is downloaded & parsed once per session ----------------
const glbCache = new Map<string, Promise<THREE.Group | null>>();
const loader = new GLTFLoader();

/** Returns an independent copy (own materials) of a cached GLB scene. */
export async function loadModelInstance(url: string): Promise<THREE.Group | null> {
  let pending = glbCache.get(url);
  if (!pending) {
    pending = new Promise((resolve) =>
      loader.load(
        url,
        (g) => resolve(g.scene),
        undefined,
        (err) => {
          console.error('[Hangar] Failed to load GLB model:', url, err);
          glbCache.delete(url); // allow a retry on the next assembly instead of caching the failure
          resolve(null);
        }
      )
    );
    glbCache.set(url, pending);
  }
  const base = await pending;
  if (!base) return null;
  const copy = base.clone(true);
  copy.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const cloneMat = (m: THREE.Material): THREE.Material => {
      const cloned = m.clone();
      const sm = cloned as THREE.MeshStandardMaterial;
      // Ensure textures re-upload cleanly when mounted into a newly created WebGLRenderer
      for (const tex of [sm.map, sm.normalMap, sm.roughnessMap, sm.metalnessMap, sm.aoMap, sm.emissiveMap]) {
        if (tex) tex.needsUpdate = true;
      }
      return cloned;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(cloneMat) : cloneMat(mesh.material);
  });
  return copy;
}

/** Frees the per-instance material clones (geometry & textures stay shared in the cache). */
export function disposeInstance(obj: THREE.Object3D): void {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => m.dispose());
  });
}

/** Baked glow maps are authored for offline renders; cap them so bloom accents instead of blinding. */
export const MAX_EMISSIVE = 0.3;
export function tameEmissive(obj: THREE.Object3D): void {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const sm = m as THREE.MeshStandardMaterial;
      if (sm.emissive && sm.emissiveIntensity > MAX_EMISSIVE) sm.emissiveIntensity = MAX_EMISSIVE;
    }
  });
}

/** Paint coating: tints the hull's body materials (named "Body", else low-emissive ones). */
export function applyPaint(hull: THREE.Object3D, tint: THREE.Color | null): void {
  if (!tint) return;
  const bodyMats: THREE.MeshStandardMaterial[] = [];
  const fallback: THREE.MeshStandardMaterial[] = [];
  hull.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const sm = m as THREE.MeshStandardMaterial;
      if (!sm.color) continue;
      if (/body/i.test(sm.name)) bodyMats.push(sm);
      else if (!sm.emissiveMap && (!sm.emissiveIntensity || sm.emissiveIntensity < 0.5)) fallback.push(sm);
    }
  });
  for (const m of bodyMats.length > 0 ? bodyMats : fallback) m.color.lerp(tint, 0.55);
}
