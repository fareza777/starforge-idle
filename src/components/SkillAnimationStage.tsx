import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import { HULL_SPRITE_METRICS, HULL_TIERS, moduleSpriteScale, SHIP_MODULES } from '../data/shipEvolution';
import { getCrispShipComposite, getCrispSprite } from './spriteCache';
import { SHIP_PAINT_SCHEMES } from '../data/shipParts';
import { ITEMS, SKILL_MAP } from '../data/skills';
import { ENEMY_MAP } from '../data/combat';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingDrop {
  id: string;
  iconSrc: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  label: string;
  color: string;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  age: number;
  maxAge: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  kind: 'slug' | 'plasma' | 'missile' | 'packet' | 'crate';
  color: string;
  age: number;
  maxAge: number;
  curve: number;
}

type SceneMode =
  | 'bounty_hunt'
  | 'gunnery_kinetic'
  | 'gunnery_energy'
  | 'gunnery_missile'
  | 'drone_swarm'
  | 'mining_extraction'
  | 'gas_siphon'
  | 'salvage_excavate'
  | 'orbital_foundry'
  | 'shield_reactor'
  | 'nanite_bio'
  | 'radar_science'
  | 'warp_convoy'
  | 'evasive_slalom';

interface SceneConfig {
  mode: SceneMode;
  targetAsset: string;
  hudTag: string;
}

const BOUNTY_ENEMY_BY_TIER = [
  'assets/baked/enemies/enemy_drone.webp',
  'assets/baked/enemies/enemy_interceptor.webp',
  'assets/baked/enemies/enemy_corvette.webp',
  'assets/baked/enemies/enemy_gunship.webp',
  'assets/baked/enemies/enemy_destroyer.webp',
  'assets/baked/enemies/boss_crimson_corsair.webp',
];

function getSceneConfig(skillId: string, actionIndex: number): SceneConfig {
  const tierIdx = Math.max(0, Math.min(5, actionIndex));
  switch (skillId) {
    // 1. Bounty Hunting & Smuggler Interception -> Real Wanted Enemy Starship + Target Lock Reticle!
    case 'bounty_hunting':
      return {
        mode: 'bounty_hunt',
        targetAsset: BOUNTY_ENEMY_BY_TIER[tierIdx],
        hudTag: 'BOUNTY TARGET // LOCKED',
      };
    case 'smuggler_interception':
      return {
        mode: 'bounty_hunt',
        targetAsset: BOUNTY_ENEMY_BY_TIER[Math.min(5, tierIdx + 1)],
        hudTag: 'CONTRABAND RUNNER // INTERCEPT',
      };

    // 2. Gunnery & Weapons Drills -> Armored Combat Calibration Target Buoy!
    case 'kinetic_ballistics':
      return { mode: 'gunnery_kinetic', targetAsset: 'assets/baked/props/prop_target_drone.webp', hudTag: 'BALLISTIC FIRING RANGE' };
    case 'directed_energy':
      return { mode: 'gunnery_energy', targetAsset: 'assets/baked/props/prop_target_drone.webp', hudTag: 'PLASMA BEAM CALIBRATION' };
    case 'ordnance_missiles':
      return { mode: 'gunnery_missile', targetAsset: 'assets/baked/props/prop_target_drone.webp', hudTag: 'GUIDED ORDNANCE LOCK' };

    // 3. Autonomous Drone Warfare & Robotics -> Squadron of Mini-Drones Flying Formations!
    case 'drone_warfare':
      return { mode: 'drone_swarm', targetAsset: 'assets/baked/props/prop_target_drone.webp', hudTag: 'AUTONOMOUS WING FORMATION' };
    case 'robotics_drones':
      return { mode: 'drone_swarm', targetAsset: 'assets/baked/props/prop_orbital_foundry.webp', hudTag: 'DRONE SWARM ASSEMBLY' };

    // 4. Mining, Ice & Planetary Core Drilling -> Real 3D Asteroid / Crystal / Comet!
    case 'asteroid_mining':
      return {
        mode: 'mining_extraction',
        targetAsset: tierIdx >= 3 ? 'assets/baked/props/prop_asteroid_crystal.webp' : 'assets/baked/props/prop_asteroid_ore.webp',
        hudTag: 'MINING LASER ENGAGED',
      };
    case 'ice_harvesting':
      return { mode: 'mining_extraction', targetAsset: 'assets/baked/props/prop_ice_comet.webp', hudTag: 'CRYO-COMET EXTRACTION' };
    case 'core_drilling':
      return { mode: 'mining_extraction', targetAsset: 'assets/baked/props/prop_asteroid_crystal.webp', hudTag: 'SEISMIC CORE DRILL' };

    // 5. Gas, Solar, Nebula & Graviton Siphoning -> Swirling Vortex Funnel!
    case 'gas_siphoning':
    case 'solar_skimming':
    case 'nebula_condensing':
      return { mode: 'gas_siphon', targetAsset: 'assets/baked/props/prop_gas_core.webp', hudTag: 'ATMOSPHERIC SIPHON ACTIVE' };
    case 'graviton_trapping':
      return { mode: 'gas_siphon', targetAsset: 'assets/baked/props/prop_asteroid_crystal.webp', hudTag: 'GRAVITON CONTAINMENT' };

    // 6. Salvage, Scavenging, Archaeology & Cargo -> Derelict Hulk + Tractor Tether & Cutting Torch!
    case 'wreckage_salvaging':
    case 'deep_scavenging':
    case 'xeno_archaeology':
    case 'cargo_logistics':
      return { mode: 'salvage_excavate', targetAsset: 'assets/baked/props/prop_derelict_wreck.webp', hudTag: 'TRACTOR SALVAGE TETHER' };

    // 7. Orbital Foundry, Refining & Fabrication -> Drydock Gantry / Molten Crucible + Welding Arcs!
    case 'ore_refining':
      return { mode: 'orbital_foundry', targetAsset: 'assets/baked/props/prop_forge_crucible.webp', hudTag: 'PLASMA SMELTING CRUCIBLE' };
    case 'hull_forging':
    case 'weaponry_assembly':
    case 'thruster_propulsion':
    case 'micro_circuitry':
    case 'munitions_synthesis':
    case 'citadel_construction':
      return { mode: 'orbital_foundry', targetAsset: 'assets/baked/props/prop_orbital_foundry.webp', hudTag: 'ORBITAL FOUNDRY GANTRY' };

    // 8. Shields, Reactors, ECM & Tactical Command -> Live Hex Shield & Energy Rings Around Flagship!
    case 'deflector_shields':
    case 'shield_engineering':
      return { mode: 'shield_reactor', targetAsset: 'assets/baked/props/prop_star_beacon.webp', hudTag: 'DEFLECTOR MATRIX OVERCHARGE' };
    case 'reactor_physics':
    case 'electronic_warfare':
    case 'tactical_command':
      return { mode: 'shield_reactor', targetAsset: 'assets/baked/props/prop_quantum_cube.webp', hudTag: 'TACTICAL REACTOR SYNC' };

    // 9. Hull Maintenance, Nanites & Bio-Hydroponics -> Bio Dome / Drydock + Hull Repair Scanlines!
    case 'exo_botany':
    case 'bio_ration_synthesis':
      return { mode: 'nanite_bio', targetAsset: 'assets/baked/props/prop_hydro_dome.webp', hudTag: 'BIO-HYDROPONICS SYNTHESIS' };
    case 'cryo_chemistry':
      return { mode: 'nanite_bio', targetAsset: 'assets/baked/props/prop_ice_comet.webp', hudTag: 'CRYO-CATALYST SYNTHESIS' };
    case 'hull_integrity':
    case 'ship_maintenance':
    case 'nanotech_assembly':
      return { mode: 'nanite_bio', targetAsset: 'assets/baked/props/prop_orbital_foundry.webp', hudTag: 'NANITE HULL DIAGNOSTICS' };

    // 10. Hyperspace Warp Gates, Trade Convoys & Colony Supply -> Animated Warp Gate + Shuttle Traffic!
    case 'trade_brokerage':
    case 'wormhole_navigation':
    case 'warp_mechanics':
    case 'colony_logistics':
      return { mode: 'warp_convoy', targetAsset: 'assets/baked/props/prop_warp_gate.webp', hudTag: 'HYPERSPACE TRANSIT RELAY' };

    // 11. Evasive Piloting -> Live High-Speed Asteroid Slalom & Vector Thruster Trails!
    case 'evasive_piloting':
      return { mode: 'evasive_slalom', targetAsset: 'assets/baked/props/prop_asteroid_ore.webp', hudTag: 'HIGH-G EVASIVE SLALOM' };

    // 12. Science, Cartography, Radar, Decryption, Diplomacy & Training -> 360° Radar Cone + Telemetry Packets!
    case 'exo_geology':
      return { mode: 'radar_science', targetAsset: 'assets/baked/props/prop_asteroid_crystal.webp', hudTag: 'MINERAL SPECTROSCOPY' };
    case 'quantum_computing':
    case 'research_lab':
    case 'crew_training':
      return { mode: 'radar_science', targetAsset: 'assets/baked/props/prop_quantum_cube.webp', hudTag: 'QUANTUM TELEMETRY LAB' };
    default:
      return { mode: 'radar_science', targetAsset: 'assets/baked/props/prop_star_beacon.webp', hudTag: 'DEEP-SPACE SENSOR SWEEP' };
  }
}

