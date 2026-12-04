import { CombatStyle, EnemyDef, SectorDef } from '../types/game';
import { ACE_RIVAL_COMMANDERS } from './storyPhase2';

const STYLES: CombatStyle[] = ['kinetic', 'energy', 'ordnance', 'drone'];

/**
 * Boss difficulty tuning (measured with the real engine in gameAudit.test.ts):
 * an on-curve ship that parries & matches weaknesses wins in ~45-90s, an AFK or under-geared ship does not.
 * Sector 01 stays a gentler tutorial boss.
 */
/**
 * Credit pacing curve: early sectors pay more, late sectors relatively less, so each sector's upgrades
 * take a similar number of hours instead of the early game being the slowest part of the campaign.
 */
export const CREDIT_PACING_START = 2.5;
export const CREDIT_PACING_DECAY = 0.9265;
export function sectorCreditScale(sectorIndex: number): number {
  return CREDIT_PACING_START * Math.pow(CREDIT_PACING_DECAY, Math.max(0, sectorIndex));
}

export const BOSS_HP_TUNE = 2.8;
export const BOSS_ATK_TUNE = 1.25;
export const BOSS_S1_HP_TUNE = 1.4;
export const BOSS_S1_ATK_TUNE = 1.0;
/** Unparried Siege Strikes hit for at least this share of the flagship's Max Hull + Shield. */
export const BOSS_SIEGE_EHP_PCT = 0.32;
export const BOSS_S1_SIEGE_EHP_PCT = 0.16;
/** Deep-Void rifts already scale 1.18x/depth on top of the S25 anchor, so they take a lighter share of the boss tune. */
export const DEEP_VOID_HP_TUNE = 1.6;
export const DEEP_VOID_ATK_TUNE = 1.0;

interface SectorSeed {
  id: number;
  name: string;
  subtitle: string;
  dangerLevel: string;
  nebulaColors: [string, string, string];
  unlockHullBlueprint?: number;
  enemyNames: [string, string, string, string, string, string];
  bossName: string;
  bossTitle: string;
  bossAsset: string;
  bossPhases: [string, string, string];
  rareDropId: string;
}

