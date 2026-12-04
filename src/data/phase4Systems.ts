import {
  ArmadaFormationId,
  ArmadaState,
  AutopilotRules,
  BossSubsystemId,
  CombatStyle,
  PartRarity,
  ReactorGridCellKind,
  ReactorGridState,
  ResourceCost,
  ShipModuleFamily,
  ShipPartStats,
  SubComponentSelection,
} from '../types/game';
import { HULL_TIERS } from './shipEvolution';
import { ITEMS, SKILLS } from './skills';

// ==================== 1. BOSS SUBSYSTEM TARGETING ====================

export interface BossSubsystemMeta {
  id: Exclude<BossSubsystemId, 'hull'>;
  name: string;
  shortName: string;
  color: string;
  effectActive: string;
  effectBroken: string;
  /** Relative offset on boss sprite in CombatArenaCanvas (-0.5..0.5) */
  offsetX: number;
  offsetY: number;
}

export const BOSS_SUBSYSTEMS: BossSubsystemMeta[] = [
  {
    id: 'shield_core',
    name: 'Shield Core',
    shortName: 'SHIELD',
    color: '#38bdf8',
    effectActive: '+45% Shield Penetration while targeted',
    effectBroken: 'BROKEN: Boss Deflector Offline & -15% Armor Defense',
    offsetX: 0,
    offsetY: -0.22,
  },
  {
    id: 'weapon_array',
    name: 'Weapon Array',
    shortName: 'WEAPONS',
    color: '#f45b69',
    effectActive: 'Focuses fire on primary siege turrets',
    effectBroken: 'BROKEN: -25% Boss Attack Power & +0.75s Slower Siege Charge',
    offsetX: -0.32,
    offsetY: 0.08,
  },
  {
    id: 'thrusters',
    name: 'Thruster Bank',
    shortName: 'ENGINES',
    color: '#f6c445',
    effectActive: 'Disrupts boss evasion & maneuvering jets',
    effectBroken: 'BROKEN: +14% Player Crit Chance & +20% Crit Damage',
    offsetX: 0.32,
    offsetY: 0.14,
  },
];

export const BOSS_SUBSYSTEM_MAP: Record<Exclude<BossSubsystemId, 'hull'>, BossSubsystemMeta> = Object.fromEntries(
  BOSS_SUBSYSTEMS.map((s) => [s.id, s])
) as Record<Exclude<BossSubsystemId, 'hull'>, BossSubsystemMeta>;

export function createInitialBossSubsystems(bossMaxHp: number): Record<Exclude<BossSubsystemId, 'hull'>, { hp: number; maxHp: number; destroyed: boolean }> {
  const subHp = Math.max(45, Math.round(bossMaxHp * 0.28));
  return {
    shield_core: { hp: subHp, maxHp: subHp, destroyed: false },
    weapon_array: { hp: subHp, maxHp: subHp, destroyed: false },
    thrusters: { hp: subHp, maxHp: subHp, destroyed: false },
  };
}

// ==================== 2. BOSS GAUNTLET (5-BOSS REGION RUSH) ====================

export interface BossGauntletDef {
  id: string;
  regionIndex: number;
  name: string;
  subtitle: string;
  accent: string;
  minSectorCleared: number;
  bossIds: string[];
  firstClearCredits: number;
  repeatCredits: number;
  rewardItems: ResourceCost[];
  firstClearBlueprintId: string;
}

export const BOSS_GAUNTLETS: BossGauntletDef[] = [
  {
    id: 'gauntlet_frontier',
    regionIndex: 0,
    name: 'Outer Frontier Gauntlet',
    subtitle: 'Defeat all 5 Frontier Sector Bosses (S01 → S05) back-to-back without docking.',
    accent: '#38bdf8',
    minSectorCleared: 5,
    bossIds: ['s1_boss', 's2_boss', 's3_boss', 's4_boss', 's5_boss'],
    firstClearCredits: 3600,
    repeatCredits: 1200,
    rewardItems: [
      { itemId: 'titanium_alloy', qty: 10 },
      { itemId: 'nano_repair_kit', qty: 6 },
    ],
    firstClearBlueprintId: 'bp_lance_mk2',
  },
  {
    id: 'gauntlet_midrim',
    regionIndex: 1,
    name: 'Mid-Rim Nebula Gauntlet',
    subtitle: 'Chain all 5 Mid-Rim Wardens (S06 → S10) in one continuous tactical sortie.',
    accent: '#34d399',
    minSectorCleared: 10,
    bossIds: ['s6_boss', 's7_boss', 's8_boss', 's9_boss', 's10_boss'],
    firstClearCredits: 22000,
    repeatCredits: 7500,
    rewardItems: [
      { itemId: 'iridium_bulkhead', qty: 10 },
      { itemId: 'precursor_cipher', qty: 4 },
    ],
    firstClearBlueprintId: 'bp_capacitor_mk3',
  },
  {
    id: 'gauntlet_deepcore',
    regionIndex: 2,
    name: 'Deep-Core Reach Gauntlet',
    subtitle: 'Endure the 5 Harvester Capital Bosses (S11 → S15) back-to-back.',
    accent: '#c084fc',
    minSectorCleared: 15,
    bossIds: ['s11_boss', 's12_boss', 's13_boss', 's14_boss', 's15_boss'],
    firstClearCredits: 110000,
    repeatCredits: 38000,
    rewardItems: [
      { itemId: 'aether_composite', qty: 12 },
      { itemId: 'aether_regen_pack', qty: 8 },
    ],
    firstClearBlueprintId: 'bp_reactor_mk3',
  },
  {
    id: 'gauntlet_sovereign',
    regionIndex: 3,
    name: 'Sovereign Ring Gauntlet',
    subtitle: 'Break all 5 Directorate Titans (S16 → S20) in an unbroken fleet assault.',
    accent: '#f59e0b',
    minSectorCleared: 20,
    bossIds: ['s16_boss', 's17_boss', 's18_boss', 's19_boss', 's20_boss'],
    firstClearCredits: 460000,
    repeatCredits: 165000,
    rewardItems: [
      { itemId: 'neutronium_plate', qty: 12 },
      { itemId: 'sovereign_nanites', qty: 8 },
    ],
    firstClearBlueprintId: 'bp_turret_mk4',
  },
  {
    id: 'gauntlet_omega',
    regionIndex: 4,
    name: 'Omega Horizon Gauntlet',
    subtitle: 'The ultimate 5-boss sovereign crucible (S21 → S25 Omega Horizon Emperor).',
    accent: '#f43f5e',
    minSectorCleared: 25,
    bossIds: ['s21_boss', 's22_boss', 's23_boss', 's24_boss', 's25_boss'],
    firstClearCredits: 1850000,
    repeatCredits: 640000,
    rewardItems: [
      { itemId: 'omega_sovereign_alloy', qty: 10 },
      { itemId: 'omega_repair_swarm', qty: 8 },
    ],
    firstClearBlueprintId: 'bp_shield_mk4',
  },
];

