import { PartRarity, ShipModuleFamily, ShipPaintScheme, ShipPartBlueprint, ShipPartStats } from '../types/game';

export const RARITY_META: Record<PartRarity, { label: string; color: string; bg: string; border: string; enhanceMult: number }> = {
  common:    { label: 'COMMON',    color: '#cbd5e1', bg: 'rgba(100,116,139,0.20)', border: '#64748b', enhanceMult: 1.00 },
  uncommon:  { label: 'UNCOMMON',  color: '#4ade80', bg: 'rgba(34,197,94,0.18)',   border: '#22c55e', enhanceMult: 1.15 },
  rare:      { label: 'RARE',      color: '#38bdf8', bg: 'rgba(56,189,248,0.20)',  border: '#38bdf8', enhanceMult: 1.35 },
  epic:      { label: 'EPIC',      color: '#c084fc', bg: 'rgba(168,85,247,0.22)',  border: '#a855f7', enhanceMult: 1.65 },
  legendary: { label: 'LEGENDARY', color: '#f6c445', bg: 'rgba(246,196,69,0.22)',  border: '#f6c445', enhanceMult: 2.05 },
  omega:     { label: 'OMEGA',     color: '#22d3ee', bg: 'rgba(34,211,238,0.24)',  border: '#67e8f9', enhanceMult: 2.60 },
};

export interface PaintSchemeDef {
  id: ShipPaintScheme;
  name: string;
  subtitle: string;
  swatch: string;
  accentSwatch: string;
  threeTintHex: number | null; // null = original baked material
  canvasFilter: string;
  unlockReqLabel: string;
  minBossCleared: number;
}

export const SHIP_PAINT_SCHEMES: PaintSchemeDef[] = [
  {
    id: 'default',
    name: 'Factory Horizon Issue',
    subtitle: 'Original shipyard composite coating.',
    swatch: '#475569',
    accentSwatch: '#38bdf8',
    threeTintHex: null,
    canvasFilter: 'none',
    unlockReqLabel: 'Unlocked at Start',
    minBossCleared: 0,
  },
  {
    id: 'titanium_navy',
    name: 'Titanium Navy Stealth',
    subtitle: 'Deep cobalt naval coating with glacier highlights.',
    swatch: '#1d4ed8',
    accentSwatch: '#60a5fa',
    threeTintHex: 0x3b82f6,
    canvasFilter: 'hue-rotate(12deg) saturate(1.22)',
    unlockReqLabel: 'Clear Sector 02 Boss',
    minBossCleared: 2,
  },
  {
    id: 'crimson_vanguard',
    name: 'Crimson Vanguard',
    subtitle: 'Aggressive red-iron corsair hunter livery.',
    swatch: '#dc2626',
    accentSwatch: '#fb7185',
    threeTintHex: 0xe11d48,
    canvasFilter: 'hue-rotate(-42deg) saturate(1.38)',
    unlockReqLabel: 'Clear Sector 05 Boss',
    minBossCleared: 5,
  },
  {
    id: 'emerald_aether',
    name: 'Emerald Aether',
    subtitle: 'Bio-resonant teal-emerald expedition finish.',
    swatch: '#059669',
    accentSwatch: '#34d399',
    threeTintHex: 0x10b981,
    canvasFilter: 'hue-rotate(85deg) saturate(1.28)',
    unlockReqLabel: 'Clear Sector 10 Boss',
    minBossCleared: 10,
  },
  {
    id: 'arctic_white',
    name: 'Arctic Polar Prime',
    subtitle: 'Pristine bright ceramic-white orbital hull coat.',
    swatch: '#e2e8f0',
    accentSwatch: '#38bdf8',
    threeTintHex: 0xe2e8f0,
    canvasFilter: 'brightness(1.22) contrast(1.06) saturate(0.72)',
    unlockReqLabel: 'Clear Sector 15 Boss',
    minBossCleared: 15,
  },
  {
    id: 'obsidian_gold',
    name: 'Obsidian Sovereign Gold',
    subtitle: 'Prestige dark-matter alloy trimmed with pure gold.',
    swatch: '#0f172a',
    accentSwatch: '#f6c445',
    threeTintHex: 0xf59e0b,
    canvasFilter: 'contrast(1.16) saturate(1.35) sepia(0.24)',
    unlockReqLabel: 'Clear Sector 20 Boss',
    minBossCleared: 20,
  },
];

