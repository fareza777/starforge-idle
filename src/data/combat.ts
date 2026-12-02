import { CombatStyle, EnemyDef, SectorDef } from '../types/game';

const STYLES: CombatStyle[] = ['kinetic', 'energy', 'ordnance', 'drone'];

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
    dangerLevel: 'Low Threat (Lv 1–12)',
    nebulaColors: ['#091324', '#162842', '#1d3c5c'],
    unlockHullBlueprint: 2,
    enemyNames: ['Scrap Raider Drone', 'Rust-Claw Scavenger', 'Belt Pirate Skiff', 'Salvage Cutter Mk-I', 'Rogue Mining Rig', 'Ironjaw Enforcer'],
    bossName: 'IRON SCRAP COLOSSUS',
    bossTitle: 'Sector 01 Boss • Automated Hauler-Fortress',
    bossAsset: 'assets/baked/enemies/boss_scrap_colossus.png',
    bossPhases: ['Phase I: Salvage Claws', 'Phase II: Slag Cannon Overheat', 'Phase III: Core Meltdown Surge'],
    rareDropId: 'ferrite_plate',
  },
  {
    id: 2,
    name: 'Sector 02: Ferrite Asteroid Drift',
    subtitle: 'Dense mineral corridors claimed by Crimson Corsair ambush wings.',
    dangerLevel: 'Guarded (Lv 14–24)',
    nebulaColors: ['#141022', '#26183a', '#3d224f'],
    unlockHullBlueprint: 3,
    enemyNames: ['Corsair Scout Wing', 'Crimson Interceptor', 'Ore-Thief Corvette', 'Flak Escort Barge', 'Red-Sable Gunship', 'Corsair Captain Frigate'],
    bossName: 'CRIMSON CORSAIR DREADNOUGHT',
    bossTitle: 'Sector 02 Boss • Pirate Flagship',
    bossAsset: 'assets/baked/enemies/boss_crimson_corsair.png',
    bossPhases: ['Phase I: Broadside Volley', 'Phase II: Torpedo Lock-On', 'Phase III: Desperate Overdrive'],
    rareDropId: 'titanium_alloy',
  },
  {
    id: 3,
    name: 'Sector 03: Cryo-Comet Expanse',
    subtitle: 'Freezing glacial rings patrolled by rogue thermal sentinels.',
    dangerLevel: 'Elevated (Lv 26–36)',
    nebulaColors: ['#071828', '#0e2d45', '#134966'],
    unlockHullBlueprint: 4,
    enemyNames: ['Frost Probe Drone', 'Glacial Recon Ship', 'Cryo-Beam Corvette', 'Ice-Breaker Gunship', 'Zero-K Sentinel Ring', 'Permafrost Destroyer'],
    bossName: 'CRYO-MECHANICAL LEVIATHAN',
    bossTitle: 'Sector 03 Boss • Glacial Siege Construct',
    bossAsset: 'assets/baked/enemies/boss_cryo_leviathan.png',
    bossPhases: ['Phase I: Cryo-Shell Barrier', 'Phase II: Shatter Beam Sweep', 'Phase III: Absolute-Zero Nova'],
    rareDropId: 'cryo_crystal',
  },
  {
    id: 4,
    name: 'Sector 04: Cobalt Gas Reach',
    subtitle: 'High-pressure gas giant orbits swarming with syndicate interceptors.',
    dangerLevel: 'Hazardous (Lv 38–48)',
    nebulaColors: ['#09172e', '#102d5c', '#184487'],
    unlockHullBlueprint: 5,
    enemyNames: ['Storm Skimmer Drone', 'Syndicate Viper', 'Ion-Cloud Corvette', 'Heavy Gas-Siphon Rig', 'Cobalt Shield Sentinel', 'Tempest Battle-Gunship'],
    bossName: 'QUANTUM RING WARDEN',
    bossTitle: 'Sector 04 Boss • Orbital Defense Matrix',
    bossAsset: 'assets/baked/enemies/boss_quantum_warden.png',
    bossPhases: ['Phase I: Harmonic Shield Loop', 'Phase II: Ion Storm Surge', 'Phase III: Hyper-Lock Execution'],
    rareDropId: 'plasma_isotope',
  },
  {
    id: 5,
    name: 'Sector 05: Helios Corona Basin',
    subtitle: 'Blazing stellar wind zone guarded by photonic defense arrays.',
    dangerLevel: 'High Threat (Lv 50–60)',
    nebulaColors: ['#211108', '#42200d', '#6e3410'],
    unlockHullBlueprint: 6,
    enemyNames: ['Solar Flare Drone', 'Corona Striker', 'Photonic Lance Ship', 'Sun-Shield Gunship', 'Helios Ring Sentinel', 'Plasma War-Destroyer'],
    bossName: 'SOLAR NOVA CITADEL',
    bossTitle: 'Sector 05 Boss • Stellar Weapon Platform',
    bossAsset: 'assets/baked/enemies/boss_nova_citadel.png',
    bossPhases: ['Phase I: Photonic Array', 'Phase II: Coronal Ejection', 'Phase III: Supernova Core'],
    rareDropId: 'solar_cell_charge',
  },
  {
    id: 6,
    name: 'Sector 06: Silent Derelict Graveyard',
    subtitle: 'Cemetery of ancient cruisers controlled by corrupted AI carriers.',
    dangerLevel: 'Severe (Lv 62–72)',
    nebulaColors: ['#12141c', '#212636', '#2e384f'],
    unlockHullBlueprint: 7,
    enemyNames: ['Ghost Repair Drone', 'Hulk-Raider Interceptor', 'Derelict Assault Ship', 'Graveyard Heavy Gunship', 'Crypt-Vault Sentinel', 'Reclaimed War-Destroyer'],
    bossName: 'RECLAIMED IRON COLOSSUS MK-II',
    bossTitle: 'Sector 06 Boss • Corrupted Fleet Carrier',
    bossAsset: 'assets/baked/enemies/boss_scrap_colossus.png',
    bossPhases: ['Phase I: Drone Swarm Launch', 'Phase II: Railgun Barrage', 'Phase III: Failsafe Overload'],
    rareDropId: 'iridium_bulkhead',
  },
  {
    id: 7,
    name: 'Sector 07: Aetherium Crystal Rift',
    subtitle: 'Fractured space saturated with resonant energy crystals and wardens.',
    dangerLevel: 'Extreme (Lv 74–84)',
    nebulaColors: ['#0a1d26', '#113a4a', '#175a70'],
    unlockHullBlueprint: 8,
    enemyNames: ['Prism Shard Drone', 'Resonant Interceptor', 'Crystal-Hull Corvette', 'Aether Beam Gunship', 'Lattice Ring Sentinel', 'Prism War-Destroyer'],
    bossName: 'AETHERIUM QUANTUM WARDEN',
    bossTitle: 'Sector 07 Boss • Crystalline Dreadnought',
    bossAsset: 'assets/baked/enemies/boss_quantum_warden.png',
    bossPhases: ['Phase I: Refraction Armor', 'Phase II: Resonance Cascade', 'Phase III: Prism Shatter'],
    rareDropId: 'aetherium_crystal',
  },
  {
    id: 8,
    name: 'Sector 08: Crimson Nebula Front',
    subtitle: 'War-torn nebula held by elite crimson mercenary armadas.',
    dangerLevel: 'Lethal (Lv 86–96)',
    nebulaColors: ['#240914', '#471024', '#6b1834'],
    unlockHullBlueprint: 9,
    enemyNames: ['Bloodwing Drone', 'Apex Crimson Striker', 'Nebula Stalker Corvette', 'Siege-Breaker Gunship', 'Warlord Aegis Sentinel', 'Crimson Apex Destroyer'],
    bossName: 'APEX CRIMSON WARLORD',
    bossTitle: 'Sector 08 Boss • Armada Flagship',
    bossAsset: 'assets/baked/enemies/boss_crimson_corsair.png',
    bossPhases: ['Phase I: Armada Lock', 'Phase II: Siege Salvo', 'Phase III: Crimson Fury'],
    rareDropId: 'micro_processor',
  },
  {
    id: 9,
    name: 'Sector 09: Deep-Void Singularity Rim',
    subtitle: 'Gravity-warped frontier orbiting a dormant supermassive black hole.',
    dangerLevel: 'Critical (Lv 98–106)',
    nebulaColors: ['#130b24', '#26144a', '#3b1d70'],
    unlockHullBlueprint: 10,
    enemyNames: ['Graviton Scout Drone', 'Void-Slip Interceptor', 'Horizon Stalker', 'Singularity Gunship', 'Event-Horizon Sentinel', 'Obsidian Dread-Destroyer'],
    bossName: 'CRYO-VOID LEVIATHAN',
    bossTitle: 'Sector 09 Boss • Gravity Well Construct',
    bossAsset: 'assets/baked/enemies/boss_cryo_leviathan.png',
    bossPhases: ['Phase I: Gravity Anchor', 'Phase II: Tidal Shear', 'Phase III: Collapse Horizon'],
    rareDropId: 'dark_matter_shard',
  },
  {
    id: 10,
    name: 'Sector 10: Precursor Megastructure Ring',
    subtitle: 'Colossal automated shipyard ring built millennia ago by unknown engineers.',
    dangerLevel: 'Apex (Lv 108–114)',
    nebulaColors: ['#1c1609', '#382b0f', '#594416'],
    enemyNames: ['Custodian Micro-Drone', 'Ring-Defense Striker', 'Archive Patrol Corvette', 'Megastructure Gunship', 'Precursor Core Sentinel', 'Forge-Guard Destroyer'],
    bossName: 'PRECURSOR NOVA CITADEL',
    bossTitle: 'Sector 10 Boss • Automated Ring Sovereign',
    bossAsset: 'assets/baked/enemies/boss_nova_citadel.png',
    bossPhases: ['Phase I: Turret Ring Online', 'Phase II: Forge Beam Sweep', 'Phase III: Protocol Omega'],
    rareDropId: 'xeno_relic',
  },
  {
    id: 11,
    name: 'Sector 11: Neutron Forge Core',
    subtitle: 'Ultra-dense stellar foundry where Starforge Hyper-Ore is born.',
    dangerLevel: 'Mythic (Lv 115–119)',
    nebulaColors: ['#091926', '#16344f', '#24527a'],
    enemyNames: ['Neutron Spark Drone', 'Hyper-Dense Interceptor', 'Magnetar Corvette', 'Pulsar Siege Gunship', 'Neutron Ring Sentinel', 'Starforge Guard Destroyer'],
    bossName: 'NEUTRON APEX WARDEN',
    bossTitle: 'Sector 11 Boss • Magnetar Titan',
    bossAsset: 'assets/baked/enemies/boss_quantum_warden.png',
    bossPhases: ['Phase I: Magnetar Pulse', 'Phase II: Hyper-Rail Volley', 'Phase III: Neutron Collapse'],
    rareDropId: 'starforge_core_ore',
  },
  {
    id: 12,
    name: 'Sector 12: The Horizon Protocol',
    subtitle: 'Final galactic sanctum guarding the Sovereign Starforge Throne.',
    dangerLevel: 'Sovereign Endgame (Lv 120)',
    nebulaColors: ['#0b0d1f', '#1a1a40', '#2b2466'],
    enemyNames: ['Horizon Vanguard Drone', 'Sovereign Blade Striker', 'Eternity Corvette', 'Apex Capital Gunship', 'Horizon Aegis Sentinel', 'Omega Dread-Destroyer'],
    bossName: 'HORIZON SOVEREIGN APEX CORE',
    bossTitle: 'Sector 12 Final Boss • Galactic Singularity Fortress',
    bossAsset: 'assets/baked/enemies/boss_horizon_sovereign.png',
    bossPhases: ['Phase I: Triple Ring Bastion', 'Phase II: Horizon Annihilation Array', 'Phase III: Singularity Ascension'],
    rareDropId: 'starforge_ingot',
  },
];