/** After a clear, a gauntlet re-arms for this long so it cannot become a rapid boss-farm loop. */
export const GAUNTLET_REARM_MS = 4 * 60 * 60 * 1000;

export const BOSS_GAUNTLET_MAP: Record<string, BossGauntletDef> = Object.fromEntries(
  BOSS_GAUNTLETS.map((g) => [g.id, g])
);

// ==================== 3. FLEET HANGAR / ARMADA ROSTER & FORMATIONS ====================

export interface ArmadaFormationDef {
  id: ArmadaFormationId;
  name: string;
  tagline: string;
  accent: string;
  bonuses: {
    attackPct?: number;
    critPct?: number;
    shieldPct?: number;
    defensePct?: number;
    fireRatePct?: number;
    actionSpeedPct?: number;
    lootPct?: number;
    doubleOutputPct?: number;
  };
  summary: string;
}

export const ARMADA_FORMATIONS: ArmadaFormationDef[] = [
  {
    id: 'spearhead',
    name: 'Spearhead Wedge',
    tagline: 'Concentrated forward alpha-strike formation',
    accent: '#f45b69',
    bonuses: { attackPct: 0.08, critPct: 0.03 },
    summary: '+8% Armada Attack Power, +3% Crit Chance',
  },
  {
    id: 'aegis_phalanx',
    name: 'Aegis Phalanx',
    tagline: 'Interlocking wingman deflector shield wall',
    accent: '#38bdf8',
    bonuses: { shieldPct: 0.12, defensePct: 0.10 },
    summary: '+12% Max Shield, +10% Armor Defense',
  },
  {
    id: 'interceptor_delta',
    name: 'Interceptor Delta',
    tagline: 'High-tempo flanking pursuit cadence',
    accent: '#f6c445',
    bonuses: { fireRatePct: 0.08, actionSpeedPct: 0.06 },
    summary: '+8% Fire Rate, +6% Skill Action Speed',
  },
  {
    id: 'logistics_convoy',
    name: 'Logistics Escort',
    tagline: 'Synchronized salvage recovery & freighter screen',
    accent: '#34d399',
    bonuses: { lootPct: 0.08, doubleOutputPct: 0.05 },
    summary: '+8% Loot & Credit Yield, +5% Double Output',
  },
];

export const ARMADA_FORMATION_MAP: Record<ArmadaFormationId, ArmadaFormationDef> = Object.fromEntries(
  ARMADA_FORMATIONS.map((f) => [f.id, f])
) as Record<ArmadaFormationId, ArmadaFormationDef>;

export function createInitialArmadaState(flagshipName = 'U.S.S. Horizon Spark', activeTier = 1): ArmadaState {
  return {
    formation: 'spearhead',
    roster: {
      [activeTier]: {
        hullTier: activeTier,
        customName: flagshipName,
        role: 'flagship',
        paint: 'default',
      },
    },
  };
}

export interface ArmadaComputedBonuses {
  wingmanLeftTier: number | null;
  wingmanRightTier: number | null;
  freighterCount: number;
  roverCarrierTier: number | null;
  attackPct: number;
  shieldPct: number;
  defensePct: number;
  critPct: number;
  fireRatePct: number;
  actionSpeedPct: number;
  lootPct: number;
  doubleOutputPct: number;
  wingmanAttackFlat: number;
}

