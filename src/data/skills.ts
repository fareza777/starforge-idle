import { ItemDef, ResourceCost, SkillCategory, SkillDef, SkillActionDef, SceneAnimKind, SkillUnlockReq } from '../types/game';

export const MAX_SKILL_LEVEL = 100;

// Authentic exponential Rank curve (Rank 1 -> 100):
// Responsive early progression, genuinely earned mid-game & endgame mastery!
export const XP_TABLE: number[] = (() => {
  const arr = [0, 0];
  let points = 0;
  for (let lvl = 2; lvl <= MAX_SKILL_LEVEL + 1; lvl++) {
    points += Math.floor(lvl - 1 + 300 * Math.pow(2, (lvl - 1) / 7.0));
    arr.push(Math.floor(points / 4));
  }
  return arr;
})();

export function levelFromXp(xp: number): number {
  let lo = 1;
  let hi = MAX_SKILL_LEVEL;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (xp >= XP_TABLE[mid]) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

// Core Galactic Items (56 Unique Items: Ores, Crystals, Gases, Alloys, Tech Components, Munitions, Bio-Rations, Blueprints & Relics)
// Calibrated for genuine Credit scarcity in early sectors (S01-S05) scaling exponentially into Deep-Core endgame (S15-S25).
export const ITEMS: Record<string, ItemDef> = {
  // Raw Ores & Crystals (13)
  ferrite_ore: { id: 'ferrite_ore', name: 'Ferrite Ore', category: 'ore', rarity: 'common', sellValue: 2, color: '#cbd5e1', description: 'Basic iron-rich asteroid rock used for starter refining.' },
  copper_ferrite_ore: { id: 'copper_ferrite_ore', name: 'Copper-Ferrite Nugget', category: 'ore', rarity: 'common', sellValue: 4, color: '#fb923c', description: 'Conductive copper-bearing asteroid ore for early wiring & coils.' },
  cobalt_ore: { id: 'cobalt_ore', name: 'Cobalt-Nickel Ore', category: 'ore', rarity: 'uncommon', sellValue: 6, color: '#60a5fa', description: 'Heat-resistant blue-grey metal prized for reinforced frames.' },
  titanium_ore: { id: 'titanium_ore', name: 'Titanium Ore', category: 'ore', rarity: 'uncommon', sellValue: 10, color: '#38bdf8', description: 'Lightweight structural ore mined from mid-belt veins.' },
  tungsten_ore: { id: 'tungsten_ore', name: 'Dense Tungsten Ore', category: 'ore', rarity: 'uncommon', sellValue: 16, color: '#94a3b8', description: 'Ultra-heavy refractory ore forged into kinetic armor plates.' },
  iridium_ore: { id: 'iridium_ore', name: 'Iridium Ore', category: 'ore', rarity: 'rare', sellValue: 26, color: '#818cf8', description: 'High-density refractory metal prized for cruiser hulls.' },
  platinum_ore: { id: 'platinum_ore', name: 'Orbital Platinum Ore', category: 'ore', rarity: 'rare', sellValue: 42, color: '#e2e8f0', description: 'Noble catalyst metal mined from ancient asteroid cores.' },
  void_quartz: { id: 'void_quartz', name: 'Void Quartz Cluster', category: 'ore', rarity: 'rare', sellValue: 58, color: '#c084fc', description: 'Deep-space crystalline lattice resonating with sub-space fields.' },
  solar_amber_crystal: { id: 'solar_amber_crystal', name: 'Solar Amber Crystal', category: 'ore', rarity: 'epic', sellValue: 85, color: '#f59e0b', description: 'Sun-baked crystalline prism radiating concentrated photonic heat.' },
  aetherium_crystal: { id: 'aetherium_crystal', name: 'Aetherium Crystal', category: 'ore', rarity: 'epic', sellValue: 120, color: '#22d3ee', description: 'Resonant crystalline lattice fueling capital-class reactors.' },
  neutronium_ore: { id: 'neutronium_ore', name: 'Neutronium Core Ore', category: 'ore', rarity: 'epic', sellValue: 185, color: '#f472b6', description: 'Hyper-compressed degenerate matter chipped from dead stars.' },
  starforge_core_ore: { id: 'starforge_core_ore', name: 'Starforge Hyper-Ore', category: 'ore', rarity: 'legendary', sellValue: 320, color: '#fbbf24', description: 'Ultra-dense stellar matter forged near neutron stars.' },
  omega_prism_ore: { id: 'omega_prism_ore', name: 'Omega Prism Crystal', category: 'ore', rarity: 'legendary', sellValue: 560, color: '#67e8f9', description: 'Pinnacle harmonic crystal harvested only in the Galactic Core.' },

  // Gases, Cryo, Salvage & Exotic Harvests (12)
  helium3_gas: { id: 'helium3_gas', name: 'Helium-3 Canister', category: 'gas', rarity: 'common', sellValue: 4, color: '#60a5fa', description: 'Clean fusion fuel siphoned from upper gas giant layers.' },
  deuterium_gas: { id: 'deuterium_gas', name: 'Deuterium Fuel Cell', category: 'gas', rarity: 'uncommon', sellValue: 10, color: '#22d3ee', description: 'Enriched heavy-hydrogen propellant for frigate drives.' },
  xenon_ion_gas: { id: 'xenon_ion_gas', name: 'Xenon Ion Canister', category: 'gas', rarity: 'uncommon', sellValue: 18, color: '#818cf8', description: 'Inert propellant ionized for high-thrust warp nacelles.' },
  plasma_isotope: { id: 'plasma_isotope', name: 'Plasma Isotope', category: 'gas', rarity: 'rare', sellValue: 32, color: '#f472b6', description: 'Ionized nebula gas for directed-energy weapons.' },
  nebula_aether_gas: { id: 'nebula_aether_gas', name: 'Condensed Nebula Aether', category: 'gas', rarity: 'epic', sellValue: 75, color: '#c084fc', description: 'Hyper-compressed stellar dust rich in exotic catalysts.' },
  cryo_crystal: { id: 'cryo_crystal', name: 'Cryo-Ice Shard', category: 'gas', rarity: 'uncommon', sellValue: 8, color: '#67e8f9', description: 'Pure comet ice refined into reactor coolants.' },
  salvage_scrap: { id: 'salvage_scrap', name: 'Derelict Hull Scrap', category: 'component', rarity: 'common', sellValue: 3, color: '#f59e0b', description: 'Recovered plates and wiring from abandoned freighters.' },
  solar_cell_charge: { id: 'solar_cell_charge', name: 'Photonic Charge Cell', category: 'munition', rarity: 'uncommon', sellValue: 12, color: '#fde047', description: 'High-capacity energy cell used by Tactical Command directives.' },
  bio_algae: { id: 'bio_algae', name: 'Hydroponic Bio-Algae', category: 'ration', rarity: 'common', sellValue: 3, color: '#4ade80', description: 'Nutrient-dense shipboard biomass for crew rations and hull paste.' },
  antimatter_cell: { id: 'antimatter_cell', name: 'Contained Antimatter Cell', category: 'gas', rarity: 'epic', sellValue: 180, color: '#fb7185', description: 'Magnetically suspended antimatter powering capital lances.' },
  dark_matter_shard: { id: 'dark_matter_shard', name: 'Graviton Shard', category: 'artifact', rarity: 'legendary', sellValue: 420, color: '#c084fc', description: 'Stabilized exotic particle captured in deep-space gravity wells.' },
  singularity_essence: { id: 'singularity_essence', name: 'Singularity Core Essence', category: 'artifact', rarity: 'legendary', sellValue: 780, color: '#f472b6', description: 'Crystallized Hawking-field resonance from Sector 20+ horizons.' },

  // Refined Alloys & Armor Bulkheads (10)
  ferrite_plate: { id: 'ferrite_plate', name: 'Refined Ferrite Alloy', category: 'component', rarity: 'common', sellValue: 7, color: '#e2e8f0', description: 'Smelted structural plating for starter ship upgrades.' },
  cobalt_steel_bar: { id: 'cobalt_steel_bar', name: 'Cobalt-Steel Bar', category: 'component', rarity: 'uncommon', sellValue: 15, color: '#60a5fa', description: 'Reinforced alloy bar engineered for cargo pods & framing.' },
  titanium_alloy: { id: 'titanium_alloy', name: 'Titanium-Carbon Alloy', category: 'component', rarity: 'uncommon', sellValue: 28, color: '#38bdf8', description: 'Aerospace-grade composite used across mid-tier ship modules.' },
  tungsten_plate: { id: 'tungsten_plate', name: 'Tungsten Armor Plate', category: 'component', rarity: 'rare', sellValue: 48, color: '#cbd5e1', description: 'Kinetic-deflecting armor slab built for CIWS & hull reinforcement.' },
  platinum_conduit: { id: 'platinum_conduit', name: 'Platinum Super-Conduit', category: 'component', rarity: 'rare', sellValue: 78, color: '#f8fafc', description: 'Zero-loss power busbar linking capital weapons and shields.' },
  iridium_bulkhead: { id: 'iridium_bulkhead', name: 'Iridium Dreadnought Plate', category: 'component', rarity: 'rare', sellValue: 115, color: '#a78bfa', description: 'Heavy capital-grade hull armor forged under high pressure.' },
  aether_composite: { id: 'aether_composite', name: 'Aetherium Hull Composite', category: 'component', rarity: 'epic', sellValue: 210, color: '#22d3ee', description: 'Harmonic-infused capital hull laminate resisting plasma beams.' },
  neutronium_plate: { id: 'neutronium_plate', name: 'Neutronium Capital Plate', category: 'component', rarity: 'epic', sellValue: 360, color: '#f472b6', description: 'Impossibly dense armor forged from stellar-core matter.' },
  starforge_ingot: { id: 'starforge_ingot', name: 'Starforge Sovereign Ingot', category: 'component', rarity: 'legendary', sellValue: 620, color: '#facc15', description: 'Pinnacle galactic alloy required for Titan and Ark evolutions.' },
  omega_sovereign_alloy: { id: 'omega_sovereign_alloy', name: 'Omega Sovereign Alloy', category: 'component', rarity: 'legendary', sellValue: 1150, color: '#fde047', description: 'Ultimate meta-material forged in Sector 25 Omega Crucibles.' },

  // High-Tech Components & Munitions (9)
  optic_lens: { id: 'optic_lens', name: 'Laser Focusing Lens', category: 'component', rarity: 'uncommon', sellValue: 22, color: '#22d3ee', description: 'Precision crystal aperture required for Axial Plasma Lances.' },
  micro_processor: { id: 'micro_processor', name: 'Quantum Micro-Core', category: 'component', rarity: 'rare', sellValue: 44, color: '#2dd4bf', description: 'Precision targeting & telemetry chip for advanced modules.' },
  fusion_coil: { id: 'fusion_coil', name: 'Magnetic Fusion Coil', category: 'component', rarity: 'rare', sellValue: 68, color: '#f59e0b', description: 'High-amperage containment coil powering Flux Capacitors.' },
  warp_regulator: { id: 'warp_regulator', name: 'FTL Warp Regulator', category: 'component', rarity: 'epic', sellValue: 135, color: '#818cf8', description: 'Spacetime stabilization manifold for Auxiliary Fusion Cores.' },
  neural_matrix: { id: 'neural_matrix', name: 'Autonomous Neural Matrix', category: 'component', rarity: 'epic', sellValue: 185, color: '#c084fc', description: 'Tactical predictive logic core powering Phase-ECM shrouds.' },
  railgun_slug_pack: { id: 'railgun_slug_pack', name: 'Hyper-Velocity Rail Slugs', category: 'munition', rarity: 'uncommon', sellValue: 18, color: '#fb923c', description: 'Mach-20 tungsten penetrators for kinetic broadsides.' },
  plasma_warhead: { id: 'plasma_warhead', name: 'Guided Plasma Warhead', category: 'munition', rarity: 'rare', sellValue: 38, color: '#fb7185', description: 'High-yield ordnance warhead increasing volley damage.' },
  antimatter_torpedo: { id: 'antimatter_torpedo', name: 'Antimatter Siege Torpedo', category: 'munition', rarity: 'epic', sellValue: 140, color: '#f43f5e', description: 'Capital-grade guided annihilation warhead for boss kills.' },
  drone_chassis: { id: 'drone_chassis', name: 'Autonomous Drone Frame', category: 'component', rarity: 'epic', sellValue: 95, color: '#34d399', description: 'Modular robotic escort chassis deployed during combat & mining.' },

  // Consumable Hull Repair / Crew Rations (7 — scaled cleanly from Mk-I Shuttle to Mk-X Sovereign Ark!)
  emergency_sealant: { id: 'emergency_sealant', name: 'Quick-Foam Hull Sealant', category: 'ration', rarity: 'common', sellValue: 3, healAmount: 28, color: '#a3e635', description: 'Fast-curing starter polymer foam. Restores 28 Hull HP.' },
  patch_gel: { id: 'patch_gel', name: 'Hull Patch Gel', category: 'ration', rarity: 'common', sellValue: 5, healAmount: 75, color: '#4ade80', description: 'Quick-sealing hull repair paste. Restores 75 Hull HP.' },
  nano_repair_kit: { id: 'nano_repair_kit', name: 'Nano-Repair Capsule', category: 'ration', rarity: 'uncommon', sellValue: 22, healAmount: 280, color: '#22d3ee', description: 'Swarming micro-bots that mend armor mid-battle. Restores 280 Hull HP.' },
  cryo_med_pack: { id: 'cryo_med_pack', name: 'Cryo-Stabilizer Cell', category: 'ration', rarity: 'rare', sellValue: 58, healAmount: 1100, color: '#38bdf8', description: 'Emergency thermal & hull regeneration pack. Restores 1,100 Hull HP.' },
  aether_regen_pack: { id: 'aether_regen_pack', name: 'Aetherium Regen Injector', category: 'ration', rarity: 'epic', sellValue: 140, healAmount: 4500, color: '#2dd4bf', description: 'Resonant field reconstructor for heavy cruiser hulls. Restores 4,500 Hull HP.' },
  sovereign_nanites: { id: 'sovereign_nanites', name: 'Sovereign Nanite Core', category: 'ration', rarity: 'epic', sellValue: 290, healAmount: 18000, color: '#fbbf24', description: 'Capital-grade instant hull reconstruction swarm. Restores 18,000 Hull HP.' },
  omega_repair_swarm: { id: 'omega_repair_swarm', name: 'Omega Reconstruction Swarm', category: 'ration', rarity: 'legendary', sellValue: 680, healAmount: 65000, color: '#67e8f9', description: 'Endgame self-replicating molecular hull restoration. Restores 65,000 Hull HP.' },

  // Data Cores, Relics & Boss Blueprints (5)
  nav_data_core: { id: 'nav_data_core', name: 'Encrypted Nav-Data Core', category: 'artifact', rarity: 'uncommon', sellValue: 20, color: '#38bdf8', description: 'Telemetry log yielding Star Cartography & Research boosts.' },
  precursor_cipher: { id: 'precursor_cipher', name: 'Precursor Star Cipher', category: 'artifact', rarity: 'rare', sellValue: 85, color: '#22d3ee', description: 'Encrypted navigational star-code from Mid-Rim ruins.' },
  xeno_relic: { id: 'xeno_relic', name: 'Ancient Machinery Relic', category: 'artifact', rarity: 'epic', sellValue: 220, color: '#f59e0b', description: 'Pre-federation mechanical artifact recovered from deep sectors.' },
  boss_blueprint: { id: 'boss_blueprint', name: 'Flagship Evolution Blueprint', category: 'blueprint', rarity: 'legendary', sellValue: 550, color: '#fde047', description: 'Drops from Sector Bosses. Unlocks higher Flagship Hull Chassis tiers.' },
  omega_blueprint: { id: 'omega_blueprint', name: 'Omega Sovereign Blueprint', category: 'blueprint', rarity: 'legendary', sellValue: 1400, color: '#67e8f9', description: 'Ultimate schematic dropped by Galactic Core Omega Bosses.' },
};

interface SkillBlueprint {
  id: string;
  name: string;
  shortName: string;
  category: SkillCategory;
  accent: string;
  icon: string;
  description: string;
  propAsset: string;
  animKind: SceneAnimKind;
  unlockReq: SkillUnlockReq;
  actionNames: [string, string, string, string, string, string];
  outputs: [string, string, string, string, string, string];
  inputs?: (Array<{ itemId: string; qty: number }> | undefined)[];
  baseSeconds: number;
}

const SKILL_BLUEPRINTS: SkillBlueprint[] = [
  // ==================== A. COMBAT & TACTICAL (10 SKILLS) ====================
  {
    id: 'kinetic_ballistics',
    name: 'Kinetic Ballistics',
    shortName: 'Kinetic',
    category: 'combat',
    accent: '#f97316',
    icon: 'Crosshair',
    description: 'Master rotary autocannons, flak batteries, and hypersonic railguns. Increases Kinetic combat accuracy and hull penetration.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'combat_fire',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Calibrate Vulcan Turrets', 'Tungsten Slug Drills', 'Twin Flak Barrage', 'Coilgun Overpressure', 'Hyper-Velocity Railgun', 'Capital Mass-Driver Calibration'],
    outputs: ['salvage_scrap', 'ferrite_plate', 'titanium_alloy', 'plasma_warhead', 'iridium_bulkhead', 'starforge_ingot'],
    baseSeconds: 2.2,
  },
  {
    id: 'directed_energy',
    name: 'Directed Energy',
    shortName: 'Energy',
    category: 'combat',
    accent: '#22d3ee',
    icon: 'Zap',
    description: 'Harness focused pulse lasers, plasma lances, and particle beams to melt enemy deflector shields.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'combat_fire',
    unlockReq: { type: 'skill_level', skillId: 'kinetic_ballistics', level: 5, label: 'Kinetic Ballistics Lv 5' },
    actionNames: ['Pulse Laser Alignment', 'Thermal Beam Focus', 'Ion Disruptor Tuning', 'Plasma Lance Charge', 'Positron Beam Array', 'Stellar Nova Cannon'],
    outputs: ['solar_cell_charge', 'solar_cell_charge', 'plasma_isotope', 'plasma_isotope', 'micro_processor', 'dark_matter_shard'],
    baseSeconds: 2.4,
  },
  {
    id: 'ordnance_missiles',
    name: 'Ordnance & Missiles',
    shortName: 'Ordnance',
    category: 'combat',
    accent: '#ef4444',
    icon: 'Rocket',
    description: 'Deploy guided torpedoes, micro-swarm rockets, and heavy siege warheads for explosive burst strikes.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'combat_fire',
    unlockReq: { type: 'sector_boss', sectorId: 1, label: 'Defeat Sector 1 Boss' },
    actionNames: ['Dummy Pod Salvo', 'Seeker Rocket Lock', 'Cluster Swarm Guidance', 'EMP Torpedo Calibration', 'Antimatter Siege Salvo', 'Nova Barrage Protocol'],
    outputs: ['plasma_warhead', 'plasma_warhead', 'plasma_warhead', 'titanium_alloy', 'iridium_bulkhead', 'starforge_ingot'],
    baseSeconds: 2.8,
  },
  {
    id: 'drone_warfare',
    name: 'Drone Warfare',
    shortName: 'Drones',
    category: 'combat',
    accent: '#10b981',
    icon: 'Bot',
    description: 'Coordinate autonomous fighter wings, interceptors, and shield-leech micro-drones around your flagship.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'probe_deploy',
    unlockReq: { type: 'sector_boss', sectorId: 2, label: 'Defeat Sector 2 Boss' },
    actionNames: ['Scout Micro-Drone Wing', 'Laser Escort Formation', 'Repair Swarm Routing', 'EMP Interceptor Flock', 'Siege Bomber Wing', 'Sovereign Autonomous Armada'],
    outputs: ['salvage_scrap', 'drone_chassis', 'drone_chassis', 'micro_processor', 'drone_chassis', 'starforge_ingot'],
    baseSeconds: 2.6,
  },
  {
    id: 'hull_integrity',
    name: 'Hull Integrity',
    shortName: 'Hull HP',
    category: 'combat',
    accent: '#e11d48',
    icon: 'HeartPulse',
    description: 'Reinforce bulkheads, damage-control teams, and structural framing to expand flagship Max Hull HP.',
    propAsset: 'assets/baked/props/prop_derelict_wreck.webp',
    animKind: 'repair_nanites',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Bulkhead Stress Test', 'Welded Rib Reinforcement', 'Reactive Plate Bracing', 'Zero-G Shock Dampeners', 'Iridium Spine Fortification', 'Sovereign Fortress Frame'],
    outputs: ['ferrite_plate', 'ferrite_plate', 'titanium_alloy', 'iridium_bulkhead', 'iridium_bulkhead', 'starforge_ingot'],
    baseSeconds: 2.4,
  },
  {
    id: 'deflector_shields',
    name: 'Deflector Shields',
    shortName: 'Shields',
    category: 'combat',
    accent: '#38bdf8',
    icon: 'Shield',
    description: 'Boost maximum deflector shield capacity, harmonic mitigation, and passive shield recharge rates.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Harmonic Grid Tuning', 'Polarized Emitter Cycle', 'Hex-Barrier Overcharge', 'Phase-Shift Deflection', 'Adaptive Aegis Matrix', 'Singularity Barrier Field'],
    outputs: ['solar_cell_charge', 'cryo_crystal', 'solar_cell_charge', 'micro_processor', 'aetherium_crystal', 'dark_matter_shard'],
    baseSeconds: 2.3,
  },
  {
    id: 'evasive_piloting',
    name: 'Evasive Piloting',
    shortName: 'Piloting',
    category: 'combat',
    accent: '#06b6d4',
    icon: 'Navigation',
    description: 'Master high-G thrusters, vector rolls, and asteroid slaloms to increase combat evasion and critical windows.',
    propAsset: 'assets/baked/props/prop_asteroid_ore.webp',
    animKind: 'trade_warp',
    unlockReq: { type: 'skill_level', skillId: 'hull_integrity', level: 8, label: 'Hull Integrity Lv 8' },
    actionNames: ['Thruster Vector Drills', 'Debris Slalom Run', 'High-G Roll Evasion', 'Gravity Slingshot Turn', 'Micro-Warp Blink Dodge', 'Hyper-Drift Mastery'],
    outputs: ['nav_data_core', 'helium3_gas', 'nav_data_core', 'solar_cell_charge', 'micro_processor', 'dark_matter_shard'],
    baseSeconds: 2.1,
  },
  {
    id: 'electronic_warfare',
    name: 'Electronic Warfare',
    shortName: 'ECM',
    category: 'combat',
    accent: '#a855f7',
    icon: 'Radio',
    description: 'Jam enemy targeting locks, disrupt hostile shields, and inject sensor spoofing packets during battle.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'sector_boss', sectorId: 1, label: 'Defeat Sector 1 Boss' },
    actionNames: ['Sensor Noise Sweep', 'Targeting Lock Jammer', 'Firewall Intrusion', 'Shield Frequency Spoof', 'Fleet Comms Blackout', 'Quantum Ghost Protocol'],
    outputs: ['nav_data_core', 'nav_data_core', 'micro_processor', 'micro_processor', 'xeno_relic', 'dark_matter_shard'],
    baseSeconds: 2.7,
  },
  {
    id: 'bounty_hunting',
    name: 'Bounty Hunting',
    shortName: 'Bounty',
    category: 'combat',
    accent: '#fbbf24',
    icon: 'Target',
    description: 'Complete Galactic Bounty Contracts against sector pirates and rogue AI fleets for massive bonus loot and damage multipliers.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'star_scan',
    unlockReq: { type: 'skill_level', skillId: 'kinetic_ballistics', level: 10, label: 'Kinetic Ballistics Lv 10' },
    actionNames: ['Outer Belt Patrol Intel', 'Pirate Transponder Trace', 'Smuggler Convoy Dossier', 'Rogue Dreadnought Track', 'Deep-Void Syndicate Hunt', 'Apex Sovereign Warrant'],
    outputs: ['nav_data_core', 'salvage_scrap', 'plasma_warhead', 'xeno_relic', 'xeno_relic', 'boss_blueprint'],
    baseSeconds: 3.0,
  },
  {
    id: 'tactical_command',
    name: 'Tactical Command',
    shortName: 'Command',
    category: 'combat',
    accent: '#f59e0b',
    icon: 'Award',
    description: 'Unlock shipboard Command Directives & Reactor Overdrives (Precision Lock, Aegis Protocol, Overclocked Volleys) fueled by Photonic Cells.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'skill_level', skillId: 'deflector_shields', level: 10, label: 'Deflector Shields Lv 10' },
    actionNames: ['Bridge Drill Protocol', 'Fire-Control Synchronization', 'Capacitor Diversion Grid', 'Capital Siege Doctrine', 'Zero-Latency Fleet Link', 'Horizon Supreme Command'],
    outputs: ['solar_cell_charge', 'nav_data_core', 'solar_cell_charge', 'micro_processor', 'xeno_relic', 'starforge_ingot'],
    baseSeconds: 2.8,
  },

  // ==================== B. EXTRACTION & HARVESTING (10 SKILLS) ====================
  {
    id: 'asteroid_mining',
    name: 'Asteroid Mining',
    shortName: 'Mining',
    category: 'extraction',
    accent: '#f59e0b',
    icon: 'Pickaxe',
    description: 'Carve metallic ores and rare crystalline veins from drifting asteroid belts using flagship mining lasers.',
    propAsset: 'assets/baked/props/prop_asteroid_ore.webp',
    animKind: 'mining_laser',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Ferrite Dust Belt', 'Dense Ferrite Boulder', 'Titanium Vein Cluster', 'Iridium Core Asteroid', 'Aetherium Crystal Rift', 'Starwright Neutron Rock'],
    outputs: ['ferrite_ore', 'ferrite_ore', 'titanium_ore', 'iridium_ore', 'aetherium_crystal', 'starforge_core_ore'],
    baseSeconds: 2.0,
  },
  {
    id: 'gas_siphoning',
    name: 'Gas Giant Siphoning',
    shortName: 'Siphoning',
    category: 'extraction',
    accent: '#3b82f6',
    icon: 'Wind',
    description: 'Skim upper planetary atmospheres to vacuum Helium-3, Deuterium, and volatile Plasma Isotopes.',
    propAsset: 'assets/baked/props/prop_gas_core.webp',
    animKind: 'siphon_beam',
    unlockReq: { type: 'skill_level', skillId: 'asteroid_mining', level: 6, label: 'Asteroid Mining Lv 6' },
    actionNames: ['Upper Cloud Scoop', 'Helium-3 Jet Stream', 'Ionized Storm Band', 'Deep Plasma Vortex', 'Super-Giant Core Draft', 'Hyper-Nebula Tap'],
    outputs: ['helium3_gas', 'helium3_gas', 'plasma_isotope', 'plasma_isotope', 'aetherium_crystal', 'dark_matter_shard'],
    baseSeconds: 2.5,
  },
  {
    id: 'ice_harvesting',
    name: 'Ice Comet Harvesting',
    shortName: 'Cryo-Ice',
    category: 'extraction',
    accent: '#67e8f9',
    icon: 'Snowflake',
    description: 'Fracture frozen comets and glacial moons for ultra-pure Cryo-Ice Shards used in cooling and chemistry.',
    propAsset: 'assets/baked/props/prop_ice_comet.webp',
    animKind: 'mining_laser',
    unlockReq: { type: 'skill_level', skillId: 'asteroid_mining', level: 10, label: 'Asteroid Mining Lv 10' },
    actionNames: ['Comet Tail Shards', 'Glacial Ring Drift', 'Deep Cryo-Core', 'Nitrogen Frost Spire', 'Absolute-Zero Monolith', 'Quantum Glacier Vein'],
    outputs: ['cryo_crystal', 'cryo_crystal', 'cryo_crystal', 'helium3_gas', 'aetherium_crystal', 'dark_matter_shard'],
    baseSeconds: 2.4,
  },
  {
    id: 'wreckage_salvaging',
    name: 'Wreckage Salvaging',
    shortName: 'Salvaging',
    category: 'extraction',
    accent: '#fb923c',
    icon: 'Wrench',
    description: 'Strip derelict freighters, ancient battlefields, and destroyed corsair hulls for intact components and scrap.',
    propAsset: 'assets/baked/props/prop_derelict_wreck.webp',
    animKind: 'salvage_claw',
    unlockReq: { type: 'skill_level', skillId: 'asteroid_mining', level: 4, label: 'Asteroid Mining Lv 4' },
    actionNames: ['Drifting Escape Pods', 'Abandoned Ore Barge', 'Pirate Frigate Hulk', 'Federation Cruiser Wreck', 'Silent Dreadnought Grave', 'Precursor Vault Carrier'],
    outputs: ['salvage_scrap', 'salvage_scrap', 'ferrite_plate', 'titanium_alloy', 'micro_processor', 'xeno_relic'],
    baseSeconds: 2.6,
  },
  {
    id: 'deep_scavenging',
    name: 'Deep-Space Scavenging',
    shortName: 'Scavenge',
    category: 'extraction',
    accent: '#eab308',
    icon: 'Search',
    description: 'Sweep orbital debris fields and dead relays for encrypted Nav-Data Cores, power cells, and black boxes.',
    propAsset: 'assets/baked/props/prop_derelict_wreck.webp',
    animKind: 'salvage_claw',
    unlockReq: { type: 'skill_level', skillId: 'wreckage_salvaging', level: 10, label: 'Wreckage Salvaging Lv 10' },
    actionNames: ['Orbital Junk Ring', 'Dead Relay Buoys', 'Black-Box Recovery', 'Smuggler Cache Sweep', 'Dark Sector Vaults', 'Sovereign Relic Field'],
    outputs: ['salvage_scrap', 'nav_data_core', 'solar_cell_charge', 'micro_processor', 'xeno_relic', 'starforge_core_ore'],
    baseSeconds: 2.5,
  },
  {
    id: 'solar_skimming',
    name: 'Solar Corona Skimming',
    shortName: 'Solar Skim',
    category: 'extraction',
    accent: '#fde047',
    icon: 'Sun',
    description: 'Dive near blazing stellar coronas with heat shields raised to harvest pure Photonic Charge Cells.',
    propAsset: 'assets/baked/props/prop_gas_core.webp',
    animKind: 'siphon_beam',
    unlockReq: { type: 'sector_boss', sectorId: 2, label: 'Defeat Sector 2 Boss' },
    actionNames: ['Outer Photosphere Skim', 'Solar Flare Catch', 'Red Dwarf Corona', 'Blue Giant Surge', 'Pulsar Beam Harvest', 'Hyper-Nova Corona Tap'],
    outputs: ['solar_cell_charge', 'solar_cell_charge', 'plasma_isotope', 'aetherium_crystal', 'starforge_core_ore', 'dark_matter_shard'],
    baseSeconds: 2.9,
  },
  {
    id: 'core_drilling',
    name: 'Planetary Core Drilling',
    shortName: 'Core Drill',
    category: 'extraction',
    accent: '#ea580c',
    icon: 'Layers',
    description: 'Deploy orbital tectonic drills into barren moons and volcanic worlds for massive deep-crust yields.',
    propAsset: 'assets/baked/props/prop_asteroid_crystal.webp',
    animKind: 'mining_laser',
    unlockReq: { type: 'sector_boss', sectorId: 3, label: 'Defeat Sector 3 Boss' },
    actionNames: ['Lunar Mantle Bore', 'Volcanic Crust Tap', 'Titanium Tectonic Seam', 'Iridium Core Shaft', 'Aetherium Magma Vent', 'Starwright Core Extractor'],
    outputs: ['titanium_ore', 'titanium_ore', 'iridium_ore', 'iridium_ore', 'aetherium_crystal', 'starforge_core_ore'],
    baseSeconds: 3.4,
  },
  {
    id: 'exo_botany',
    name: 'Exo-Botany & Hydroponics',
    shortName: 'Hydroponics',
    category: 'extraction',
    accent: '#22c55e',
    icon: 'Sprout',
    description: 'Cultivate shipboard bio-algae, oxygen mosses, and medical flora in pressurized hydroponic bays.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'repair_nanites',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Starter Algae Tanks', 'Protein Kelp Vats', 'Cryo-Moss Cultures', 'Nano-Spore Blooms', 'Luminous Bio-Canopy', 'Sovereign Eden Deck'],
    outputs: ['bio_algae', 'bio_algae', 'bio_algae', 'patch_gel', 'nano_repair_kit', 'cryo_med_pack'],
    baseSeconds: 2.2,
  },
  {
    id: 'nebula_condensing',
    name: 'Nebula Condensing',
    shortName: 'Nebula',
    category: 'extraction',
    accent: '#ec4899',
    icon: 'Cloud',
    description: 'Compress interstellar dust clouds into high-purity isotopes and rare photonic catalysts.',
    propAsset: 'assets/baked/props/prop_gas_core.webp',
    animKind: 'siphon_beam',
    unlockReq: { type: 'sector_boss', sectorId: 4, label: 'Defeat Sector 4 Boss' },
    actionNames: ['Rosette Dust Filter', 'Ion Cloud Condenser', 'Crimson Nebula Tap', 'Aetherium Mist Trap', 'Void Veil Compression', 'Genesis Cloud Harvest'],
    outputs: ['plasma_isotope', 'plasma_isotope', 'aetherium_crystal', 'aetherium_crystal', 'dark_matter_shard', 'dark_matter_shard'],
    baseSeconds: 3.2,
  },
  {
    id: 'graviton_trapping',
    name: 'Graviton Trapping',
    shortName: 'Graviton',
    category: 'extraction',
    accent: '#c084fc',
    icon: 'Orbit',
    description: 'Anchor magnetic containment traps near black hole accretion disks to capture Dark Matter & Graviton Shards.',
    propAsset: 'assets/baked/props/prop_asteroid_crystal.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'sector_boss', sectorId: 6, label: 'Defeat Sector 6 Boss' },
    actionNames: ['Micro-Well Tether', 'Event Horizon Skim', 'Binary Pull Anchor', 'Singularity Lens Trap', 'Void Rift Siphon', 'Horizon Apex Containment'],
    outputs: ['aetherium_crystal', 'dark_matter_shard', 'dark_matter_shard', 'starforge_core_ore', 'dark_matter_shard', 'starforge_ingot'],
    baseSeconds: 3.8,
  },

  // ==================== C. FABRICATION & ENGINEERING (12 SKILLS) ====================
  {
    id: 'ore_refining',
    name: 'Ore Refining',
    shortName: 'Refining',
    category: 'fabrication',
    accent: '#fb923c',
    icon: 'Flame',
    description: 'Smelt raw asteroid ores in shipboard plasma crucibles into high-grade structural alloys and ingots.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'forge_arc',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Smelt Ferrite Alloy', 'Purify Salvage Ingots', 'Forge Titanium-Carbon', 'Press Iridium Bulkhead', 'Fuse Aetherium Lattice', 'Cast Starwright Sovereign Ingot'],
    outputs: ['ferrite_plate', 'ferrite_plate', 'titanium_alloy', 'iridium_bulkhead', 'iridium_bulkhead', 'starforge_ingot'],
    inputs: [
      [{ itemId: 'ferrite_ore', qty: 2 }],
      [{ itemId: 'salvage_scrap', qty: 2 }],
      [{ itemId: 'titanium_ore', qty: 2 }],
      [{ itemId: 'iridium_ore', qty: 2 }],
      [{ itemId: 'aetherium_crystal', qty: 2 }],
      [{ itemId: 'starforge_core_ore', qty: 2 }],
    ],
    baseSeconds: 2.2,
  },
  {
    id: 'hull_forging',
    name: 'Hull Forging',
    shortName: 'Hull Forge',
    category: 'fabrication',
    accent: '#94a3b8',
    icon: 'Hammer',
    description: 'Fabricate armored ribs, prow rams, and capital superstructure plates required to evolve your flagship.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'forge_arc',
    unlockReq: { type: 'skill_level', skillId: 'ore_refining', level: 5, label: 'Ore Refining Lv 5' },
    actionNames: ['Riveted Patch Plates', 'Reinforced Corvette Ribs', 'Composite Frigate Armor', 'Iridium Dreadnought Hull', 'Adaptive Titan Plating', 'Sovereign Ark Superstructure'],
    outputs: ['ferrite_plate', 'titanium_alloy', 'titanium_alloy', 'iridium_bulkhead', 'starforge_ingot', 'starforge_ingot'],
    inputs: [
      [{ itemId: 'ferrite_plate', qty: 1 }],
      [{ itemId: 'ferrite_plate', qty: 2 }],
      [{ itemId: 'titanium_alloy', qty: 1 }],
      [{ itemId: 'titanium_alloy', qty: 2 }],
      [{ itemId: 'iridium_bulkhead', qty: 2 }],
      [{ itemId: 'starforge_core_ore', qty: 2 }],
    ],
    baseSeconds: 2.7,
  },
  {
    id: 'weaponry_assembly',
    name: 'Weaponry Assembly',
    shortName: 'Weapons',
    category: 'fabrication',
    accent: '#f43f5e',
    icon: 'Crosshair',
    description: 'Assemble shipboard railgun barrels, laser focusing lenses, and broadside capital batteries.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'forge_arc',
    unlockReq: { type: 'skill_level', skillId: 'ore_refining', level: 8, label: 'Ore Refining Lv 8' },
    actionNames: ['Autocannon Barrel Set', 'Twin Laser Focusing Rig', 'Heavy Flak Battery', 'Plasma Lance Core', 'Capital Railgun Array', 'Horizon Star-Cleaver'],
    outputs: ['ferrite_plate', 'plasma_warhead', 'titanium_alloy', 'plasma_warhead', 'iridium_bulkhead', 'starforge_ingot'],
    inputs: [
      [{ itemId: 'ferrite_plate', qty: 2 }],
      [{ itemId: 'titanium_alloy', qty: 1 }],
      [{ itemId: 'titanium_alloy', qty: 2 }],
      [{ itemId: 'plasma_isotope', qty: 2 }],
      [{ itemId: 'iridium_bulkhead', qty: 2 }],
      [{ itemId: 'starforge_ingot', qty: 1 }],
    ],
    baseSeconds: 2.8,
  },
  {
    id: 'shield_engineering',
    name: 'Shield Engineering',
    shortName: 'Shield Eng',
    category: 'fabrication',
    accent: '#0ea5e9',
    icon: 'ShieldCheck',
    description: 'Construct multi-layered shield emitters, harmonic capacitors, and regenerative phase coils.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'skill_level', skillId: 'deflector_shields', level: 8, label: 'Deflector Shields Lv 8' },
    actionNames: ['Starter Emitter Coil', 'Cryo-Cooled Capacitor', 'Harmonic Hex Node', 'Aetherium Field Projector', 'Capital Aegis Dome', 'Horizon Singularity Shield'],
    outputs: ['solar_cell_charge', 'solar_cell_charge', 'micro_processor', 'micro_processor', 'aetherium_crystal', 'dark_matter_shard'],
    baseSeconds: 2.7,
  },
  {
    id: 'thruster_propulsion',
    name: 'Thruster Propulsion',
    shortName: 'Propulsion',
    category: 'fabrication',
    accent: '#38bdf8',
    icon: 'Gauge',
    description: 'Engineer ion drives, fusion afterburners, and warp nacelles that permanently boost action & travel speed.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'forge_arc',
    unlockReq: { type: 'skill_level', skillId: 'gas_siphoning', level: 6, label: 'Gas Siphoning Lv 6' },
    actionNames: ['Ion Nozzle Polish', 'Fusion Thruster Cone', 'Twin Afterburner Rig', 'Plasma Vector Nacelle', 'Warp Coil Injector', 'Horizon Fold Engine'],
    outputs: ['helium3_gas', 'titanium_alloy', 'titanium_alloy', 'iridium_bulkhead', 'micro_processor', 'starforge_ingot'],
    baseSeconds: 2.6,
  },
  {
    id: 'reactor_physics',
    name: 'Reactor Physics',
    shortName: 'Reactors',
    category: 'fabrication',
    accent: '#facc15',
    icon: 'Atom',
    description: 'Design fission, fusion, and antimatter cores to supply raw power to every shipboard system.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'sector_boss', sectorId: 1, label: 'Defeat Sector 1 Boss' },
    actionNames: ['Fission Rod Tuning', 'Deuterium Fusion Ring', 'Tokamak Plasma Core', 'Aetherium Power Matrix', 'Antimatter Containment', 'Starwright Artificial Sun'],
    outputs: ['solar_cell_charge', 'helium3_gas', 'plasma_isotope', 'aetherium_crystal', 'dark_matter_shard', 'starforge_ingot'],
    baseSeconds: 3.0,
  },
  {
    id: 'micro_circuitry',
    name: 'Micro-Circuitry',
    shortName: 'Circuitry',
    category: 'fabrication',
    accent: '#2dd4bf',
    icon: 'Cpu',
    description: 'Etch targeting processors, autonomous logic boards, and quantum micro-cores.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'forge_arc',
    unlockReq: { type: 'skill_level', skillId: 'wreckage_salvaging', level: 8, label: 'Wreckage Salvaging Lv 8' },
    actionNames: ['Silicon Logic Board', 'Targeting Co-Processor', 'Encrypted Bus Chip', 'Quantum Micro-Core', 'Neural Fleet Array', 'Sovereign Hyper-Core'],
    outputs: ['nav_data_core', 'micro_processor', 'micro_processor', 'micro_processor', 'xeno_relic', 'dark_matter_shard'],
    baseSeconds: 2.6,
  },
  {
    id: 'munitions_synthesis',
    name: 'Munitions Synthesis',
    shortName: 'Munitions',
    category: 'fabrication',
    accent: '#fb7185',
    icon: 'FlameKindling',
    description: 'Produce armor-piercing kinetic slugs, photonic cells, and guided plasma warheads.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'forge_arc',
    unlockReq: { type: 'skill_level', skillId: 'kinetic_ballistics', level: 12, label: 'Kinetic Ballistics Lv 12' },
    actionNames: ['Ferrite Slug Belt', 'Cryo-Sabot Rounds', 'Photonic Cell Pack', 'Guided Plasma Warhead', 'Cluster Torpedo Rack', 'Singularity Lance Charge'],
    outputs: ['solar_cell_charge', 'plasma_warhead', 'solar_cell_charge', 'plasma_warhead', 'plasma_warhead', 'dark_matter_shard'],
    baseSeconds: 2.3,
  },
  {
    id: 'robotics_drones',
    name: 'Robotics & Drones',
    shortName: 'Robotics',
    category: 'fabrication',
    accent: '#34d399',
    icon: 'Bot',
    description: 'Build autonomous mining, repair, and combat escort drones that assist every operation.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'probe_deploy',
    unlockReq: { type: 'skill_level', skillId: 'micro_circuitry', level: 10, label: 'Micro-Circuitry Lv 10' },
    actionNames: ['Maintenance Spider-Bot', 'Ore Collector Drone', 'Escort Fighter Chassis', 'Shield Repair Drone', 'Heavy Gun-Drone', 'Sovereign Swarm Node'],
    outputs: ['drone_chassis', 'drone_chassis', 'drone_chassis', 'nano_repair_kit', 'drone_chassis', 'starforge_ingot'],
    inputs: [
      [{ itemId: 'ferrite_plate', qty: 6 }, { itemId: 'micro_processor', qty: 1 }],
      [{ itemId: 'cobalt_steel_bar', qty: 3 }, { itemId: 'micro_processor', qty: 1 }],
      [{ itemId: 'titanium_alloy', qty: 2 }, { itemId: 'micro_processor', qty: 1 }],
      [{ itemId: 'bio_algae', qty: 4 }, { itemId: 'ferrite_plate', qty: 1 }],
      [{ itemId: 'tungsten_plate', qty: 1 }, { itemId: 'micro_processor', qty: 1 }],
      [{ itemId: 'starforge_core_ore', qty: 2 }],
    ],
    baseSeconds: 2.9,
  },
  {
    id: 'bio_ration_synthesis',
    name: 'Bio-Ration Synthesis',
    shortName: 'Bio-Repair',
    category: 'fabrication',
    accent: '#4ade80',
    icon: 'FlaskConical',
    description: 'Synthesize Hull Patch Gels, Nano-Repair Capsules, and Cryo-Stabilizers used for instant mid-combat Auto-Repair.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'repair_nanites',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Mix Hull Patch Gel', 'Refine Bio-Sealant', 'Synthesize Nano-Repair Kit', 'Brew Cryo-Stabilizer Cell', 'Press Aetherium Regen Pack', 'Forge Sovereign Nanite Core'],
    outputs: ['patch_gel', 'patch_gel', 'nano_repair_kit', 'cryo_med_pack', 'cryo_med_pack', 'sovereign_nanites'],
    inputs: [
      [{ itemId: 'bio_algae', qty: 1 }],
      [{ itemId: 'bio_algae', qty: 2 }],
      [{ itemId: 'bio_algae', qty: 2 }, { itemId: 'ferrite_ore', qty: 1 }],
      [{ itemId: 'cryo_crystal', qty: 2 }],
      [{ itemId: 'aetherium_crystal', qty: 1 }],
      [{ itemId: 'dark_matter_shard', qty: 1 }],
    ],
    baseSeconds: 2.1,
  },
  {
    id: 'cryo_chemistry',
    name: 'Cryo-Chemistry',
    shortName: 'Cryo-Chem',
    category: 'fabrication',
    accent: '#67e8f9',
    icon: 'TestTube2',
    description: 'Compound super-coolants, polymer sealants, and plasma stabilizers for peak reactor efficiency.',
    propAsset: 'assets/baked/props/prop_ice_comet.webp',
    animKind: 'siphon_beam',
    unlockReq: { type: 'skill_level', skillId: 'ice_harvesting', level: 8, label: 'Ice Harvesting Lv 8' },
    actionNames: ['Coolant Flush Mix', 'Cryo-Polymer Gel', 'Superconductor Slurry', 'Plasma Stabilizer', 'Zero-Kelvin Catalyst', 'Horizon Cryo-Matrix'],
    outputs: ['cryo_crystal', 'nano_repair_kit', 'cryo_med_pack', 'plasma_isotope', 'sovereign_nanites', 'dark_matter_shard'],
    baseSeconds: 2.6,
  },
  {
    id: 'nanotech_assembly',
    name: 'Nanotech Assembly',
    shortName: 'Nanotech',
    category: 'fabrication',
    accent: '#14b8a6',
    icon: 'Sparkles',
    description: 'Program microscopic self-replicating nanite clouds for smart armor regeneration and precision crafting.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'repair_nanites',
    unlockReq: { type: 'sector_boss', sectorId: 5, label: 'Defeat Sector 5 Boss' },
    actionNames: ['Micro-Weld Swarm', 'Smart-Skin Coating', 'Combat Repair Cloud', 'Molecular Assembler', 'Grey-Hull Regeneration', 'Sovereign Omni-Nanites'],
    outputs: ['nano_repair_kit', 'cryo_med_pack', 'sovereign_nanites', 'sovereign_nanites', 'starforge_ingot', 'sovereign_nanites'],
    baseSeconds: 3.1,
  },

  // ==================== D. SCIENCE, EXPLORATION & CARTOGRAPHY (10 SKILLS) ====================
  {
    id: 'star_cartography',
    name: 'Star Cartography',
    shortName: 'Cartography',
    category: 'science',
    accent: '#818cf8',
    icon: 'Telescope',
    description: 'Chart deep-space stellar coordinates, pulsar beacons, and galactic sectors for permanent ship-wide telemetry bonuses.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'star_scan',
    unlockReq: { type: 'skill_level', skillId: 'asteroid_mining', level: 5, label: 'Asteroid Mining Lv 5' },
    actionNames: ['Outer Rim Parallax', 'Binary Star Triangulation', 'Nebula Corridor Chart', 'Pulsar Lighthouse Sync', 'Galactic Core Survey', 'Horizon Edge Atlas'],
    outputs: ['nav_data_core', 'nav_data_core', 'nav_data_core', 'micro_processor', 'xeno_relic', 'dark_matter_shard'],
    baseSeconds: 2.6,
  },
  {
    id: 'exo_geology',
    name: 'Exo-Geology',
    shortName: 'Exo-Geo',
    category: 'science',
    accent: '#d97706',
    icon: 'Mountain',
    description: 'Analyze asteroid mineral spectroscopy and planetary crusts to reveal richer ore deposits and double-yield veins.',
    propAsset: 'assets/baked/props/prop_asteroid_crystal.webp',
    animKind: 'star_scan',
    unlockReq: { type: 'skill_level', skillId: 'asteroid_mining', level: 12, label: 'Asteroid Mining Lv 12' },
    actionNames: ['Ferrite Assay Scan', 'Titanium Fault Mapping', 'Iridium Density Probe', 'Crystalline Resonance', 'Tectonic Core Imaging', 'Neutron Crust Analysis'],
    outputs: ['ferrite_ore', 'titanium_ore', 'iridium_ore', 'aetherium_crystal', 'starforge_core_ore', 'starforge_core_ore'],
    baseSeconds: 2.5,
  },
  {
    id: 'signal_decryption',
    name: 'Signal Decryption',
    shortName: 'Decryption',
    category: 'science',
    accent: '#22d3ee',
    icon: 'Binary',
    description: 'Crack encrypted distress beacons, pirate ciphers, and ancient telemetry broadcasts for blueprints and credits.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'skill_level', skillId: 'star_cartography', level: 8, label: 'Star Cartography Lv 8' },
    actionNames: ['Distress Beacon Decode', 'Pirate Burst Cipher', 'Corporate Vault Key', 'Sector Gate Telemetry', 'Precursor Signal Crack', 'Horizon Protocol Key'],
    outputs: ['nav_data_core', 'nav_data_core', 'micro_processor', 'xeno_relic', 'xeno_relic', 'boss_blueprint'],
    baseSeconds: 2.8,
  },
  {
    id: 'quantum_computing',
    name: 'Quantum Computing',
    shortName: 'Quantum',
    category: 'science',
    accent: '#06b6d4',
    icon: 'Cpu',
    description: 'Run parallel shipboard simulations to optimize every production queue, crit calculation, and resource preservation rate.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'sector_boss', sectorId: 2, label: 'Defeat Sector 2 Boss' },
    actionNames: ['Qubit Calibration', 'Pathfinding Heuristic', 'Combat Predictive Sim', 'Resource Preservation AI', 'Multi-Sector Optimization', 'Singularity Logic Core'],
    outputs: ['micro_processor', 'micro_processor', 'nav_data_core', 'aetherium_crystal', 'dark_matter_shard', 'dark_matter_shard'],
    baseSeconds: 3.0,
  },
  {
    id: 'wormhole_navigation',
    name: 'Wormhole Navigation',
    shortName: 'Wormholes',
    category: 'science',
    accent: '#a855f7',
    icon: 'Compass',
    description: 'Stabilize jump-gate corridors and fold-space shortcuts between distant galactic sectors.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'trade_warp',
    unlockReq: { type: 'sector_boss', sectorId: 3, label: 'Defeat Sector 3 Boss' },
    actionNames: ['Sub-Space Drift Buoy', 'Jump-Gate Harmonic Lock', 'Short-Hop Fold Tunnel', 'Cross-Sector Corridor', 'Deep-Void Rift Mapping', 'Galactic Apex Bridge'],
    outputs: ['nav_data_core', 'helium3_gas', 'plasma_isotope', 'aetherium_crystal', 'dark_matter_shard', 'boss_blueprint'],
    baseSeconds: 3.1,
  },
  {
    id: 'telemetry_radar',
    name: 'Telemetry & Radar',
    shortName: 'Radar',
    category: 'science',
    accent: '#38bdf8',
    icon: 'Radar',
    description: 'Expand long-range sensor domes to boost combat hit chance, critical strike rate, and rare loot discovery.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'star_scan',
    unlockReq: { type: 'skill_level', skillId: 'star_cartography', level: 5, label: 'Star Cartography Lv 5' },
    actionNames: ['Short-Range Sweep', 'Thermal Signature Lock', 'Asteroid Ghost Filter', 'Stealth Ship Detection', 'Sector-Wide Sensor Web', 'Omniscient Array'],
    outputs: ['nav_data_core', 'solar_cell_charge', 'micro_processor', 'micro_processor', 'xeno_relic', 'dark_matter_shard'],
    baseSeconds: 2.3,
  },
  {
    id: 'xeno_archaeology',
    name: 'Xeno-Archaeology',
    shortName: 'Relics',
    category: 'science',
    accent: '#f59e0b',
    icon: 'Compass',
    description: 'Excavate silent pre-federation orbital megastructures and automated vaults for priceless technological relics.',
    propAsset: 'assets/baked/props/prop_derelict_wreck.webp',
    animKind: 'salvage_claw',
    unlockReq: { type: 'sector_boss', sectorId: 3, label: 'Defeat Sector 3 Boss' },
    actionNames: ['Outer Relay Ruins', 'Silent Dockyard Vault', 'Crystalline Archive', 'Automated Forge Spire', 'Obsidian Ring Station', 'Starwright Origin Vault'],
    outputs: ['salvage_scrap', 'nav_data_core', 'xeno_relic', 'xeno_relic', 'aetherium_crystal', 'starforge_ingot'],
    baseSeconds: 3.2,
  },
  {
    id: 'warp_mechanics',
    name: 'Warp Field Mechanics',
    shortName: 'Warp Field',
    category: 'science',
    accent: '#6366f1',
    icon: 'Zap',
    description: 'Compress local spacetime bubbles around your ship to accelerate skilling cycles and cooldown recovery.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'trade_warp',
    unlockReq: { type: 'sector_boss', sectorId: 4, label: 'Defeat Sector 4 Boss' },
    actionNames: ['Field Bubble Test', 'Dilated Work Bay', 'Sub-Light Compression', 'Alcubierre Ring Sync', 'Chrono-Stable Fold', 'Horizon Zero-Delay Drive'],
    outputs: ['helium3_gas', 'solar_cell_charge', 'plasma_isotope', 'aetherium_crystal', 'dark_matter_shard', 'starforge_ingot'],
    baseSeconds: 2.9,
  },
  {
    id: 'colony_logistics',
    name: 'Colony Logistics',
    shortName: 'Colonies',
    category: 'science',
    accent: '#10b981',
    icon: 'Globe',
    description: 'Establish automated orbital outposts and supply relays that ship passive alloys and rations to your flagship.',
    propAsset: 'assets/baked/props/prop_gas_core.webp',
    animKind: 'probe_deploy',
    unlockReq: { type: 'sector_boss', sectorId: 2, label: 'Defeat Sector 2 Boss' },
    actionNames: ['Beacon Relay Outpost', 'Mining Rig Platform', 'Hydroponic Ring Dome', 'Refinery Orbital Hub', 'Capital Drydock Colony', 'Sovereign Sector Nexus'],
    outputs: ['ferrite_plate', 'bio_algae', 'titanium_alloy', 'nano_repair_kit', 'iridium_bulkhead', 'starforge_ingot'],
    baseSeconds: 3.0,
  },
  {
    id: 'deep_recon',
    name: 'Deep-Space Recon',
    shortName: 'Recon',
    category: 'science',
    accent: '#14b8a6',
    icon: 'Scan',
    description: '3-stage automated probe missions (Scan → Track → Intercept) uncovering hidden pirate caches and rare alloys.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'probe_deploy',
    unlockReq: { type: 'skill_level', skillId: 'telemetry_radar', level: 8, label: 'Telemetry & Radar Lv 8' },
    actionNames: ['Belt Recon Sweep', 'Corsair Trail Probe', 'Ghost Freighter Track', 'Deep-Void Anomaly', 'Warlord Supply Intercept', 'Apex Sector Recon'],
    outputs: ['nav_data_core', 'salvage_scrap', 'titanium_alloy', 'xeno_relic', 'aetherium_crystal', 'boss_blueprint'],
    baseSeconds: 2.8,
  },

  // ==================== E. ECONOMY, OPERATIONS & SHIP MASTERY (8 SKILLS) ====================
  {
    id: 'trade_brokerage',
    name: 'Trade Brokerage',
    shortName: 'Trade',
    category: 'operations',
    accent: '#fbbf24',
    icon: 'Coins',
    description: 'Run galactic freight arbitrage and starport trade contracts to multiply Galactic Credit earnings.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'trade_warp',
    unlockReq: { type: 'skill_level', skillId: 'ore_refining', level: 4, label: 'Ore Refining Lv 4' },
    actionNames: ['Local Ore Shuttle', 'Frontier Supply Run', 'Starport Alloy Contract', 'High-Value Tech Freight', 'Sector-Wide Consortium', 'Galactic Reserve Exchange'],
    outputs: ['ferrite_plate', 'salvage_scrap', 'titanium_alloy', 'micro_processor', 'xeno_relic', 'starforge_ingot'],
    baseSeconds: 2.4,
  },
  {
    id: 'cargo_logistics',
    name: 'Cargo Logistics',
    shortName: 'Cargo',
    category: 'operations',
    accent: '#f59e0b',
    icon: 'Package',
    description: 'Optimize magnetic cargo bays, auto-sorting containers, and compression holds for massive stockpiles.',
    propAsset: 'assets/baked/props/prop_derelict_wreck.webp',
    animKind: 'salvage_claw',
    unlockReq: { type: 'skill_level', skillId: 'trade_brokerage', level: 6, label: 'Trade Brokerage Lv 6' },
    actionNames: ['Bay Rack Organization', 'Magnetic Container Grid', 'Vacuum Compression Pod', 'Automated Drone Sorting', 'Sub-Space Cargo Vault', 'Infinite Ark Hold'],
    outputs: ['salvage_scrap', 'ferrite_plate', 'titanium_alloy', 'drone_chassis', 'iridium_bulkhead', 'starforge_ingot'],
    baseSeconds: 2.4,
  },
  {
    id: 'smuggler_interception',
    name: 'Smuggler Interception',
    shortName: 'Intercept',
    category: 'operations',
    accent: '#f43f5e',
    icon: 'Siren',
    description: 'Lawful fleet security operations: board illicit pirate supply runners to confiscate credits, contraband alloys, and blueprints.',
    propAsset: 'assets/baked/props/prop_derelict_wreck.webp',
    animKind: 'probe_deploy',
    unlockReq: { type: 'sector_boss', sectorId: 1, label: 'Defeat Sector 1 Boss' },
    actionNames: ['Belt Contraband Skiff', 'Pirate Fuel Tanker', 'Black-Market Courier', 'Armed Corsair Convoy', 'Syndicate Vault Barge', 'Warlord Flagship Raid'],
    outputs: ['salvage_scrap', 'helium3_gas', 'plasma_warhead', 'micro_processor', 'xeno_relic', 'boss_blueprint'],
    baseSeconds: 2.7,
  },
  {
    id: 'fleet_diplomacy',
    name: 'Fleet Diplomacy',
    shortName: 'Diplomacy',
    category: 'operations',
    accent: '#60a5fa',
    icon: 'Handshake',
    description: 'Build standing with the Frontier Guild, Science Directorate, and Starwright Engineers to unlock sector permits and discounts.',
    propAsset: 'assets/baked/props/prop_star_beacon.webp',
    animKind: 'star_scan',
    unlockReq: { type: 'skill_level', skillId: 'trade_brokerage', level: 10, label: 'Trade Brokerage Lv 10' },
    actionNames: ['Frontier Guild Charter', 'Mining Union Accord', 'Science Council Brief', 'Defense Coalition Pact', 'Capital Shipyard Treaty', 'Galactic Sovereign Charter'],
    outputs: ['nav_data_core', 'ferrite_plate', 'solar_cell_charge', 'micro_processor', 'xeno_relic', 'boss_blueprint'],
    baseSeconds: 2.9,
  },
  {
    id: 'crew_training',
    name: 'Crew Training',
    shortName: 'Crew',
    category: 'operations',
    accent: '#38bdf8',
    icon: 'Users',
    description: 'Train bridge officers, gunners, and chief engineers to boost XP gain and mastery speed across all 50 skills.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'hull_tier', hullTier: 2, label: 'Evolve Flagship to Tier 2' },
    actionNames: ['Cadet Bridge Drills', 'Gunnery Sim Training', 'Engineering Red-Alert', 'Tactical Officer Exam', 'Veteran Command Course', 'Elite Horizon Cadre'],
    outputs: ['nav_data_core', 'solar_cell_charge', 'patch_gel', 'nano_repair_kit', 'cryo_med_pack', 'sovereign_nanites'],
    baseSeconds: 2.6,
  },
  {
    id: 'ship_maintenance',
    name: 'Ship Maintenance',
    shortName: 'Maint.',
    category: 'operations',
    accent: '#22d3ee',
    icon: 'Wrench',
    description: 'Calibrate conduits, flush coolant lines, and polish optics to keep your flagship running at maximum overclock.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'repair_nanites',
    unlockReq: { type: 'starter', label: 'Unlocked at Start' },
    actionNames: ['Hull Weld Check', 'Thruster Vent Purge', 'Optics Recalibration', 'Reactor Conduit Sync', 'Full Drydock Overhaul', 'Zero-Wear Nanite Polish'],
    outputs: ['ferrite_plate', 'patch_gel', 'titanium_alloy', 'nano_repair_kit', 'iridium_bulkhead', 'sovereign_nanites'],
    baseSeconds: 2.1,
  },
  {
    id: 'research_lab',
    name: 'Research Lab',
    shortName: 'Research',
    category: 'operations',
    accent: '#a855f7',
    icon: 'Microscope',
    description: 'Develop breakthrough cross-skill technologies that amplify extraction, crafting, and combat efficiency simultaneously.',
    propAsset: 'assets/baked/props/prop_quantum_cube.webp',
    animKind: 'quantum_pulse',
    unlockReq: { type: 'skill_level', skillId: 'star_cartography', level: 10, label: 'Star Cartography Lv 10' },
    actionNames: ['Alloy Metallurgy Paper', 'Plasma Containment Sim', 'Autonomous AI Study', 'Aetherium Synthesis Lab', 'Dark-Matter Prototyping', 'Horizon Protocol Thesis'],
    outputs: ['nav_data_core', 'micro_processor', 'aetherium_crystal', 'xeno_relic', 'dark_matter_shard', 'starforge_ingot'],
    baseSeconds: 3.1,
  },
  {
    id: 'citadel_construction',
    name: 'Citadel Construction',
    shortName: 'Citadel',
    category: 'operations',
    accent: '#fbbf24',
    icon: 'Building2',
    description: 'Construct and expand your personal Orbital Starwright Drydock — unlocking global ship buffs and endgame megaprojects.',
    propAsset: 'assets/baked/props/prop_forge_crucible.webp',
    animKind: 'forge_arc',
    unlockReq: { type: 'sector_boss', sectorId: 4, label: 'Defeat Sector 4 Boss' },
    actionNames: ['Docking Clamp Frame', 'Orbital Refinery Ring', 'Automated Shipyard Bay', 'Defense Turret Bastion', 'Quantum Beacon Spire', 'Starwright Grand Citadel'],
    outputs: ['ferrite_plate', 'titanium_alloy', 'iridium_bulkhead', 'drone_chassis', 'starforge_ingot', 'boss_blueprint'],
    baseSeconds: 3.5,
  },
];

