import {
  HexFeatureKind,
  PlanetStrongholdState,
  ResourceCost,
  StrongholdBiomeId,
  StrongholdBuildingKind,
  StrongholdHexTile,
  StrongholdSystemState,
} from '../types/game';
import { ITEMS } from './skills';

// ==================== 1. LANDABLE PLANETARY WORLDS (5 DISTINCT BIOMES) ====================

export interface StrongholdPlanetDef {
  id: string;
  name: string;
  subtitle: string;
  sectorId: number;
  biome: StrongholdBiomeId;
  accent: string;
  unlockReq: {
    minSectorBossCleared: number;
    altSkillId?: string;
    altSkillLevel?: number;
    label: string;
  };
  landingCost: { credits: number; materials: ResourceCost[] };
  rawOreId: string;
  bonusMineralId: string;
  refinedAlloyId: string;
  raiderName: string;
  baseSiegePower: number;
  baseExportCreditsPerUnit: number;
  surfaceLoreId: string;
  surfaceLoreTitle: string;
  surfaceLoreText: string;
  hexTileAsset: string;
  skyBackdropAsset: string;
}

export const STRONGHOLD_PLANETS: StrongholdPlanetDef[] = [
  {
    id: 'world_belt_outpost',
    name: 'Ferrite-IV Frontier Shelf',
    subtitle: 'Basalt asteroid moon rich in surface iron-copper strata — ideal first Orbital Drop site.',
    sectorId: 1,
    biome: 'frontier',
    accent: '#f59e0b',
    unlockReq: {
      minSectorBossCleared: 1,
      altSkillId: 'asteroid_mining',
      altSkillLevel: 10,
      label: 'Clear Sector 01 Boss (or Asteroid Mining Lv 10)',
    },
    landingCost: {
      credits: 1600,
      materials: [
        { itemId: 'ferrite_plate', qty: 18 },
        { itemId: 'salvage_scrap', qty: 12 },
      ],
    },
    rawOreId: 'ferrite_ore',
    bonusMineralId: 'copper_ferrite_ore',
    refinedAlloyId: 'ferrite_plate',
    raiderName: 'Scrap Crawler Raiders',
    baseSiegePower: 110,
    baseExportCreditsPerUnit: 5,
    surfaceLoreId: 'lore_belt_vault',
    surfaceLoreTitle: 'Vault Log #01: First Prospector Beacon',
    surfaceLoreText:
      'Buried beneath two meters of basalt slag sits an automated Horizon Survey capsule. Its telemetry confirms the Outer Belt was seeded as a staging foundry centuries before the Collapse.',
    hexTileAsset: 'assets/baked/stronghold/hex_frontier.webp',
    skyBackdropAsset: 'assets/backgrounds/bg_asteroid_belt.webp',
  },
  {
    id: 'world_cryo_shelf',
    name: 'Glacia-IX Cryo Basin',
    subtitle: 'Sub-zero sapphire glacier shelf laced with pressurized Cryo-Ice fissures and Cobalt veins.',
    sectorId: 3,
    biome: 'cryo',
    accent: '#38bdf8',
    unlockReq: {
      minSectorBossCleared: 3,
      label: 'Clear Sector 03 Boss',
    },
    landingCost: {
      credits: 12000,
      materials: [
        { itemId: 'cobalt_steel_bar', qty: 24 },
        { itemId: 'cryo_crystal', qty: 16 },
      ],
    },
    rawOreId: 'cobalt_ore',
    bonusMineralId: 'cryo_crystal',
    refinedAlloyId: 'cobalt_steel_bar',
    raiderName: 'Glacial Siege Walkers',
    baseSiegePower: 310,
    baseExportCreditsPerUnit: 11,
    surfaceLoreId: 'lore_cryo_vault',
    surfaceLoreTitle: 'Vault Log #02: Frozen Relay Array',
    surfaceLoreText:
      'Cryo-sealed storage banks preserve navigational star charts pointing deeper into the Helios Corona. The coolant conduits here still hum with residual harmonic charge.',
    hexTileAsset: 'assets/baked/stronghold/hex_cryo.webp',
    skyBackdropAsset: 'assets/backgrounds/bg_cryo_nebula.webp',
  },
  {
    id: 'world_helios_mesa',
    name: 'Helios Obsidian Mesa',
    subtitle: 'Sun-scorched volcanic plateau brimming with geothermal vents and Titanium-Carbon seams.',
    sectorId: 5,
    biome: 'solar',
    accent: '#fb923c',
    unlockReq: {
      minSectorBossCleared: 5,
      label: 'Clear Sector 05 Boss',
    },
    landingCost: {
      credits: 48000,
      materials: [
        { itemId: 'titanium_alloy', qty: 28 },
        { itemId: 'solar_cell_charge', qty: 20 },
      ],
    },
    rawOreId: 'titanium_ore',
    bonusMineralId: 'solar_cell_charge',
    refinedAlloyId: 'titanium_alloy',
    raiderName: 'Corona Assault Crawlers',
    baseSiegePower: 860,
    baseExportCreditsPerUnit: 22,
    surfaceLoreId: 'lore_helios_vault',
    surfaceLoreTitle: 'Vault Log #03: Solar Crucible Blueprint',
    surfaceLoreText:
      'Ancient thermal taps drilled straight into the mantle powered an entire orbital shipyard overhead. Their radiator geometry matches modern Aegis Destroyer hull plating.',
    hexTileAsset: 'assets/baked/stronghold/hex_solar.webp',
    skyBackdropAsset: 'assets/backgrounds/bg_orbital_foundry.webp',
  },
  {
    id: 'world_emerald_canopy',
    name: 'Verdant Bio-Plateau',
    subtitle: 'Bioluminescent orbital terrace combining dense Tungsten bedrock with living bio-algae pools.',
    sectorId: 8,
    biome: 'emerald',
    accent: '#34d399',
    unlockReq: {
      minSectorBossCleared: 8,
      label: 'Clear Sector 08 Boss',
    },
    landingCost: {
      credits: 165000,
      materials: [
        { itemId: 'tungsten_plate', qty: 32 },
        { itemId: 'bio_algae', qty: 40 },
      ],
    },
    rawOreId: 'tungsten_ore',
    bonusMineralId: 'bio_algae',
    refinedAlloyId: 'tungsten_plate',
    raiderName: 'Warlord Siege Division',
    baseSiegePower: 2250,
    baseExportCreditsPerUnit: 42,
    surfaceLoreId: 'lore_emerald_vault',
    surfaceLoreTitle: 'Vault Log #04: Biosphere Seed Archive',
    surfaceLoreText:
      'Self-sustaining atmospheric domes were constructed here to support long-range deep-rim expeditions. Genetic hydroponic matrices still yield clean ration cultures without human tending.',
    hexTileAsset: 'assets/baked/stronghold/hex_emerald.webp',
    skyBackdropAsset: 'assets/backgrounds/bg_deep_science.webp',
  },
  {
    id: 'world_precursor_citadel',
    name: 'Aether Obsidian Reach',
    subtitle: 'Carved precursor monolith world pulsing with Aetherium veins and Iridium strata.',
    sectorId: 14,
    biome: 'void',
    accent: '#c084fc',
    unlockReq: {
      minSectorBossCleared: 14,
      label: 'Clear Sector 14 Boss',
    },
    landingCost: {
      credits: 950000,
      materials: [
        { itemId: 'aether_composite', qty: 24 },
        { itemId: 'iridium_bulkhead', qty: 28 },
      ],
    },
    rawOreId: 'iridium_ore',
    bonusMineralId: 'aetherium_crystal',
    refinedAlloyId: 'aether_composite',
    raiderName: 'Directorate Heavy Walkers',
    baseSiegePower: 6800,
    baseExportCreditsPerUnit: 135,
    surfaceLoreId: 'lore_void_vault',
    surfaceLoreTitle: 'Vault Log #05: Horizon Protocol Master Key',
    surfaceLoreText:
      'Geometric resonance pillars align precisely with the Galactic Core. Decoded telemetry reveals the Omega Horizon Gate was never a weapon—it was a planetary tether network linking all five frontier strongholds.',
    hexTileAsset: 'assets/baked/stronghold/hex_void.webp',
    skyBackdropAsset: 'assets/backgrounds/bg_sovereign_core.webp',
  },
];