const imgCache: Record<string, HTMLImageElement> = {};

// Per-tier prop variants: the same baked prop is tinted toward the operation's output colour,
// so Ferrite and Omega Prism asteroids no longer look identical. Cached per (src, colour, strength).
const tintCache: Record<string, HTMLCanvasElement> = {};
function getTintedProp(img: HTMLImageElement, color: string, strength: number): HTMLCanvasElement | HTMLImageElement {
  if (strength <= 0.01) return img;
  const key = `${img.src}|${color}|${strength.toFixed(2)}`;
  const cached = tintCache[key];
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d');
  if (!g) return img;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = strength;
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  // keep highlights crisp: re-apply the original luminance lightly
  g.globalCompositeOperation = 'soft-light';
  g.globalAlpha = 0.5;
  g.drawImage(img, 0, 0);
  tintCache[key] = c;
  return c;
}
function loadImg(src: string): HTMLImageElement | null {
  if (!src) return null;
  if (!imgCache[src]) {
    const im = new Image();
    im.onerror = () => {
      delete imgCache[src];
    };
    im.src = src;
    imgCache[src] = im;
  }
  const im = imgCache[src];
  return im.complete && im.naturalWidth > 0 ? im : null;
}

/**
 * CONTEXTUAL 14-MODE HERO ANIMATION STAGE:
 * Every single one of the 50 skills renders an authentic animated sci-fi scene matching its exact description
 * (Bounty Hunting dogfights against wanted ships, Gunnery ranges, Drone squadrons, Orbital Foundry welding,
 * Hyperspace Warp Gate trade convoys, 360° Radar telemetry, Nanite hull sweeps, Evasive asteroid slalom, etc.) —
 * NEVER enlarging an item icon to shoot lasers at it!
 */
interface DriftAnomaly {
  id: number;
  x: number;
  y: number;
  vx: number;
  phase: number;
  kind: 'crystal' | 'salvage' | 'quantum';
  color: string;
}