interface FamilySeed {
  family: ShipModuleFamily;
  names: [string, string, string, string]; // Common, Rare, Epic (Uncharted), Legendary/Omega (Uncharted/Endgame)
  alloyChain: [string, string, string, string];
  statScale: (tierMult: number) => ShipPartStats;
  lorePrefix: string;
}

const FAMILY_SEEDS: FamilySeed[] = [
  {
    family: 'turret',
    names: ['Vulcan Rotary Twin-Gun', 'Hyper-Coil Rail Battery', 'Aether Tri-Barrel Accelerator', 'Omega Star-Cleaver Railgun'],
    alloyChain: ['ferrite_plate', 'titanium_alloy', 'aether_composite', 'omega_sovereign_alloy'],
    statScale: (m) => ({ attackFlat: Math.round(8 * m), attackPct: Number((0.10 * m).toFixed(2)) }),
    lorePrefix: 'Wing-mounted kinetic cannon array delivering sustained armor-piercing volleys.',
  },
  {
    family: 'missile',
    names: ['Micro-Swarm Rocket Pod', 'Guided Plasma Salvo Pod', 'Antimatter Seeker Rack', 'Sovereign Supernova Barrage'],
    alloyChain: ['cobalt_steel_bar', 'plasma_warhead', 'antimatter_torpedo', 'omega_sovereign_alloy'],
    statScale: (m) => ({ attackPct: Number((0.08 * m).toFixed(2)), critPct: Number((0.03 * m).toFixed(3)) }),
    lorePrefix: 'Outer-wing ordnance pod engineered for explosive critical burst strikes.',
  },
  {
    family: 'shield',
    names: ['Basic Deflector Emitter', 'Hex-Grid Shield Array', 'Phase-Shift Aegis Halo', 'Omega Singularity Barrier'],
    alloyChain: ['ferrite_plate', 'cryo_crystal', 'aetherium_crystal', 'singularity_essence'],
    statScale: (m) => ({ shieldFlat: Math.round(45 * m), shieldPct: Number((0.14 * m).toFixed(2)) }),
    lorePrefix: 'Projects layered hexagonal energy barriers around the flagship hull.',
  },
  {
    family: 'mining',
    names: ['Salvage Mining Laser', 'Twin-Beam Ore Cutter', 'Resonant Quantum Drill Rig', 'Omega Prism Core Harvester'],
    alloyChain: ['ferrite_plate', 'optic_lens', 'fusion_coil', 'omega_prism_ore'],
    statScale: (m) => ({ speedPct: Number((0.05 * m).toFixed(3)), doubleOutputPct: Number((0.04 * m).toFixed(3)) }),
    lorePrefix: 'Forward industrial extractor rig accelerating asteroid, comet, and core harvests.',
  },
  {
    family: 'armor',
    names: ['Welded Ferrite Flank Plates', 'Reactive Tungsten Slab Armor', 'Neutronium Bulwark Plating', 'Omega Impervious Exoshell'],
    alloyChain: ['ferrite_plate', 'tungsten_plate', 'neutronium_plate', 'omega_sovereign_alloy'],
    statScale: (m) => ({ hpFlat: Math.round(90 * m), hpPct: Number((0.12 * m).toFixed(2)), defenseFlat: Math.round(14 * m) }),
    lorePrefix: 'Bolted flank composite armor absorbing devastating capital-ship impacts.',
  },
  {
    family: 'engine',
    names: ['Ion Afterburner Nacelles', 'Plasma Vector Thrusters', 'Slipstream Warp Drives', 'Omega Relativistic Engine Bank'],
    alloyChain: ['cobalt_steel_bar', 'platinum_conduit', 'warp_regulator', 'singularity_essence'],
    statScale: (m) => ({ speedPct: Number((0.06 * m).toFixed(3)), critPct: Number((0.015 * m).toFixed(3)) }),
    lorePrefix: 'High-thrust stern drive nacelles speeding up combat volleys and all 50 skills.',
  },
  {
    family: 'radar',
    names: ['Deep-Belt Sensor Dish', 'Tactical Telemetry Array', 'Precursor Quantum Scanner', 'Omega Omniscience Array'],
    alloyChain: ['nav_data_core', 'micro_processor', 'precursor_cipher', 'neural_matrix'],
    statScale: (m) => ({ xpPct: Number((0.08 * m).toFixed(2)), lootPct: Number((0.08 * m).toFixed(2)) }),
    lorePrefix: 'Dorsal telemetry array boosting XP gains, rare salvage discovery, and anomaly scans.',
  },
  {
    family: 'drone',
    names: ['Scout Escort Drone Rack', 'Twin Combat UAV Hangar', 'Autonomous Swarm Carrier Bay', 'Omega Apex Sentinel Wing'],
    alloyChain: ['salvage_scrap', 'drone_chassis', 'neural_matrix', 'omega_blueprint'],
    statScale: (m) => ({ attackFlat: Math.round(10 * m), lootPct: Number((0.06 * m).toFixed(2)), doubleOutputPct: Number((0.03 * m).toFixed(3)) }),
    lorePrefix: 'Robotic wingman pods flanking your flagship in both combat and resource sweeps.',
  },
  {
    family: 'lance',
    names: ['Chin Pulse Laser', 'Heavy Photonic Siege Lance', 'Helios Corona Beam Cannon', 'Omega Horizon Spinal Lance'],
    alloyChain: ['optic_lens', 'fusion_coil', 'antimatter_cell', 'omega_sovereign_alloy'],
    statScale: (m) => ({ attackFlat: Math.round(14 * m), attackPct: Number((0.12 * m).toFixed(2)) }),
    lorePrefix: 'Centerline spinal energy cannon built to crack multi-phase Sector Boss shields.',
  },
  {
    family: 'capacitor',
    names: ['Copper Flux Coils', 'Superconducting Arc Banks', 'Quantum Overcharge Spires', 'Omega Zero-Point Capacitors'],
    alloyChain: ['cobalt_steel_bar', 'fusion_coil', 'antimatter_cell', 'singularity_essence'],
    statScale: (m) => ({ critPct: Number((0.035 * m).toFixed(3)), speedPct: Number((0.04 * m).toFixed(3)) }),
    lorePrefix: 'Flank discharge coils supercharging weapon cadence and critical hit bursts.',
  },
  {
    family: 'cargo_pod',
    names: ['Bolted Ore Canisters', 'Pressurized Alloy Containers', 'Sub-Space Compression Pods', 'Omega Infinite Hold Vaults'],
    alloyChain: ['ferrite_plate', 'tungsten_plate', 'aether_composite', 'starforge_ingot'],
    statScale: (m) => ({ doubleOutputPct: Number((0.05 * m).toFixed(3)), lootPct: Number((0.10 * m).toFixed(2)) }),
    lorePrefix: 'Twin hull-mounted cargo cylinders maximizing resource multiplication and credit haul.',
  },
  {
    family: 'point_def',
    names: ['Rotary Flak Turrets', 'Automated CIWS Laser Grid', 'Aegis Interceptor Domes', 'Omega Absolute Denial Matrix'],
    alloyChain: ['tungsten_plate', 'iridium_bulkhead', 'neutronium_plate', 'omega_sovereign_alloy'],
    statScale: (m) => ({ defenseFlat: Math.round(24 * m), hpPct: Number((0.10 * m).toFixed(2)) }),
    lorePrefix: 'Automated defensive turrets shooting down incoming boss missiles and torpedoes.',
  },
  {
    family: 'reactor',
    names: ['Deuterium Aux Core', 'Fusion Ring Generator', 'Antimatter Spine Reactor', 'Omega Singularity Heart'],
    alloyChain: ['helium3_gas', 'warp_regulator', 'antimatter_cell', 'singularity_essence'],
    statScale: (m) => ({ shieldPct: Number((0.12 * m).toFixed(2)), speedPct: Number((0.05 * m).toFixed(3)), hpPct: Number((0.06 * m).toFixed(2)) }),
    lorePrefix: 'Dorsal auxiliary power plant feeding extra energy into shields, engines, and tools.',
  },
  {
    family: 'cloaking',
    names: ['Thermal Baffle Shroud', 'Phase-Refraction Fins', 'Quantum Ghost ECM Mantle', 'Omega Void-Veil Generator'],
    alloyChain: ['optic_lens', 'neural_matrix', 'dark_matter_shard', 'omega_blueprint'],
    statScale: (m) => ({ xpPct: Number((0.09 * m).toFixed(2)), critPct: Number((0.025 * m).toFixed(3)), lootPct: Number((0.06 * m).toFixed(2)) }),
    lorePrefix: 'Stealth sensor-refracting wings amplifying ambush crits and recon XP.',
  },
];