export const STRONGHOLD_PLANET_MAP: Record<string, StrongholdPlanetDef> = Object.fromEntries(
  STRONGHOLD_PLANETS.map((p) => [p.id, p])
);

// ==================== 2. STRONGHOLD BUILDINGS & ADJACENCY SYNERGIES (8) ====================

export interface StrongholdBuildingDef {
  kind: StrongholdBuildingKind;
  name: string;
  shortName: string;
  role: 'hq' | 'production' | 'power' | 'defense' | 'logistics' | 'recon';
  accent: string;
  asset: string;
  buildable: boolean; // command_hub is pre-landed at (0,0) and upgraded in place
  maxLevel: number;
  powerDelta: number; // + produces power, - consumes power (per level)
  baseCredits: number;
  baseMaterials: ResourceCost[];
  description: string;
  adjacencyHint: string;
  preferredFeature?: HexFeatureKind;
}

export const STRONGHOLD_BUILDINGS: StrongholdBuildingDef[] = [
  {
    kind: 'command_hub',
    name: 'Orbital Command Lander',
    shortName: 'Command HQ',
    role: 'hq',
    accent: '#38bdf8',
    asset: 'assets/baked/stronghold/bldg_command_hub.webp',
    buildable: false,
    maxLevel: 5,
    powerDelta: 15,
    baseCredits: 1800,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 16 }, { itemId: 'salvage_scrap', qty: 12 }],
    description: 'Central stronghold lander supplying base power (+15/lvl), +10% colony speed/lvl, and orbital comms.',
    adjacencyHint: 'Boosts adjacent Orbital Elevators & Rover Depots by +30%.',
  },
  {
    kind: 'extractor',
    name: 'Deep-Core Extractor',
    shortName: 'Extractor',
    role: 'production',
    accent: '#f59e0b',
    asset: 'assets/baked/stronghold/bldg_extractor.webp',
    buildable: true,
    maxLevel: 5,
    powerDelta: -4,
    baseCredits: 650,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 10 }, { itemId: 'salvage_scrap', qty: 6 }],
    description: 'Drills planetary raw ore directly into your orbital export silo.',
    adjacencyHint: '+75% yield on Rich Mineral Outcrops; +30% per adjacent Reactor or Refinery.',
    preferredFeature: 'ore_vein',
  },
  {
    kind: 'reactor',
    name: 'Fusion Torus Reactor',
    shortName: 'Reactor',
    role: 'power',
    accent: '#f6c445',
    asset: 'assets/baked/stronghold/bldg_reactor.webp',
    buildable: true,
    maxLevel: 5,
    powerDelta: 14,
    baseCredits: 820,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 10 }, { itemId: 'helium3_gas', qty: 8 }],
    description: 'Generates +14 Power/lvl and energizes neighboring stronghold modules.',
    adjacencyHint: '+80% power on Geothermal Vents; supercharges ALL adjacent buildings +25–35%!',
    preferredFeature: 'thermal_vent',
  },
  {
    kind: 'refinery',
    name: 'Planetary Smelter',
    shortName: 'Refinery',
    role: 'production',
    accent: '#fb923c',
    asset: 'assets/baked/stronghold/bldg_refinery.webp',
    buildable: true,
    maxLevel: 5,
    powerDelta: -5,
    baseCredits: 960,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 14 }, { itemId: 'copper_ferrite_ore', qty: 10 }],
    description: 'Automatically smelts raw surface ore into high-value planetary alloys.',
    adjacencyHint: '+30% throughput per adjacent Extractor or Reactor; boosts adjacent Elevators +40%.',
  },
  {
    kind: 'shield_pylon',
    name: 'Aegis Shield Pylon',
    shortName: 'Shield Pylon',
    role: 'defense',
    accent: '#22d3ee',
    asset: 'assets/baked/stronghold/bldg_shield_pylon.webp',
    buildable: true,
    maxLevel: 5,
    powerDelta: -4,
    baseCredits: 780,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 10 }, { itemId: 'cryo_crystal', qty: 6 }],
    description: 'Projects a hexagonal planetary defense barrier (+95 Max Shield/lvl) against Siege Raiders.',
    adjacencyHint: '+35% Shield capacity per adjacent Reactor; boosts adjacent Turrets +25%.',
  },
  {
    kind: 'railgun_turret',
    name: 'Twin-Railgun Turret',
    shortName: 'Rail Turret',
    role: 'defense',
    accent: '#f45b69',
    asset: 'assets/baked/stronghold/bldg_railgun_turret.webp',
    buildable: true,
    maxLevel: 5,
    powerDelta: -5,
    baseCredits: 840,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 12 }, { itemId: 'railgun_slug_pack', qty: 4 }],
    description: 'Automated bastion artillery (+42 Siege DPS/lvl) shredding approaching Siege Drop-Crawlers.',
    adjacencyHint: '+35% DPS per adjacent Reactor; +25% DPS per adjacent Shield Pylon.',
  },
  {
    kind: 'orbital_elevator',
    name: 'Orbital Mass-Driver',
    shortName: 'Elevator',
    role: 'logistics',
    accent: '#a78bfa',
    asset: 'assets/baked/stronghold/bldg_orbital_elevator.webp',
    buildable: true,
    maxLevel: 5,
    powerDelta: -8,
    baseCredits: 1450,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 18 }, { itemId: 'nav_data_core', qty: 3 }],
    description: 'Automates Orbital Exports to your Flagship Cargo Hold and earns export contract Credits.',
    adjacencyHint: '+40% export throughput per adjacent Refinery or Command HQ.',
  },
  {
    kind: 'rover_depot',
    name: 'Recon Rover Depot',
    shortName: 'Rover Bay',
    role: 'recon',
    accent: '#34d399',
    asset: 'assets/baked/stronghold/bldg_rover_depot.webp',
    buildable: true,
    maxLevel: 5,
    powerDelta: -3,
    baseCredits: 720,
    baseMaterials: [{ itemId: 'ferrite_plate', qty: 10 }, { itemId: 'salvage_scrap', qty: 8 }],
    description: 'Accelerates Surface Rover scouting (+35%/lvl) & boosts Ancient Vault loot (+25%/lvl).',
    adjacencyHint: '+30% scan speed when adjacent to Command HQ or Reactor.',
  },
];