// 12 Progressive Operations per Skill (50 Skills × 12 = 600 Unique Operations spanning Rank 1 -> 100!)
const TIER_LEVELS_12 = [1, 8, 16, 24, 33, 42, 51, 60, 70, 80, 90, 98];

const MK_SUFFIXES = [
  'Mk-I',
  'Mk-II',
  'Deep-Vein',
  'Overclocked',
  'Orbital',
  'Apex',
];

// Rich 12-tier item output ladders per skill specialty so all 56 items are actively harvested, crafted & used!
const CATEGORY_12_OUTPUTS: Record<string, string[]> = {
  asteroid_mining: ['ferrite_ore', 'copper_ferrite_ore', 'cobalt_ore', 'titanium_ore', 'tungsten_ore', 'iridium_ore', 'platinum_ore', 'void_quartz', 'solar_amber_crystal', 'aetherium_crystal', 'neutronium_ore', 'omega_prism_ore'],
  gas_siphoning: ['helium3_gas', 'helium3_gas', 'deuterium_gas', 'xenon_ion_gas', 'plasma_isotope', 'plasma_isotope', 'nebula_aether_gas', 'solar_amber_crystal', 'aetherium_crystal', 'antimatter_cell', 'dark_matter_shard', 'singularity_essence'],
  ore_refining: ['ferrite_plate', 'cobalt_steel_bar', 'titanium_alloy', 'tungsten_plate', 'platinum_conduit', 'iridium_bulkhead', 'aether_composite', 'fusion_coil', 'neutronium_plate', 'starforge_ingot', 'omega_sovereign_alloy', 'omega_sovereign_alloy'],
  hull_forging: ['ferrite_plate', 'cobalt_steel_bar', 'titanium_alloy', 'tungsten_plate', 'iridium_bulkhead', 'platinum_conduit', 'aether_composite', 'neutronium_plate', 'starforge_ingot', 'starforge_ingot', 'omega_sovereign_alloy', 'omega_blueprint'],
  weaponry_assembly: ['railgun_slug_pack', 'optic_lens', 'titanium_alloy', 'plasma_warhead', 'fusion_coil', 'iridium_bulkhead', 'antimatter_torpedo', 'warp_regulator', 'neural_matrix', 'starforge_ingot', 'omega_sovereign_alloy', 'omega_blueprint'],
  bio_ration_synthesis: ['emergency_sealant', 'patch_gel', 'patch_gel', 'nano_repair_kit', 'nano_repair_kit', 'cryo_med_pack', 'cryo_med_pack', 'aether_regen_pack', 'aether_regen_pack', 'sovereign_nanites', 'omega_repair_swarm', 'omega_repair_swarm'],
  micro_circuitry: ['nav_data_core', 'optic_lens', 'micro_processor', 'micro_processor', 'fusion_coil', 'precursor_cipher', 'warp_regulator', 'neural_matrix', 'neural_matrix', 'xeno_relic', 'dark_matter_shard', 'singularity_essence'],
  bounty_hunting: ['salvage_scrap', 'nav_data_core', 'cobalt_steel_bar', 'railgun_slug_pack', 'plasma_warhead', 'precursor_cipher', 'micro_processor', 'antimatter_torpedo', 'xeno_relic', 'boss_blueprint', 'omega_sovereign_alloy', 'omega_blueprint'],
};