// Build all 56 Craftable & Discoverable 3D Ship Part Blueprints (14 families × 4 progressive rarity tiers!)
export const SHIP_PART_BLUEPRINTS: ShipPartBlueprint[] = FAMILY_SEEDS.flatMap((seed) => {
  const tiers: {
    suffix: string;
    rarity: PartRarity;
    vTier: 1 | 2 | 3;
    reqHull: number;
    defaultDiscovered: boolean;
    mult: number;
    cr: number;
    qty: number;
    hint: string;
  }[] = [
    { suffix: 'mk1', rarity: 'common',    vTier: 1, reqHull: 1, defaultDiscovered: true,  mult: 1.0,  cr: 580,     qty: 8,  hint: 'Standard Shipyard Blueprint' },
    { suffix: 'mk2', rarity: 'rare',      vTier: 2, reqHull: 3, defaultDiscovered: true,  mult: 2.35, cr: 9500,    qty: 16, hint: 'Unlocked by Mid-Frontier Foundry' },
    { suffix: 'mk3', rarity: 'epic',      vTier: 2, reqHull: 5, defaultDiscovered: false, mult: 5.2,  cr: 115000,  qty: 26, hint: 'Discover via Uncharted Planets or Mid-Rim Bosses' },
    { suffix: 'mk4', rarity: 'legendary', vTier: 3, reqHull: 8, defaultDiscovered: false, mult: 11.5, cr: 1400000, qty: 38, hint: 'Discover via Deep Uncharted Worlds or Omega Bosses' },
  ];

  return tiers.map((t, idx) => ({
    id: `bp_${seed.family}_${t.suffix}`,
    family: seed.family,
    name: seed.names[idx],
    rarity: t.rarity,
    visualTier: t.vTier,
    reqHullTier: t.reqHull,
    discoveredByDefault: t.defaultDiscovered,
    sourceHint: t.hint,
    craftCredits: t.cr,
    craftInputs: [{ itemId: seed.alloyChain[idx], qty: t.qty }],
    stats: seed.statScale(t.mult),
    lore: seed.lorePrefix,
  }));
});