export const STRONGHOLD_BUILDING_MAP: Record<StrongholdBuildingKind, StrongholdBuildingDef> = Object.fromEntries(
  STRONGHOLD_BUILDINGS.map((b) => [b.kind, b])
) as Record<StrongholdBuildingKind, StrongholdBuildingDef>;

// ==================== 3. AXIAL HEX MATH & DETERMINISTIC 37-HEX PLANET GENERATOR ====================

export const STRONGHOLD_HEX_RADIUS = 3; // 37 hexes total (1 + 6 + 12 + 18)

export const HEX_DIRS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function hexDistance(q1: number, r1: number, q2 = 0, r2 = 0): number {
  const dq = q1 - q2;
  const dr = r1 - r2;
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
}

export function getHexNeighbors(q: number, r: number): Array<{ q: number; r: number; key: string }> {
  return HEX_DIRS.map(([dq, dr]) => ({ q: q + dq, r: r + dr, key: hexKey(q + dq, r + dr) }));
}

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** Generates a deterministic, rich 37-hex planetary surface map with guaranteed inner veins/vents & outer Ancient Vaults. */
export function generatePlanetTiles(planetId: string): Record<string, StrongholdHexTile> {
  const tiles: Record<string, StrongholdHexTile> = {};
  const outerCoords: Array<{ q: number; r: number; key: string }> = [];

  for (let q = -STRONGHOLD_HEX_RADIUS; q <= STRONGHOLD_HEX_RADIUS; q++) {
    for (let r = -STRONGHOLD_HEX_RADIUS; r <= STRONGHOLD_HEX_RADIUS; r++) {
      const dist = hexDistance(q, r, 0, 0);
      if (dist > STRONGHOLD_HEX_RADIUS) continue;
      const key = hexKey(q, r);
      const revealed = dist <= 1;
      let feature: HexFeatureKind = 'plain';

      if (dist === 1) {
        // Guarantee 1 rich ore vein and 1 thermal vent right in Ring 1 for immediate adjacency strategy!
        if (q === 1 && r === 0) feature = 'ore_vein';
        else if (q === -1 && r === 1) feature = 'thermal_vent';
      } else if (dist >= 2) {
        outerCoords.push({ q, r, key });
        const roll = seededHash(`${planetId}|${key}`);
        if (roll < 0.22) feature = 'ore_vein';
        else if (roll < 0.36) feature = 'thermal_vent';
      }

      tiles[key] = {
        key,
        q,
        r,
        revealed,
        feature,
        building: dist === 0 ? { kind: 'command_hub', level: 1 } : undefined,
      };
    }
  }

  // Place exactly 3 Ancient Precursor Vaults on Ring 2-3 (spread cleanly around the perimeter)
  const ring3 = outerCoords
    .filter((c) => hexDistance(c.q, c.r) === 3)
    .sort((a, b) => seededHash(`${planetId}|v|${a.key}`) - seededHash(`${planetId}|v|${b.key}`));
  for (let i = 0; i < Math.min(3, ring3.length); i++) {
    const pick = ring3[(i * 5) % ring3.length];
    if (tiles[pick.key]) {
      tiles[pick.key].feature = 'ancient_vault';
    }
  }

  return tiles;
}