const INTERMEDIATE_OUTPUT_BY_CAT: Record<SkillCategory, [string, string, string, string, string, string]> = {
  combat: ['railgun_slug_pack', 'optic_lens', 'tungsten_plate', 'antimatter_torpedo', 'neural_matrix', 'omega_blueprint'],
  extraction: ['copper_ferrite_ore', 'cobalt_ore', 'tungsten_ore', 'void_quartz', 'neutronium_ore', 'omega_prism_ore'],
  fabrication: ['cobalt_steel_bar', 'optic_lens', 'platinum_conduit', 'fusion_coil', 'warp_regulator', 'omega_sovereign_alloy'],
  science: ['deuterium_gas', 'xenon_ion_gas', 'precursor_cipher', 'nebula_aether_gas', 'antimatter_cell', 'singularity_essence'],
  operations: ['emergency_sealant', 'cobalt_steel_bar', 'precursor_cipher', 'aether_regen_pack', 'omega_repair_swarm', 'omega_blueprint'],
};

// ==================== PRODUCTION-CHAIN ECONOMY ====================
// Extraction skills harvest raw matter from nothing. Every other discipline now CONSUMES feedstock
// from an earlier link of the chain, so Mining -> Refining -> Fabrication/Combat/Operations is real.
const ORE_LADDER = CATEGORY_12_OUTPUTS.asteroid_mining;
const GAS_LADDER = CATEGORY_12_OUTPUTS.gas_siphoning;
const REFINED_LADDER = CATEGORY_12_OUTPUTS.ore_refining;