const SECTOR_SEEDS: SectorSeed[] = [
  {
    id: 1,
    name: 'Sector 01: Outer Scrap Belt',
    subtitle: 'Lawless debris fields patrolled by rusted drones and scavenger skiffs.',
    dangerLevel: 'Low Threat (R1–5)',
    nebulaColors: ['#091324', '#162842', '#1d3c5c'],
    unlockHullBlueprint: 2,
    enemyNames: ['Scrap Raider Drone', 'Rust-Claw Scavenger', 'Belt Pirate Skiff', 'Salvage Cutter Mk-I', 'Rogue Mining Rig', 'Ironjaw Enforcer'],
    bossName: 'IRON SCRAP COLOSSUS',
    bossTitle: 'Sector 01 Boss • Automated Hauler-Fortress',
    bossAsset: 'assets/baked/enemies/boss_scrap_colossus.webp',
    bossPhases: ['Phase I: Salvage Claws', 'Phase II: Slag Cannon Overheat', 'Phase III: Core Meltdown Surge'],
    rareDropId: 'ferrite_plate',
  },
  {
    id: 2,
    name: 'Sector 02: Ferrite Asteroid Drift',
    subtitle: 'Dense mineral corridors claimed by Crimson Corsair ambush wings.',
    dangerLevel: 'Guarded (R6–10)',
    nebulaColors: ['#141022', '#26183a', '#3d224f'],
    enemyNames: ['Corsair Scout Wing', 'Crimson Interceptor', 'Ore-Thief Corvette', 'Flak Escort Barge', 'Red-Sable Gunship', 'Corsair Captain Frigate'],
    bossName: 'CRIMSON CORSAIR DREADNOUGHT',
    bossTitle: 'Sector 02 Boss • Pirate Flagship',
    bossAsset: 'assets/baked/enemies/boss_crimson_corsair.webp',
    bossPhases: ['Phase I: Broadside Volley', 'Phase II: Torpedo Lock-On', 'Phase III: Desperate Overdrive'],
    rareDropId: 'cobalt_steel_bar',
  },
  {
    id: 3,
    name: 'Sector 03: Cryo-Comet Expanse',
    subtitle: 'Freezing glacial rings patrolled by rogue thermal sentinels.',
    dangerLevel: 'Elevated (R10–15)',
    nebulaColors: ['#071828', '#0e2d45', '#134966'],
    unlockHullBlueprint: 3,
    enemyNames: ['Frost Probe Drone', 'Glacial Recon Ship', 'Cryo-Beam Corvette', 'Ice-Breaker Gunship', 'Zero-K Sentinel Ring', 'Permafrost Destroyer'],
    bossName: 'CRYO-MECHANICAL LEVIATHAN',
    bossTitle: 'Sector 03 Boss • Glacial Siege Construct',
    bossAsset: 'assets/baked/enemies/boss_cryo_leviathan.webp',
    bossPhases: ['Phase I: Cryo-Shell Barrier', 'Phase II: Shatter Beam Sweep', 'Phase III: Absolute-Zero Nova'],
    rareDropId: 'cryo_crystal',
  },
  {
    id: 4,
    name: 'Sector 04: Cobalt Gas Reach',
    subtitle: 'High-pressure gas giant orbits swarming with syndicate interceptors.',
    dangerLevel: 'Hazardous (R15–20)',
    nebulaColors: ['#09172e', '#102d5c', '#184487'],
    enemyNames: ['Storm Skimmer Drone', 'Syndicate Viper', 'Ion-Cloud Corvette', 'Heavy Gas-Siphon Rig', 'Cobalt Shield Sentinel', 'Tempest Battle-Gunship'],
    bossName: 'QUANTUM RING WARDEN',
    bossTitle: 'Sector 04 Boss • Orbital Defense Matrix',
    bossAsset: 'assets/baked/enemies/boss_quantum_warden.webp',
    bossPhases: ['Phase I: Harmonic Shield Loop', 'Phase II: Ion Storm Surge', 'Phase III: Hyper-Lock Execution'],
    rareDropId: 'titanium_alloy',
  },
  {
    id: 5,
    name: 'Sector 05: Helios Corona Basin',
    subtitle: 'Blazing stellar wind zone guarded by photonic defense arrays.',
    dangerLevel: 'High Threat (R20–25)',
    nebulaColors: ['#211108', '#42200d', '#6e3410'],
    unlockHullBlueprint: 4,
    enemyNames: ['Solar Flare Drone', 'Corona Striker', 'Photonic Lance Ship', 'Sun-Shield Gunship', 'Helios Ring Sentinel', 'Plasma War-Destroyer'],
    bossName: 'SOLAR NOVA CITADEL',
    bossTitle: 'Sector 05 Boss • Stellar Weapon Platform',
    bossAsset: 'assets/baked/enemies/boss_nova_citadel.webp',
    bossPhases: ['Phase I: Photonic Array', 'Phase II: Coronal Ejection', 'Phase III: Supernova Core'],
    rareDropId: 'optic_lens',
  },
  {
    id: 6,
    name: 'Sector 06: Emerald Bio-Drift',
    subtitle: 'Overgrown orbital biosphere habitats patrolled by automated wardens.',
    dangerLevel: 'Hostile (R25–30)',
    nebulaColors: ['#071e18', '#0d362a', '#145440'],
    enemyNames: ['Bio-Canopy Drone', 'Verdant Stalker', 'Spore-Hull Corvette', 'Habitat Guard Frigate', 'Eden Ring Sentinel', 'Canopy Cruiser'],
    bossName: 'ABYSSAL BIO-KRAKEN',
    bossTitle: 'Sector 06 Boss • Quad-Mandible Bio-Construct',
    bossAsset: 'assets/baked/enemies/boss_abyssal_kraken.webp',
    bossPhases: ['Phase I: Mandible Snap', 'Phase II: Acidic Plasma Sweep', 'Phase III: Regenerative Surge'],
    rareDropId: 'tungsten_plate',
  },
  {
    id: 7,
    name: 'Sector 07: Obsidian Warlord Reach',
    subtitle: 'Fortified warlord stronghold ringed by siege gunships and cruiser fleets.',
    dangerLevel: 'Severe (R30–35)',
    nebulaColors: ['#180c16', '#301428', '#4a1b3b'],
    enemyNames: ['Warlord Recon UAV', 'Obsidian Razor', 'Iron-Fist Corvette', 'Bastion Siege Gunship', 'Citadel Ring Sentinel', 'Warlord Heavy Cruiser'],
    bossName: 'VOID CARRIER OVERLORD',
    bossTitle: 'Sector 07 Boss • Twin-Deck Fleet Supercarrier',
    bossAsset: 'assets/baked/enemies/boss_void_carrier.webp',
    bossPhases: ['Phase I: Fighter Wing Launch', 'Phase II: Broadside Railguns', 'Phase III: Full Carrier Barrage'],
    rareDropId: 'fusion_coil',
  },
  {
    id: 8,
    name: 'Sector 08: Quantum Rift Corridor',
    subtitle: 'Folded-space transit highway guarded by ancient precursor prisms.',
    dangerLevel: 'Severe+ (R35–40)',
    nebulaColors: ['#0b162e', '#162854', '#233b7a'],
    unlockHullBlueprint: 5,
    enemyNames: ['Phase Echo Drone', 'Rift-Blade Interceptor', 'Prism-Hull Corvette', 'Sub-Space Frigate', 'Quantum Aegis Sentinel', 'Harmonic Destroyer'],
    bossName: 'AETHER BASTION PRIME',
    bossTitle: 'Sector 08 Boss • Twin-Deck Precursor Bastion',
    bossAsset: 'assets/baked/enemies/boss_aether_bastion.webp',
    bossPhases: ['Phase I: Phase Shield Grid', 'Phase II: Harmonic Lance', 'Phase III: Rift Overload'],
    rareDropId: 'iridium_bulkhead',
  },
  {
    id: 9,
    name: 'Sector 09: Crimson Pulsar Rift',
    subtitle: 'High-radiation pulsar canyon swarming with elite mercenary interceptors.',
    dangerLevel: 'Extreme (R40–45)',
    nebulaColors: ['#240914', '#471024', '#6b1834'],
    enemyNames: ['Pulsar Spark Drone', 'Bloodwing Striker', 'Radiation Corvette', 'Siege-Breaker Gunship', 'Magnetar Sentinel', 'Crimson Apex Cruiser'],
    bossName: 'SOLAR LANCE DREADNOUGHT',
    bossTitle: 'Sector 09 Boss • Heavy Thermal Siege Ship',
    bossAsset: 'assets/baked/enemies/boss_solar_dreadnought.webp',
    bossPhases: ['Phase I: Thermal Lock', 'Phase II: Pulsar Broadside', 'Phase III: Meltdown Lance'],
    rareDropId: 'platinum_conduit',
  },
  {
    id: 10,
    name: 'Sector 10: Aetherium Crystal Core',
    subtitle: 'Fractured space saturated with resonant energy crystals and wardens.',
    dangerLevel: 'Extreme+ (R45–50)',
    nebulaColors: ['#0a1d26', '#113a4a', '#175a70'],
    enemyNames: ['Prism Shard Drone', 'Resonant Interceptor', 'Crystal-Hull Corvette', 'Aether Beam Frigate', 'Lattice Ring Sentinel', 'Prism War-Cruiser'],
    bossName: 'AETHERIUM QUANTUM WARDEN',
    bossTitle: 'Sector 10 Boss • Crystalline Dreadnought',
    bossAsset: 'assets/baked/enemies/boss_quantum_warden.webp',
    bossPhases: ['Phase I: Refraction Armor', 'Phase II: Resonance Cascade', 'Phase III: Prism Shatter'],
    rareDropId: 'aetherium_crystal',
  },
  {
    id: 11,
    name: 'Sector 11: Void Singularity Well',
    subtitle: 'Gravity-warped frontier orbiting a dormant supermassive black hole.',
    dangerLevel: 'Lethal (R50–55)',
    nebulaColors: ['#130b24', '#26144a', '#3b1d70'],
    unlockHullBlueprint: 6,
    enemyNames: ['Graviton Scout Drone', 'Void-Slip Interceptor', 'Horizon Stalker', 'Singularity Gunship', 'Event-Horizon Sentinel', 'Obsidian Dread-Cruiser'],
    bossName: 'SINGULARITY TITAN MK-I',
    bossTitle: 'Sector 11 Boss • Gravity Well Construct',
    bossAsset: 'assets/baked/enemies/boss_singularity_titan.webp',
    bossPhases: ['Phase I: Gravity Anchor', 'Phase II: Tidal Shear', 'Phase III: Collapse Horizon'],
    rareDropId: 'micro_processor',
  },
  {
    id: 12,
    name: 'Sector 12: Silent Derelict Armada',
    subtitle: 'Vast ship graveyard haunted by autonomous salvage dreadnoughts.',
    dangerLevel: 'Lethal+ (R55–60)',
    nebulaColors: ['#12141c', '#212636', '#2e384f'],
    enemyNames: ['Ghost Repair Drone', 'Hulk-Raider Striker', 'Derelict Frigate', 'Graveyard Gunship', 'Crypt-Vault Sentinel', 'Reclaimed Cruiser'],
    bossName: 'RECLAIMED COLOSSUS APEX',
    bossTitle: 'Sector 12 Boss • Corrupted Fleet Carrier',
    bossAsset: 'assets/baked/enemies/boss_scrap_colossus.webp',
    bossPhases: ['Phase I: Drone Swarm Launch', 'Phase II: Railgun Barrage', 'Phase III: Failsafe Overload'],
    rareDropId: 'precursor_cipher',
  },
  {
    id: 13,
    name: 'Sector 13: Twin-Sun Foundry Belt',
    subtitle: 'Binary star system fueling colossal orbital smelting arrays.',
    dangerLevel: 'Critical (R60–64)',
    nebulaColors: ['#24140a', '#482612', '#6e3a1a'],
    enemyNames: ['Binary Probe Drone', 'Flare-Wing Interceptor', 'Smelter Escort Frigate', 'Crucible Gunship', 'Twin-Core Sentinel', 'Helios Capital Cruiser'],
    bossName: 'BINARY SOLAR DREADNOUGHT',
    bossTitle: 'Sector 13 Boss • Twin-Star War-Foundry',
    bossAsset: 'assets/baked/enemies/boss_solar_dreadnought.webp',
    bossPhases: ['Phase I: Twin-Beam Lock', 'Phase II: Slag Rain', 'Phase III: Solar Overload'],
    rareDropId: 'warp_regulator',
  },
  {
    id: 14,
    name: 'Sector 14: Azure Ringworld Expanse',
    subtitle: 'Ancient habitable megaring guarded by relentless interceptor wings.',
    dangerLevel: 'Critical+ (R64–68)',
    nebulaColors: ['#061b2a', '#0c3552', '#125380'],
    unlockHullBlueprint: 7,
    enemyNames: ['Ring-Watch Drone', 'Azure Blade Striker', 'Archway Corvette', 'Ringworld Gunship', 'Orbital Halo Sentinel', 'Azure Apex Cruiser'],
    bossName: 'RINGWORLD AETHER BASTION',
    bossTitle: 'Sector 14 Boss • Ring Defense Flagship',
    bossAsset: 'assets/baked/enemies/boss_aether_bastion.webp',
    bossPhases: ['Phase I: Halo Shield', 'Phase II: Wing Interceptors', 'Phase III: Orbital Lance'],
    rareDropId: 'aether_composite',
  },
  {
    id: 15,
    name: 'Sector 15: Amethyst Shard Nebula',
    subtitle: 'Violet crystalline cloud hiding elite syndicate shadow carriers.',
    dangerLevel: 'Apex (R68–72)',
    nebulaColors: ['#1b0a26', '#36124d', '#541b75'],
    enemyNames: ['Amethyst UAV', 'Shadow-Shard Striker', 'Violet Stalker Frigate', 'Crystal Siege Gunship', 'Refraction Sentinel', 'Amethyst War-Cruiser'],
    bossName: 'SHADOW VOID CARRIER',
    bossTitle: 'Sector 15 Boss • Cloaked Strike Carrier',
    bossAsset: 'assets/baked/enemies/boss_void_carrier.webp',
    bossPhases: ['Phase I: Sensor Jam', 'Phase II: Stealth Squadron', 'Phase III: Full Broadside'],
    rareDropId: 'neural_matrix',
  },
  {
    id: 16,
    name: 'Sector 16: Jade Dyson Sphere',
    subtitle: 'Emerald stellar-energy cage defended by autonomous repair fleets.',
    dangerLevel: 'Apex+ (R72–76)',
    nebulaColors: ['#061f16', '#0c3d2c', '#135e44'],
    enemyNames: ['Dyson Micro-Drone', 'Emerald Lancer', 'Grid-Guard Frigate', 'Nanite Siege Gunship', 'Dyson Node Sentinel', 'Jade Dread-Cruiser'],
    bossName: 'EMERALD ABYSSAL LEVIATHAN',
    bossTitle: 'Sector 16 Boss • Bio-Alloy Dyson Guardian',
    bossAsset: 'assets/baked/enemies/boss_abyssal_kraken.webp',
    bossPhases: ['Phase I: Nanite Shell', 'Phase II: Quad-Lance Volley', 'Phase III: Dyson Surge'],
    rareDropId: 'aether_regen_pack',
  },
  {
    id: 17,
    name: 'Sector 17: Scarlet Magnetar Rift',
    subtitle: 'Violent magnetic storm shredding unshielded hulls across the sector.',
    dangerLevel: 'Mythic (R76–80)',
    nebulaColors: ['#26080e', '#4c101b', '#751829'],
    unlockHullBlueprint: 8,
    enemyNames: ['Magnetar Drone', 'Scarlet Scythe', 'Flux-Ripper Frigate', 'Storm-Breaker Gunship', 'Polarity Sentinel', 'Scarlet Dread-Cruiser'],
    bossName: 'SCARLET CORSAIR EMPEROR',
    bossTitle: 'Sector 17 Boss • Magnetar Armada Flagship',
    bossAsset: 'assets/baked/enemies/boss_crimson_corsair.webp',
    bossPhases: ['Phase I: EMP Volley', 'Phase II: Antimatter Torpedoes', 'Phase III: Scarlet Overdrive'],
    rareDropId: 'antimatter_torpedo',
  },
  {
    id: 18,
    name: 'Sector 18: Cobalt Binary Citadel',
    subtitle: 'Twin blue supergiants powering a vast precursor military shipyard.',
    dangerLevel: 'Mythic+ (R80–83)',
    nebulaColors: ['#07122b', '#0f2557', '#173a87'],
    enemyNames: ['Blue-Giant Drone', 'Cobalt Lancer', 'Shipyard Frigate', 'Citadel Heavy Gunship', 'Twin-Flux Sentinel', 'Cobalt War-Cruiser'],
    bossName: 'COBALT NOVA CITADEL',
    bossTitle: 'Sector 18 Boss • Supergiant Fortress',
    bossAsset: 'assets/baked/enemies/boss_nova_citadel.webp',
    bossPhases: ['Phase I: Blue-Star Shield', 'Phase II: Plasma Rain', 'Phase III: Supergiant Burst'],
    rareDropId: 'neutronium_plate',
  },
  {
    id: 19,
    name: 'Sector 19: Aurelia Sovereign Ring',
    subtitle: 'Gilded treasury megaring of the ancient galactic trade consortium.',
    dangerLevel: 'Sovereign (R83–86)',
    nebulaColors: ['#221808', '#422e0f', '#664716'],
    enemyNames: ['Gilded Guard Drone', 'Aurelia Striker', 'Vault-Runner Frigate', 'Consortium Gunship', 'Sovereign Ring Sentinel', 'Aurelia Dread-Cruiser'],
    bossName: 'AURELIA SOVEREIGN CORE',
    bossTitle: 'Sector 19 Boss • Gilded Capital Bastion',
    bossAsset: 'assets/baked/enemies/boss_horizon_sovereign.webp',
    bossPhases: ['Phase I: Gilded Aegis', 'Phase II: Treasury Turrets', 'Phase III: Sovereign Beam'],
    rareDropId: 'xeno_relic',
  },
  {
    id: 20,
    name: 'Sector 20: Event Horizon Abyss',
    subtitle: 'Pitch-black gravitational trench patrolled by singularity dreadnoughts.',
    dangerLevel: 'Sovereign+ (R86–89)',
    nebulaColors: ['#110820', '#221040', '#361966'],
    unlockHullBlueprint: 9,
    enemyNames: ['Abyssal Probe', 'Horizon Wraith', 'Gravity Frigate', 'Dark-Lance Gunship', 'Singularity Sentinel', 'Abyssal Apex Cruiser'],
    bossName: 'EVENT HORIZON TITAN',
    bossTitle: 'Sector 20 Boss • Gravity-Cage Behemoth',
    bossAsset: 'assets/baked/enemies/boss_singularity_titan.webp',
    bossPhases: ['Phase I: Gravity Well', 'Phase II: Void Tear', 'Phase III: Singularity Crush'],
    rareDropId: 'dark_matter_shard',
  },
  {
    id: 21,
    name: 'Sector 21: Starwright Dyson Core',
    subtitle: 'Blazing inner foundry where Starwright Sovereign Ingots are tempered.',
    dangerLevel: 'Ascendant (R89–92)',
    nebulaColors: ['#0a1d26', '#163847', '#22566e'],
    enemyNames: ['Forge-Spark Drone', 'Temper Striker', 'Anvil Escort Frigate', 'Starwright Gunship', 'Crucible Sentinel', 'Starwright Dread-Cruiser'],
    bossName: 'STARWRIGHT SUPERCARRIER',
    bossTitle: 'Sector 21 Boss • Dyson Forge Flagship',
    bossAsset: 'assets/baked/enemies/boss_aether_bastion.webp',
    bossPhases: ['Phase I: Forge Shields', 'Phase II: Drone Armada', 'Phase III: Core Ignition'],
    rareDropId: 'starforge_ingot',
  },
  {
    id: 22,
    name: 'Sector 22: Rose-Prism Sanctum',
    subtitle: 'Radiant magenta crystal nexus humming with exotic quantum fields.',
    dangerLevel: 'Ascendant+ (R92–94)',
    nebulaColors: ['#24091b', '#471235', '#6e1b52'],
    enemyNames: ['Prism-Eye Drone', 'Magenta Blade', 'Sanctum Frigate', 'Refractor Gunship', 'Harmonic Sentinel', 'Rose-Prism Cruiser'],
    bossName: 'PRISM VOID LEVIATHAN',
    bossTitle: 'Sector 22 Boss • Crystalline Apex Construct',
    bossAsset: 'assets/baked/enemies/boss_cryo_leviathan.webp',
    bossPhases: ['Phase I: Prism Refraction', 'Phase II: Crystal Storm', 'Phase III: Shatter Nova'],
    rareDropId: 'antimatter_cell',
  },
  {
    id: 23,
    name: 'Sector 23: Hyper-Pulsar Bastion',
    subtitle: 'Twin-jet neutron fortress at the threshold of the Omega Core.',
    dangerLevel: 'Omega Tier (R94–97)',
    nebulaColors: ['#081529', '#102950', '#18407a'],
    unlockHullBlueprint: 10,
    enemyNames: ['Neutron Drone', 'Jet-Stream Striker', 'Pulsar Frigate', 'Magnetar Gunship', 'Hyper-Ring Sentinel', 'Pulsar Dread-Cruiser'],
    bossName: 'HYPER-PULSAR WARDEN',
    bossTitle: 'Sector 23 Boss • Relativistic Core Fortress',
    bossAsset: 'assets/baked/enemies/boss_horizon_sovereign.webp',
    bossPhases: ['Phase I: Relativistic Jet', 'Phase II: Neutron Pulse', 'Phase III: Pulsar Collapse'],
    rareDropId: 'singularity_essence',
  },
  {
    id: 24,
    name: 'Sector 24: Obsidian Singularity Gate',
    subtitle: 'Final outer defense wall protecting the Omega Horizon Citadel.',
    dangerLevel: 'Omega+ (R97–99)',
    nebulaColors: ['#140a21', '#271342', '#3d1d66'],
    enemyNames: ['Gatekeeper UAV', 'Obsidian Lancer', 'Void-Guard Frigate', 'Gate-Siege Gunship', 'Omega Aegis Sentinel', 'Singularity Cruiser'],
    bossName: 'OBSIDIAN OMEGA TITAN',
    bossTitle: 'Sector 24 Boss • Singularity Gate Guardian',
    bossAsset: 'assets/baked/enemies/boss_singularity_titan.webp',
    bossPhases: ['Phase I: Obsidian Cage', 'Phase II: Antimatter Rain', 'Phase III: Horizon Breach'],
    rareDropId: 'omega_sovereign_alloy',
  },
  {
    id: 25,
    name: 'Sector 25: Omega Horizon Citadel',
    subtitle: 'Pinnacle galactic core throne housing the supreme Omega Emperor.',
    dangerLevel: 'OMEGA ENDGAME (R100)',
    nebulaColors: ['#090c20', '#161b42', '#26246b'],
    enemyNames: ['Omega Vanguard UAV', 'Sovereign Blade', 'Eternity Frigate', 'Apex Capital Gunship', 'Omega Halo Sentinel', 'Horizon Sovereign Cruiser'],
    bossName: 'OMEGA HORIZON EMPEROR',
    bossTitle: 'Sector 25 Ultimate Boss • Galactic Sovereign Megaship',
    bossAsset: 'assets/baked/enemies/boss_omega_emperor.webp',
    bossPhases: ['Phase I: Sovereign Halos', 'Phase II: Star-Cleaver Lances', 'Phase III: Omega Singularity'],
    rareDropId: 'omega_blueprint',
  },
];

