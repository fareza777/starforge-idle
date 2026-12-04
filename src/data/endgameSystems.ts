import { AscensionPerkDef, ExpeditionDef, UnchartedPlanetDef } from '../types/game';

/** While blueprints remain undiscovered, a planet can be re-entered every 10 minutes. */
export const PLANET_DISCOVERY_COOLDOWN_MS = 10 * 60 * 1000;
/** Once every blueprint is found, revisits are a slow trickle so planets never become a credit farm. */
export const PLANET_REVISIT_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const PLANET_REVISIT_CREDIT_PCT = 0.1;

export function getPlanetVisitReward(
  planet: UnchartedPlanetDef,
  discoveredBlueprints: string[],
  cooldownMult = 1
): { credits: number; cooldownMs: number; isDiscovery: boolean } {
  const isDiscovery = planet.rewardBlueprintIds.some((id) => !discoveredBlueprints.includes(id));
  return isDiscovery
    ? { credits: planet.rewardCredits, cooldownMs: Math.round(PLANET_DISCOVERY_COOLDOWN_MS * cooldownMult), isDiscovery }
    : { credits: Math.round(planet.rewardCredits * PLANET_REVISIT_CREDIT_PCT), cooldownMs: Math.round(PLANET_REVISIT_COOLDOWN_MS * cooldownMult), isDiscovery };
}

/**
 * 6 MYSTERIOUS UNCHARTED PLANETS hidden across the 3 Galactic Regions!
 * Players can enter & explore these unknown worlds on the Star-Map to discover
 * EXCLUSIVE Epic & Legendary 3D Ship Part Blueprints and rare components!
 */