export function createInitialPlanetStronghold(planetId: string): PlanetStrongholdState {
  return {
    planetId,
    landed: false,
    landedAt: 0,
    tiles: generatePlanetTiles(planetId),
    rover: {
      hexKey: '0,0',
      mission: null,
      totalTilesRevealed: 7,
      vaultsExcavated: 0,
    },
    exportBufferRaw: 0,
    exportBufferRefined: 0,
    exportCycleElapsed: 0,
    siegeThreat: 0,
    siegeWavesCleared: 0,
    activeSiege: null,
    overdriveUntil: 0,
    repairUntil: 0,
    totalExportCredits: 0,
    totalItemsExported: 0,
  };
}

export function createInitialStrongholdState(): StrongholdSystemState {
  const colonies: Record<string, PlanetStrongholdState> = {};
  for (const p of STRONGHOLD_PLANETS) {
    colonies[p.id] = createInitialPlanetStronghold(p.id);
  }
  return {
    selectedPlanetId: STRONGHOLD_PLANETS[0].id,
    colonies,
    discoveredSurfaceLore: [],
  };
}

// ==================== 4. BUILDING COSTS, ADJACENCY SYNERGY & COMPUTED COLONY METRICS ====================

export function getStrongholdBuildingCost(
  planet: StrongholdPlanetDef,
  kind: StrongholdBuildingKind,
  nextLevel: number,
  creditMult = 1
): { credits: number; materials: ResourceCost[] } {
  const def = STRONGHOLD_BUILDING_MAP[kind];
  const tierMult = Math.pow(1.42, Math.max(0, planet.sectorId - 1) * 0.55);
  const lvlMult = Math.pow(1.68, Math.max(0, nextLevel - 1));
  const credits = Math.round(def.baseCredits * tierMult * lvlMult * creditMult);
  const materials: ResourceCost[] = def.baseMaterials.map((m, idx) => ({
    // Swap base ferrite_plate on higher-sector planets to that planet's native refined alloy so every sector stays connected!
    itemId: idx === 0 && m.itemId === 'ferrite_plate' ? planet.refinedAlloyId : m.itemId,
    qty: Math.max(2, Math.round(m.qty * Math.pow(1.38, Math.max(0, nextLevel - 1)))),
  }));
  return { credits, materials };
}