const REGULAR_ASSETS = [
  'assets/baked/enemies/enemy_drone.webp',
  'assets/baked/enemies/enemy_interceptor.webp',
  'assets/baked/enemies/enemy_corvette.webp',
  'assets/baked/enemies/enemy_frigate.webp',
  'assets/baked/enemies/enemy_sentinel.webp',
  'assets/baked/enemies/enemy_cruiser.webp',
];

export const SECTORS: SectorDef[] = SECTOR_SEEDS.map((seed) => {
  // Mathematically calibrated 25-Sector progression (S01 -> S25):
  // Tapered 2-stage exponential matches player's real power curve (rapid slot/module expansion S01-S12,
  // followed by Hull T6-T10 + Legendary/Megastructure scaling S13-S25) so EVERY Sector Boss S01-S25 is
  // dangerous if AFK/undergeared, tense & winnable with tactics, and richly rewards every single upgrade!
  const sIdx = seed.id - 1;
  const earlyExp = Math.min(sIdx, 11);
  const lateExp = Math.max(0, sIdx - 11);
  const midRampHp = 1 + Math.max(0, seed.id - 3) * 0.045;
  const midRampAtk = 1 + Math.max(0, seed.id - 3) * 0.03;
  const baseScale = Math.pow(1.47, earlyExp) * Math.pow(1.365, lateExp) * (1 + Math.max(0, seed.id - 4) * 0.03);
  const mobAtkScale = Math.pow(1.43, earlyExp) * Math.pow(1.345, lateExp) * (1 + Math.max(0, seed.id - 4) * 0.025);
  const defScale = Math.pow(1.40, earlyExp) * Math.pow(1.33, lateExp);
  const stylePool: CombatStyle[] =
    seed.id === 1 ? ['kinetic', 'energy'] : seed.id === 2 ? ['kinetic', 'energy', 'ordnance'] : STYLES;
  const enemies: EnemyDef[] = seed.enemyNames.map((ename, idx) => {
    const stepScale = Math.pow(1.18, idx);
    const totalScale = baseScale * stepScale;
    const lvl = Math.min(100, Math.max(1, Math.round(sIdx * 4 + idx * 0.7 + 1)));
    return {
      id: `s${seed.id}_e${idx + 1}`,
      sectorId: seed.id,
      orderIndex: idx,
      isBoss: false,
      name: ename,
      title: `Sector ${String(seed.id).padStart(2, '0')} • Hostile #${idx + 1}`,
      level: lvl,
      maxHp: Math.round(70 * totalScale),
      maxShield: Math.round(24 * totalScale),
      attackPower: Math.round(10 * mobAtkScale * Math.pow(1.14, idx)),
      attackInterval: Number(Math.max(1.30, 2.65 - idx * 0.14).toFixed(2)),
      defense: Math.round(6 * defScale * stepScale),
      xpReward: Math.round(24 * Math.pow(1.40, sIdx) * Math.pow(1.18, idx)),
      creditsReward: Math.max(1, Math.round(1.35 * Math.pow(1.425, sIdx) * Math.pow(1.11, idx) * sectorCreditScale(sIdx))),
      asset: REGULAR_ASSETS[idx],
      weakness: stylePool[(seed.id + idx) % stylePool.length],
      drops: [
        { itemId: 'salvage_scrap', chance: 0.24, minQty: 1, maxQty: 1 },
        { itemId: seed.rareDropId, chance: 0.035 + idx * 0.01, minQty: 1, maxQty: 1 },
        {
          itemId:
            seed.id >= 22
              ? 'omega_repair_swarm'
              : seed.id >= 18
              ? 'sovereign_nanites'
              : seed.id >= 14
              ? 'aether_regen_pack'
              : seed.id >= 10
              ? 'cryo_med_pack'
              : seed.id >= 5
              ? 'nano_repair_kit'
              : 'patch_gel',
          chance: 0.11,
          minQty: 1,
          maxQty: 1,
        },
      ],
    };
  });

  // Multi-Phase Sector Boss (Enemy #7) — S25 Omega Emperor carries Final Boss Prestige Scaling
  const omegaHpMult = seed.id === 25 ? 1.45 : 1.0;
  const omegaAtkMult = seed.id === 25 ? 1.28 : 1.0;
  const hpTune = seed.id === 1 ? BOSS_S1_HP_TUNE : BOSS_HP_TUNE;
  const atkTune = seed.id === 1 ? BOSS_S1_ATK_TUNE : BOSS_ATK_TUNE;
  const bossScale = Math.pow(1.515, earlyExp) * Math.pow(1.375, lateExp) * midRampHp * 4.6 * omegaHpMult;
  const bossAtkScale = Math.pow(1.465, earlyExp) * Math.pow(1.355, lateExp) * midRampAtk * omegaAtkMult;
  const bossLvl = Math.min(100, seed.id * 4);
  enemies.push({
    id: `s${seed.id}_boss`,
    sectorId: seed.id,
    orderIndex: 6,
    isBoss: true,
    name: seed.bossName,
    title: seed.bossTitle,
    level: bossLvl,
    maxHp: Math.round(200 * bossScale * hpTune),
    maxShield: Math.round(92 * bossScale * hpTune),
    attackPower: Math.round(18 * bossAtkScale * atkTune),
    attackInterval: Number(Math.max(1.18, 2.20 - seed.id * 0.04).toFixed(2)),
    defense: Math.round(12 * defScale * 3.0),
    xpReward: Math.round(160 * Math.pow(1.42, sIdx)),
    creditsReward: Math.round(28 * Math.pow(1.455, sIdx) * sectorCreditScale(sIdx)),
    asset: seed.bossAsset,
    phases: seed.bossPhases,
    weakness: stylePool[seed.id % stylePool.length],
    drops: [
      { itemId: seed.rareDropId, chance: 1.0, minQty: 1, maxQty: 3 },
      { itemId: seed.id >= 20 ? 'omega_blueprint' : 'boss_blueprint', chance: 0.45, minQty: 1, maxQty: 1 },
      { itemId: seed.id >= 12 ? 'precursor_cipher' : 'nav_data_core', chance: 0.70, minQty: 1, maxQty: 3 },
      { itemId: seed.id >= 18 ? 'omega_repair_swarm' : 'sovereign_nanites', chance: 0.35, minQty: 1, maxQty: 2 },
    ],
  });

  return {
    id: seed.id,
    name: seed.name,
    subtitle: seed.subtitle,
    dangerLevel: seed.dangerLevel,
    nebulaColors: seed.nebulaColors,
    unlockHullBlueprint: seed.unlockHullBlueprint,
    enemies,
  };
});

