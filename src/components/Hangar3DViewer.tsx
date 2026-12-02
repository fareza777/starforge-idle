import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw, RotateCw, ScanLine, ZoomIn, ZoomOut } from 'lucide-react';
import { ShipModuleFamily, ShipPaintScheme } from '../types/game';
import { HULL_TIERS, moduleSpriteScale, SHIP_MODULES } from '../data/shipEvolution';
import { SHIP_PAINT_SCHEMES } from '../data/shipParts';
import { applyPaint, createHangarStage, disposeInstance, HangarStage, loadModelInstance, PAD_Y, tameEmissive } from './hangar/hangarScene';

interface Hangar3DViewerProps {
  hullTier: number;
  visualTiers?: Partial<Record<ShipModuleFamily, number>>; // 0..3 per family (equipped parts + core tuning)
  modules?: Partial<Record<ShipModuleFamily, number>>; // backward-compat fallback
  paint?: ShipPaintScheme;
  highlightTrigger: number; // assembly event: sparks, scan sweep, fly-in of new parts
  focusFamily?: ShipModuleFamily | null; // hovered hardpoint: camera glides to it and it glows
}

const DEFAULT_CAM = new THREE.Vector3(0, 3.9, 7.8);
const FOCUS_COLOR = new THREE.Color(0x67e8f9);
const FLY_IN_SEC = 0.65;

interface MountedModule {
  family: ShipModuleFamily;
  obj: THREE.Object3D;
  flyIn: number; // seconds remaining of fly-in animation
  baseEmissive: Map<THREE.MeshStandardMaterial, { color: THREE.Color; intensity: number }>;
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function collectEmissive(obj: THREE.Object3D): MountedModule['baseEmissive'] {
  const map: MountedModule['baseEmissive'] = new Map();
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const sm = m as THREE.MeshStandardMaterial;
      if (sm.emissive) map.set(sm, { color: sm.emissive.clone(), intensity: sm.emissiveIntensity });
    }
  });
  return map;
}

/**
 * Interactive 3D Flagship Drydock: PBR-baked Blender hull + modular parts on a lit, shadowed pad
 * with bloom, maintenance gantries, hardpoint focus, part fly-in and scan-sweep assembly FX.
 */