export function computeArmadaBonuses(armada: ArmadaState | undefined, unlockedHulls: number[], activeFlagshipTier: number): ArmadaComputedBonuses {
  const form = ARMADA_FORMATION_MAP[armada?.formation ?? 'spearhead'] ?? ARMADA_FORMATIONS[0];
  let wingmanLeftTier: number | null = null;
  let wingmanRightTier: number | null = null;
  let freighterCount = 0;
  let roverCarrierTier: number | null = null;

  for (const rec of Object.values(armada?.roster ?? {})) {
    if (!unlockedHulls.includes(rec.hullTier)) continue;
    if (rec.hullTier === activeFlagshipTier) continue; // Flagship cannot also be its own wingman
    if (rec.role === 'wingman_left' && wingmanLeftTier === null) wingmanLeftTier = rec.hullTier;
    else if (rec.role === 'wingman_right' && wingmanRightTier === null) wingmanRightTier = rec.hullTier;
    else if (rec.role === 'freighter') freighterCount += 1;
    else if (rec.role === 'rover_carrier' && roverCarrierTier === null) roverCarrierTier = rec.hullTier;
  }

  let wingmanAttackFlat = 0;
  let wingmanAtkPct = 0;
  let wingmanShdPct = 0;

  for (const wt of [wingmanLeftTier, wingmanRightTier]) {
    if (!wt) continue;
    const h = HULL_TIERS[Math.min(HULL_TIERS.length - 1, wt - 1)];
    if (!h) continue;
    // Wingman contributes 18% of its hull attack rating + 4% fleet synergy ATK & SHD
    wingmanAttackFlat += Math.round(h.bonuses.attackBonus * 0.18);
    wingmanAtkPct += 0.04 + wt * 0.005;
    wingmanShdPct += 0.04 + wt * 0.004;
  }

  const hasWingmen = wingmanLeftTier !== null || wingmanRightTier !== null;
  const formationScale = hasWingmen ? 1.0 : 0.5; // Formation shines strongest once wingmen escort your flagship!

  return {
    wingmanLeftTier,
    wingmanRightTier,
    freighterCount,
    roverCarrierTier,
    attackPct: (form.bonuses.attackPct ?? 0) * formationScale + wingmanAtkPct,
    shieldPct: (form.bonuses.shieldPct ?? 0) * formationScale + wingmanShdPct,
    defensePct: (form.bonuses.defensePct ?? 0) * formationScale,
    critPct: (form.bonuses.critPct ?? 0) * formationScale,
    fireRatePct: (form.bonuses.fireRatePct ?? 0) * formationScale,
    actionSpeedPct: (form.bonuses.actionSpeedPct ?? 0) * formationScale + (roverCarrierTier ? 0.04 : 0),
    lootPct: (form.bonuses.lootPct ?? 0) * formationScale + Math.min(0.12, freighterCount * 0.03),
    doubleOutputPct: (form.bonuses.doubleOutputPct ?? 0) * formationScale + Math.min(0.08, freighterCount * 0.02),
    wingmanAttackFlat,
  };
}

// ==================== 4. SUB-COMPONENT PART FORGING (BARREL + CORE + COOLING + FRAME) ====================

export type SubComponentSlot = 'barrel' | 'core' | 'cooling' | 'frame';

export interface SubComponentDef {
  id: string;
  slot: SubComponentSlot;
  name: string;
  shortTag: string;
  tier: 1 | 2 | 3;
  minHullTier: number;
  familyHint?: ShipModuleFamily;
  accent: string;
  creditsCost: number;
  materials: ResourceCost[];
  stats: ShipPartStats;
  description: string;
}

