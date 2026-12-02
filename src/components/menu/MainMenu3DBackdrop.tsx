import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ShipModuleFamily, ShipPaintScheme } from '../../types/game';
import { HULL_TIERS, moduleSpriteScale, SHIP_MODULES } from '../../data/shipEvolution';
import { SHIP_PAINT_SCHEMES } from '../../data/shipParts';
import { applyPaint, disposeInstance, loadModelInstance, tameEmissive } from '../hangar/hangarScene';

interface MainMenu3DBackdropProps {
  hullTier: number;
  paint: ShipPaintScheme;
  /** Optional 3D modular attachments mounted live on the flagship (e.g. per Starting Doctrine). */
  visualTiers?: Partial<Record<ShipModuleFamily, number>>;
  /** Optional doctrine/faction accent color for rim lighting & orbital halo. */
  accentColor?: string;
  /** Offset ship to the right on wide screens so the left menu column stays unobstructed. */
  offsetX?: number;
}

/**
 * Full-screen live 3D Flagship & deep-space vista for the Title Screen and Drydock Commissioning.
 * Dynamically mounts hull + 3D modular hardpoints + shield halo + paint coats without recreating WebGL.
 */
export const MainMenu3DBackdrop: React.FC<MainMenu3DBackdropProps> = ({
  hullTier,
  paint,
  visualTiers,
  accentColor,
  offsetX = 1.65,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const shipRootRef = useRef<THREE.Group | null>(null);
  const assemblyRef = useRef<THREE.Group | null>(null);
  const shieldDomeRef = useRef<THREE.Group | null>(null);
  const haloMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const pulseRef = useRef(0);
  const offsetRef = useRef(offsetX);
  offsetRef.current = offsetX;
  const [fallback2D, setFallback2D] = useState(false);

  // Stable serialization key for mounted 3D module tiers
  const tiersKey = useMemo(() => {
    if (!visualTiers) return '';
    return SHIP_MODULES.map((m) => `${m.family}:${visualTiers[m.family] ?? 0}`)
      .filter((entry) => !entry.endsWith(':0'))
      .join('|');
  }, [visualTiers]);

  // Scene setup (once per mount)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFallback2D(true);
      return;
    }

    const w = Math.max(2, container.clientWidth);
    const h = Math.max(2, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    room.dispose();
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.74;

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 120);
    camera.position.set(0.2, 2.35, 7.2);

    // Studio deep-space lighting
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x091326, 0.68));
    const key = new THREE.DirectionalLight(0xfff5e8, 2.15);
    key.position.set(5, 8, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x7dd3fc, 1.15);
    fill.position.set(-7, 3, -3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.6);
    rim.position.set(2, 3, -7);
    scene.add(rim);
    rimLightRef.current = rim;

    // Orbital holographic ring beneath flagship
    const haloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.30 });
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.018, 8, 72), haloMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.set(offsetRef.current, -1.18, 0);
    scene.add(haloRing);
    haloMatRef.current = haloMat;

    const shipRoot = new THREE.Group();
    shipRoot.position.set(offsetRef.current, 0.08, 0);
    scene.add(shipRoot);
    shipRootRef.current = shipRoot;

    // Optional translucent deflector shield field (activated when shield modules are mounted)
    const shieldGroup = new THREE.Group();
    shieldGroup.visible = false;
    const domeGeo = new THREE.IcosahedronGeometry(1.95, 3);
    const domeShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
    });
    const domeShell = new THREE.Mesh(domeGeo, domeShellMat);
    domeShell.scale.set(1.1, 0.65, 1.25);
    shieldGroup.add(domeShell);
    const domeEdgesGeo = new THREE.EdgesGeometry(domeGeo, 1);
    const domeWireMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
    });
    const domeWire = new THREE.LineSegments(domeEdgesGeo, domeWireMat);
    domeWire.scale.set(1.11, 0.66, 1.26);
    shieldGroup.add(domeWire);
    shieldGroup.position.set(offsetRef.current, 0.08, 0);
    scene.add(shieldGroup);
    shieldDomeRef.current = shieldGroup;

    // 3D Starfield
    const starCount = 460;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 44;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      starPos[i * 3 + 2] = -6 - Math.random() * 34;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.085,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Forward-drifting cyan space motes
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 14;
      motePos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.055,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;

      const responsiveOffset = container.clientWidth < 920 ? 0.25 : offsetRef.current;
      const bobY = 0.08 + Math.sin(t * 1.15) * 0.12;
      shipRoot.position.x = responsiveOffset;
      shipRoot.position.y = bobY;
      shipRoot.rotation.y = -0.55 + Math.sin(t * 0.34) * 0.42 + t * 0.16;
      shipRoot.rotation.z = Math.sin(t * 0.8) * 0.05;
      shipRoot.rotation.x = 0.09 + Math.cos(t * 0.65) * 0.04;

      if (pulseRef.current > 0) {
        pulseRef.current = Math.max(0, pulseRef.current - dt * 2.4);
        const p = pulseRef.current;
        shipRoot.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.045);
        rim.intensity = 1.6 + p * 2.4;
        haloMat.opacity = 0.3 + p * 0.45;
      } else {
        shipRoot.scale.setScalar(1);
        rim.intensity = 1.6;
        haloMat.opacity = 0.3;
      }

      shieldGroup.position.set(responsiveOffset, bobY, 0);
      shieldGroup.rotation.y = -t * 0.25;

      haloRing.position.x = responsiveOffset;
      haloRing.rotation.z = t * 0.18;

      camera.position.x = Math.sin(t * 0.22) * 0.35;
      camera.position.y = 2.25 + Math.cos(t * 0.28) * 0.18;
      camera.lookAt(responsiveOffset * 0.52, -0.05, 0);

      const mp = moteGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < mp.count; i++) {
        let z = mp.getZ(i) + dt * 1.6;
        if (z > 6) {
          z = -8;
          mp.setX(i, (Math.random() - 0.5) * 14);
          mp.setY(i, (Math.random() - 0.5) * 8);
        }
        mp.setZ(i, z);
      }
      mp.needsUpdate = true;
      stars.rotation.y = t * 0.008;

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw < 2 || nh < 2) return;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      // Detach shipRoot first so glbCache geometries are NEVER disposed!
      scene.remove(shipRoot);
      disposeInstance(shipRoot);
      shipRoot.clear();
      shipRootRef.current = null;
      assemblyRef.current = null;
      shieldDomeRef.current = null;
      haloMatRef.current = null;
      rimLightRef.current = null;

      domeGeo.dispose();
      domeShellMat.dispose();
      domeEdgesGeo.dispose();
      domeWireMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      haloRing.geometry.dispose();
      haloMat.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  // Load/update flagship hull + mounted 3D modular parts + paint dynamically
  useEffect(() => {
    const root = shipRootRef.current;
    if (!root) return;
    let cancelled = false;
    const safeTier = Math.max(1, Math.min(HULL_TIERS.length, Math.round(hullTier || 1)));
    const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === paint);
    const activeAccent = accentColor ?? paintDef?.accentSwatch ?? '#38bdf8';

    if (rimLightRef.current) rimLightRef.current.color.set(activeAccent);
    if (haloMatRef.current) haloMatRef.current.color.set(activeAccent);

    const activeFamilies = visualTiers
      ? SHIP_MODULES.filter((m) => (visualTiers[m.family] ?? 0) > 0).map((m) => ({
          family: m.family,
          tier: Math.max(1, Math.min(3, Math.round(visualTiers[m.family] ?? 1))),
        }))
      : [];

    const requests: Promise<THREE.Group | null>[] = [
      loadModelInstance(`assets/models/ship/hull_t${safeTier}.glb`),
      ...activeFamilies.map((f) => loadModelInstance(`assets/models/ship/mod_${f.family}_${f.tier}.glb`)),
    ];

    Promise.all(requests).then(([hull, ...mods]) => {
      if (cancelled || shipRootRef.current !== root) {
        [hull, ...mods].forEach((o) => o && disposeInstance(o));
        return;
      }
      if (assemblyRef.current) {
        root.remove(assemblyRef.current);
        disposeInstance(assemblyRef.current);
        assemblyRef.current = null;
      }
      if (!hull) {
        mods.forEach((o) => o && disposeInstance(o));
        setFallback2D(true);
        return;
      }

      setFallback2D(false);
      const assembly = new THREE.Group();
      const tint = paintDef?.threeTintHex != null ? new THREE.Color(paintDef.threeTintHex) : null;
      applyPaint(hull, tint);
      tameEmissive(hull);
      assembly.add(hull);

      const modScale = moduleSpriteScale(safeTier);
      mods.forEach((modObj) => {
        if (!modObj) return;
        modObj.scale.setScalar(modScale);
        if (tint) applyPaint(modObj, tint);
        tameEmissive(modObj);
        assembly.add(modObj);
      });

      // Normalize the complete hull+module assembly to a heroic showcase scale
      const box = new THREE.Box3().setFromObject(assembly);
      if (!box.isEmpty()) {
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(0.5, size.x, size.y, size.z);
        const s = 3.65 / maxDim;
        assembly.scale.setScalar(s);
        assembly.position.set(-center.x * s, -center.y * s, -center.z * s);
      }

      root.add(assembly);
      assemblyRef.current = assembly;
      pulseRef.current = 1;

      if (shieldDomeRef.current) {
        const hasShield = (visualTiers?.shield ?? 0) > 0;
        shieldDomeRef.current.visible = hasShield;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [hullTier, paint, tiersKey, accentColor]);

  const safeTier = Math.max(1, Math.min(HULL_TIERS.length, Math.round(hullTier || 1)));
  const hullDef = HULL_TIERS[safeTier - 1];
  const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === paint);

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <img
        src="assets/backgrounds/bg_sovereign_core.webp"
        alt=""
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.42,
          filter: 'saturate(1.15)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 68% 48%, rgba(14, 34, 62, 0.25) 0%, rgba(4, 8, 18, 0.88) 72%)',
        }}
      />
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      {fallback2D && (
        <div
          style={{
            position: 'absolute',
            right: '10%',
            top: '50%',
            transform: 'translateY(-50%)',
            width: 'min(42vw, 380px)',
            aspectRatio: '1 / 1',
          }}
        >
          <img
            src={hullDef.asset}
            alt={hullDef.name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              filter: `${paintDef && paintDef.canvasFilter !== 'none' ? paintDef.canvasFilter : ''} drop-shadow(0 0 36px rgba(56,189,248,0.4))`,
            }}
          />
        </div>
      )}
    </div>
  );
};