export const UNCHARTED_PLANETS: UnchartedPlanetDef[] = [
  {
    id: 'uncharted_relic',
    name: '??? Shattered Precursor World',
    subtitle: 'Fractured obsidian moon broadcasting ancient weapon schematics.',
    regionIdx: 0,
    asset: 'assets/baked/starmap/uncharted_01.webp',
    minSectorCleared: 2,
    recommendedPower: 180,
    rewardBlueprintIds: ['bp_turret_mk3', 'bp_mining_mk3', 'bp_armor_mk3'],
    bonusItems: [
      { itemId: 'precursor_cipher', qty: 2 },
      { itemId: 'titanium_alloy', qty: 10 },
    ],
    rewardCredits: 1800,
    color: '#22d3ee',
    x: 0.42,
    y: 0.16,
    lore: 'A broken precursor shipyard drifting outside normal jump lanes. Deep orbital scans reveal intact Epic weapon & hull blueprints.',
  },
  {
    id: 'uncharted_prism',
    name: '??? Bioluminescent Prism Moon',
    subtitle: 'Crystalline emerald-violet world housing exotic shield & sensor arrays.',
    regionIdx: 0,
    asset: 'assets/baked/starmap/uncharted_02.webp',
    minSectorCleared: 5,
    recommendedPower: 950,
    rewardBlueprintIds: ['bp_shield_mk3', 'bp_radar_mk3', 'bp_cargo_pod_mk3'],
    bonusItems: [
      { itemId: 'aetherium_crystal', qty: 6 },
      { itemId: 'aether_composite', qty: 8 },
    ],
    rewardCredits: 9500,
    color: '#34d399',
    x: 0.78,
    y: 0.84,
    lore: 'Towering crystal spires naturally focus deflector harmonics. Exploring its polar basin unlocks rare defensive & logistics blueprints.',
  },
  {
    id: 'uncharted_vault',
    name: '??? Ancient Dyson Forge Vault',
    subtitle: 'Gilded octahedral fortress packed with ordnance & reactor blueprints.',
    regionIdx: 1,
    asset: 'assets/baked/starmap/uncharted_03.webp',
    minSectorCleared: 10,
    recommendedPower: 6500,
    rewardBlueprintIds: ['bp_missile_mk3', 'bp_engine_mk3', 'bp_reactor_mk3', 'bp_lance_mk3'],
    bonusItems: [
      { itemId: 'warp_regulator', qty: 5 },
      { itemId: 'fusion_coil', qty: 10 },
    ],
    rewardCredits: 72000,
    color: '#f6c445',
    x: 0.28,
    y: 0.18,
    lore: 'Sealed inside dual titanium rings, this automated precursor forge vault still prints pristine Epic capital-ship schematics.',
  },
  {
    id: 'uncharted_cryo',
    name: '??? Cryo-Singularity Tomb',
    subtitle: 'Frozen ghost planet concealing stealth ECM & autonomous drone blueprints.',
    regionIdx: 1,
    asset: 'assets/baked/starmap/uncharted_04.webp',
    minSectorCleared: 14,
    recommendedPower: 28000,
    rewardBlueprintIds: ['bp_drone_mk3', 'bp_capacitor_mk3', 'bp_point_def_mk3', 'bp_cloaking_mk3'],
    bonusItems: [
      { itemId: 'neural_matrix', qty: 6 },
      { itemId: 'neutronium_plate', qty: 12 },
    ],
    rewardCredits: 360000,
    color: '#67e8f9',
    x: 0.74,
    y: 0.17,
    lore: 'Suspended in absolute-zero stasis, an entire reconnaissance fleet lies preserved with intact Epic stealth and drone bay plans.',
  },
  {
    id: 'uncharted_forge',
    name: '??? Solar Crucible World',
    subtitle: 'Molten sovereign forge world holding Legendary weapon & armor blueprints.',
    regionIdx: 2,
    asset: 'assets/baked/starmap/uncharted_05.webp',
    minSectorCleared: 18,
    recommendedPower: 140000,
    rewardBlueprintIds: ['bp_turret_mk4', 'bp_missile_mk4', 'bp_armor_mk4', 'bp_lance_mk4', 'bp_mining_mk4', 'bp_point_def_mk4', 'bp_cargo_pod_mk4'],
    bonusItems: [
      { itemId: 'starforge_ingot', qty: 10 },
      { itemId: 'omega_sovereign_alloy', qty: 6 },
    ],
    rewardCredits: 1800000,
    color: '#fb923c',
    x: 0.34,
    y: 0.16,
    lore: 'Orbital collectors siphon superheated neutronium straight from the planetary core, forging Legendary Sovereign weapons.',
  },
  {
    id: 'uncharted_omega',
    name: '??? Omega Precursor Sanctum',
    subtitle: 'Deep-core quantum sphere guarding the ultimate Legendary flagship blueprints.',
    regionIdx: 2,
    asset: 'assets/baked/starmap/uncharted_06.webp',
    minSectorCleared: 21,
    recommendedPower: 420000,
    rewardBlueprintIds: ['bp_shield_mk4', 'bp_engine_mk4', 'bp_radar_mk4', 'bp_drone_mk4', 'bp_capacitor_mk4', 'bp_reactor_mk4', 'bp_cloaking_mk4'],
    bonusItems: [
      { itemId: 'omega_sovereign_alloy', qty: 14 },
      { itemId: 'omega_blueprint', qty: 2 },
      { itemId: 'omega_repair_swarm', qty: 8 },
    ],
    rewardCredits: 5500000,
    color: '#c084fc',
    x: 0.76,
    y: 0.85,
    lore: 'The apex archive of the Horizon Protocol. Breaching its harmonic barriers unlocks the final Legendary flagship systems.',
  },
];

/**
 * 5 DETERMINISTIC DEEP-SPACE ARMADA EXPEDITIONS (Timed Missions — zero gambling/maysir!)
 * Balanced to supplement active play & alloy gathering without trivializing the Credit curve.
 */