export const SUB_COMPONENTS: SubComponentDef[] = [
  // BARREL / EMITTER (determines primary tactical specialty & family!)
  {
    id: 'bar_rail',
    slot: 'barrel',
    name: 'Hyper-Rail Barrel',
    shortTag: 'Rail',
    tier: 1,
    minHullTier: 1,
    familyHint: 'turret',
    accent: '#f97316',
    creditsCost: 220,
    materials: [{ itemId: 'ferrite_plate', qty: 10 }, { itemId: 'railgun_slug_pack', qty: 4 }],
    stats: { attackFlat: 12, attackPct: 0.05 },
    description: 'High-velocity kinetic rail assembly for dorsal turret bays.',
  },
  {
    id: 'bar_plasma',
    slot: 'barrel',
    name: 'Focused Plasma Emitter',
    shortTag: 'Plasma',
    tier: 2,
    minHullTier: 2,
    familyHint: 'lance',
    accent: '#22d3ee',
    creditsCost: 950,
    materials: [{ itemId: 'titanium_alloy', qty: 8 }, { itemId: 'optic_lens', qty: 4 }],
    stats: { attackFlat: 26, attackPct: 0.09, critPct: 0.03 },
    description: 'Coherent thermal beam optics built for axial lances.',
  },
  {
    id: 'bar_salvo',
    slot: 'barrel',
    name: 'Micro-Swarm Launch Tube',
    shortTag: 'Salvo',
    tier: 2,
    minHullTier: 3,
    familyHint: 'missile',
    accent: '#f45b69',
    creditsCost: 1450,
    materials: [{ itemId: 'tungsten_plate', qty: 6 }, { itemId: 'plasma_warhead', qty: 6 }],
    stats: { attackFlat: 32, critPct: 0.06 },
    description: 'Multi-cell guided ordnance pod with predictive salvo tracking.',
  },
  {
    id: 'bar_aegis',
    slot: 'barrel',
    name: 'Harmonic Field Projector',
    shortTag: 'Aegis',
    tier: 2,
    minHullTier: 2,
    familyHint: 'shield',
    accent: '#38bdf8',
    creditsCost: 850,
    materials: [{ itemId: 'cobalt_steel_bar', qty: 10 }, { itemId: 'cryo_crystal', qty: 8 }],
    stats: { shieldFlat: 95, shieldPct: 0.09, defenseFlat: 8 },
    description: 'Layered hexagonal deflector projector array.',
  },
  {
    id: 'bar_excavator',
    slot: 'barrel',
    name: 'Deep-Vein Cutter Emitter',
    shortTag: 'Mining',
    tier: 1,
    minHullTier: 1,
    familyHint: 'mining',
    accent: '#34d399',
    creditsCost: 260,
    materials: [{ itemId: 'ferrite_plate', qty: 10 }, { itemId: 'solar_cell_charge', qty: 4 }],
    stats: { speedPct: 0.08, doubleOutputPct: 0.05 },
    description: 'Precision harmonic beam optimized for asteroid & crystal extraction.',
  },
  {
    id: 'bar_omega_lance',
    slot: 'barrel',
    name: 'Singularity Beam Bore',
    shortTag: 'Omega',
    tier: 3,
    minHullTier: 6,
    familyHint: 'lance',
    accent: '#c084fc',
    creditsCost: 14500,
    materials: [{ itemId: 'aether_composite', qty: 8 }, { itemId: 'antimatter_torpedo', qty: 4 }],
    stats: { attackFlat: 95, attackPct: 0.16, critPct: 0.06 },
    description: 'Capital-grade singularity collimator for deep-core dreadnoughts.',
  },

  // POWER CORE
  {
    id: 'core_ferrite',
    slot: 'core',
    name: 'Ferrite Bus Cell',
    shortTag: 'Ferrite',
    tier: 1,
    minHullTier: 1,
    accent: '#94a3b8',
    creditsCost: 140,
    materials: [{ itemId: 'ferrite_plate', qty: 8 }],
    stats: { attackFlat: 6, shieldFlat: 30, hpFlat: 35 },
    description: 'Reliable frontier power bus with balanced output.',
  },
  {
    id: 'core_flux',
    slot: 'core',
    name: 'Titanium Flux Core',
    shortTag: 'Flux',
    tier: 2,
    minHullTier: 2,
    accent: '#38bdf8',
    creditsCost: 780,
    materials: [{ itemId: 'titanium_alloy', qty: 6 }, { itemId: 'fusion_coil', qty: 2 }],
    stats: { attackPct: 0.06, shieldPct: 0.06, speedPct: 0.04 },
    description: 'High-discharge capacitor core amplifying weapon & shield throughput.',
  },
  {
    id: 'core_quantum',
    slot: 'core',
    name: 'Quantum Lattice Core',
    shortTag: 'Quantum',
    tier: 3,
    minHullTier: 5,
    accent: '#c084fc',
    creditsCost: 8400,
    materials: [{ itemId: 'aetherium_crystal', qty: 8 }, { itemId: 'warp_regulator', qty: 3 }],
    stats: { attackPct: 0.12, shieldPct: 0.12, speedPct: 0.08, xpPct: 0.06 },
    description: 'Zero-loss precursor power core sustaining peak combat overloads.',
  },

  // COOLING RIG
  {
    id: 'cool_fins',
    slot: 'cooling',
    name: 'Radiator Heat-Sink Fins',
    shortTag: 'Heat-Sink',
    tier: 1,
    minHullTier: 1,
    accent: '#fb923c',
    creditsCost: 120,
    materials: [{ itemId: 'copper_ferrite_ore', qty: 12 }],
    stats: { speedPct: 0.04, critPct: 0.015 },
    description: 'Passive copper radiator vanes preventing barrel heat soak.',
  },
  {
    id: 'cool_cryo',
    slot: 'cooling',
    name: 'Cryo-Loop Manifold',
    shortTag: 'Cryo',
    tier: 2,
    minHullTier: 2,
    accent: '#22d3ee',
    creditsCost: 680,
    materials: [{ itemId: 'cryo_crystal', qty: 10 }, { itemId: 'helium3_gas', qty: 10 }],
    stats: { speedPct: 0.08, critPct: 0.035, shieldFlat: 45 },
    description: 'Active super-cooled liquid manifold enabling rapid fire cycles.',
  },
  {
    id: 'cool_zeropoint',
    slot: 'cooling',
    name: 'Zero-Point Thermal Vent',
    shortTag: 'Zero-Pt',
    tier: 3,
    minHullTier: 6,
    accent: '#34d399',
    creditsCost: 7200,
    materials: [{ itemId: 'nebula_aether_gas', qty: 8 }, { itemId: 'neural_matrix', qty: 3 }],
    stats: { speedPct: 0.13, critPct: 0.055, doubleOutputPct: 0.05 },
    description: 'Sub-space thermal shunt dissipating capital-scale waste heat instantly.',
  },

  // STRUCTURAL FRAME
  {
    id: 'frm_riveted',
    slot: 'frame',
    name: 'Riveted Alloy Chassis',
    shortTag: 'Riveted',
    tier: 1,
    minHullTier: 1,
    accent: '#cbd5e1',
    creditsCost: 130,
    materials: [{ itemId: 'salvage_scrap', qty: 12 }],
    stats: { hpFlat: 55, defenseFlat: 5 },
    description: 'Rugged frontier mounting bracket forged from reinforced scrap.',
  },
  {
    id: 'frm_iridium',
    slot: 'frame',
    name: 'Iridium Hardpoint Cradle',
    shortTag: 'Iridium',
    tier: 2,
    minHullTier: 3,
    accent: '#a78bfa',
    creditsCost: 1100,
    materials: [{ itemId: 'iridium_bulkhead', qty: 4 }, { itemId: 'tungsten_plate', qty: 6 }],
    stats: { hpFlat: 180, hpPct: 0.06, defenseFlat: 14, lootPct: 0.04 },
    description: 'Shock-isolated dreadnought frame built to endure boss broadsides.',
  },
  {
    id: 'frm_sovereign',
    slot: 'frame',
    name: 'Sovereign Monolith Mount',
    shortTag: 'Sovereign',
    tier: 3,
    minHullTier: 7,
    accent: '#f6c445',
    creditsCost: 12000,
    materials: [{ itemId: 'neutronium_plate', qty: 6 }, { itemId: 'starforge_ingot', qty: 3 }],
    stats: { hpFlat: 520, hpPct: 0.12, defenseFlat: 32, lootPct: 0.08 },
    description: 'Monolithic neutronium weapon mount forged for Sector 15+ flagships.',
  },
];

export const SUB_COMPONENT_MAP: Record<string, SubComponentDef> = Object.fromEntries(
  SUB_COMPONENTS.map((c) => [c.id, c])
);