const FEEDSTOCK_BY_CATEGORY: Record<SkillCategory, string[] | null> = {
  extraction: null,
  fabrication: ORE_LADDER,
  combat: REFINED_LADDER,
  science: GAS_LADDER,
  operations: REFINED_LADDER,
};

/** Target: inputs are worth ~78% of the output, so crafting adds realistic value without ever printing infinite money. */
const INPUT_VALUE_RATIO = 0.78;
const MAX_INPUT_QTY = 14;

function pickFeedstock(ladder: string[], tier: number, outputItemId: string | undefined): ResourceCost[] | undefined {
  const outVal = (outputItemId && ITEMS[outputItemId]?.sellValue) || 10;
  const target = outVal * INPUT_VALUE_RATIO;
  let best: ResourceCost | null = null;
  let bestErr = Number.POSITIVE_INFINITY;
  // Look up to 3 tiers back, AND if the output is high-value at a low tier (e.g. drone_chassis at T1),
  // also check higher feedstock items so crafting NEVER turns 10 CR of raw rock into a 95 CR chassis!
  const candidates: { itemId: string; tierGap: number }[] = [];
  const maxLookAhead = outVal >= 28 ? Math.min(ladder.length - 1, tier + 4) : tier;
  for (let i = Math.max(0, tier - 3); i <= maxLookAhead; i++) {
    const gap = Math.abs(tier - i);
    candidates.push({ itemId: ladder[i], tierGap: gap });
    if (ladder !== ORE_LADDER) candidates.push({ itemId: ORE_LADDER[i], tierGap: gap + 2 });
  }
  for (const { itemId, tierGap } of candidates) {
    if (!itemId || itemId === outputItemId) continue;
    const v = ITEMS[itemId]?.sellValue ?? 1;
    const qty = Math.max(1, Math.min(MAX_INPUT_QTY, Math.round(target / v)));
    const err = Math.abs(Math.log((qty * v) / Math.max(1, target))) + tierGap * 0.14;
    if (err < bestErr) {
      bestErr = err;
      best = { itemId, qty };
    }
  }
  return best ? [best] : undefined;
}