/** Share of a blueprint's alloy input returned when salvaging a boss-looted (free) part. */
export const LOOTED_PART_ALLOY_REFUND = 0.25;

export const PART_BLUEPRINT_MAP: Record<string, ShipPartBlueprint> = Object.fromEntries(
  SHIP_PART_BLUEPRINTS.map((b) => [b.id, b])
);

export interface ModularSynergyDef {
  id: string;
  name: string;
  requiredFamilies: [ShipModuleFamily, ShipModuleFamily];
  bonusLabel: string;
  bonuses: ShipPartStats;
  accent: string;
}

export const MODULAR_SYNERGIES: ModularSynergyDef[] = [
  {
    id: 'syn_rail_overdrive',
    name: 'Hyper-Velocity Volley',
    requiredFamilies: ['turret', 'capacitor'],
    bonusLabel: '+22% Attack Power & +6% Crit Chance',
    bonuses: { attackPct: 0.22, critPct: 0.06 },
    accent: '#f97316',
  },
  {
    id: 'syn_industrial_rig',
    name: 'Industrial Harvester Rig',
    requiredFamilies: ['mining', 'cargo_pod'],
    bonusLabel: '+18% Double Resource & +12% Action Speed',
    bonuses: { doubleOutputPct: 0.18, speedPct: 0.12 },
    accent: '#f59e0b',
  },
  {
    id: 'syn_aegis_grid',
    name: 'Harmonic Aegis Grid',
    requiredFamilies: ['shield', 'reactor'],
    bonusLabel: '+30% Max Shield & +15% Max Hull HP',
    bonuses: { shieldPct: 0.30, hpPct: 0.15 },
    accent: '#38bdf8',
  },
  {
    id: 'syn_phantom_strike',
    name: 'Phantom Strike Protocol',
    requiredFamilies: ['lance', 'cloaking'],
    bonusLabel: '+26% Attack Power & +8% Crit Chance',
    bonuses: { attackPct: 0.26, critPct: 0.08 },
    accent: '#c084fc',
  },
  {
    id: 'syn_fortress_bulwark',
    name: 'Orbital Fortress Bulwark',
    requiredFamilies: ['armor', 'point_def'],
    bonusLabel: '+28% Max Hull HP & +120 Base Defense',
    bonuses: { hpPct: 0.28, defenseFlat: 120 },
    accent: '#34d399',
  },
  {
    id: 'syn_pathfinder',
    name: 'Deep-Space Pathfinder',
    requiredFamilies: ['engine', 'radar'],
    bonusLabel: '+15% Global Speed & +22% Global XP',
    bonuses: { speedPct: 0.15, xpPct: 0.22 },
    accent: '#22d3ee',
  },
];