export const SkillAnimationStage: React.FC<{ skillId: string }> = ({ skillId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const driftRef = useRef<DriftAnomaly | null>(null);
  const clickTriggerRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const particles: Particle[] = [];
    const drops: FloatingDrop[] = [];
    const rings: ShockRing[] = [];
    const projectiles: Projectile[] = [];
    const trailPts: Array<{ x: number; y: number }> = [];
    const slalomRocks = [
      { x: 0.92, y: 0.28, speed: 0.36, size: 42, rot: 0.2 },
      { x: 1.25, y: 0.72, speed: 0.44, size: 52, rot: 1.5 },
      { x: 1.58, y: 0.46, speed: 0.39, size: 36, rot: 2.8 },
    ];

    const initialState = useGameStore.getState();
    const seenDrops = new Set<string>(initialState.stageLootDrops.map((d) => d.id));
    const seenVfx = new Set<string>(initialState.vfxQueue.map((e) => e.id));
    let targetShake = 0;
    let shipSurge = 0;
    let impactFlash = 0;
    let bountyWarpIn = 0;
    let fireAccum = 0;
    let nextDriftSec = 9 + Math.random() * 5;
    let driftSeq = 1;

    const burst = (x: number, y: number, color: string, n = 18, speed = 155) => {
      const budget = Math.max(0, 90 - particles.length);
      const count = Math.min(n, budget);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.3 + Math.random() * 0.85);
        particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0, maxLife: 0.42 + Math.random() * 0.42, size: 2.2 + Math.random() * 3.0, color,
        });
      }
    };

    let cssW = 1;
    let cssH = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      const nextW = Math.max(1, Math.round(cssW * dpr));
      const nextH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    };
    resize();
    window.addEventListener('resize', resize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);

    const render = (now: number) => {
      try {
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        const t = now * 0.001;

        const st = useGameStore.getState();
        const skill = SKILL_MAP[skillId];
        const isRunning = st.activeSkillTask?.skillId === skillId;
        const deployedHere = skill ? st.escortDrones.filter((dr) => dr.skillId === skill.id) : [];
        const hasDronesHere = deployedHere.length > 0;
        const flagshipBusyElsewhere =
          Boolean(st.activeCombat) || (Boolean(st.activeSkillTask) && st.activeSkillTask?.skillId !== skillId);
        const showFlagship = !flagshipBusyElsewhere;
        const displayActionId = isRunning ? st.activeSkillTask?.actionId : deployedHere[0]?.actionId;
        const activeIdx =
          displayActionId && skill ? Math.max(0, skill.actions.findIndex((a) => a.id === displayActionId)) : 0;
        const accent = skill?.accent ?? '#32b8c6';
        const cfg = getSceneConfig(skillId, activeIdx);
        const stageAction = skill?.actions[activeIdx];
        const tierColor = (stageAction?.outputItemId && ITEMS[stageAction.outputItemId]?.color) || accent;
        const tierStrength = Math.min(0.45, 0.1 + activeIdx * 0.03);
        const tierScale = 0.92 + Math.min(11, activeIdx) * 0.022;
        const vein = skill?.category === 'extraction' && stageAction ? st.veins[stageAction.id] : undefined;
        const veinDepleted = Boolean(vein && vein.hp <= 0);
        const veinRich = Boolean(vein && vein.rich && vein.hp > 0);

        const w = Math.max(20, cssW);
        const h = Math.max(20, cssH);
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Soft ambient spotlight halo (unboxed, floating over painted space backdrop)
        const haloX = cfg.mode === 'shield_reactor' ? w * 0.34 : w * 0.68;
        const haloR = Math.max(14, Math.min(w, h) * 0.54);
        const halo = ctx.createRadialGradient(haloX, h * 0.52, 8, haloX, h * 0.52, haloR);
      halo.addColorStop(0, `${accent}30`);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      const prog = isRunning && st.activeSkillTask ? Math.min(1, st.activeSkillTask.elapsed / Math.max(0.1, st.activeSkillTask.duration)) : 0;

      // Dynamic flagship flight motion tailored per scene (calm hover when on Standby preview!)
      const slalomAmp = isRunning ? (cfg.mode === 'evasive_slalom' ? h * 0.24 : 9) : 5;
      const slalomFreq = isRunning ? (cfg.mode === 'evasive_slalom' ? 3.2 : 2.3) : 1.4;
      const shipBaseX = (cfg.mode === 'shield_reactor' ? w * 0.30 : w * 0.24) + Math.sin(t * (isRunning ? 1.5 : 0.9)) * (isRunning ? 9 : 4) + shipSurge;
      const shipBaseY = h * 0.54 + Math.sin(t * slalomFreq) * slalomAmp;
      const shipPitch = Math.cos(t * slalomFreq) * (isRunning && cfg.mode === 'evasive_slalom' ? 0.24 : isRunning ? 0.07 : 0.03);

      const targetBaseX = w * 0.72 + (isRunning && cfg.mode === 'bounty_hunt' ? Math.cos(t * 1.8) * 14 : 0) + (Math.random() - 0.5) * targetShake;
      const targetBaseY = h * 0.52 + Math.sin(t * (isRunning && cfg.mode === 'bounty_hunt' ? 2.6 : 1.4)) * (isRunning && cfg.mode === 'bounty_hunt' ? 18 : 5) + (Math.random() - 0.5) * targetShake;

      // Process 100% completion VFX events ONLY for THIS actively running skill!
      for (const ev of st.vfxQueue) {
        if (seenVfx.has(ev.id)) continue;
        seenVfx.add(ev.id);
        if (!isRunning) continue;
        if (ev.skillId && ev.skillId !== skillId) continue;
        if (ev.kind === 'skill_complete' || ev.kind === 'level_up') {
          targetShake = cfg.mode === 'bounty_hunt' ? 16 : 10;
          shipSurge = -8;
          impactFlash = 1.0;
          const bx = cfg.mode === 'shield_reactor' || cfg.mode === 'evasive_slalom' ? shipBaseX : targetBaseX;
          const by = cfg.mode === 'shield_reactor' || cfg.mode === 'evasive_slalom' ? shipBaseY : targetBaseY;
          burst(bx, by, ev.color, cfg.mode === 'bounty_hunt' ? 34 : 22, cfg.mode === 'bounty_hunt' ? 210 : 165);
          rings.push({ x: bx, y: by, r: 20, maxR: 118, color: ev.color, age: 0, maxAge: 0.55 });
          if (cfg.mode === 'bounty_hunt') {
            bountyWarpIn = 0.55;
          }
        }
      }

      // Non-overlapping floating loot chips for THIS skill (flagship OR deployed Escort Drones!)
      for (const d of st.stageLootDrops) {
        if (seenDrops.has(d.id)) continue;
        seenDrops.add(d.id);
        if (d.source !== 'skill') continue;
        if (!isRunning && !hasDronesHere) continue;
        if (d.skillId && d.skillId !== skillId) continue;
        let spawnY = targetBaseY - 46;
        for (const existing of drops) {
          if (Math.abs(existing.y - spawnY) < 34) {
            spawnY = Math.min(spawnY, existing.y - 36);
          }
        }
        drops.push({
          id: d.id,
          iconSrc: d.itemId ? `assets/baked/icons/items/${d.itemId}.webp` : 'assets/baked/icons/nav/credits.webp',
          x: Math.max(96, Math.min(w - 96, cfg.mode === 'evasive_slalom' ? w * 0.54 : targetBaseX)),
          y: Math.max(64, spawnY),
          vx: 0,
          vy: -42,
          age: 0,
          maxAge: 1.65,
          label: `+${d.qty} ${d.label}`,
          color: d.color,
        });
      }
      if (seenVfx.size > 140) seenVfx.clear();
      if (seenDrops.size > 140) seenDrops.clear();

      targetShake *= Math.pow(0.002, dt);
      shipSurge *= Math.pow(0.005, dt);
      impactFlash = Math.max(0, impactFlash - dt * 3.2);
      bountyWarpIn = Math.max(0, bountyWarpIn - dt);

      const hullMetrics = HULL_SPRITE_METRICS[st.ship.hullTier] ?? HULL_SPRITE_METRICS[1];
      // Heroic razor-sharp ship presence (~102–118px at T1, growing smoothly up to ~138–154px at T10)
      const targetShipLen = Math.min(h * 0.66, w * 0.21, 154) * (0.84 + (Math.min(10, st.ship.hullTier) - 1) * 0.018);
      const shipSize = Math.round(targetShipLen / hullMetrics.spanY);
      const noseX = shipBaseX + shipSize * (hullMetrics.nose - 0.015);
      const noseY = shipBaseY;

      // Subtle tactical HUD operation tag at top-right of stage (hidden when another activity's Mini-HUD occupies top-right)
      const otherActivityRunning = !isRunning && Boolean(st.activeSkillTask || st.activeCombat);
      if (!otherActivityRunning) {
        const displayTag = isRunning ? cfg.hudTag : hasDronesHere ? 'DRONE OPS ACTIVE' : 'STANDBY // PREVIEW';
        ctx.save();
        ctx.font = '700 10.5px "Exo 2", sans-serif';
        const tagW = ctx.measureText(displayTag).width + 24;
        ctx.fillStyle = 'rgba(13, 17, 24, 0.72)';
        ctx.strokeStyle = isRunning ? `${accent}77` : hasDronesHere ? 'rgba(52, 211, 153, 0.55)' : 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(w - tagW - 10, 8, tagW, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isRunning ? accent : hasDronesHere ? '#34d399' : '#64748b';
        ctx.beginPath();
        ctx.arc(w - tagW - 1, 19, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isRunning ? '#dbe7f5' : hasDronesHere ? '#a7f3d0' : '#94a3b8';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayTag, w - tagW + 7, 19.5);
        ctx.restore();
      } else if (flagshipBusyElsewhere) {
        // Bottom-left status pill when Flagship is deployed at Combat or another Skill (never overlaps top-left title banner or top-right Mini-HUD!)
        const remoteWhere = st.activeCombat
          ? `COMBAT: ${ENEMY_MAP[st.activeCombat.enemyId]?.name ?? 'HOSTILE'}`
          : SKILL_MAP[st.activeSkillTask?.skillId ?? '']?.name?.toUpperCase() ?? 'OTHER OP';
        const tagLabel = hasDronesHere
          ? `DRONE OPS ACTIVE • FLAGSHIP AT ${remoteWhere}`
          : `FLAGSHIP DEPLOYED AT ${remoteWhere}`;
        ctx.save();
        ctx.font = '700 10px "Exo 2", sans-serif';
        const maxPillW = Math.max(140, w * 0.62);
        const textW = Math.min(maxPillW - 24, ctx.measureText(tagLabel).width);
        const pillW = textW + 24;
        const pillY = Math.max(64, h - 30);
        ctx.fillStyle = 'rgba(11, 17, 28, 0.84)';
        ctx.strokeStyle = hasDronesHere ? 'rgba(52, 211, 153, 0.58)' : 'rgba(246, 196, 69, 0.48)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(12, pillY, pillW, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = hasDronesHere ? '#34d399' : '#f6c445';
        ctx.beginPath();
        ctx.arc(22, pillY + 11, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hasDronesHere ? '#d1fae5' : '#fef3c7';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagLabel, 30, pillY + 11.5, maxPillW - 26);
        ctx.restore();
      }

      // ==================== CONTEXTUAL SCENE EFFECTS (BEHIND SHIPS) ====================
      if (cfg.mode === 'evasive_slalom') {
        const rockImg = loadImg(cfg.targetAsset);
        if (isRunning) {
          ctx.save();
          ctx.strokeStyle = 'rgba(148, 210, 255, 0.25)';
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 12; i++) {
            const lx = ((w - ((t * 420 + i * 97) % (w + 120))) + 60);
            const ly = ((i * 53 + 22) % Math.max(40, h - 20));
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + 46, ly);
            ctx.stroke();
          }
          ctx.restore();

          for (const rk of slalomRocks) {
            rk.x -= dt * rk.speed;
            rk.rot += dt * 1.1;
            if (rk.x < -0.15) {
              rk.x = 1.15 + Math.random() * 0.35;
              rk.y = 0.22 + Math.random() * 0.56;
            }
            if (rockImg) {
              ctx.save();
              ctx.translate(rk.x * w, rk.y * h);
              ctx.rotate(rk.rot);
              ctx.drawImage(rockImg, -rk.size / 2, -rk.size / 2, rk.size, rk.size);
              ctx.restore();
            }
          }

          trailPts.unshift({ x: shipBaseX - 36, y: shipBaseY });
          if (trailPts.length > 26) trailPts.pop();
          if (trailPts.length > 2) {
            ctx.save();
            for (let i = 1; i < trailPts.length; i++) {
              const p0 = trailPts[i - 1];
              const p1 = trailPts[i];
              p1.x -= dt * 260;
              const a = 1 - i / trailPts.length;
              ctx.strokeStyle = accent;
              ctx.globalAlpha = a * 0.65;
              ctx.lineWidth = 6 * a;
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();
            }
            ctx.restore();
          }
        } else if (rockImg) {
          // Calm standby preview asteroids hovering gently on the right
          trailPts.length = 0;
          ctx.save();
          ctx.translate(w * 0.72, h * 0.52 + Math.sin(t * 1.2) * 5);
          ctx.rotate(t * 0.15);
          ctx.drawImage(rockImg, -52, -52, 104, 104);
          ctx.restore();
        }
      }

      if (cfg.mode === 'warp_convoy' && isRunning) {
        // Hyperspace tunnel speed streaks pulling toward Warp Gate
        ctx.save();
        for (let i = 0; i < 14; i++) {
          const frac = (t * (isRunning ? 1.4 : 0.4) + i / 14) % 1;
          const sx = shipBaseX + 24 + (targetBaseX - shipBaseX - 24) * frac;
          const sy = shipBaseY + Math.sin(i * 1.7) * 44 * (1 - frac * 0.7);
          ctx.strokeStyle = i % 2 === 0 ? accent : '#fde047';
          ctx.globalAlpha = Math.sin(frac * Math.PI) * 0.45;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx - 18, sy);
          ctx.lineTo(sx + 8, sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      // ==================== ACTIVE SKILL INTERACTION BEAMS / VOLLEYS ====================
      if (isRunning) {
        fireAccum += dt;
        ctx.save();

        if (cfg.mode === 'bounty_hunt') {
          // Dogfight pursuit volleys: flagship fires rapid plasma bolts + twin tracers at wanted ship!
          if (fireAccum >= 0.26) {
            fireAccum = 0;
            const oy = Math.random() > 0.5 ? -10 : 10;
            projectiles.push({
              x: noseX,
              y: noseY + oy,
              vx: 0,
              vy: 0,
              tx: targetBaseX - 18,
              ty: targetBaseY + (Math.random() - 0.5) * 20,
              kind: 'plasma',
              color: accent,
              age: 0,
              maxAge: 0.28,
              curve: 0,
            });
            if (Math.random() < 0.35) {
              // Wanted ship fires weak defensive return bolts!
              projectiles.push({
                x: targetBaseX - 30,
                y: targetBaseY,
                vx: 0,
                vy: 0,
                tx: shipBaseX + 20,
                ty: shipBaseY + (Math.random() - 0.5) * 28,
                kind: 'slug',
                color: '#ef4444',
                age: 0,
                maxAge: 0.36,
                curve: 0,
              });
            }
          }
        } else if (cfg.mode === 'gunnery_kinetic') {
          if (fireAccum >= 0.14) {
            fireAccum = 0;
            projectiles.push({
              x: noseX,
              y: noseY + (Math.random() - 0.5) * 14,
              vx: 0,
              vy: 0,
              tx: targetBaseX - 16,
              ty: targetBaseY + (Math.random() - 0.5) * 24,
              kind: 'slug',
              color: '#fbbf24',
              age: 0,
              maxAge: 0.20,
              curve: 0,
            });
          }
        } else if (cfg.mode === 'gunnery_energy') {
          const bw = 4.5 + Math.sin(t * 32) * 1.8 + prog * 2.8;
          for (const oy of [-9, 9]) {
            ctx.strokeStyle = accent;
            ctx.lineWidth = bw + 8;
            ctx.globalAlpha = 0.32;
            ctx.beginPath();
            ctx.moveTo(noseX, noseY + oy);
            ctx.lineTo(targetBaseX - 12, targetBaseY + oy * 0.3);
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = bw * 0.5;
            ctx.globalAlpha = 0.96;
            ctx.beginPath();
            ctx.moveTo(noseX, noseY + oy);
            ctx.lineTo(targetBaseX - 12, targetBaseY + oy * 0.3);
            ctx.stroke();
          }
          if (Math.random() < 0.55) burst(targetBaseX - 14, targetBaseY + (Math.random() - 0.5) * 20, accent, 2, 120);
        } else if (cfg.mode === 'gunnery_missile') {
          if (fireAccum >= 0.42) {
            fireAccum = 0;
            const dir = Math.random() > 0.5 ? 1 : -1;
            projectiles.push({
              x: shipBaseX + 6,
              y: shipBaseY + dir * 24,
              vx: 0,
              vy: 0,
              tx: targetBaseX - 10,
              ty: targetBaseY + (Math.random() - 0.5) * 18,
              kind: 'missile',
              color: '#f97316',
              age: 0,
              maxAge: 0.58,
              curve: dir * (48 + Math.random() * 26),
            });
          }
        } else if (cfg.mode === 'mining_extraction') {
          // Twin industrial mining lasers + tractor ore fragments flowing back to ship!
          const bw = 3.6 + Math.sin(t * 24) * 1.4 + prog * 2.2;
          const beamCol = veinRich ? '#f6c445' : tierColor;
          const segs = 18;
          const beamPath = (oy: number, phase: number) => {
            ctx.beginPath();
            for (let k = 0; k <= segs; k++) {
              const f = k / segs;
              const x = noseX + (targetBaseX - 18 - noseX) * f;
              const yLine = noseY + oy + (targetBaseY + oy * 0.5 - (noseY + oy)) * f;
              // wobble is pinned at both ends and strongest mid-beam
              const wob = Math.sin(f * Math.PI) * (Math.sin(t * 31 + f * 14 + phase) * 2.4 + Math.sin(t * 13 + f * 6) * 1.6);
              if (k === 0) ctx.moveTo(x, yLine + wob);
              else ctx.lineTo(x, yLine + wob);
            }
          };
          if (!veinDepleted) {
            for (const [oy, phase] of [[-7, 0], [7, 1.7]] as const) {
              ctx.strokeStyle = beamCol;
              ctx.lineWidth = bw + 7;
              ctx.globalAlpha = 0.28;
              beamPath(oy, phase);
              ctx.stroke();
              ctx.strokeStyle = '#fff6d6';
              ctx.lineWidth = bw * 0.5;
              ctx.globalAlpha = 0.95;
              beamPath(oy, phase);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
            // hot impact bloom where the beams bite into the rock
            const ix = targetBaseX - 18;
            const bloom = ctx.createRadialGradient(ix, targetBaseY, 1, ix, targetBaseY, 26 + Math.sin(t * 40) * 4);
            bloom.addColorStop(0, 'rgba(255,255,255,0.95)');
            bloom.addColorStop(0.35, `${beamCol}cc`);
            bloom.addColorStop(1, `${beamCol}00`);
            ctx.fillStyle = bloom;
            ctx.beginPath();
            ctx.arc(ix, targetBaseY, 30, 0, Math.PI * 2);
            ctx.fill();
            if (Math.random() < 0.8) burst(ix, targetBaseY + (Math.random() - 0.5) * 24, beamCol, veinRich ? 4 : 3, 150);
          }
          if (veinDepleted) {
            // Active orbital deposit re-scan sweep so mining NEVER looks frozen during vein respawn!
            ctx.save();
            const scanGrad = ctx.createLinearGradient(noseX, noseY, targetBaseX, targetBaseY);
            scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
            scanGrad.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
            ctx.fillStyle = scanGrad;
            const sweepY = Math.sin(t * 5.2) * 34;
            ctx.beginPath();
            ctx.moveTo(noseX, noseY);
            ctx.lineTo(targetBaseX + 12, targetBaseY + sweepY - 26);
            ctx.lineTo(targetBaseX + 12, targetBaseY + sweepY + 26);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 5]);
            ctx.lineDashOffset = -t * 42;
            ctx.beginPath();
            ctx.moveTo(noseX, noseY);
            ctx.lineTo(targetBaseX, targetBaseY + sweepY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
          // Ore chunks pulled back into cargo hold
          if (fireAccum >= 0.34 && !veinDepleted) {
            fireAccum = 0;
            projectiles.push({
              x: targetBaseX - 20,
              y: targetBaseY + (Math.random() - 0.5) * 24,
              vx: 0,
              vy: 0,
              tx: shipBaseX + 12,
              ty: shipBaseY,
              kind: 'crate',
              color: accent,
              age: 0,
              maxAge: 0.85,
              curve: (Math.random() - 0.5) * 32,
            });
          }
        } else if (cfg.mode === 'gas_siphon') {
          // Luminous wide magnetic vortex funnel pulling plasma/gas clouds into ship intakes!
          const grad = ctx.createLinearGradient(targetBaseX, targetBaseY, noseX, noseY);
          grad.addColorStop(0, `${accent}55`);
          grad.addColorStop(1, `${accent}10`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(targetBaseX - 10, targetBaseY - 34);
          ctx.lineTo(noseX, noseY - 9);
          ctx.lineTo(noseX, noseY + 9);
          ctx.lineTo(targetBaseX - 10, targetBaseY + 34);
          ctx.closePath();
          ctx.fill();

          for (let i = 0; i < 16; i++) {
            const frac = (t * 1.45 + i / 16) % 1;
            const bx = targetBaseX - (targetBaseX - noseX) * frac;
            const by = targetBaseY + (noseY - targetBaseY) * frac + Math.sin(frac * Math.PI * 5 + t * 9 + i) * (24 * (1 - frac));
            ctx.fillStyle = i % 3 === 0 ? '#ffffff' : accent;
            ctx.globalAlpha = 0.88 * Math.sin(frac * Math.PI);
            ctx.beginPath();
            ctx.arc(bx, by, 2.8 + (1 - frac) * 3.4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (cfg.mode === 'salvage_excavate') {
          // Dual cyan tractor tether beams + intermittent amber cutting torch + salvaged cargo pods floating back!
          for (const oy of [-16, 16]) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.2;
            ctx.globalAlpha = 0.55;
            ctx.setLineDash([6, 6]);
            ctx.lineDashOffset = t * 40;
            ctx.beginPath();
            ctx.moveTo(noseX, noseY + oy * 0.4);
            ctx.lineTo(targetBaseX - 14, targetBaseY + oy);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          if (fireAccum >= 0.45) {
            fireAccum = 0;
            burst(targetBaseX - 10, targetBaseY + (Math.random() - 0.5) * 26, '#f59e0b', 5, 95);
            projectiles.push({
              x: targetBaseX - 12,
              y: targetBaseY + (Math.random() - 0.5) * 22,
              vx: 0,
              vy: 0,
              tx: shipBaseX + 10,
              ty: shipBaseY,
              kind: 'crate',
              color: '#f59e0b',
              age: 0,
              maxAge: 0.92,
              curve: (Math.random() - 0.5) * 36,
            });
          }
        } else if (cfg.mode === 'orbital_foundry') {
          // Robotic welder lightning arcs + holographic vertical blueprint assembly scanline on foundry!
          for (const armY of [-34, 34]) {
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 2.6;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.moveTo(targetBaseX - 28, targetBaseY + armY);
            const midX = targetBaseX - 8 + (Math.random() - 0.5) * 14;
            const midY = targetBaseY + armY * 0.45 + (Math.random() - 0.5) * 14;
            ctx.lineTo(midX, midY);
            ctx.lineTo(targetBaseX + 4, targetBaseY + (Math.random() - 0.5) * 10);
            ctx.stroke();
          }
          // Subtle cyan blueprint transfer link from flagship to foundry
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 6]);
          ctx.lineDashOffset = -t * 36;
          ctx.beginPath();
          ctx.moveTo(noseX, noseY);
          ctx.lineTo(targetBaseX - 42, targetBaseY);
          ctx.stroke();
          ctx.setLineDash([]);
          if (Math.random() < 0.55) burst(targetBaseX, targetBaseY, '#fbbf24', 2, 120);
        } else if (cfg.mode === 'shield_reactor') {
          // Harmonic power transfer conduit + pulsing hex shield rings directly around the Flagship!
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.moveTo(targetBaseX - 28, targetBaseY);
          for (let i = 1; i <= 6; i++) {
            const f = i / 6;
            ctx.lineTo(
              targetBaseX - 28 + (noseX - (targetBaseX - 28)) * f,
              targetBaseY + (noseY - targetBaseY) * f + Math.sin(f * Math.PI * 3 + t * 14) * 10,
            );
          }
          ctx.stroke();
        } else if (cfg.mode === 'nanite_bio') {
          // Gentle emerald/cyan bio-stream & repair nanite swarm drifting onto the Flagship!
          for (let i = 0; i < 12; i++) {
            const frac = (t * 0.9 + i / 12) % 1;
            const bx = targetBaseX - 18 - (targetBaseX - 18 - shipBaseX) * frac;
            const by = targetBaseY + (shipBaseY - targetBaseY) * frac + Math.sin(frac * Math.PI * 3 + t * 5 + i) * 18;
            ctx.fillStyle = i % 2 === 0 ? accent : '#4ade80';
            ctx.globalAlpha = Math.sin(frac * Math.PI) * 0.9;
            ctx.beginPath();
            ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (cfg.mode === 'radar_science') {
          // Sweeping 360° holographic radar cone from flagship nose + expanding telemetry sonar rings + returning data packets!
          const sweepAngle = Math.sin(t * 2.2) * 0.34;
          const grad = ctx.createRadialGradient(noseX, noseY, 8, noseX, noseY, Math.max(120, targetBaseX - noseX + 35));
          grad.addColorStop(0, `${accent}44`);
          grad.addColorStop(1, `${accent}04`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(noseX, noseY);
          ctx.arc(noseX, noseY, Math.max(120, targetBaseX - noseX + 30), sweepAngle - 0.24, sweepAngle + 0.24);
          ctx.closePath();
          ctx.fill();

          const sonarR = ((t * 105) % 108) + 18;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.globalAlpha = Math.max(0, 1 - sonarR / 126);
          ctx.beginPath();
          ctx.arc(targetBaseX, targetBaseY, sonarR, 0, Math.PI * 2);
          ctx.stroke();

          if (fireAccum >= 0.28) {
            fireAccum = 0;
            projectiles.push({
              x: targetBaseX - 16,
              y: targetBaseY + (Math.random() - 0.5) * 30,
              vx: 0,
              vy: 0,
              tx: noseX,
              ty: noseY,
              kind: 'packet',
              color: accent,
              age: 0,
              maxAge: 0.65,
              curve: (Math.random() - 0.5) * 34,
            });
          }
        } else if (cfg.mode === 'warp_convoy') {
          // Automated miniature cargo freighter shuttles launching from flagship into Warp Gate!
          for (let i = 0; i < 3; i++) {
            const u = (t * 0.72 + i / 3) % 1;
            const sx = shipBaseX + 26 + (targetBaseX - shipBaseX - 26) * u;
            const sy = shipBaseY + Math.sin(u * Math.PI * 2 + i * 2) * 28 * (1 - u * 0.75);
            ctx.save();
            ctx.translate(sx, sy);
            ctx.globalAlpha = u > 0.88 ? (1 - u) / 0.12 : 0.95;
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-7, -5);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-7, 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Mini engine tail
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(-7, 0, 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else if (cfg.mode === 'drone_swarm') {
          // Squadron of 5 autonomous starfighter micro-drones orbiting & firing synchronized micro-bolts!
          for (let i = 0; i < 5; i++) {
            const ang = t * (2.1 + (i % 2) * 0.4) + (i * Math.PI * 2) / 5;
            const rx = (targetBaseX - shipBaseX) * 0.52;
            const ry = 46 + (i % 2) * 18;
            const cx = (shipBaseX + targetBaseX) * 0.52;
            const cy = h * 0.52;
            const dx = cx + Math.cos(ang) * rx;
            const dy = cy + Math.sin(ang) * ry;
            const heading = Math.atan2(Math.cos(ang) * ry, -Math.sin(ang) * rx);

            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate(heading);
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-6, -5.5);
            ctx.lineTo(-3.5, 0);
            ctx.lineTo(-6, 5.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            if (Math.sin(t * 9 + i * 2) > 0.92) {
              ctx.strokeStyle = accent;
              ctx.lineWidth = 1.6;
              ctx.globalAlpha = 0.75;
              ctx.beginPath();
              ctx.moveTo(dx, dy);
              ctx.lineTo(targetBaseX, targetBaseY);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }

      // ==================== RENDER TARGET SCENE OBJECT (3D BAKED PROP OR BOUNTY ENEMY SHIP!) ====================
      if (cfg.mode !== 'evasive_slalom') {
        const targetImg = loadImg(cfg.targetAsset);
        const propSize = cfg.mode === 'bounty_hunt'
          ? Math.min(168, Math.max(122, Math.min(w * 0.36, h * 0.68)))
          : Math.min(176, Math.max(126, Math.min(w * 0.40, h * 0.70)));

        ctx.save();
        ctx.translate(targetBaseX, targetBaseY);

        // Smooth warp-in scale/slide when next bounty ship enters!
        let warpScale = 1;
        if (cfg.mode === 'bounty_hunt' && bountyWarpIn > 0) {
          const wf = 1 - bountyWarpIn / 0.55;
          ctx.translate((1 - wf) * 85, 0);
          warpScale = 0.35 + wf * 0.65;
          ctx.globalAlpha = Math.min(1, wf * 1.4);
        }

        // Rotate enemy ships to face LEFT toward player flagship (enemy assets face -Y, so +PI/2 faces left!)
        if (cfg.mode === 'bounty_hunt') {
          ctx.rotate(Math.PI / 2 + Math.sin(t * 2.4) * 0.08);
        } else if (cfg.mode === 'warp_convoy') {
          ctx.rotate(t * (isRunning ? 0.55 : 0.18));
        } else {
          ctx.rotate(Math.sin(t * (isRunning ? 2.4 : 1.1)) * 0.05);
        }

        const ps = warpScale * (1 + (isRunning ? prog * 0.04 : 0) + impactFlash * 0.10);
        ctx.scale(ps, ps);

        // Warp Gate glowing swirling inner vortex core!
        if (cfg.mode === 'warp_convoy') {
          const vg = ctx.createRadialGradient(0, 0, 4, 0, 0, propSize * 0.38);
          vg.addColorStop(0, '#ffffff');
          vg.addColorStop(0.35, accent);
          vg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = vg;
          ctx.beginPath();
          ctx.arc(0, 0, propSize * 0.38, 0, Math.PI * 2);
          ctx.fill();
        }

        if (targetImg) {
          const tinted = cfg.mode === 'bounty_hunt' ? targetImg : getTintedProp(targetImg, tierColor, tierStrength);
          const sz = cfg.mode === 'bounty_hunt' ? propSize : propSize * tierScale;
          const crispTarget = getCrispSprite(tinted, sz, {
            key: cfg.mode === 'bounty_hunt' ? targetImg.src : `${targetImg.src}|${tierColor}|${tierStrength.toFixed(2)}`,
            sharpen: 0.22,
          });
          // Fast radial rim halo instead of expensive 60fps Canvas shadowBlur Gaussian pass
          if (veinRich || isRunning) {
            const glowR = sz * 0.56;
            const tg = ctx.createRadialGradient(0, 0, sz * 0.14, 0, 0, glowR);
            tg.addColorStop(0, veinRich ? 'rgba(246, 196, 69, 0.36)' : `${tierColor}28`);
            tg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.arc(0, 0, glowR, 0, Math.PI * 2);
            ctx.fill();
          }
          if (veinDepleted) ctx.globalAlpha *= 0.28 + 0.12 * Math.sin(t * 5);
          ctx.drawImage(crispTarget, -sz / 2, -sz / 2, sz, sz);
          if (veinRich) {
            // glittering facets on a RICH deposit
            for (let k = 0; k < 6; k++) {
              const a = t * 1.7 + k * 1.05;
              const r = sz * (0.18 + 0.14 * ((k * 37) % 5) / 5);
              const tw = Math.max(0, Math.sin(t * 7 + k * 2.3));
              ctx.fillStyle = `rgba(255, 236, 160, ${(tw * 0.95).toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.7, 1.5 + tw * 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          if (veinDepleted) {
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
            ctx.font = '800 11px "Exo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fda4af';
            ctx.fillText('DEPLETED — RE-SCANNING', 0, sz * 0.42);
          }
        }

        if (impactFlash > 0.05) {
          ctx.globalAlpha = impactFlash * 0.65;
          ctx.fillStyle = '#fff5cc';
          ctx.beginPath();
          ctx.arc(0, 0, 42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Bounty Target Lock Reticle HUD around Wanted Ship (active lock ONLY when Bounty Hunting is running!)
        if (cfg.mode === 'bounty_hunt' && isRunning) {
          const r = propSize * 0.44 + Math.sin(t * 5) * 3;
          ctx.save();
          ctx.translate(targetBaseX, targetBaseY);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.rotate(t * 0.65);
          for (let q = 0; q < 4; q++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.arc(0, 0, r, 0.18, 0.58);
            ctx.stroke();
          }
          // Corner lock brackets
          ctx.rotate(-t * 0.65);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2.2;
          const b = propSize * 0.42;
          const c = 12;
          for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            ctx.beginPath();
            ctx.moveTo(sx * b, sy * (b - c));
            ctx.lineTo(sx * b, sy * b);
            ctx.lineTo(sx * (b - c), sy * b);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Foundry holographic vertical blueprint scanline (0% -> 100%)
        if (cfg.mode === 'orbital_foundry' && isRunning) {
          const scanY = targetBaseY + propSize * 0.36 - prog * (propSize * 0.72);
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(targetBaseX - propSize * 0.36, scanY);
          ctx.lineTo(targetBaseX + propSize * 0.36, scanY);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ==================== RENDER EVOLVING FLAGSHIP + MOUNTED MODULES ====================
      // Consistency rule: ONLY render the Flagship here if it is actually stationed here (active on this skill OR idle).
      // When busy in Combat or another Skill, the Flagship is physically at that other location!
      if (showFlagship) {
        const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, st.ship.hullTier - 1)];
        const hullImg = loadImg(hullDef.asset);

        ctx.save();
        ctx.translate(Math.round(shipBaseX), Math.round(shipBaseY));
        ctx.rotate(Math.PI / 2 + shipPitch);

        // Sleek nozzle-aligned ion afterburner thruster plumes
        const sternY = shipSize * (hullMetrics.stern - 0.018);
        const flameLen = (isRunning ? 26 : 15) + Math.sin(t * 36) * 5 + st.ship.hullTier * 1.1;
        const flameHalfW = Math.max(2.6, Math.min(5.2, targetShipLen * 0.04));
        for (const normX of hullMetrics.thrusters) {
          const tx = normX * shipSize;
          const fg = ctx.createLinearGradient(tx, sternY, tx, sternY + flameLen);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.35, accent);
          fg.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(tx, sternY + flameLen * 0.44, flameHalfW, flameLen * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        const paintDef = SHIP_PAINT_SCHEMES.find((p) => p.id === st.ship.paint);
        const visualTiers = st.getEffectiveModuleVisualTiers();

        if (hullImg) {
          const loadedMods: Array<{ family: string; tier: number; img: HTMLImageElement }> = [];
          for (const m of SHIP_MODULES) {
            const vt = visualTiers[m.family] ?? 0;
            if (vt > 0) {
              const mImg = loadImg(`assets/baked/ship/mod_${m.family}_${vt}.webp`);
              if (mImg) loadedMods.push({ family: m.family, tier: vt, img: mImg });
            }
          }
          const shipSprite = getCrispShipComposite({
            hullImg,
            hullTier: st.ship.hullTier,
            paintId: st.ship.paint,
            paintFilter: paintDef?.canvasFilter ?? 'none',
            modScale: moduleSpriteScale(st.ship.hullTier),
            modules: loadedMods,
            displayPx: shipSize,
          });
          ctx.drawImage(shipSprite, -shipSize / 2, -shipSize / 2, shipSize, shipSize);
        }
        ctx.restore();

        // Overlay Effects ON Flagship for Shield/Reactor & Hull Nanite Repair skills!
        if (cfg.mode === 'shield_reactor') {
          ctx.save();
          ctx.translate(shipBaseX, shipBaseY);
          const r = 64 + Math.sin(t * 4.5) * 4 + (isRunning ? prog * 10 : 0);
          ctx.strokeStyle = accent;
          ctx.lineWidth = isRunning ? 3.2 : 1.8;
          ctx.globalAlpha = isRunning ? 0.82 : 0.35;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = t * 0.7 + (k * Math.PI) / 3;
            const hx = Math.cos(a) * r;
            const hy = Math.sin(a) * r * 0.86;
            if (k === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.stroke();

          if (isRunning) {
            const pulseR = ((t * 78) % 86) + 20;
            ctx.globalAlpha = Math.max(0, 1 - pulseR / 106) * 0.7;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else if (cfg.mode === 'nanite_bio' && isRunning) {
          // Sweeping emerald/cyan diagnostic repair beam across Flagship hull!
          const sweepX = shipBaseX - 54 + ((t * 110) % 108);
          ctx.save();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 2.6;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(sweepX, shipBaseY - 46);
          ctx.lineTo(sweepX, shipBaseY + 46);
          ctx.stroke();
          ctx.restore();
        }
      } else if (!hasDronesHere) {
        // Subtle empty mooring beacon on the left side when Flagship is deployed elsewhere and no drones are here
        ctx.save();
        ctx.translate(w * 0.25, h * 0.54);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 9.5px "Rajdhani", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
        ctx.fillText('FLAGSHIP AWAY', 0, -4);
        ctx.font = '600 8.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.68)';
        ctx.fillText('Engage to recall', 0, 9);
        ctx.restore();
      }

      // ==================== LIVE ANIMATED DEPLOYED ESCORT DRONES ON THIS SKILL STAGE ====================
      if (deployedHere.length > 0) {
        const droneOffsets: Array<{ ox: number; oy: number; col: string }> = showFlagship
          ? [
              { ox: 64, oy: -54, col: '#34d399' },
              { ox: 56, oy: 56, col: '#38bdf8' },
              { ox: -42, oy: -66, col: '#f6c445' },
            ]
          : deployedHere.length === 1
            ? [
                { ox: 0, oy: 0, col: '#34d399' },
                { ox: 0, oy: 0, col: '#38bdf8' },
                { ox: 0, oy: 0, col: '#f6c445' },
              ]
            : [
                { ox: 8, oy: -36, col: '#34d399' },
                { ox: -16, oy: 36, col: '#38bdf8' },
                { ox: 34, oy: 18, col: '#f6c445' },
              ];
        const anchorX = showFlagship ? shipBaseX : w * 0.28;
        const anchorY = showFlagship ? shipBaseY : h * 0.54;
        for (let di = 0; di < deployedHere.length; di++) {
          const dr = deployedHere[di];
          const off = droneOffsets[dr.slotIndex % droneOffsets.length];
          const phase = t * 2.4 + dr.slotIndex * 2.1;
          const dx = anchorX + off.ox + Math.cos(phase) * 14;
          const dy = anchorY + off.oy + Math.sin(phase * 1.3) * 9;
          const drProg = Math.min(1, dr.elapsed / Math.max(0.2, dr.duration));

          // Live Emerald/Cyan Micro-Utility Laser Beam from Drone to Skill Target!
          ctx.save();
          const dBeamGrad = ctx.createLinearGradient(dx + 14, dy, targetBaseX - 10, targetBaseY);
          dBeamGrad.addColorStop(0, '#ffffff');
          dBeamGrad.addColorStop(0.25, off.col);
          dBeamGrad.addColorStop(1, `${off.col}88`);
          ctx.strokeStyle = dBeamGrad;
          ctx.lineWidth = 2.6 + Math.sin(t * 26 + di) * 0.8;
          ctx.globalAlpha = 0.82;
          ctx.beginPath();
          ctx.moveTo(dx + 14, dy);
          ctx.lineTo(targetBaseX - 10, targetBaseY + (dr.slotIndex - 1) * 10);
          ctx.stroke();

          // White-hot inner core beam
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.0;
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.moveTo(dx + 14, dy);
          ctx.lineTo(targetBaseX - 10, targetBaseY + (dr.slotIndex - 1) * 10);
          ctx.stroke();

          // Impact shimmer bloom on target (cheap translucent circles — no shadowBlur!)
          ctx.fillStyle = `${off.col}44`;
          ctx.beginPath();
          ctx.arc(targetBaseX - 10, targetBaseY + (dr.slotIndex - 1) * 10, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath();
          ctx.arc(targetBaseX - 10, targetBaseY + (dr.slotIndex - 1) * 10, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (Math.random() < 0.10) {
            burst(targetBaseX - 10, targetBaseY + (dr.slotIndex - 1) * 10, off.col, 1, 80);
          }

          // Drone Chassis, Thruster Plume & Live Cycle Progress Ring!
          ctx.save();
          ctx.translate(dx, dy);
          // Ion micro-thruster trail pointing left
          const tGrad = ctx.createLinearGradient(-12, 0, -28 - Math.sin(t * 32) * 4, 0);
          tGrad.addColorStop(0, '#ffffff');
          tGrad.addColorStop(0.45, off.col);
          tGrad.addColorStop(1, 'rgba(52,211,153,0)');
          ctx.fillStyle = tGrad;
          ctx.beginPath();
          ctx.ellipse(-18, 0, 9, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Cheap soft aura halo behind drone (replaces expensive shadowBlur!)
          ctx.fillStyle = `${off.col}22`;
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0, Math.PI * 2);
          ctx.fill();

          // Outer faint progress track + glowing active cycle progress arc
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = off.col;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + drProg * Math.PI * 2);
          ctx.stroke();

          // Sleek Armored Aerospace Hex-Wing Escort Drone Chassis (crisp 60fps vector hull)
          // Swept twin thruster wings
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-4, -12);
          ctx.lineTo(-10, -9);
          ctx.lineTo(-6, -3);
          ctx.lineTo(-6, 3);
          ctx.lineTo(-10, 9);
          ctx.lineTo(-4, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Armored central fuselage
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(4, -6);
          ctx.lineTo(-9, -4);
          ctx.lineTo(-11, 0);
          ctx.lineTo(-9, 4);
          ctx.lineTo(4, 6);
          ctx.closePath();
          ctx.fill();

          // Glowing sensor core & forward utility emitter nozzle
          ctx.fillStyle = off.col;
          ctx.beginPath();
          ctx.arc(2, 0, 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(13, 0, 2.1, 0, Math.PI * 2);
          ctx.fill();

          // Crisp D#N telemetry tag below drone
          ctx.font = '800 9.5px "Rajdhani", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = off.col;
          ctx.fillText(`DRONE #${dr.slotIndex + 1}`, 0, 31);
          ctx.restore();
        }
      }

      // ==================== PHASE 3 INTERACTIVE SKILL STAGE DRIFT ANOMALY (OPTIONAL ACTIVE BONUS!) ====================
      if (isRunning) {
        if (!driftRef.current) {
          nextDriftSec -= dt;
          if (nextDriftSec <= 0 && w > 240) {
            const kinds: Array<{ kind: DriftAnomaly['kind']; color: string }> = [
              { kind: 'crystal', color: '#f6c445' },
              { kind: 'salvage', color: '#34d399' },
              { kind: 'quantum', color: '#38bdf8' },
            ];
            const pick = kinds[driftSeq % kinds.length];
            driftRef.current = {
              id: driftSeq++,
              x: w + 28,
              y: Math.max(46, Math.min(h - 46, h * (0.24 + Math.random() * 0.42))),
              vx: -(44 + Math.random() * 18),
              phase: Math.random() * Math.PI * 2,
              kind: pick.kind,
              color: pick.color,
            };
          }
        } else {
          const da = driftRef.current;
          da.x += da.vx * dt;
          const dy = da.y + Math.sin(t * 2.8 + da.phase) * 14;

          // Check click hit from user!
          if (clickTriggerRef.current) {
            const click = clickTriggerRef.current;
            clickTriggerRef.current = null;
            if (Math.hypot(click.x - da.x, click.y - dy) <= 34) {
              const res = st.claimStageDriftBonus(skillId);
              burst(da.x, dy, da.color, 30, 190);
              rings.push({ x: da.x, y: dy, r: 12, maxR: 92, color: da.color, age: 0, maxAge: 0.52 });
              drops.push({
                id: `drift_${da.id}_${Date.now()}`,
                iconSrc: res.itemId ? `assets/baked/icons/items/${res.itemId}.webp` : 'assets/baked/icons/nav/credits.webp',
                x: Math.max(110, Math.min(w - 110, da.x)),
                y: Math.max(30, dy - 16),
                vx: 0,
                vy: -36,
                age: 0,
                maxAge: 2.1,
                label: `✦ ${res.label}`,
                color: da.color,
              });
              driftRef.current = null;
              nextDriftSec = 18 + Math.random() * 10;
            }
          }

          if (driftRef.current) {
            if (da.x < -36) {
              driftRef.current = null;
              nextDriftSec = 16 + Math.random() * 10;
            } else {
              // Draw shimmering interactive crystal/pod + pulsing targeting ring
              ctx.save();
              ctx.translate(da.x, dy);
              const pulse = 1 + Math.sin(t * 7) * 0.12;
              const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26 * pulse);
              g.addColorStop(0, '#ffffff');
              g.addColorStop(0.35, `${da.color}cc`);
              g.addColorStop(1, `${da.color}00`);
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
              ctx.fill();

              // Faceted drifting crystal diamond core
              ctx.rotate(t * 1.4);
              ctx.fillStyle = da.color;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(0, -13);
              ctx.lineTo(10, 0);
              ctx.lineTo(0, 13);
              ctx.lineTo(-10, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              // Outer rotating dashed reticle
              ctx.rotate(-t * 2.6);
              ctx.strokeStyle = da.color;
              ctx.lineWidth = 1.4;
              ctx.setLineDash([5, 4]);
              ctx.beginPath();
              ctx.arc(0, 0, 21, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();

              // Crisp micro label below pod
              ctx.save();
              ctx.font = '700 9.5px "Exo 2", sans-serif';
              const lbl = '✦ BONUS POD';
              const lw = ctx.measureText(lbl).width + 10;
              ctx.fillStyle = 'rgba(6, 12, 24, 0.88)';
              ctx.strokeStyle = da.color;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.roundRect(da.x - lw / 2, dy + 22, lw, 14, 4);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#ffffff';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(lbl, da.x, dy + 29);
              ctx.restore();
            }
          }
        }
      } else {
        driftRef.current = null;
      }

      // ==================== UPDATE & DRAW PROJECTILES, SHOCKWAVES, PARTICLES & LOOT ====================
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.age += dt;
        const u = Math.min(1, pr.age / pr.maxAge);
        const cx = (pr.x + pr.tx) * 0.5;
        const cy = (pr.y + pr.ty) * 0.5 + pr.curve;
        const px = (1 - u) * (1 - u) * pr.x + 2 * (1 - u) * u * cx + u * u * pr.tx;
        const py = (1 - u) * (1 - u) * pr.y + 2 * (1 - u) * u * cy + u * u * pr.ty;

        ctx.save();
        if (pr.kind === 'slug' || pr.kind === 'plasma') {
          const ang = Math.atan2(pr.ty - pr.y, pr.tx - pr.x);
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = pr.kind === 'plasma' ? 4.5 : 3;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();
        } else if (pr.kind === 'missile') {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (Math.random() < 0.7) {
            particles.push({
              x: px, y: py, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 18,
              life: 0, maxLife: 0.32, size: 3.4, color: 'rgba(226,232,240,0.75)',
            });
          }
        } else if (pr.kind === 'packet') {
          ctx.fillStyle = pr.color;
          ctx.fillRect(px - 4, py - 2.5, 8, 5);
        } else if (pr.kind === 'crate') {
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = 1.8;
          ctx.fillRect(px - 5, py - 5, 10, 10);
          ctx.strokeRect(px - 5, py - 5, 10, 10);
        }
        ctx.restore();

        if (pr.age >= pr.maxAge) {
          if (pr.kind === 'slug' || pr.kind === 'plasma' || pr.kind === 'missile') {
            burst(pr.tx, pr.ty, pr.color, pr.kind === 'missile' ? 14 : 6, pr.kind === 'missile' ? 140 : 90);
          }
          projectiles.splice(i, 1);
        }
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        if (r.age >= r.maxAge) { rings.splice(i, 1); continue; }
        const f = r.age / r.maxAge;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 4 * (1 - f);
        ctx.globalAlpha = 1 - f;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r + (r.maxR - r.r) * f, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        const a = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.age += dt;
        if (d.age >= d.maxAge) { drops.splice(i, 1); continue; }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= Math.pow(0.28, dt);
        d.vy = d.vy * Math.pow(0.32, dt) - 16 * dt;
        const p = d.age / d.maxAge;
        const alpha = p < 0.14 ? p / 0.14 : p > 0.72 ? (1 - p) / 0.28 : 1;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
        const tw = ctx.measureText(d.label).width;
        const pw = tw + 38;
        ctx.fillStyle = 'rgba(20, 23, 27, 0.95)';
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(d.x - pw / 2, d.y - 14, pw, 28, 6);
        ctx.fill();
        ctx.stroke();

        const ic = loadImg(d.iconSrc);
        if (ic) ctx.drawImage(ic, d.x - pw / 2 + 5, d.y - 11, 22, 22);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.label, d.x - pw / 2 + 30, d.y + 0.5);
        ctx.restore();
      }

      } catch {
        // Guard animation loop against transient resize / swap edge cases
      } finally {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      resizeObserver?.disconnect();
    };
  }, [skillId]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !driftRef.current) return;
    const rect = canvas.getBoundingClientRect();
    clickTriggerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const da = driftRef.current;
    if (!da) {
      canvas.style.cursor = 'default';
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const dy = da.y + Math.sin(performance.now() * 0.0028 + da.phase) * 14;
    canvas.style.cursor = Math.hypot(mx - da.x, my - dy) <= 34 ? 'pointer' : 'default';
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      onMouseMove={handleCanvasMove}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        background: 'transparent',
      }}
    />
  );
};