export interface AdjacencyLink {
  fromKey: string;
  toKey: string;
  color: string;
  label: string;
}

export interface StrongholdComputedStats {
  powerProduced: number;
  powerConsumed: number;
  powerEfficiency: number; // 0.35..1.0
  rawPerMin: number;
  refinedPerMin: number;
  exportCreditsPerHr: number;
  totalValuePerHr: number;
  maxShield: number;
  defenseDps: number;
  roverScanSec: number;
  vaultLootMult: number;
  buildingCount: number;
  revealedCount: number;
  totalTiles: number;
  hasElevator: boolean;
  adjacencyLinks: AdjacencyLink[];
  tileBonuses: Record<string, { mult: number; labels: string[] }>;
}

/** Deterministic adjacency & production engine for any planetary hex stronghold (strictly calibrated to Economy 2.1!). */
export function computeStrongholdStats(
  colony: PlanetStrongholdState,
  nowMs = Date.now(),
  globalSpeedMult = 1.0
): StrongholdComputedStats {
  const planet = STRONGHOLD_PLANET_MAP[colony.planetId] ?? STRONGHOLD_PLANETS[0];
  const tiles = colony.tiles;
  const tileList = Object.values(tiles);
  const revealedCount = tileList.filter((t) => t.revealed).length;

  let powerProduced = 0;
  let powerConsumed = 0;
  let buildingCount = 0;
  let hqLevel = 1;
  let hasElevator = false;
  const adjacencyLinks: AdjacencyLink[] = [];
  const seenLink = new Set<string>();
  const tileBonuses: Record<string, { mult: number; labels: string[] }> = {};

  const recordLink = (a: string, b: string, color: string, label: string) => {
    const id = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seenLink.has(id)) return;
    seenLink.add(id);
    adjacencyLinks.push({ fromKey: a, toKey: b, color, label });
  };

  // Pass 1: Power grid & HQ level
  for (const t of tileList) {
    if (!t.building) continue;
    buildingCount += 1;
    const def = STRONGHOLD_BUILDING_MAP[t.building.kind];
    if (t.building.kind === 'command_hub') hqLevel = t.building.level;
    if (t.building.kind === 'orbital_elevator') hasElevator = true;

    if (def.powerDelta > 0) {
      let pwr = def.powerDelta * t.building.level;
      if (t.building.kind === 'reactor' && t.feature === 'thermal_vent') {
        pwr *= 1.8;
      }
      powerProduced += pwr;
    } else {
      powerConsumed += Math.abs(def.powerDelta) * t.building.level;
    }
  }

  const powerEfficiency =
    powerConsumed <= 0
      ? 1
      : powerProduced >= powerConsumed
      ? 1
      : Math.max(0.35, powerProduced / Math.max(1, powerConsumed));

  const relicMult = 1 + colony.rover.vaultsExcavated * 0.1;
  const overdriveMult = colony.overdriveUntil > nowMs ? 1.25 : 1.0;
  const hqSpeedMult = 1 + (hqLevel - 1) * 0.1;
  const overallSpeed = Math.min(2.5, Math.max(0.5, globalSpeedMult * 0.4 + 0.6)) * hqSpeedMult * relicMult * overdriveMult;

  // Pass 2: Adjacency synergies, extraction, refining, defense & recon
  let rawPerMin = 0;
  let refinedCapacityPerMin = 0;
  let elevatorMult = 0;
  let maxShield = 80 + hqLevel * 45;
  let defenseDps = 12 + hqLevel * 8;
  let roverSpeedBonus = 0;
  let vaultLootMult = 1.0;

  for (const t of tileList) {
    if (!t.building) continue;
    const b = t.building;
    const nbrs = getHexNeighbors(t.q, t.r)
      .map((n) => tiles[n.key])
      .filter((x): x is StrongholdHexTile => Boolean(x && x.building));

    let mult = 1.0;
    const labels: string[] = [];

    if (b.kind === 'extractor') {
      if (t.feature === 'ore_vein') {
        mult += 0.75;
        labels.push('+75% Rich Vein');
      }
      for (const n of nbrs) {
        if (n.building?.kind === 'reactor') {
          mult += 0.3;
          labels.push('+30% Reactor');
          recordLink(t.key, n.key, '#f6c445', '+30%');
        } else if (n.building?.kind === 'refinery') {
          mult += 0.3;
          labels.push('+30% Refinery');
          recordLink(t.key, n.key, '#fb923c', '+30%');
        }
      }
      // Calibrated Economy 2.1 extraction rate: ~2.6 raw ore/min per Lv1 extractor (before vein/adj)
      rawPerMin += 2.6 * b.level * mult * powerEfficiency * overallSpeed;
    } else if (b.kind === 'reactor') {
      if (t.feature === 'thermal_vent') {
        mult += 0.8;
        labels.push('+80% Geothermal');
      }
    } else if (b.kind === 'refinery') {
      for (const n of nbrs) {
        if (n.building?.kind === 'extractor') {
          mult += 0.3;
          labels.push('+30% Extractor');
          recordLink(t.key, n.key, '#fb923c', '+30%');
        } else if (n.building?.kind === 'reactor') {
          mult += 0.25;
          labels.push('+25% Reactor');
          recordLink(t.key, n.key, '#f6c445', '+25%');
        }
      }
      refinedCapacityPerMin += 1.2 * b.level * mult * powerEfficiency * overallSpeed;
    } else if (b.kind === 'shield_pylon') {
      for (const n of nbrs) {
        if (n.building?.kind === 'reactor') {
          mult += 0.35;
          labels.push('+35% Reactor');
          recordLink(t.key, n.key, '#22d3ee', '+35%');
        }
      }
      maxShield += Math.round(95 * b.level * mult * powerEfficiency);
    } else if (b.kind === 'railgun_turret') {
      for (const n of nbrs) {
        if (n.building?.kind === 'reactor') {
          mult += 0.35;
          labels.push('+35% Reactor');
          recordLink(t.key, n.key, '#f6c445', '+35%');
        } else if (n.building?.kind === 'shield_pylon') {
          mult += 0.25;
          labels.push('+25% Shield Sync');
          recordLink(t.key, n.key, '#22d3ee', '+25%');
        }
      }
      defenseDps += Math.round(42 * b.level * mult * powerEfficiency);
    } else if (b.kind === 'orbital_elevator') {
      for (const n of nbrs) {
        if (n.building?.kind === 'refinery' || n.building?.kind === 'command_hub') {
          mult += 0.4;
          labels.push(n.building.kind === 'refinery' ? '+40% Refinery' : '+40% Command HQ');
          recordLink(t.key, n.key, '#a78bfa', '+40%');
        }
      }
      elevatorMult += b.level * mult;
    } else if (b.kind === 'rover_depot') {
      for (const n of nbrs) {
        if (n.building?.kind === 'command_hub' || n.building?.kind === 'reactor') {
          mult += 0.3;
          labels.push('+30% Telemetry');
          recordLink(t.key, n.key, '#34d399', '+30%');
        }
      }
      roverSpeedBonus += 0.35 * b.level * mult;
      vaultLootMult += 0.25 * b.level;
    }

    tileBonuses[t.key] = { mult: Number(mult.toFixed(2)), labels };
  }

  // Refinery converts 2 raw ore -> 1 refined alloy seamlessly
  const refinedPerMin = Math.min(refinedCapacityPerMin, rawPerMin * 0.48);
  const netRawPerMin = Math.max(0, rawPerMin - refinedPerMin * 2);

  // Orbital Elevator ships exports automatically & pays a tightly calibrated commercial export tariff!
  // Economy 2.1 guardrail: S01 colony exports stay well below 3,200 CR/hr total value (even fully built!).
  const exportRateFactor = hasElevator ? Math.min(1.6, 0.75 + elevatorMult * 0.14) : 0;
  const exportCreditsPerHr = Math.round(
    (netRawPerMin * 0.35 + refinedPerMin * 1.15) * 60 * planet.baseExportCreditsPerUnit * 0.42 * exportRateFactor
  );
  const rawVal = ITEMS[planet.rawOreId]?.sellValue ?? 2;
  const refVal = ITEMS[planet.refinedAlloyId]?.sellValue ?? 7;
  const itemValPerHr = Math.round((netRawPerMin * rawVal + refinedPerMin * refVal) * 60);

  const roverScanSec = Number(Math.max(2.6, 7.5 / (1 + roverSpeedBonus)).toFixed(2));

  return {
    powerProduced: Math.round(powerProduced),
    powerConsumed: Math.round(powerConsumed),
    powerEfficiency: Number(powerEfficiency.toFixed(2)),
    rawPerMin: Number(netRawPerMin.toFixed(2)),
    refinedPerMin: Number(refinedPerMin.toFixed(2)),
    exportCreditsPerHr,
    totalValuePerHr: exportCreditsPerHr + itemValPerHr,
    maxShield,
    defenseDps,
    roverScanSec,
    vaultLootMult: Number(vaultLootMult.toFixed(2)),
    buildingCount,
    revealedCount,
    totalTiles: tileList.length,
    hasElevator,
    adjacencyLinks,
    tileBonuses,
  };
}

export function canScoutTile(colony: PlanetStrongholdState, key: string): boolean {
  const t = colony.tiles[key];
  if (!t || t.revealed) return false;
  return getHexNeighbors(t.q, t.r).some((n) => Boolean(colony.tiles[n.key]?.revealed));
}

export function isPlanetUnlockedForLanding(
  planet: StrongholdPlanetDef,
  highestSectorBossCleared: number,
  skills: Record<string, { level: number }>
): boolean {
  if (highestSectorBossCleared >= planet.unlockReq.minSectorBossCleared) return true;
  if (planet.unlockReq.altSkillId && planet.unlockReq.altSkillLevel) {
    return (skills[planet.unlockReq.altSkillId]?.level ?? 1) >= planet.unlockReq.altSkillLevel;
  }
  return false;
}