export const EXPEDITIONS: ExpeditionDef[] = [
  {
    id: 'exp_belt_patrol',
    name: 'Outer Belt Salvage Sweep',
    subtitle: '15-minute escort wing sweep for refined plates & patch gel.',
    durationSec: 900,
    minSectorCleared: 1,
    rewardCredits: 240,
    rewardItems: [
      { itemId: 'ferrite_plate', qty: 6 },
      { itemId: 'patch_gel', qty: 4 },
    ],
    accent: '#38bdf8',
  },
  {
    id: 'exp_cryo_convoy',
    name: 'Cryo-Comet Escort Run',
    subtitle: '30-minute convoy mission returning Titanium Alloys & Nano-Repair Kits.',
    durationSec: 1800,
    minSectorCleared: 4,
    rewardCredits: 2400,
    rewardItems: [
      { itemId: 'titanium_alloy', qty: 10 },
      { itemId: 'optic_lens', qty: 4 },
      { itemId: 'nano_repair_kit', qty: 6 },
    ],
    accent: '#22d3ee',
  },
  {
    id: 'exp_midrim_survey',
    name: 'Mid-Rim Precursor Survey',
    subtitle: '1-hour deep recon mission returning Iridium Bulkheads & Fusion Coils.',
    durationSec: 3600,
    minSectorCleared: 8,
    rewardCredits: 24000,
    rewardItems: [
      { itemId: 'iridium_bulkhead', qty: 14 },
      { itemId: 'fusion_coil', qty: 8 },
      { itemId: 'precursor_cipher', qty: 4 },
    ],
    rewardBlueprintPool: ['bp_turret_mk3', 'bp_shield_mk3', 'bp_engine_mk3', 'bp_mining_mk3'],
    accent: '#f59e0b',
  },
  {
    id: 'exp_dyson_harvest',
    name: 'Dyson Core Resource Run',
    subtitle: '2-hour heavy hauler run returning Aether Composites & Neural Matrices.',
    durationSec: 7200,
    minSectorCleared: 13,
    rewardCredits: 180000,
    rewardItems: [
      { itemId: 'aether_composite', qty: 18 },
      { itemId: 'neural_matrix', qty: 8 },
      { itemId: 'aether_regen_pack', qty: 8 },
    ],
    rewardBlueprintPool: ['bp_missile_mk3', 'bp_armor_mk3', 'bp_lance_mk3', 'bp_reactor_mk3', 'bp_drone_mk3'],
    accent: '#a855f7',
  },
  {
    id: 'exp_omega_vanguard',
    name: 'Omega Frontier Armada Raid',
    subtitle: '4-hour capital fleet mission returning Starwright Ingots & Omega Alloys.',
    durationSec: 14400,
    minSectorCleared: 18,
    rewardCredits: 1600000,
    rewardItems: [
      { itemId: 'starforge_ingot', qty: 14 },
      { itemId: 'omega_sovereign_alloy', qty: 8 },
      { itemId: 'omega_repair_swarm', qty: 8 },
    ],
    rewardBlueprintPool: ['bp_turret_mk4', 'bp_shield_mk4', 'bp_lance_mk4', 'bp_engine_mk4', 'bp_armor_mk4'],
    accent: '#f6c445',
  },
];

/**
 * HORIZON PROTOCOL ASCENSION PERKS (Permanent Meta-Progression Tree!)
 */
export const ASCENSION_PERKS: AscensionPerkDef[] = [
  {
    id: 'asc_warp_cadence',
    name: 'Chronos Warp Cadence',
    description: '+15% Global Action Speed across all 50 skills per rank.',
    maxRank: 5,
    baseCost: 1,
    costStep: 1,
    accent: '#22d3ee',
  },
  {
    id: 'asc_quantum_xp',
    name: 'Quantum Telemetry Matrix',
    description: '+20% Global Skill & Combat XP per rank.',
    maxRank: 5,
    baseCost: 1,
    costStep: 1,
    accent: '#38bdf8',
  },
  {
    id: 'asc_sovereign_firepower',
    name: 'Sovereign Firepower Doctrine',
    description: '+22% Global Flagship Attack Power & Hull/Shield per rank.',
    maxRank: 5,
    baseCost: 2,
    costStep: 2,
    accent: '#f43f5e',
  },
  {
    id: 'asc_double_forge',
    name: 'Multi-Fabricator Output',
    description: '+12% Double Resource & Crafting Output Chance per rank.',
    maxRank: 5,
    baseCost: 2,
    costStep: 1,
    accent: '#f59e0b',
  },
  {
    id: 'asc_extra_drone',
    name: 'Autonomous Wingman Uplink',
    description: 'Unlocks +1 Permanent Parallel Escort Drone Slot (up to 3 total drones!).',
    maxRank: 2,
    baseCost: 3,
    costStep: 4,
    accent: '#34d399',
  },
  {
    id: 'asc_auto_advance',
    name: 'Tactical Auto-Advance AI',
    description: 'Automatically advances to the next unlocked hostile in your Sector upon first kill!',
    maxRank: 1,
    baseCost: 2,
    costStep: 0,
    accent: '#c084fc',
  },
  {
    id: 'asc_credit_magnate',
    name: 'Galactic Trade Charter',
    description: '+30% Credits & Loot Multiplier from all Combat, Skills & Anomalies per rank.',
    maxRank: 5,
    baseCost: 1,
    costStep: 1,
    accent: '#f6c445',
  },
  {
    id: 'asc_overdrive_charge',
    name: 'Hyper-Capacitor Burst',
    description: 'Active Overdrive Barrage & Resonance Pulse charge 25% faster per rank.',
    maxRank: 4,
    baseCost: 2,
    costStep: 2,
    accent: '#fb7185',
  },
];
