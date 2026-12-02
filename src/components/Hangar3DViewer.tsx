import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RotateCw, ZoomIn, ZoomOut, RotateCcw, Pause, Play } from 'lucide-react';
import { ShipModuleFamily } from '../types/game';
import { moduleVisualTier, SHIP_MODULES } from '../data/shipEvolution';

interface Hangar3DViewerProps {
  hullTier: number;
  modules: Record<ShipModuleFamily, number>;
  highlightTrigger: number; // increments when upgrading/evolving for assembly flash!
}

/**
 * Super-Premium Interactive 3D Flagship Hangar & Part Customizer.
 * Loads REAL Blender 5.3 exported .glb 3D models (hull_t1..t10.glb + mod_<family>_1..3.glb)
 * into a Three.js Orbital Drydock with smooth 360-degree damped OrbitControls,
 * Zoom In/Out (wheel + buttons), Auto-Turntable toggle, Reset View, and assembly flash VFX!
 */
export const Hangar3DViewer: React.FC<Hangar3DViewerProps> = ({
  hullTier,
  modules,
  highlightTrigger,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const shipGroupRef = useRef<THREE.Group | null>(null);
  const flashLightRef = useRef<THREE.PointLight | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  const [loadingCount, setLoadingCount] = useState(0);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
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
    camera.position.set(0, 4.6, 5.8);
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
    controls.autoRotateSpeed = 1.35;
    controlsRef.current = controls;

    // Bright High-Contrast AAA Orbital Drydock Studio Lighting so 3D ships gleam cleanly!
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e3a5f, 1.45);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 2.1);
    fillLight.position.set(-7, 5, -5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf6c445, 1.5);
    rimLight.position.set(0, -4, -7);
    scene.add(rimLight);

    // Dynamic Assembly Flash Light
    const flashLight = new THREE.PointLight(0x38bdf8, 0, 14);
    flashLight.position.set(0, 1.8, 0);
    scene.add(flashLight);
    flashLightRef.current = flashLight;

    // Sleek Holographic Drydock Platform Grid & Rings
    const grid = new THREE.PolarGridHelper(4.8, 12, 5, 64, 0x38bdf8, 0x1e293b);
    grid.position.y = -1.15;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.32;
    scene.add(grid);

    const ringGeo = new THREE.RingGeometry(2.65, 2.74, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.14;
    scene.add(ring);

    // Root Ship Group (Blender exports Y-up with ship nose along -Z/+Z; rotate so nose faces hero camera nicely)
    const shipGroup = new THREE.Group();
    scene.add(shipGroup);
    shipGroupRef.current = shipGroup;

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (shipGroupRef.current) {
        shipGroupRef.current.position.y = Math.sin(t * 1.8) * 0.09;
      }
      if (flashLightRef.current && flashLightRef.current.intensity > 0.02) {
        flashLightRef.current.intensity *= 0.92;
      }
      ring.rotation.z = t * 0.14;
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
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Dynamically load/swap Blender-exported .glb Hull + ALL 8 Modular Attachments whenever hullTier or modules change!
  const moduleKey = SHIP_MODULES.map((m) => `${m.family}:${moduleVisualTier(modules[m.family] ?? 0)}`).join('|');

  useEffect(() => {
    const group = shipGroupRef.current;
    if (!group) return;

    let cancelled = false;
    const loader = new GLTFLoader();

    const urls: string[] = [`assets/models/ship/hull_t${hullTier}.glb`];
    for (const m of SHIP_MODULES) {
      const vt = moduleVisualTier(modules[m.family] ?? 0);
      if (vt > 0) {
        urls.push(`assets/models/ship/mod_${m.family}_${vt}.glb`);
      }
    }

    setLoadingCount(urls.length);

    Promise.all(
      urls.map(
        (url) =>
          new Promise<THREE.Object3D | null>((resolve) => {
            loader.load(
              url,
              (gltf) => resolve(gltf.scene),
              undefined,
              () => resolve(null)
            );
          })
      )
    ).then((loadedScenes) => {
      if (cancelled || !shipGroupRef.current) return;
      // Clear previous meshes
      while (shipGroupRef.current.children.length > 0) {
        shipGroupRef.current.remove(shipGroupRef.current.children[0]);
      }

      const wrapper = new THREE.Group();
      const hullScaleFit = 0.54 + (hullTier - 1) * 0.051;
      // Blender ship was authored in XY plane (nose +Y, depth Z); glTF Y-up converts Z->Y, Y->-Z so ship lies cleanly horizontal!
      loadedScenes.forEach((s, idx) => {
        if (!s) return;
        // Scale modular attachments (idx > 0) tightly to hull tier so turrets sit flush on Mk-I wings and scale up to Mk-X!
        if (idx > 0) {
          s.scale.setScalar(Math.min(1, hullScaleFit * 0.92));
        }
        s.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            if (mesh.material && 'metalness' in mesh.material) {
              (mesh.material as THREE.MeshStandardMaterial).envMapIntensity = 1.2;
            }
          }
        });
        wrapper.add(s);
      });
      shipGroupRef.current.add(wrapper);
      setLoadingCount(0);

      // Assembly pop & flash VFX!
      if (highlightTrigger > 0) {
        wrapper.scale.setScalar(0.86);
        const start = performance.now();
        const popAnim = (now: number) => {
          const p = Math.min(1, (now - start) / 360);
          const eased = 1 + Math.sin(p * Math.PI) * 0.08 * (1 - p);
          const s = 0.86 + (1 - 0.86) * (1 - Math.pow(1 - p, 3));
          wrapper.scale.setScalar(s * eased);
          if (p < 1) requestAnimationFrame(popAnim);
          else wrapper.scale.setScalar(1);
        };
        requestAnimationFrame(popAnim);
        if (flashLightRef.current) flashLightRef.current.intensity = 18;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [hullTier, moduleKey, highlightTrigger]);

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
    cam.position.set(0, 4.6, 5.8);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 420 }}>
      <div
        ref={mountRef}
        style={{
          width: '100%',
          height: '100%',
          cursor: 'grab',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      />

      {/* Interactive 3D Viewport Controls Overlay */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(8, 12, 22, 0.78)',
          border: '1px solid rgba(56, 189, 248, 0.28)',
          borderRadius: 6,
          padding: '5px 10px',
          fontSize: 11,
          color: '#cbd5e1',
          pointerEvents: 'none',
        }}
      >
        <RotateCw size={13} color="#38bdf8" />
        <span>Drag 360° to Inspect • Scroll to Zoom • Real Blender 3D .GLB</span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 6,
          background: 'rgba(8, 12, 22, 0.84)',
          border: '1px solid rgba(148, 163, 184, 0.22)',
          borderRadius: 8,
          padding: '5px 8px',
        }}
      >
        <button
          onClick={() => zoomBy(0.8)}
          title="Zoom In"
          style={ctrlBtnStyle}
        >
          <ZoomIn size={14} /> Zoom In
        </button>
        <button
          onClick={() => zoomBy(1.25)}
          title="Zoom Out"
          style={ctrlBtnStyle}
        >
          <ZoomOut size={14} /> Zoom Out
        </button>
        <button
          onClick={() => setAutoRotate((v) => !v)}
          title="Toggle Auto-Turntable"
          style={{
            ...ctrlBtnStyle,
            borderColor: autoRotate ? 'rgba(56,189,248,0.55)' : 'rgba(148,163,184,0.2)',
            color: autoRotate ? '#38bdf8' : '#cbd5e1',
          }}
        >
          {autoRotate ? <Pause size={14} /> : <Play size={14} />} Turntable
        </button>
        <button onClick={resetCamera} title="Reset Camera" style={ctrlBtnStyle}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      {loadingCount > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            fontSize: 11,
            color: '#38bdf8',
            background: 'rgba(8, 12, 22, 0.82)',
            padding: '4px 10px',
            borderRadius: 6,
          }}
        >
          Mounting 3D Mesh...
        </div>
      )}
    </div>
  );
};

const ctrlBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  background: 'rgba(15, 23, 42, 0.85)',
  border: '1px solid rgba(148, 163, 184, 0.22)',
  color: '#e2e8f0',
  borderRadius: 5,
  padding: '4px 9px',
  fontSize: 11,
  fontWeight: 600,
  cursor: 'pointer',
};