export function previewSubComponentCraft(sel: SubComponentSelection, customLabel?: string): {
  valid: boolean;
  family: ShipModuleFamily;
  rarity: PartRarity;
  visualTier: 1 | 2 | 3;
  reqHullTier: number;
  name: string;
  creditsCost: number;
  materials: ResourceCost[];
  stats: ShipPartStats;
} {
  const b = SUB_COMPONENT_MAP[sel.barrelId];
  const c = SUB_COMPONENT_MAP[sel.coreId];
  const k = SUB_COMPONENT_MAP[sel.coolingId];
  const f = SUB_COMPONENT_MAP[sel.frameId];
  if (!b || !c || !k || !f) {
    return {
      valid: false,
      family: 'turret',
      rarity: 'common',
      visualTier: 1,
      reqHullTier: 1,
      name: 'Invalid Assembly',
      creditsCost: 0,
      materials: [],
      stats: {},
    };
  }
  const parts = [b, c, k, f];
  const avgTier = parts.reduce((acc, p) => acc + p.tier, 0) / 4;
  const maxTier = Math.max(...parts.map((p) => p.tier)) as 1 | 2 | 3;
  const rarity: PartRarity =
    avgTier >= 2.75 ? 'legendary' : avgTier >= 2.0 ? 'epic' : avgTier >= 1.45 ? 'rare' : 'uncommon';
  const reqHullTier = Math.max(...parts.map((p) => p.minHullTier));
  const creditsCost = parts.reduce((acc, p) => acc + p.creditsCost, 0);

  const matMap: Record<string, number> = {};
  for (const p of parts) {
    for (const m of p.materials) matMap[m.itemId] = (matMap[m.itemId] ?? 0) + m.qty;
  }
  const materials: ResourceCost[] = Object.entries(matMap).map(([itemId, qty]) => ({ itemId, qty }));

  const stats: ShipPartStats = {};
  const addKey = (key: keyof ShipPartStats) => {
    const sum = parts.reduce((acc, p) => acc + (p.stats[key] ?? 0), 0);
    if (sum > 0) stats[key] = Number(sum.toFixed(4));
  };
  (
    [
      'attackFlat',
      'attackPct',
      'hpFlat',
      'hpPct',
      'shieldFlat',
      'shieldPct',
      'defenseFlat',
      'critPct',
      'speedPct',
      'xpPct',
      'lootPct',
      'doubleOutputPct',
    ] as (keyof ShipPartStats)[]
  ).forEach(addKey);

  const autoName = `${c.shortTag}-${k.shortTag} ${b.name}`;
  return {
    valid: true,
    family: b.familyHint ?? 'turret',
    rarity,
    visualTier: maxTier,
    reqHullTier,
    name: customLabel?.trim() ? customLabel.trim().slice(0, 34) : autoName,
    creditsCost,
    materials,
    stats,
  };
}

// ==================== 5. INTERNAL HULL REACTOR GRID (5×4 BLUEPRINT WITH ADJACENCY SYNERGIES) ====================

export const REACTOR_GRID_COLS = 5;
export const REACTOR_GRID_ROWS = 4;

export interface ReactorGridModuleDef {
  kind: ReactorGridCellKind;
  name: string;
  shortTag: string;
  color: string;
  creditsCost: number;
  materials: ResourceCost[];
  baseDesc: string;
  adjacencyDesc: string;
}

export const REACTOR_GRID_MODULES: ReactorGridModuleDef[] = [
  {
    kind: 'reactor',
    name: 'Fusion Reactor Core',
    shortTag: 'CORE',
    color: '#f6c445',
    creditsCost: 950,
    materials: [{ itemId: 'ferrite_plate', qty: 10 }, { itemId: 'helium3_gas', qty: 8 }],
    baseDesc: '+3% Shield & +2% Action Speed',
    adjacencyDesc: 'Boosts adjacent Capacitors & Shield Relays by +35%',
  },
  {
    kind: 'coolant',
    name: 'Cryo Coolant Loop',
    shortTag: 'COOL',
    color: '#22d3ee',
    creditsCost: 750,
    materials: [{ itemId: 'cryo_crystal', qty: 8 }, { itemId: 'ferrite_plate', qty: 8 }],
    baseDesc: '+2% Fire Rate & +2% Defense',
    adjacencyDesc: 'Boosts adjacent Reactors & Ammo Feeders by +35%',
  },
  {
    kind: 'capacitor',
    name: 'Flux Weapon Capacitor',
    shortTag: 'CAP',
    color: '#f45b69',
    creditsCost: 1100,
    materials: [{ itemId: 'cobalt_steel_bar', qty: 8 }, { itemId: 'solar_cell_charge', qty: 8 }],
    baseDesc: '+4% Attack Power & +1.2% Crit',
    adjacencyDesc: 'Supercharged +35% per adjacent Reactor',
  },
  {
    kind: 'ammo_feeder',
    name: 'Auto-Loader Feeder',
    shortTag: 'FEED',
    color: '#fb923c',
    creditsCost: 850,
    materials: [{ itemId: 'ferrite_plate', qty: 12 }, { itemId: 'railgun_slug_pack', qty: 5 }],
    baseDesc: '+3% Fire Rate & +2.5% Action Speed',
    adjacencyDesc: 'Supercharged +35% per adjacent Coolant',
  },
  {
    kind: 'shield_relay',
    name: 'Harmonic Shield Relay',
    shortTag: 'SHLD',
    color: '#38bdf8',
    creditsCost: 900,
    materials: [{ itemId: 'cobalt_steel_bar', qty: 8 }, { itemId: 'cryo_crystal', qty: 6 }],
    baseDesc: '+5% Max Shield & +4% Shield Regen',
    adjacencyDesc: 'Supercharged +35% per adjacent Reactor',
  },
];

export const REACTOR_GRID_MODULE_MAP: Record<ReactorGridCellKind, ReactorGridModuleDef> = Object.fromEntries(
  REACTOR_GRID_MODULES.map((m) => [m.kind, m])
) as Record<ReactorGridCellKind, ReactorGridModuleDef>;