/** Salvage recipe: lets combat loot (Hull Scrap, Nav-Data, Ciphers) replace refined feedstock at ~72% value parity. */
const SALVAGE_RECIPE_ITEMS = new Set(['salvage_scrap', 'nav_data_core', 'precursor_cipher']);

function salvageRecipe(tier: number, outputItemId: string | undefined): ResourceCost[] | undefined {
  if (outputItemId && SALVAGE_RECIPE_ITEMS.has(outputItemId)) return undefined;
  const outVal = (outputItemId && ITEMS[outputItemId]?.sellValue) || 10;
  const scrapQty = Math.max(2, Math.min(60, Math.round((outVal * 0.72) / ITEMS.salvage_scrap.sellValue)));
  const recipe: ResourceCost[] = [{ itemId: 'salvage_scrap', qty: scrapQty }];
  if (tier >= 8) recipe.push({ itemId: 'precursor_cipher', qty: 1 });
  else if (tier >= 4) recipe.push({ itemId: 'nav_data_core', qty: 1 });
  return recipe;
}

function expandActions(bp: SkillBlueprint): SkillActionDef[] {
  const customLadder = CATEGORY_12_OUTPUTS[bp.id];
  const interOutputs = INTERMEDIATE_OUTPUT_BY_CAT[bp.category];
  const actions: SkillActionDef[] = [];

  for (let tier = 0; tier < 12; tier++) {
    const baseIdx = Math.floor(tier / 2);
    const isEnhanced = tier % 2 === 1;
    const baseName = bp.actionNames[baseIdx];
    const name = isEnhanced ? `${baseName} (${MK_SUFFIXES[baseIdx]})` : baseName;
    const lvl = TIER_LEVELS_12[tier];
    const mult = Math.pow(1.48, tier);
    // True RPG economy: Extraction & Fabrication earn Credits by selling/refining output — zero free cash printed out of rock!
    // Science/Combat drills pay a tiny stipend only at mid/high tiers; Operations earn modest commercial commissions.
    const creditsReward =
      bp.category === 'extraction' || bp.category === 'fabrication'
        ? 0
        : bp.category === 'operations'
        ? Math.max(1, Math.round(1.5 * Math.pow(1.38, tier)))
        : tier >= 3
        ? Math.max(1, Math.round(1 * Math.pow(1.36, tier - 2)))
        : 0;

    const outputItemId = customLadder
      ? customLadder[tier]
      : isEnhanced
      ? interOutputs[baseIdx]
      : bp.outputs[baseIdx];

    // Map optional inputs cleanly for refining/crafting skills
    let inputs = bp.inputs ? bp.inputs[baseIdx] : undefined;
    if (inputs && isEnhanced && bp.id === 'ore_refining') {
      const altInputMap = ['copper_ferrite_ore', 'cobalt_ore', 'tungsten_ore', 'platinum_ore', 'neutronium_ore', 'omega_prism_ore'];
      inputs = [{ itemId: altInputMap[baseIdx], qty: 2 }];
    }

    const feedLadder = FEEDSTOCK_BY_CATEGORY[bp.category];
    // Hand-authored recipes that would turn X into X are replaced by proper upstream feedstock
    const selfLoop = inputs?.some((c) => c.itemId === outputItemId);
    if ((!inputs || selfLoop) && (feedLadder || selfLoop)) inputs = pickFeedstock(feedLadder ?? ORE_LADDER, tier, outputItemId);

    // Zero Craft-Sell Market Arbitrage Invariant:
    // Guarantees that buying inputs on the Market (even at 0.82x Surplus discount) is ALWAYS more expensive than
    // selling the crafted output (even at max Sector 25 Shortage + +40% Trade Event = 2.18x base sellValue).
    // Self-mined / salvaged materials remain richly profitable while Market buy->craft->sell infinite money loops are 100% impossible!
    if (inputs && inputs.length > 0 && outputItemId) {
      const outBase = ITEMS[outputItemId]?.sellValue ?? 0;
      const maxEventSell = Math.ceil(outBase * 2.22);
      const calcMinMarketBuy = (list: ResourceCost[]) =>
        list.reduce((sum, c) => sum + Math.max(3, Math.round((ITEMS[c.itemId]?.sellValue ?? 1) * 3.4 * 0.82)) * c.qty, 0);
      if (calcMinMarketBuy(inputs) <= maxEventSell) {
        const cloned = inputs.map((c) => ({ ...c }));
        const unitMinBuy = Math.max(3, Math.round((ITEMS[cloned[0].itemId]?.sellValue ?? 1) * 3.4 * 0.82));
        const otherBuy = calcMinMarketBuy(cloned.slice(1));
        const neededFirstQty = Math.ceil((maxEventSell + 1 - otherBuy) / unitMinBuy);
        cloned[0].qty = Math.max(cloned[0].qty, Math.min(24, neededFirstQty));
        inputs = cloned;
      }
    }

    const altInputs =
      inputs && (bp.category === 'fabrication' || bp.category === 'combat' || bp.category === 'operations')
        ? salvageRecipe(tier, outputItemId)
        : undefined;

    // Realistic cycle time: scale complex high-margin assemblies/extractions so no Tier-1 skill prints cash out of proportion.
    const outVal = (outputItemId && ITEMS[outputItemId]?.sellValue) || 2;
    const inVal = (inputs ?? []).reduce((s, c) => s + (ITEMS[c.itemId]?.sellValue ?? 0) * c.qty, 0);
    const netGainPerCycle = creditsReward + Math.max(0, outVal - inVal);
    const baseDuration = bp.baseSeconds + 0.65 + tier * 0.34;
    // Cap Tier 0-3 raw net rate tightly (~3,200 CR/hr max at Lv 1) while scaling richly into higher tiers!
    const earlyRateCap = 3200 * Math.pow(1.44, tier);
    const minDurationForRate = tier <= 3 && netGainPerCycle > 0 ? (netGainPerCycle * 3600) / earlyRateCap : 0;
    const finalBaseTime = Number(Math.max(baseDuration, Math.min(18, minDurationForRate)).toFixed(2));

    const bonusPool = ['salvage_scrap', 'copper_ferrite_ore', 'nav_data_core', 'optic_lens', 'precursor_cipher', 'xeno_relic'];
    actions.push({
      id: `${bp.id}_act_${tier + 1}`,
      skillId: bp.id,
      name,
      levelReq: lvl,
      baseTime: finalBaseTime,
      xp: Math.round(10 * mult),
      masteryXp: Math.round(8 * Math.pow(1.28, tier)),
      creditsReward,
      inputs,
      altInputs,
      tier,
      outputItemId,
      outputQty: 1,
      bonusDropId: bonusPool[Math.min(5, Math.floor(tier / 2))],
      bonusDropChance: Number(Math.min(0.22, 0.05 + tier * 0.012).toFixed(3)),
      propAsset: bp.propAsset,
      animKind: bp.animKind,
      flavor: `Tier ${tier + 1}/12 ${bp.name} operation — calibrated for Rank ${lvl}+ commanders.`,
    });
  }
  return actions;
}

export const SKILLS: SkillDef[] = SKILL_BLUEPRINTS.map((bp) => ({
  id: bp.id,
  name: bp.name,
  shortName: bp.shortName,
  category: bp.category,
  accent: bp.accent,
  icon: bp.icon,
  description: bp.description,
  propAsset: bp.propAsset,
  animKind: bp.animKind,
  unlockReq: bp.unlockReq,
  actions: expandActions(bp),
}));

export const SKILL_MAP: Record<string, SkillDef> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

export const SKILL_CATEGORIES: { id: SkillCategory; label: string; color: string }[] = [
  { id: 'combat', label: 'Combat & Tactical (10)', color: '#ef4444' },
  { id: 'extraction', label: 'Extraction & Harvest (10)', color: '#f59e0b' },
  { id: 'fabrication', label: 'Fabrication & Eng. (12)', color: '#38bdf8' },
  { id: 'science', label: 'Science & Recon (10)', color: '#a855f7' },
  { id: 'operations', label: 'Operations & Citadel (8)', color: '#10b981' },
];