const REGULAR_ASSETS = [
  'assets/baked/enemies/enemy_drone.png',
  'assets/baked/enemies/enemy_interceptor.png',
  'assets/baked/enemies/enemy_corvette.png',
  'assets/baked/enemies/enemy_gunship.png',
  'assets/baked/enemies/enemy_sentinel.png',
  'assets/baked/enemies/enemy_destroyer.png',
];

export const SECTORS: SectorDef[] = SECTOR_SEEDS.map((seed) => {
  // Challenging, tactical progression from Sector 01 -> Sector 12:
  // Each consecutive enemy & Sector Boss forces real preparation (refining, module upgrades, Auto-Repair, Directives)!
  const baseScale = Math.pow(2.25, seed.id - 1);
  const enemies: EnemyDef[] = seed.enemyNames.map((ename, idx) => {
    const stepScale = Math.pow(1.48, idx);
    const totalScale = baseScale * stepScale;
    const lvl = Math.min(120, (seed.id - 1) * 10 + idx * 2 + 1);
    return {
      id: `s${seed.id}_e${idx + 1}`,
      sectorId: seed.id,
      orderIndex: idx,
      isBoss: false,
      name: ename,
      title: `Sector ${String(seed.id).padStart(2, '0')} • Hostile #${idx + 1}`,
      level: lvl,
      maxHp: Math.round(72 * totalScale),
      maxShield: Math.round(24 * totalScale),
      attackPower: Math.round(10 * Math.pow(1.68, seed.id - 1) * Math.pow(1.28, idx)),
      attackInterval: Number(Math.max(1.45, 2.65 - idx * 0.14).toFixed(2)),
      defense: Math.round(6 * totalScale),
      xpReward: Math.round(24 * Math.pow(1.95, seed.id - 1) * Math.pow(1.32, idx)),
      creditsReward: Math.round(12 * Math.pow(1.88, seed.id - 1) * Math.pow(1.26, idx)),
      asset: REGULAR_ASSETS[idx],
      weakness: STYLES[(seed.id + idx) % STYLES.length],
      drops: [
        { itemId: 'salvage_scrap', minQty: 1, maxQty: 1 + Math.floor(seed.id / 2), chance: 0.65 },
        { itemId: seed.rareDropId, minQty: 1, maxQty: 2, chance: 0.20 + idx * 0.03 },
        { itemId: 'patch_gel', minQty: 1, maxQty: 1, chance: 0.22 },
        { itemId: 'nav_data_core', minQty: 1, maxQty: 1, chance: 0.12 },
      ],
    };
  });

  // Sector Boss (Index 6) — true milestone gatekeeper requiring preparation & strategy!
  const bossScale = baseScale * 8.5;
  const boss: EnemyDef = {
    id: `s${seed.id}_boss`,
    sectorId: seed.id,
    orderIndex: 6,
    isBoss: true,
    name: seed.bossName,
    title: seed.bossTitle,
    level: Math.min(120, seed.id * 10),
    maxHp: Math.round(135 * bossScale),
    maxShield: Math.round(60 * bossScale),
    attackPower: Math.round(38 * Math.pow(1.75, seed.id - 1)),
    attackInterval: 2.15,
    defense: Math.round(18 * bossScale),
    xpReward: Math.round(180 * Math.pow(2.05, seed.id - 1)),
    creditsReward: Math.round(160 * Math.pow(2.0, seed.id - 1)),
    asset: seed.bossAsset,
    phases: seed.bossPhases,
    weakness: STYLES[seed.id % STYLES.length],
    drops: [
      { itemId: 'boss_blueprint', minQty: 1, maxQty: 1, chance: 1.0 },
      { itemId: seed.rareDropId, minQty: 2, maxQty: 4, chance: 1.0 },
      { itemId: 'xeno_relic', minQty: 1, maxQty: 1, chance: 0.50 },
      { itemId: 'nano_repair_kit', minQty: 1, maxQty: 3, chance: 0.75 },
    ],
  };

  return {
    id: seed.id,
    name: seed.name,
    subtitle: seed.subtitle,
    dangerLevel: seed.dangerLevel,
    nebulaColors: seed.nebulaColors,
    unlockHullBlueprint: seed.unlockHullBlueprint,
    enemies: [...enemies, boss],
  };
});

export const ALL_ENEMIES: EnemyDef[] = SECTORS.flatMap((s) => s.enemies);
export const ENEMY_MAP: Record<string, EnemyDef> = Object.fromEntries(ALL_ENEMIES.map((e) => [e.id, e]));