/** Progressive hull interior unlock: T1 opens 8 core cells (inner 4×2), expanding up to all 20 cells by T6! */
export function isReactorGridCellUnlocked(index: number, hullTier: number): boolean {
  const row = Math.floor(index / REACTOR_GRID_COLS);
  const col = index % REACTOR_GRID_COLS;
  // Center 2 rows (1,2), cols 1..3 = 6 cells unlocked at T1 + col 0 row 1,2 = 8 cells at T1
  if (row >= 1 && row <= 2 && col >= 1 && col <= 3) return true; // 6 cells (T1)
  if ((row === 1 || row === 2) && (col === 0 || col === 4)) return hullTier >= 2; // +4 -> 10 cells (T2)
  if ((row === 0 || row === 3) && col >= 1 && col <= 3) return hullTier >= 3; // +6 -> 16 cells (T3)
  return hullTier >= 5; // 4 corner bays -> 20 cells (T5+)
}

export interface ReactorGridComputed {
  attackPct: number;
  critPct: number;
  shieldPct: number;
  shieldRegenPct: number;
  defensePct: number;
  fireRatePct: number;
  actionSpeedPct: number;
  adjacencyLinks: Array<{ from: number; to: number; color: string }>;
  installedCount: number;
}

export function computeReactorGridBonuses(grid: ReactorGridState | undefined, hullTier: number, outputMult = 1): ReactorGridComputed {
  const cells = grid?.cells ?? {};
  let attackPct = 0;
  let critPct = 0;
  let shieldPct = 0;
  let shieldRegenPct = 0;
  let defensePct = 0;
  let fireRatePct = 0;
  let actionSpeedPct = 0;
  let installedCount = 0;
  const adjacencyLinks: Array<{ from: number; to: number; color: string }> = [];

  const getNeighbors = (idx: number): number[] => {
    const r = Math.floor(idx / REACTOR_GRID_COLS);
    const c = idx % REACTOR_GRID_COLS;
    const out: number[] = [];
    if (r > 0) out.push((r - 1) * REACTOR_GRID_COLS + c);
    if (r < REACTOR_GRID_ROWS - 1) out.push((r + 1) * REACTOR_GRID_COLS + c);
    if (c > 0) out.push(r * REACTOR_GRID_COLS + (c - 1));
    if (c < REACTOR_GRID_COLS - 1) out.push(r * REACTOR_GRID_COLS + (c + 1));
    return out;
  };

  for (const [kStr, kind] of Object.entries(cells)) {
    const idx = Number(kStr);
    if (!Number.isFinite(idx) || !isReactorGridCellUnlocked(idx, hullTier)) continue;
    installedCount += 1;
    const nbrs = getNeighbors(idx).filter((n) => isReactorGridCellUnlocked(n, hullTier));
    const adjReactors = nbrs.filter((n) => cells[n] === 'reactor').length;
    const adjCoolants = nbrs.filter((n) => cells[n] === 'coolant').length;

    for (const n of nbrs) {
      if (n < idx) continue; // draw each synergy conduit once
      const nk = cells[n];
      if (!nk) continue;
      if (
        (kind === 'reactor' && (nk === 'capacitor' || nk === 'shield_relay')) ||
        (nk === 'reactor' && (kind === 'capacitor' || kind === 'shield_relay'))
      ) {
        adjacencyLinks.push({ from: idx, to: n, color: '#f6c445' });
      } else if (
        (kind === 'coolant' && (nk === 'reactor' || nk === 'ammo_feeder')) ||
        (nk === 'coolant' && (kind === 'reactor' || kind === 'ammo_feeder'))
      ) {
        adjacencyLinks.push({ from: idx, to: n, color: '#22d3ee' });
      }
    }

    if (kind === 'reactor') {
      const m = 1 + adjCoolants * 0.35;
      shieldPct += 0.03 * m;
      actionSpeedPct += 0.02 * m;
    } else if (kind === 'coolant') {
      fireRatePct += 0.02;
      defensePct += 0.02;
    } else if (kind === 'capacitor') {
      const m = 1 + adjReactors * 0.35;
      attackPct += 0.04 * m;
      critPct += 0.012 * m;
    } else if (kind === 'ammo_feeder') {
      const m = 1 + adjCoolants * 0.35;
      fireRatePct += 0.03 * m;
      actionSpeedPct += 0.025 * m;
    } else if (kind === 'shield_relay') {
      const m = 1 + adjReactors * 0.35;
      shieldPct += 0.05 * m;
      shieldRegenPct += 0.04 * m;
    }
  }

  return {
    attackPct: Math.min(1.4, attackPct * outputMult),
    critPct: Math.min(0.22, critPct * outputMult),
    shieldPct: Math.min(1.5, shieldPct * outputMult),
    shieldRegenPct: Math.min(1.2, shieldRegenPct * outputMult),
    defensePct: Math.min(0.6, defensePct * outputMult),
    fireRatePct: Math.min(0.75, fireRatePct * outputMult),
    actionSpeedPct: Math.min(0.75, actionSpeedPct * outputMult),
    adjacencyLinks,
    installedCount,
  };
}

// ==================== 6. SMART AUTO-CHAIN QUEUE BUILDER (MINE -> REFINE -> CRAFT) ====================

/**
 * Given a target skill & action (and desired batch count, e.g. 10 cycles),
 * resolves missing upstream raw/refined materials into an ordered Mine -> Refine -> Craft queue!
 */