// Smart "Jump-to-Farm" mapping: clicking any missing material jumps directly to the skill that produces it!
export const ITEM_FARM_SKILL_MAP: Record<string, string> = {
  ferrite_ore: 'asteroid_mining',
  copper_ferrite_ore: 'asteroid_mining',
  cobalt_ore: 'asteroid_mining',
  titanium_ore: 'asteroid_mining',
  tungsten_ore: 'asteroid_mining',
  iridium_ore: 'asteroid_mining',
  platinum_ore: 'asteroid_mining',
  void_quartz: 'asteroid_mining',
  solar_amber_crystal: 'asteroid_mining',
  aetherium_crystal: 'asteroid_mining',
  neutronium_ore: 'asteroid_mining',
  omega_prism_ore: 'asteroid_mining',
  starforge_core_ore: 'core_drilling',
  cryo_crystal: 'ice_harvesting',
  helium3_gas: 'gas_siphoning',
  deuterium_gas: 'gas_siphoning',
  xenon_ion_gas: 'gas_siphoning',
  plasma_isotope: 'gas_siphoning',
  nebula_aether_gas: 'gas_siphoning',
  antimatter_cell: 'gas_siphoning',
  dark_matter_shard: 'gas_siphoning',
  singularity_essence: 'gas_siphoning',
  salvage_scrap: 'wreckage_salvaging',
  ferrite_plate: 'ore_refining',
  cobalt_steel_bar: 'ore_refining',
  titanium_alloy: 'ore_refining',
  tungsten_plate: 'ore_refining',
  platinum_conduit: 'ore_refining',
  iridium_bulkhead: 'ore_refining',
  aether_composite: 'ore_refining',
  fusion_coil: 'ore_refining',
  neutronium_plate: 'ore_refining',
  starforge_ingot: 'ore_refining',
  omega_sovereign_alloy: 'ore_refining',
  optic_lens: 'weaponry_assembly',
  plasma_warhead: 'weaponry_assembly',
  antimatter_torpedo: 'weaponry_assembly',
  railgun_slug_pack: 'weaponry_assembly',
  nav_data_core: 'micro_circuitry',
  micro_processor: 'micro_circuitry',
  precursor_cipher: 'micro_circuitry',
  warp_regulator: 'micro_circuitry',
  neural_matrix: 'micro_circuitry',
  drone_chassis: 'robotics_drones',
  solar_cell_charge: 'solar_skimming',
  emergency_sealant: 'bio_ration_synthesis',
  patch_gel: 'bio_ration_synthesis',
  nano_repair_kit: 'bio_ration_synthesis',
  cryo_med_pack: 'bio_ration_synthesis',
  aether_regen_pack: 'bio_ration_synthesis',
  sovereign_nanites: 'bio_ration_synthesis',
  omega_repair_swarm: 'bio_ration_synthesis',
  boss_blueprint: 'bounty_hunting',
  omega_blueprint: 'bounty_hunting',
  xeno_relic: 'xeno_archaeology',
};

export const PART_ENHANCE_STEP = 0.14;

export function formatPartStatsShort(stats: ShipPartStats, enhanceLevel = 0, enhanceStep = PART_ENHANCE_STEP): string[] {
  const m = 1 + enhanceLevel * enhanceStep;
  const out: string[] = [];
  if (stats.attackFlat) out.push(`+${Math.round(stats.attackFlat * m)} ATK`);
  if (stats.attackPct) out.push(`+${Math.round(stats.attackPct * m * 100)}% ATK`);
  if (stats.hpFlat) out.push(`+${Math.round(stats.hpFlat * m)} HP`);
  if (stats.hpPct) out.push(`+${Math.round(stats.hpPct * m * 100)}% HP`);
  if (stats.shieldFlat) out.push(`+${Math.round(stats.shieldFlat * m)} SHD`);
  if (stats.shieldPct) out.push(`+${Math.round(stats.shieldPct * m * 100)}% SHD`);
  if (stats.defenseFlat) out.push(`+${Math.round(stats.defenseFlat * m)} DEF`);
  if (stats.critPct) out.push(`+${(stats.critPct * m * 100).toFixed(1)}% Crit`);
  if (stats.speedPct) out.push(`+${(stats.speedPct * m * 100).toFixed(1)}% Speed`);
  if (stats.xpPct) out.push(`+${Math.round(stats.xpPct * m * 100)}% XP`);
  if (stats.lootPct) out.push(`+${Math.round(stats.lootPct * m * 100)}% Loot`);
  if (stats.doubleOutputPct) out.push(`+${Math.round(stats.doubleOutputPct * m * 100)}% 2× Yield`);
  return out;
}