export function getRivalEnemyId(rivalId: string, tier: number): string {
  return `ace_${rivalId}_t${tier}`;
}

const RIVAL_ASSETS: Record<string, string> = {
  rival_kestrel: 'assets/baked/enemies/rival_red_talon.webp',
  rival_ironclad: 'assets/baked/enemies/rival_anvil_gate.webp',
  rival_virex: 'assets/baked/enemies/rival_obsidian_fang.webp',
};

const RIVAL_WEAKNESS: Record<string, CombatStyle> = {
  rival_kestrel: 'drone',
  rival_ironclad: 'energy',
  rival_virex: 'ordnance',
};

/** Real Live Ace Rival Duelists (fought directly inside the Combat Arena with phases & tactics!). */
export const RIVAL_ENEMIES: EnemyDef[] = ACE_RIVAL_COMMANDERS.flatMap((rival) =>
  rival.tiers.map((t) => {
    const sec = Math.max(1, Math.min(25, t.sectorReq));
    const scale = Math.pow(1.40, sec - 1);
    const atkMult = sec >= 15 ? 1.18 : 1.0;
    return {
      id: getRivalEnemyId(rival.id, t.tier),
      sectorId: sec,
      orderIndex: 99,
      isBoss: true,
      isRival: true,
      rivalId: rival.id,
      rivalTier: t.tier,
      rivalSpeaker: rival.speaker,
      rivalShipName: rival.shipName,
      rivalAdaptation: t.adaptation,
      rivalTaunt: t.taunt,
      rivalDebrief: t.defeatDebrief,
      name: `${rival.name} (Tier ${t.tier})`,
      title: `Ace Rival Duel • ${rival.shipName} • ${t.adaptation}`,
      level: Math.min(100, sec * 4 + t.tier * 2),
      maxHp: Math.round(165 * scale),
      maxShield: Math.round(95 * scale),
      attackPower: Math.round(15.5 * Math.pow(1.36, sec - 1) * atkMult),
      attackInterval: Number(Math.max(1.15, 2.0 - sec * 0.032).toFixed(2)),
      defense: Math.round(10 * Math.pow(1.26, sec - 1) * 2.4),
      xpReward: Math.round(190 * Math.pow(1.40, sec - 1)),
      creditsReward: t.rewardCredits,
      asset: RIVAL_ASSETS[rival.id] ?? 'assets/baked/enemies/boss_crimson_corsair.webp',
      phases: [
        `Phase I: ${t.adaptation}`,
        `Phase II: Ace Counter-Volley`,
        `Phase III: Full Overclock Duel`,
      ],
      weakness: RIVAL_WEAKNESS[rival.id] ?? 'kinetic',
      drops: t.rewardItems.map((ri) => ({
        itemId: ri.itemId,
        minQty: ri.qty,
        maxQty: ri.qty,
        chance: 1.0,
      })),
    };
  })
);