export function Hangar3DViewer({ hullTier, visualTiers, modules, paint = 'default', highlightTrigger, focusFamily = null }: Hangar3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HangarStage | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const mountedRef = useRef<MountedModule[]>([]);
  const hullRef = useRef<THREE.Object3D | null>(null);
  const focusRef = useRef<ShipModuleFamily | null>(focusFamily);
  const scanRef = useRef(99);
  const prevFamiliesRef = useRef<Set<ShipModuleFamily> | null>(null);
  const fitDistRef = useRef(DEFAULT_CAM.length());
  const [autoRotate, setAutoRotate] = useState(true);
  const [loading, setLoading] = useState(false);
  const [fallback2D, setFallback2D] = useState(false);
  const [stageSerial, setStageSerial] = useState(0);
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    focusRef.current = focusFamily;
  }, [focusFamily]);

  useEffect(() => {
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate && !focusRef.current;
  }, [autoRotate]);

  // ---------- Scene lifecycle ----------
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let stage: HangarStage;
    try {
      stage = createHangarStage(container);
    } catch (err) {
      console.error('[Hangar3DViewer] WebGL stage unavailable, using 2D flagship preview:', err);
      setFallback2D(true);
      return;
    }
    stageRef.current = stage;
    setFallback2D(false);
    setStageSerial((n) => n + 1);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback2D(true);
    };
    const onContextRestored = () => {
      setFallback2D(false);
      setStageSerial((n) => n + 1);
    };
    stage.renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    stage.renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const controls = new OrbitControls(stage.camera, stage.renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.53;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;
    controlsRef.current = controls;

    const focusTarget = new THREE.Vector3();
    const box = new THREE.Box3();
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const bob = Math.sin(t * 1.6) * 0.06;
      stage.shipRoot.position.y = bob;
      stage.shieldDome.position.y = bob;
      stage.shieldDome.rotation.y = -t * 0.2;
      stage.pad.rotation.y = t * 0.05;
      stage.beacons.forEach((b, i) => ((b.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.35 * Math.max(0, Math.sin(t * 3 + i))));
      if (stage.flashLight.intensity > 0.02) stage.flashLight.intensity *= Math.pow(0.02, dt);

      // Part fly-in + focus glow
      const focus = focusRef.current;
      for (const m of mountedRef.current) {
        if (m.flyIn > 0) {
          m.flyIn = Math.max(0, m.flyIn - dt);
          const p = 1 - m.flyIn / FLY_IN_SEC;
          const e = easeOutBack(p);
          m.obj.position.y = (1 - e) * 1.8;
          m.obj.scale.setScalar(0.55 + 0.45 * Math.min(1, e));
        }
        const glow = m.family === focus ? 0.6 + 0.4 * Math.sin(t * 6) : 0;
        m.baseEmissive.forEach((base, mat) => {
          if (glow > 0) {
            mat.emissive.copy(base.color).lerp(FOCUS_COLOR, 0.85);
            mat.emissiveIntensity = Math.max(base.intensity, glow * 0.7);
          } else {
            mat.emissive.copy(base.color);
            mat.emissiveIntensity = base.intensity;
          }
        });
      }

      // Camera focus: glide the orbit target to the hovered hardpoint
      const focused = focus ? mountedRef.current.find((m) => m.family === focus) : null;
      if (focused) {
        box.setFromObject(focused.obj);
        box.getCenter(focusTarget);
      } else {
        focusTarget.set(0, 0, 0);
      }
      controls.target.lerp(focusTarget, 1 - Math.pow(0.02, dt));
      controls.autoRotate = autoRotateRef.current && !focused;

      // Scan sweep across the hull after an assembly change
      if (scanRef.current < 1.2) {
        scanRef.current += dt;
        const p = scanRef.current / 1.2;
        stage.scanRing.position.set(0, PAD_Y + 0.3 + p * 2.6, 0);
        stage.scanRing.scale.setScalar(1 - p * 0.25);
        (stage.scanRing.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.85;
      }

      // Exhaust motes
      const ep = stage.exhaust.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ep.count; i++) {
        let z = ep.getZ(i) + dt * 2.2;
        if (z > 4.2) {
          z = 1.5 + Math.random() * 0.3;
          ep.setX(i, (Math.random() - 0.5) * 1.3);
          ep.setY(i, (Math.random() - 0.5) * 0.2 + bob);
        }
        ep.setZ(i, z);
      }
      ep.needsUpdate = true;

      // Welding sparks
      const sp = stage.sparks;
      if (sp.age < 1.1) {
        sp.age += dt;
        (sp.pts.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - sp.age / 1.1);
        const pos = sp.pts.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          pos.setXYZ(i, pos.getX(i) + sp.vels[i * 3] * dt, pos.getY(i) + sp.vels[i * 3 + 1] * dt, pos.getZ(i) + sp.vels[i * 3 + 2] * dt);
          sp.vels[i * 3 + 1] -= 4 * dt;
        }
        pos.needsUpdate = true;
      }

      controls.update();
      try {
        stage.composer.render();
      } catch {
        stage.renderer.render(stage.scene, stage.camera);
      }
    };
    animate();

    const ro = new ResizeObserver(() => stage.resize(container.clientWidth, container.clientHeight));
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      stage.renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      stage.renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      stage.dispose();
      stageRef.current = null;
      mountedRef.current = [];
      hullRef.current = null;
    };
  }, []);

  // ---------- Model assembly ----------
  const safeTiers: Partial<Record<ShipModuleFamily, number>> = visualTiers ?? modules ?? {};
  const moduleKey = SHIP_MODULES.map((m) => `${m.family}:${safeTiers[m.family] ?? 0}`).join('|');

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let cancelled = false;
    setLoading(true);

    const clampedTier = Math.max(1, Math.min(HULL_TIERS.length, Math.round(hullTier || 1)));
    const families = SHIP_MODULES.filter((m) => (safeTiers[m.family] ?? 0) > 0).map((m) => m.family);
    const requests: Promise<THREE.Group | null>[] = [
      loadModelInstance(`assets/models/ship/hull_t${clampedTier}.glb`),
      ...families.map((f) => loadModelInstance(`assets/models/ship/mod_${f}_${Math.min(3, safeTiers[f] ?? 1)}.glb`)),
    ];

    Promise.all(requests).then(([hull, ...mods]) => {
      if (cancelled || stageRef.current !== stage) {
        [hull, ...mods].forEach((o) => o && disposeInstance(o));
        return;
      }
      const root = stage.shipRoot;
      // Tear down the previous assembly
      if (hullRef.current) disposeInstance(hullRef.current);
      mountedRef.current.forEach((m) => disposeInstance(m.obj));
      root.clear();

      const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === paint);
      const tint = paintDef?.threeTintHex != null ? new THREE.Color(paintDef.threeTintHex) : null;
      const accent = new THREE.Color(paintDef?.accentSwatch ?? '#38bdf8');
      stage.rimLight.color.copy(accent);

      if (hull) {
        applyPaint(hull, tint);
        tameEmissive(hull);
        root.add(hull);
        setFallback2D(false);
      } else {
        setFallback2D(true);
      }
      hullRef.current = hull;

      const prev = prevFamiliesRef.current;
      const animateNew = highlightTrigger > 0 && prev !== null;
      mountedRef.current = [];
      mods.forEach((obj, i) => {
        if (!obj) return;
        const family = families[i];
        const wrapper = new THREE.Group();
        obj.scale.setScalar(moduleSpriteScale(hullTier));
        tameEmissive(obj);
        wrapper.add(obj);
        root.add(wrapper);
        const isNew = animateNew && !prev!.has(family);
        mountedRef.current.push({ family, obj: wrapper, flyIn: isNew ? FLY_IN_SEC : 0, baseEmissive: collectEmissive(obj) });
        if (isNew) {
          wrapper.position.y = 1.8;
          wrapper.scale.setScalar(0.55);
        }
      });
      prevFamiliesRef.current = new Set(families);

      // Frame the assembly ONLY when bounds are valid (prevents NaN/Infinity camera if load fails)
      const bounds = new THREE.Box3().setFromObject(root);
      if (!bounds.isEmpty()) {
        const size = bounds.getSize(new THREE.Vector3());
        const radius = Math.max(0.8, size.length() / 2);
        const ctrl = controlsRef.current;
        if (ctrl && Number.isFinite(radius)) {
          const fitDist = (radius / Math.sin(THREE.MathUtils.degToRad(stage.camera.fov / 2))) * 0.95;
          ctrl.maxDistance = Math.max(12, fitDist * 1.8);
          const dir = new THREE.Vector3().subVectors(stage.camera.position, ctrl.target);
          if (dir.lengthSq() < 1e-6 || !Number.isFinite(dir.lengthSq())) {
            dir.copy(DEFAULT_CAM);
          }
          dir.normalize();
          stage.camera.position.copy(ctrl.target).addScaledVector(dir, fitDist);
          ctrl.update();
          fitDistRef.current = fitDist;
        }
        stage.shieldDome.scale.set((size.x / 2) * 1.18, Math.max(0.55, (size.y / 2) * 1.7), (size.z / 2) * 1.18);
      }

      const shdTier = Math.min(3, Math.max(0, safeTiers.shield ?? 0));
      stage.shieldDome.visible = shdTier > 0;
      const shdCol = shdTier >= 3 ? 0xf6c445 : shdTier === 2 ? 0x34d399 : 0x38bdf8;
      stage.shieldDome.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (mat && 'color' in mat) mat.color.setHex(shdCol);
      });
      setLoading(false);

      if (highlightTrigger > 0) {
        stage.flashLight.color.copy(accent);
        stage.flashLight.intensity = 9;
        scanRef.current = 0;
        const pos = stage.sparks.pts.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          pos.setXYZ(i, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 1.6);
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.4 + Math.random() * 3;
          stage.sparks.vels[i * 3] = Math.cos(ang) * spd;
          stage.sparks.vels[i * 3 + 1] = 1.2 + Math.random() * 2.6;
          stage.sparks.vels[i * 3 + 2] = Math.sin(ang) * spd;
        }
        pos.needsUpdate = true;
        stage.sparks.age = 0;
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hullTier, moduleKey, paint, highlightTrigger, stageSerial]);

  const zoomBy = (factor: number) => {
    const stage = stageRef.current;
    const ctrl = controlsRef.current;
    if (!stage || !ctrl) return;
    const dir = new THREE.Vector3().subVectors(stage.camera.position, ctrl.target);
    dir.setLength(Math.max(ctrl.minDistance, Math.min(ctrl.maxDistance, dir.length() * factor)));
    stage.camera.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const resetCamera = () => {
    const stage = stageRef.current;
    const ctrl = controlsRef.current;
    if (!stage || !ctrl) return;
    stage.camera.position.copy(DEFAULT_CAM).setLength(fitDistRef.current);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  };

  const replayScan = () => {
    scanRef.current = 0;
  };

  const mountedCount = SHIP_MODULES.filter((m) => (safeTiers[m.family] ?? 0) > 0).length;
  const focusName = focusFamily ? SHIP_MODULES.find((m) => m.family === focusFamily)?.name : null;
  const safeTier = Math.max(1, Math.min(HULL_TIERS.length, Math.round(hullTier || 1)));
  const hullDef = HULL_TIERS[safeTier - 1];
  const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === paint);
  const modScalePct = `${(moduleSpriteScale(safeTier) * 100).toFixed(1)}%`;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: 8 }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%', cursor: 'grab' }} />

      {fallback2D && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ position: 'relative', width: 'min(78%, 310px)', aspectRatio: '1 / 1' }}>
            <img
              src={hullDef.asset}
              alt={hullDef.name}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: paintDef && paintDef.canvasFilter !== 'none' ? paintDef.canvasFilter : undefined,
              }}
            />
            {SHIP_MODULES.map((m) => {
              const vt = Math.min(3, Math.max(0, safeTiers[m.family] ?? 0));
              if (vt <= 0) return null;
              return (
                <img
                  key={m.family}
                  src={`assets/baked/ship/mod_${m.family}_${vt}.webp`}
                  alt={m.name}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: modScalePct,
                    height: modScalePct,
                    transform: 'translate(-50%, -50%)',
                    objectFit: 'contain',
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      <div className="hangar-badge" style={{ left: 10, top: 10 }}>
        <RotateCw size={12} /> DRYDOCK LIVE 3D • {mountedCount}/14 HARDPOINTS
        {loading && <span style={{ color: '#f6c445' }}>• Mounting…</span>}
      </div>
      {focusName && (
        <div className="hangar-badge" style={{ left: 10, top: 42, borderColor: 'rgba(103,232,249,0.6)', color: '#a5f3fc' }}>
          <ScanLine size={12} /> INSPECTING: {focusName.toUpperCase()}
        </div>
      )}

      <div style={{ position: 'absolute', right: 10, bottom: 10, display: 'flex', gap: 5 }}>
        <button onClick={replayScan} title="Run structural scan" style={ctrlBtnStyle}>
          <ScanLine size={14} />
        </button>
        <button onClick={() => setAutoRotate((v) => !v)} title={autoRotate ? 'Pause Turntable' : 'Resume Turntable'} style={ctrlBtnStyle}>
          {autoRotate ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <button onClick={() => zoomBy(0.82)} title="Zoom In" style={ctrlBtnStyle}>
          <ZoomIn size={14} />
        </button>
        <button onClick={() => zoomBy(1.22)} title="Zoom Out" style={ctrlBtnStyle}>
          <ZoomOut size={14} />
        </button>
        <button onClick={resetCamera} title="Reset Camera" style={ctrlBtnStyle}>
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
}

const ctrlBtnStyle: React.CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: 6,
  background: 'rgba(10, 18, 34, 0.88)',
  border: '1px solid rgba(56, 189, 248, 0.34)',
  color: '#e2e8f0',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};
