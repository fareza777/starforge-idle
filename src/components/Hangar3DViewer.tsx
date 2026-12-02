import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RotateCw, ZoomIn, ZoomOut, RotateCcw, Pause, Play } from 'lucide-react';
import { ShipModuleFamily, ShipPaintScheme } from '../types/game';
import { SHIP_MODULES } from '../data/shipEvolution';
import { SHIP_PAINT_SCHEMES } from '../data/shipParts';

interface Hangar3DViewerProps {
  hullTier: number;
  visualTiers?: Partial<Record<ShipModuleFamily, number>>; // 0..3 per family (combines Equipped RPG Parts + Core Tuning!)
  modules?: Partial<Record<ShipModuleFamily, number>>; // backward-compat fallback
  paint?: ShipPaintScheme;
  highlightTrigger: number; // triggers welding sparks + assembly pop flash!
}

/**
 * Super-Premium Interactive 3D Flagship Builder Drydock.
 * Loads REAL Blender 5.3 exported .glb 3D models (10 distinct hulls + 42 modular part tiers),
 * applies live Hull Paint Coatings, renders glowing plasma thruster trails & assembly welding sparks!
 */
export const Hangar3DViewer: React.FC<Hangar3DViewerProps> = ({
  hullTier,
  visualTiers,
  modules,
  paint = 'default',
  highlightTrigger,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const shipGroupRef = useRef<THREE.Group | null>(null);
  const shieldMeshRef = useRef<THREE.Group | null>(null);
  const flashLightRef = useRef<THREE.PointLight | null>(null);
  const sparkVelRef = useRef<{ pts: THREE.Points; vels: Float32Array; age: number } | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  const [loadingCount, setLoadingCount] = useState(0);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  // Initialize Three.js Orbital Drydock Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 4.2, 5.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.55;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 12.5;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.25;
    controlsRef.current = controls;

    // Studio Orbital Drydock Lighting
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e3a5f, 1.5));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.3);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 2.2);
    fillLight.position.set(-7, 5, -5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf6c445, 1.6);
    rimLight.position.set(0, -4, -7);
    scene.add(rimLight);

    const flashLight = new THREE.PointLight(0x38bdf8, 0, 14);
    flashLight.position.set(0, 1.8, 0);
    scene.add(flashLight);
    flashLightRef.current = flashLight;

    // Sleek AAA Dark-Obsidian Hexagonal Orbital Drydock Pedestal (hollow neon edge trim, ZERO solid blue face or messy circles!)
    const padGroup = new THREE.Group();
    padGroup.position.y = -1.95;
    const padBaseGeo = new THREE.CylinderGeometry(2.9, 3.25, 0.22, 6);
    const padBase = new THREE.Mesh(
      padBaseGeo,
      new THREE.MeshStandardMaterial({
        color: 0x060b16,
        metalness: 0.35,
        roughness: 0.72,
        transparent: true,
        opacity: 0.78,
      })
    );
    padGroup.add(padBase);

    const padOuterEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(padBaseGeo, 20),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.46 })
    );
    padGroup.add(padOuterEdge);

    const padInnerEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(2.1, 2.1, 0.02, 6), 20),
      new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.24 })
    );
    padInnerEdge.position.y = 0.12;
    padGroup.add(padInnerEdge);

    // 6 Subtle Corner Docking Beacon Nodes on the Hex Pad
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      const beacon = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.08, 0.12),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xf6c445, transparent: true, opacity: 0.72 })
      );
      beacon.position.set(Math.cos(ang) * 2.72, 0.15, Math.sin(ang) * 2.72);
      beacon.rotation.y = -ang + Math.PI / 2;
      padGroup.add(beacon);
    }
    scene.add(padGroup);

    // Ambient Deep-Space Floating Starfield Dust (adds lush depth behind flagship)
    const starCount = 120;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 6.5 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPos[i * 3 + 1] = Math.sin(phi) * r * 0.7;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starPts = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.08, transparent: true, opacity: 0.55 })
    );
    scene.add(starPts);

    // Real 3D Geodesic Faceted Energy Shield Dome (visible ONLY when a Shield part is mounted!)
    const shieldGroup = new THREE.Group();
    shieldGroup.visible = false;
    const domeGeo = new THREE.IcosahedronGeometry(2.65, 2);
    const domeShell = new THREE.Mesh(
      domeGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.075,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    domeShell.scale.set(1.06, 0.58, 1.24);
    shieldGroup.add(domeShell);

    const domeWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(domeGeo, 1),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending })
    );
    domeWire.scale.set(1.065, 0.585, 1.245);
    shieldGroup.add(domeWire);
    scene.add(shieldGroup);
    shieldMeshRef.current = shieldGroup;

    // Subtle Plasma Engine Exhaust Glow Particles drifting behind stern (+Z in glTF Y-up)
    const exhaustCount = 65;
    const exhaustPos = new Float32Array(exhaustCount * 3);
    for (let i = 0; i < exhaustCount; i++) {
      exhaustPos[i * 3] = (Math.random() - 0.5) * 1.4;
      exhaustPos[i * 3 + 1] = (Math.random() - 0.5) * 0.25;
      exhaustPos[i * 3 + 2] = 1.6 + Math.random() * 2.4;
    }
    const exhaustGeo = new THREE.BufferGeometry();
    exhaustGeo.setAttribute('position', new THREE.BufferAttribute(exhaustPos, 3));
    const exhaustPts = new THREE.Points(
      exhaustGeo,
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.085, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
    );
    scene.add(exhaustPts);

    // Welding Spark Burst System (triggers on Equip / Craft / Paint / Evolve!)
    const sparkCount = 90;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkVels = new Float32Array(sparkCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkPts = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({ color: 0xfde047, size: 0.11, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
    );
    scene.add(sparkPts);
    sparkVelRef.current = { pts: sparkPts, vels: sparkVels, age: 99 };

    const shipGroup = new THREE.Group();
    scene.add(shipGroup);
    shipGroupRef.current = shipGroup;

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      if (shipGroupRef.current) {
        shipGroupRef.current.position.y = Math.sin(t * 1.8) * 0.08;
      }
      if (flashLightRef.current && flashLightRef.current.intensity > 0.02) {
        flashLightRef.current.intensity *= 0.91;
      }

      // Drift plasma exhaust aft
      const ep = exhaustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < exhaustCount; i++) {
        let z = ep.getZ(i) + dt * 2.4;
        if (z > 4.2) {
          z = 1.55 + Math.random() * 0.35;
          ep.setX(i, (Math.random() - 0.5) * 1.45);
          ep.setY(i, (Math.random() - 0.5) * 0.22);
        }
        ep.setZ(i, z);
      }
      ep.needsUpdate = true;

      // Animate welding sparks if active
      if (sparkVelRef.current && sparkVelRef.current.age < 1.1) {
        sparkVelRef.current.age += dt;
        const f = Math.max(0, 1 - sparkVelRef.current.age / 1.1);
        (sparkVelRef.current.pts.material as THREE.PointsMaterial).opacity = f * 0.95;
        const sp = sparkVelRef.current.pts.geometry.attributes.position as THREE.BufferAttribute;
        const vels = sparkVelRef.current.vels;
        for (let i = 0; i < sparkCount; i++) {
          sp.setX(i, sp.getX(i) + vels[i * 3] * dt);
          sp.setY(i, sp.getY(i) + vels[i * 3 + 1] * dt);
          sp.setZ(i, sp.getZ(i) + vels[i * 3 + 2] * dt);
          vels[i * 3 + 1] -= 3.2 * dt; // subtle gravity arc
        }
        sp.needsUpdate = true;
      }

      padGroup.rotation.y = t * 0.08;
      if (shieldMeshRef.current && shieldMeshRef.current.visible) {
        shieldMeshRef.current.position.y = Math.sin(t * 1.8) * 0.08;
        shieldMeshRef.current.rotation.y = -t * 0.22;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  const safeTiers: Partial<Record<ShipModuleFamily, number>> = visualTiers ?? modules ?? {};
  const moduleKey = SHIP_MODULES.map((m) => `${m.family}:${safeTiers[m.family] ?? 0}`).join('|');

  useEffect(() => {
    const group = shipGroupRef.current;
    if (!group) return;

    let cancelled = false;
    const loader = new GLTFLoader();
    const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === paint);
    const tintColor = paintDef?.threeTintHex != null ? new THREE.Color(paintDef.threeTintHex) : null;

    const urls: string[] = [`assets/models/ship/hull_t${hullTier}.glb`];
    for (const m of SHIP_MODULES) {
      const vt = Math.min(3, Math.max(0, safeTiers[m.family] ?? 0));
      if (vt > 0) urls.push(`assets/models/ship/mod_${m.family}_${vt}.glb`);
    }

    setLoadingCount(urls.length);

    Promise.all(
      urls.map(
        (url) =>
          new Promise<THREE.Object3D | null>((resolve) => {
            loader.load(url, (gltf) => resolve(gltf.scene), undefined, () => resolve(null));
          })
      )
    ).then((loadedScenes) => {
      if (cancelled || !shipGroupRef.current) return;
      while (shipGroupRef.current.children.length > 0) {
        shipGroupRef.current.remove(shipGroupRef.current.children[0]);
      }

      const wrapper = new THREE.Group();
      const hullScaleFit = 0.72 + (hullTier - 1) * 0.028;

      loadedScenes.forEach((s, idx) => {
        if (!s) return;
        if (idx > 0) {
          s.scale.setScalar(Math.min(1.04, hullScaleFit * 0.96));
        }
        s.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
            if (mat && 'color' in mat) {
              mat.envMapIntensity = 1.25;
              // Apply Hull Paint Coating cleanly to primary hull body materials (preserving emissive glows!)
              if (tintColor && idx === 0 && (!mat.emissiveIntensity || mat.emissiveIntensity < 0.5)) {
                mat.color.lerp(tintColor, 0.52);
              }
            }
          }
        });
        wrapper.add(s);
      });
      shipGroupRef.current.add(wrapper);
      if (shieldMeshRef.current) {
        const shdTier = Math.min(3, Math.max(0, safeTiers.shield ?? 0));
        shieldMeshRef.current.visible = shdTier > 0;
        const shdCol = shdTier >= 3 ? 0xf6c445 : shdTier === 2 ? 0x34d399 : 0x38bdf8;
        shieldMeshRef.current.traverse((obj) => {
          const mat = (obj as THREE.Mesh).material as THREE.MeshPhysicalMaterial | THREE.LineBasicMaterial | undefined;
          if (mat && 'color' in mat) mat.color.setHex(shdCol);
        });
      }
      setLoadingCount(0);

      // Assembly pop + Welding Spark Burst VFX!
      if (highlightTrigger > 0) {
        wrapper.scale.setScalar(0.86);
        const start = performance.now();
        const popAnim = (now: number) => {
          const p = Math.min(1, (now - start) / 360);
          const eased = 1 + Math.sin(p * Math.PI) * 0.08 * (1 - p);
          const sc = 0.86 + (1 - 0.86) * (1 - Math.pow(1 - p, 3));
          wrapper.scale.setScalar(sc * eased);
          if (p < 1) requestAnimationFrame(popAnim);
          else wrapper.scale.setScalar(1);
        };
        requestAnimationFrame(popAnim);
        if (flashLightRef.current) flashLightRef.current.intensity = 22;

        if (sparkVelRef.current) {
          const sp = sparkVelRef.current.pts.geometry.attributes.position as THREE.BufferAttribute;
          const vels = sparkVelRef.current.vels;
          for (let i = 0; i < sp.count; i++) {
            sp.setXYZ(i, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 1.4);
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.5 + Math.random() * 3.2;
            vels[i * 3] = Math.cos(ang) * spd;
            vels[i * 3 + 1] = 1.2 + Math.random() * 2.8;
            vels[i * 3 + 2] = Math.sin(ang) * spd;
          }
          sp.needsUpdate = true;
          sparkVelRef.current.age = 0;
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [hullTier, moduleKey, paint, highlightTrigger]);

  const zoomBy = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
    const nextDist = Math.max(ctrl.minDistance, Math.min(ctrl.maxDistance, dir.length() * factor));
    dir.setLength(nextDist);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const resetCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.set(0, 4.7, 5.9);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  };

  const mountedCount = SHIP_MODULES.filter((m) => (safeTiers[m.family] ?? 0) > 0).length;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: 8 }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%', cursor: 'grab' }} />

      {/* Top-Left Live 3D Telemetry Badge */}
      <div
        style={{
          position: 'absolute',
          left: 10,
          top: 10,
          padding: '4px 10px',
          borderRadius: 99,
          background: 'rgba(6, 12, 24, 0.84)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          fontSize: 12,
          fontWeight: 700,
          color: '#7dd3fc',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          pointerEvents: 'none',
        }}
      >
        <RotateCw size={12} /> 360° LIVE 3D • {mountedCount}/14 PARTS MOUNTED
        {loadingCount > 0 && <span style={{ color: '#f6c445' }}>• Mounting...</span>}
      </div>

      {/* Bottom-Right Interactive Camera Controls */}
      <div style={{ position: 'absolute', right: 10, bottom: 10, display: 'flex', gap: 5 }}>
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
};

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