export const ALL_ENEMIES: EnemyDef[] = SECTORS.flatMap((s) => s.enemies);
export const ENEMY_MAP: Record<string, EnemyDef> = Object.fromEntries(
  [...ALL_ENEMIES, ...RIVAL_ENEMIES].map((e) => [e.id, e])
);

/** Phase III bosses re-tune their armor: the weakness rotates to the next unlocked combat style for that sector. */
export function getEffectiveWeakness(enemy: EnemyDef, phaseIndex: number): CombatStyle {
  if (!enemy.isBoss || phaseIndex < 2) return enemy.weakness;
  const pool: CombatStyle[] =
    enemy.sectorId === 1 ? ['kinetic', 'energy'] : enemy.sectorId === 2 ? ['kinetic', 'energy', 'ordnance'] : STYLES;
  const idx = pool.indexOf(enemy.weakness);
  return pool[((idx < 0 ? 0 : idx) + 1) % pool.length];
}

export const BOSS_CHARGE_INTERVAL_SEC = 8.5;
export const BOSS_CHARGE_BASE_WINDUP_SEC = 2.6;
export const BOSS_CHARGE_DAMAGE_MULT = 2.95;
export const BOSS_PARRY_STUN_MS = 2200;

/** Repeat boss farming: rewards after the first kill are scaled down and the boss needs time to re-arm. */
export const BOSS_REARM_SEC = 30;
export const BOSS_REPEAT_REWARD_MULT = 0.3;
export const BOSS_REPEAT_PART_CHANCE = 0.04;