export function buildAutoChainQueue(
  skillId: string,
  actionId: string,
  batchCount: number,
  inventory: Record<string, number>,
  skills: Record<string, { level: number }>
): Array<{ id: string; skillId: string; actionId: string; itemId: string; targetQty: number; label: string }> {
  const steps: Array<{ id: string; skillId: string; actionId: string; itemId: string; targetQty: number; label: string }> = [];
  const visited = new Set<string>();

  const findProducer = (itemId: string) => {
    // Prefer unlocked extraction/refining actions the player already has level for
    let fallback: { skillId: string; actionId: string; inputs?: ResourceCost[]; outputQty: number } | null = null;
    for (const sk of SKILLS) {
      for (const act of sk.actions) {
        if (act.outputItemId !== itemId) continue;
        const cand = { skillId: sk.id, actionId: act.id, inputs: act.inputs, outputQty: act.outputQty ?? 1 };
        const lvl = skills[sk.id]?.level ?? 1;
        if (lvl >= act.levelReq && (sk.category === 'extraction' || sk.id === 'ore_refining')) return cand;
        if (!fallback && lvl >= act.levelReq) fallback = cand;
      }
    }
    return fallback;
  };

  const resolveNeeds = (itemId: string, neededQty: number, depth: number) => {
    if (depth > 3 || visited.has(itemId)) return;
    const have = inventory[itemId] ?? 0;
    if (have >= neededQty) return;
    const prod = findProducer(itemId);
    if (!prod) return;
    visited.add(itemId);
    const missing = neededQty - have;
    const cyclesNeeded = Math.ceil(missing / Math.max(1, prod.outputQty));
    if (prod.inputs && prod.inputs.length > 0) {
      for (const inp of prod.inputs) {
        resolveNeeds(inp.itemId, (inventory[inp.itemId] ?? 0) + inp.qty * cyclesNeeded, depth + 1);
      }
    }
    steps.push({
      id: `chain_${prod.actionId}_${neededQty}`,
      skillId: prod.skillId,
      actionId: prod.actionId,
      itemId,
      targetQty: neededQty,
      label: `Gather ${neededQty}× ${ITEMS[itemId]?.name ?? itemId}`,
    });
  };

  const targetSkill = SKILLS.find((s) => s.id === skillId);
  const targetAction = targetSkill?.actions.find((a) => a.id === actionId);
  if (!targetSkill || !targetAction) return [];

  if (targetAction.inputs && targetAction.inputs.length > 0) {
    for (const inp of targetAction.inputs) {
      resolveNeeds(inp.itemId, inp.qty * Math.max(1, batchCount), 0);
    }
  }

  const outId = targetAction.outputItemId ?? '';
  const finalTargetQty = outId ? (inventory[outId] ?? 0) + (targetAction.outputQty ?? 1) * Math.max(1, batchCount) : batchCount;
  steps.push({
    id: `chain_final_${targetAction.id}_${finalTargetQty}`,
    skillId: targetSkill.id,
    actionId: targetAction.id,
    itemId: outId,
    targetQty: finalTargetQty,
    label: `Craft ${targetAction.name} (×${Math.max(1, batchCount)})`,
  });

  return steps;
}

// ==================== 7. LIVE FIRING RANGE / BOSS SIMULATOR (DETERMINISTIC TTK & VERDICT) ====================

export interface FiringRangeResult {
  enemyName: string;
  playerDps: number;
  enemyDps: number;
  estimatedTtkSec: number;
  netShieldPerSec: number;
  survives: boolean;
  verdict: 'DOMINANT' | 'VIABLE' | 'RISKY' | 'CRITICAL';
  verdictColor: string;
  recommendedTip: string;
}

export function simulateFiringRange(params: {
  enemyName: string;
  enemyMaxHp: number;
  enemyMaxShield: number;
  enemyAttackPower: number;
  enemyAttackInterval: number;
  enemyDefense: number;
  enemyWeakness: string;
  isBoss: boolean;
  playerAttackPower: number;
  playerAttackInterval: number;
  playerCritChance: number;
  playerMaxHp: number;
  playerMaxShield: number;
  playerShieldRegen: number;
  playerDefense: number;
  playerStyle: string;
}): FiringRangeResult {
  const weakMult = params.playerStyle === params.enemyWeakness ? 1.25 : 1.0;
  const critAvg = 1 + params.playerCritChance * 0.65;
  const avgHit = Math.max(1, params.playerAttackPower * weakMult * critAvg - params.enemyDefense * 0.22);
  const playerDps = Number((avgHit / Math.max(0.45, params.playerAttackInterval)).toFixed(1));

  const totalEnemyEhp = params.enemyMaxHp + params.enemyMaxShield;
  const estimatedTtkSec = Number((totalEnemyEhp / Math.max(0.5, playerDps)).toFixed(1));

  const bossPhaseAvg = params.isBoss ? 1.18 : 1.0;
  const enemyHit = Math.max(1, params.enemyAttackPower * bossPhaseAvg - params.playerDefense * 0.25);
  const enemyDps = Number((enemyHit / Math.max(0.5, params.enemyAttackInterval)).toFixed(1));
  const netShieldPerSec = Number((params.playerShieldRegen - enemyDps).toFixed(1));

  const totalIncoming = enemyDps * estimatedTtkSec;
  const effectiveDurability = params.playerMaxShield + params.playerMaxHp * 0.92 + params.playerShieldRegen * estimatedTtkSec;
  const survives = effectiveDurability > totalIncoming;
  const margin = effectiveDurability / Math.max(1, totalIncoming);

  let verdict: FiringRangeResult['verdict'] = 'CRITICAL';
  let verdictColor = '#f43f5e';
  if (margin >= 2.1 && estimatedTtkSec <= 28) {
    verdict = 'DOMINANT';
    verdictColor = '#34d399';
  } else if (margin >= 1.25) {
    verdict = 'VIABLE';
    verdictColor = '#38bdf8';
  } else if (margin >= 0.85) {
    verdict = 'RISKY';
    verdictColor = '#f6c445';
  }

  let recommendedTip = `Optimal matchup — ${params.enemyName} falls in ~${estimatedTtkSec}s.`;
  if (params.playerStyle !== params.enemyWeakness) {
    recommendedTip = `Switch Combat Style to ${params.enemyWeakness.toUpperCase()} for +25% weakness multiplier!`;
  } else if (verdict === 'CRITICAL' || verdict === 'RISKY') {
    recommendedTip = params.isBoss
      ? 'Target Weapon Array first, chain Shield Surge Parries, and add Shield Relays in the Reactor Grid.'
      : 'Install Reactor Grid Shield Relays, assign Wingman Escorts, or stock Auto-Repair gels before engaging.';
  }

  return {
    enemyName: params.enemyName,
    playerDps,
    enemyDps,
    estimatedTtkSec,
    netShieldPerSec,
    survives,
    verdict,
    verdictColor,
    recommendedTip,
  };
}

// ==================== 8. ESCORT DRONE FABRICATION & PROGRESSIVE COMBAT STYLE UNLOCKS ====================

export interface EscortDroneBlueprintDef {
  slotIndex: number; // 0, 1, 2
  name: string;
  tierLabel: string;
  unlockHint: string;
  accent: string;
  creditsCost: number;
  materials: ResourceCost[];
  spriteAsset: string;
}

export const ESCORT_DRONE_BLUEPRINTS: EscortDroneBlueprintDef[] = [
  {
    slotIndex: 0,
    name: 'Mk-I Utility Harvester Drone',
    tierLabel: 'DRONE #1',
    unlockHint: 'Asteroid Mining Lv 5 or Sector 01 Boss',
    accent: '#34d399',
    creditsCost: 1250,
    materials: [
      { itemId: 'ferrite_plate', qty: 15 },
      { itemId: 'salvage_scrap', qty: 10 },
    ],
    spriteAsset: 'assets/baked/ship/mod_drone_1.webp',
  },
  {
    slotIndex: 1,
    name: 'Mk-II Autonomous Escort Drone',
    tierLabel: 'DRONE #2',
    unlockHint: 'Sector 08 Boss Cleared',
    accent: '#38bdf8',
    creditsCost: 28000,
    materials: [
      { itemId: 'drone_chassis', qty: 3 },
      { itemId: 'titanium_alloy', qty: 14 },
      { itemId: 'micro_processor', qty: 4 },
    ],
    spriteAsset: 'assets/baked/ship/mod_drone_2.webp',
  },
  {
    slotIndex: 2,
    name: 'Mk-III Sovereign Swarm Drone',
    tierLabel: 'DRONE #3',
    unlockHint: 'Sector 16 Boss Cleared',
    accent: '#f6c445',
    creditsCost: 240000,
    materials: [
      { itemId: 'drone_chassis', qty: 6 },
      { itemId: 'aether_composite', qty: 12 },
      { itemId: 'neural_matrix', qty: 5 },
    ],
    spriteAsset: 'assets/baked/ship/mod_drone_3.webp',
  },
];

export interface CombatStyleUnlockInput {
  skills: Record<string, { level: number }>;
  highestSectorBossCleared: number;
  equippedParts: Partial<Record<ShipModuleFamily, string>>;
  ship: { modules: Record<ShipModuleFamily, number> };
  ownedDroneCount?: number;
}

/** Deterministic progressive Combat Style unlocking so players never have unexplained Ordnance/Drone styles at Minute 0! */
export function isCombatStyleUnlockedPure(st: CombatStyleUnlockInput, style: CombatStyle): boolean {
  if (style === 'kinetic') return true;
  if (style === 'energy') {
    return (
      (st.skills.kinetic_ballistics?.level ?? 1) >= 5 ||
      Boolean(st.equippedParts?.lance) ||
      (st.ship.modules?.lance ?? 0) > 0
    );
  }
  if (style === 'ordnance') {
    return (
      st.highestSectorBossCleared >= 1 ||
      Boolean(st.equippedParts?.missile) ||
      (st.ship.modules?.missile ?? 0) > 0
    );
  }
  if (style === 'drone') {
    return (
      st.highestSectorBossCleared >= 2 ||
      Boolean(st.equippedParts?.drone) ||
      (st.ship.modules?.drone ?? 0) > 0 ||
      (st.ownedDroneCount ?? 0) >= 1
    );
  }
  return true;
}

// ==================== TACTICAL AUTOPILOT UNLOCKS ====================
// Boss tactics stay a player skill until Tactical Command is trained: each rule is earned, not free at minute 0.
export const AUTOPILOT_RULE_SKILL = 'tactical_command';
export const AUTOPILOT_RULE_LEVEL: Record<keyof AutopilotRules, number> = {
  autoAdvanceQueue: 1,
  autoTargetSubsystem: 10,
  autoMatchWeakness: 25,
  autoParryAssist: 45,
};

export function isAutopilotRuleUnlocked(rule: keyof AutopilotRules, skills: Record<string, { level: number }>): boolean {
  return (skills[AUTOPILOT_RULE_SKILL]?.level ?? 1) >= AUTOPILOT_RULE_LEVEL[rule];
}

export const COMBAT_STYLE_UNLOCK_HINT: Record<CombatStyle, string> = {
  kinetic: 'Unlocked at Campaign Start',
  energy: 'Unlock via Kinetic Ballistics Lv 5 or mount a Plasma Lance',
  ordnance: 'Unlock by clearing Sector 01 Boss or mounting a Missile Pod',
  drone: 'Unlock by clearing Sector 02 Boss, mounting a Drone Bay, or building Escort Drone #1',
};

