import {
  ChallengeProtocolId,
  CombatStyle,
  EnemyDef,
  MegastructureId,
  Phase6EndgameState,
  ReactorGridCellKind,
  ResourceCost,
  ShipModuleFamily,
  ShipPaintScheme,
  StartingDoctrineId,
} from '../types/game';
import { HULL_TIERS } from './shipEvolution';
import { DEEP_VOID_ATK_TUNE, DEEP_VOID_HP_TUNE, sectorCreditScale } from './combat';

// ==================== 1. 3D ORBITAL MEGASTRUCTURES (MULTI-STAGE + INFINITE OVERCLOCK) ====================

export interface MegastructureDef {
  id: MegastructureId;
  name: string;
  shortName: string;
  tagline: string;
  accent: string;
  asset: string;
  minSectorCleared: number;
  minHullTier: number;
  baseCredits: number;
  baseAlloyId: string;
  baseAlloyQty: number;
  secondaryItemId: string;
  secondaryQty: number;
  stageBonusSummary: string;
  overclockSummary: string;
}

export const MEGASTRUCTURES: MegastructureDef[] = [
  {
    id: 'dyson_swarm',
    name: 'Helios Dyson Swarm Array',
    shortName: 'Dyson Swarm',
    tagline: 'Concentric solar collector rings beaming limitless stellar output across your armada.',
    accent: '#f6c445',
    asset: 'assets/baked/megastructures/mega_dyson_swarm.webp',
    minSectorCleared: 3,
    minHullTier: 2,
    baseCredits: 32000,
    baseAlloyId: 'cobalt_steel_bar',
    baseAlloyQty: 30,
    secondaryItemId: 'solar_cell_charge',
    secondaryQty: 24,
    stageBonusSummary: '+10% Attack, +10% Shield, +6% Action Speed per Stage (1–5)',
    overclockSummary: 'Infinite Overclock (OC+): +5% Attack, +5% Shield, +3% Speed per tier',
  },
  {
    id: 'orbital_shipyard',
    name: 'Aether Orbital Drydock Ring',
    shortName: 'Orbital Shipyard',
    tagline: 'Monumental dual-ring capital shipyard reinforcing hull frames and industrial fabrication.',
    accent: '#38bdf8',
    asset: 'assets/baked/megastructures/mega_orbital_shipyard.webp',
    minSectorCleared: 6,
    minHullTier: 3,
    baseCredits: 110000,
    baseAlloyId: 'titanium_alloy',
    baseAlloyQty: 36,
    secondaryItemId: 'fusion_coil',
    secondaryQty: 14,
    stageBonusSummary: '+12% Max Hull HP, +2% Crit Chance, +8% Double Output per Stage (1–5)',
    overclockSummary: 'Infinite Overclock (OC+): +6% Max HP, +1% Crit, +3% Double Output per tier',
  },
  {
    id: 'hyper_relay',
    name: 'Horizon Hyper-Relay Network',
    shortName: 'Hyper-Relay',
    tagline: 'Tri-pronged wormhole accelerator amplifying galactic logistics, XP telemetry, and Deep-Void strikes.',
    accent: '#c084fc',
    asset: 'assets/baked/megastructures/mega_hyper_relay.webp',
    minSectorCleared: 10,
    minHullTier: 4,
    baseCredits: 380000,
    baseAlloyId: 'iridium_bulkhead',
    baseAlloyQty: 34,
    secondaryItemId: 'warp_regulator',
    secondaryQty: 12,
    stageBonusSummary: '+12% Global XP, +10% Loot & CR Yield, +12% Deep-Void Damage per Stage (1–5)',
    overclockSummary: 'Infinite Overclock (OC+): +5% XP, +4% Loot, +8% Deep-Void Damage per tier',
  },
];

export const MEGASTRUCTURE_MAP: Record<MegastructureId, MegastructureDef> = Object.fromEntries(
  MEGASTRUCTURES.map((m) => [m.id, m])
) as Record<MegastructureId, MegastructureDef>;

const MEGA_STAGE_ALLOYS = [
  'cobalt_steel_bar',
  'titanium_alloy',
  'tungsten_plate',
  'iridium_bulkhead',
  'aether_composite',
  'neutronium_plate',
  'starforge_ingot',
  'omega_sovereign_alloy',
];

export function getMegastructureStageCost(
  id: MegastructureId,
  currentStage: number,
  creditMult = 1
): { credits: number; materials: ResourceCost[]; isOverclock: boolean; nextStageLabel: string } {
  const def = MEGASTRUCTURE_MAP[id];
  const next = currentStage + 1;
  const isOverclock = next > 5;
  const credits = Math.round(def.baseCredits * Math.pow(2.15, currentStage) * creditMult);
  const alloyIdx = Math.min(
    MEGA_STAGE_ALLOYS.length - 1,
    Math.max(0, MEGA_STAGE_ALLOYS.indexOf(def.baseAlloyId) + Math.floor(currentStage / 2))
  );
  const alloyId = MEGA_STAGE_ALLOYS[alloyIdx] ?? def.baseAlloyId;
  const materials: ResourceCost[] = [
    { itemId: alloyId, qty: Math.round(def.baseAlloyQty * Math.pow(1.42, currentStage)) },
    { itemId: def.secondaryItemId, qty: Math.round(def.secondaryQty * Math.pow(1.36, currentStage)) },
  ];
  if (isOverclock) {
    materials.push({ itemId: 'omega_blueprint', qty: Math.max(1, Math.floor((next - 4) / 2)) });
  }
  return {
    credits,
    materials,
    isOverclock,
    nextStageLabel: isOverclock ? `Overclock +${next - 5}` : `Stage ${next}/5`,
  };
}

export interface MegastructureComputedBonuses {
  attackPct: number;
  shieldPct: number;
  hpPct: number;
  critPct: number;
  speedPct: number;
  doubleOutputPct: number;
  xpPct: number;
  lootPct: number;
  deepVoidDmgPct: number;
  totalStages: number;
}

export function computeMegastructureBonuses(
  megas: Record<MegastructureId, number> | undefined
): MegastructureComputedBonuses {
  const d = megas?.dyson_swarm ?? 0;
  const s = megas?.orbital_shipyard ?? 0;
  const h = megas?.hyper_relay ?? 0;

  const dBase = Math.min(5, d);
  const dOc = Math.max(0, d - 5);
  const sBase = Math.min(5, s);
  const sOc = Math.max(0, s - 5);
  const hBase = Math.min(5, h);
  const hOc = Math.max(0, h - 5);

  return {
    attackPct: dBase * 0.10 + dOc * 0.05,
    shieldPct: dBase * 0.10 + dOc * 0.05,
    speedPct: dBase * 0.06 + dOc * 0.03,
    hpPct: sBase * 0.12 + sOc * 0.06,
    critPct: sBase * 0.02 + sOc * 0.01,
    doubleOutputPct: sBase * 0.08 + sOc * 0.03,
    xpPct: hBase * 0.12 + hOc * 0.05,
    lootPct: hBase * 0.10 + hOc * 0.04,
    deepVoidDmgPct: hBase * 0.12 + hOc * 0.08,
    totalStages: d + s + h,
  };
}

// ==================== 2. DEEP-VOID FRONTIER (PROCEDURAL SECTORS S26+ INFINITE DEPTHS) ====================

export interface DeepVoidModifierDef {
  id: string;
  name: string;
  color: string;
  desc: string;
  hpMult?: number;
  shieldMult?: number;
  atkMult?: number;
  defMult?: number;
  speedMult?: number;
  lootMult?: number;
}

export const DEEP_VOID_MODIFIERS: DeepVoidModifierDef[] = [
  { id: 'void_shielding', name: 'Void Harmonic Barrier', color: '#38bdf8', desc: '+35% Hostile Shield', shieldMult: 1.35 },
  { id: 'plasma_surge', name: 'Overcharged Plasma', color: '#f45b69', desc: '+22% Hostile Attack', atkMult: 1.22 },
  { id: 'temporal_drift', name: 'Temporal Acceleration', color: '#c084fc', desc: '12% Faster Enemy Volleys', speedMult: 0.88 },
  { id: 'armored_carapace', name: 'Neutronium Carapace', color: '#94a3b8', desc: '+30% Enemy Defense & +18% HP', defMult: 1.30, hpMult: 1.18 },
  { id: 'volatile_loot', name: 'Singularity Bounty', color: '#f6c445', desc: '+40% Credits & Void Essence', lootMult: 1.40 },
];

const VOID_TITLES = [
  'Abyssal Singularity Dreadnought',
  'Null-Horizon Harbinger',
  'Entropy Sovereign Titan',
  'Chrono-Rift Leviathan',
  'Dark-Matter Citadel Core',
  'Omega Eclipse Juggernaut',
];

const VOID_ASSETS = [
  'assets/baked/enemies/boss_omega_emperor.webp',
  'assets/baked/enemies/boss_singularity_titan.webp',
  'assets/baked/enemies/boss_horizon_sovereign.webp',
  'assets/baked/enemies/boss_void_carrier.webp',
  'assets/baked/enemies/boss_aether_bastion.webp',
];

const VOID_STYLES: CombatStyle[] = ['kinetic', 'energy', 'ordnance', 'drone'];

export function getDeepVoidModifiers(depth: number): DeepVoidModifierDef[] {
  const count = depth >= 30 ? 3 : depth >= 10 ? 2 : 1;
  const out: DeepVoidModifierDef[] = [];
  for (let i = 0; i < count; i++) {
    out.push(DEEP_VOID_MODIFIERS[(depth * 3 + i * 2) % DEEP_VOID_MODIFIERS.length]);
  }
  return out;
}

export function getDeepVoidEnemyId(depth: number): string {
  return `deep_void_d${Math.max(1, Math.floor(depth))}`;
}

export function parseDeepVoidDepth(enemyId: string): number | null {
  if (!enemyId.startsWith('deep_void_d')) return null;
  const n = Number(enemyId.slice('deep_void_d'.length));
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : null;
}

/** Deterministic procedural Deep-Void S26+ Boss encounter scaling cleanly to Depth 1, 10, 50, 100+! */
export function createDeepVoidEncounter(depth: number): EnemyDef {
  const d = Math.max(1, Math.floor(depth));
  const mods = getDeepVoidModifiers(d);
  let hpMult = 1;
  let shdMult = 1;
  let atkMult = 1;
  let defMult = 1;
  let spdMult = 1;
  let lootMult = 1;
  for (const m of mods) {
    if (m.hpMult) hpMult *= m.hpMult;
    if (m.shieldMult) shdMult *= m.shieldMult;
    if (m.atkMult) atkMult *= m.atkMult;
    if (m.defMult) defMult *= m.defMult;
    if (m.speedMult) spdMult *= m.speedMult;
    if (m.lootMult) lootMult *= m.lootMult;
  }

  // Anchors cleanly above the rebalanced Sector 25 Omega Emperor and scales exponentially to Depth 1..100+!
  const depthScale = Math.pow(1.18, d - 1);
  const s25HpScale = Math.pow(1.515, 11) * Math.pow(1.375, 13) * (1 + 22 * 0.045) * 4.6 * 1.45;
  const s25AtkScale = Math.pow(1.465, 11) * Math.pow(1.355, 13) * (1 + 22 * 0.03) * 1.28;
  const s25DefScale = Math.pow(1.40, 11) * Math.pow(1.33, 13);
  const maxHp = Math.round(200 * s25HpScale * DEEP_VOID_HP_TUNE * 1.18 * depthScale * hpMult);
  const maxShield = Math.round(92 * s25HpScale * DEEP_VOID_HP_TUNE * 1.18 * depthScale * shdMult);
  const attackPower = Math.round(18 * s25AtkScale * DEEP_VOID_ATK_TUNE * 1.12 * Math.pow(1.13, d - 1) * atkMult);
  const defense = Math.round(12 * s25DefScale * 3.0 * 1.12 * Math.pow(1.11, d - 1) * defMult);
  const creditsReward = Math.round(420000 * sectorCreditScale(24) * Math.pow(1.14, d - 1) * lootMult);
  const xpReward = Math.round(260000 * Math.pow(1.15, d - 1));

  return {
    id: getDeepVoidEnemyId(d),
    sectorId: 25 + d,
    orderIndex: 99,
    isBoss: true,
    name: `${VOID_TITLES[d % VOID_TITLES.length]} [Depth ${d}]`,
    title: `Deep-Void S${25 + d} • ${mods.map((m) => m.name).join(' + ')}`,
    level: 100 + d * 2,
    maxHp,
    maxShield,
    attackPower,
    attackInterval: Number(Math.max(0.95, 1.25 * spdMult).toFixed(2)),
    defense,
    xpReward,
    creditsReward,
    asset: VOID_ASSETS[d % VOID_ASSETS.length],
    phases: [
      `Phase I: Depth-${d} Rift Arrival`,
      `Phase II: ${mods[0]?.name ?? 'Void Surge'}`,
      `Phase III: Abyssal Overclock`,
    ],
    weakness: VOID_STYLES[d % VOID_STYLES.length],
    drops: [
      { itemId: 'omega_sovereign_alloy', chance: 1.0, minQty: 2 + Math.floor(d / 5), maxQty: 4 + Math.floor(d / 4) },
      { itemId: 'singularity_essence', chance: 0.85, minQty: 1, maxQty: 2 + Math.floor(d / 8) },
      { itemId: 'omega_blueprint', chance: 0.45, minQty: 1, maxQty: 1 },
    ],
  };
}

// ==================== 3. ENGINEERING MASTERY WEB (12 NODES + 4 GAMEPLAY-CHANGING KEYSTONES) ====================

export interface MasteryWebNodeDef {
  id: string;
  branch: 'artillery' | 'aegis' | 'industry' | 'armada';
  name: string;
  shortTag: string;
  isKeystone: boolean;
  costCores: number;
  requires: string[]; // empty = connects directly to Central Core
  x: number; // 0..100 SVG web coords
  y: number;
  accent: string;
  summary: string;
  tradeoff?: string;
}

export const MASTERY_WEB_NODES: MasteryWebNodeDef[] = [
  // Branch 1: Artillery (Top-Left, Crimson)
  {
    id: 'art_calib',
    branch: 'artillery',
    name: 'Ballistic Harmonic Calibration',
    shortTag: '+12% ATK',
    isKeystone: false,
    costCores: 1,
    requires: [],
    x: 37,
    y: 37,
    accent: '#f45b69',
    summary: '+12% Flagship Attack Power across all Weapon Styles.',
  },
  {
    id: 'art_pen',
    branch: 'artillery',
    name: 'Hyper-Velocity Precision',
    shortTag: '+6% CRIT',
    isKeystone: false,
    costCores: 2,
    requires: ['art_calib'],
    x: 26,
    y: 26,
    accent: '#f45b69',
    summary: '+6% Critical Strike Chance & +8% Attack Power.',
  },
  {
    id: 'ks_overclock_salvo',
    branch: 'artillery',
    name: 'KEYSTONE: Overclock Salvo',
    shortTag: 'OVERCLOCK SALVO',
    isKeystone: true,
    costCores: 3,
    requires: ['art_pen'],
    x: 15,
    y: 16,
    accent: '#fb7185',
    summary: '+45% Attack Power & +12% Critical Chance.',
    tradeoff: 'Tradeoff: -18% Max Deflector Shield.',
  },

  // Branch 2: Aegis (Top-Right, Cyan)
  {
    id: 'aeg_plate',
    branch: 'aegis',
    name: 'Composite Bulkhead Webbing',
    shortTag: '+15% HP',
    isKeystone: false,
    costCores: 1,
    requires: [],
    x: 63,
    y: 37,
    accent: '#38bdf8',
    summary: '+15% Max Hull HP & +12% Armor Defense.',
  },
  {
    id: 'aeg_regen',
    branch: 'aegis',
    name: 'Harmonic Capacitor Flow',
    shortTag: '+20% SHD REGEN',
    isKeystone: false,
    costCores: 2,
    requires: ['aeg_plate'],
    x: 74,
    y: 26,
    accent: '#38bdf8',
    summary: '+16% Max Shield & +20% Shield Regen/sec.',
  },
  {
    id: 'ks_bastion_harmonic',
    branch: 'aegis',
    name: 'KEYSTONE: Bastion Harmonic',
    shortTag: 'BASTION HARMONIC',
    isKeystone: true,
    costCores: 3,
    requires: ['aeg_regen'],
    x: 85,
    y: 16,
    accent: '#22d3ee',
    summary: '+55% Max Shield & +35% Shield Regen/sec.',
    tradeoff: 'Tradeoff: -10% Weapon Fire Rate.',
  },

  // Branch 3: Industry (Bottom-Left, Amber)
  {
    id: 'ind_drill',
    branch: 'industry',
    name: 'Resonant Extraction Optics',
    shortTag: '+10% SPD',
    isKeystone: false,
    costCores: 1,
    requires: [],
    x: 37,
    y: 62,
    accent: '#f6c445',
    summary: '+10% Global Action Speed across all 50 Skills.',
  },
  {
    id: 'ind_yield',
    branch: 'industry',
    name: 'Molecular Matter Duplicator',
    shortTag: '+8% 2× YIELD',
    isKeystone: false,
    costCores: 2,
    requires: ['ind_drill'],
    x: 26,
    y: 71,
    accent: '#f6c445',
    summary: '+8% Double Resource Output across Skills.',
  },
  {
    id: 'ks_industrial_singularity',
    branch: 'industry',
    name: 'KEYSTONE: Industrial Singularity',
    shortTag: 'IND. SINGULARITY',
    isKeystone: true,
    costCores: 3,
    requires: ['ind_yield'],
    x: 15,
    y: 80,
    accent: '#fbbf24',
    summary: '+28% Action Speed & +20% Double Resource Output.',
    tradeoff: 'Tradeoff: -10% Attack Power (Pure Industrial Mastery).',
  },

  // Branch 4: Armada & Logistics (Bottom-Right, Emerald)
  {
    id: 'log_broker',
    branch: 'armada',
    name: 'Galactic Clearinghouse Link',
    shortTag: '+12% LOOT',
    isKeystone: false,
    costCores: 1,
    requires: [],
    x: 63,
    y: 62,
    accent: '#34d399',
    summary: '+12% Loot & Credit Yield from Combat and Operations.',
  },
  {
    id: 'log_xp',
    branch: 'armada',
    name: 'Neural Fleet Telemetry',
    shortTag: '+15% XP',
    isKeystone: false,
    costCores: 2,
    requires: ['log_broker'],
    x: 74,
    y: 71,
    accent: '#34d399',
    summary: '+15% Global Skill & Combat XP Gain.',
  },
  {
    id: 'ks_armada_nexus',
    branch: 'armada',
    name: 'KEYSTONE: Armada Nexus',
    shortTag: 'ARMADA NEXUS',
    isKeystone: true,
    costCores: 3,
    requires: ['log_xp'],
    x: 85,
    y: 80,
    accent: '#4ade80',
    summary: 'Doubles Armada Wingman & Formation bonuses (2.0×) + +25% Loot & Credit Yield.',
  },
];

export const MASTERY_WEB_NODE_MAP: Record<string, MasteryWebNodeDef> = Object.fromEntries(
  MASTERY_WEB_NODES.map((n) => [n.id, n])
);

export interface MasteryWebComputedBonuses {
  attackPct: number;
  critPct: number;
  hpPct: number;
  defensePct: number;
  shieldPct: number;
  shieldRegenPct: number;
  fireRatePct: number;
  speedPct: number;
  doubleOutputPct: number;
  xpPct: number;
  lootPct: number;
  armadaBonusMult: number;
}

export function computeMasteryWebBonuses(unlockedNodes: string[] | undefined): MasteryWebComputedBonuses {
  const set = new Set(unlockedNodes ?? []);
  let attackPct = 0;
  let critPct = 0;
  let hpPct = 0;
  let defensePct = 0;
  let shieldPct = 0;
  let shieldRegenPct = 0;
  let fireRatePct = 0;
  let speedPct = 0;
  let doubleOutputPct = 0;
  let xpPct = 0;
  let lootPct = 0;
  let armadaBonusMult = 1.0;

  if (set.has('art_calib')) attackPct += 0.12;
  if (set.has('art_pen')) { critPct += 0.06; attackPct += 0.08; }
  if (set.has('ks_overclock_salvo')) { attackPct += 0.45; critPct += 0.12; shieldPct -= 0.18; }

  if (set.has('aeg_plate')) { hpPct += 0.15; defensePct += 0.12; }
  if (set.has('aeg_regen')) { shieldPct += 0.16; shieldRegenPct += 0.20; }
  if (set.has('ks_bastion_harmonic')) { shieldPct += 0.55; shieldRegenPct += 0.35; fireRatePct -= 0.10; }

  if (set.has('ind_drill')) speedPct += 0.10;
  if (set.has('ind_yield')) doubleOutputPct += 0.08;
  if (set.has('ks_industrial_singularity')) { speedPct += 0.28; doubleOutputPct += 0.20; attackPct -= 0.10; }

  if (set.has('log_broker')) lootPct += 0.12;
  if (set.has('log_xp')) xpPct += 0.15;
  if (set.has('ks_armada_nexus')) { armadaBonusMult = 2.0; lootPct += 0.25; }

  return {
    attackPct,
    critPct,
    hpPct,
    defensePct,
    shieldPct,
    shieldRegenPct,
    fireRatePct,
    speedPct,
    doubleOutputPct,
    xpPct,
    lootPct,
    armadaBonusMult,
  };
}

// ==================== 4. VETERAN IDENTITY & NG+ CHALLENGE PROTOCOLS ====================

export interface ChallengeProtocolDef {
  id: ChallengeProtocolId;
  name: string;
  accent: string;
  prestigeRewardBonusPct: number;
  ruleSummary: string;
}

export const CHALLENGE_PROTOCOLS: ChallengeProtocolDef[] = [
  {
    id: 'proto_pure_barter',
    name: 'Pure Barter Protocol',
    accent: '#34d399',
    prestigeRewardBonusPct: 25,
    ruleSummary: 'Cash Market purchases disabled — rely exclusively on Extraction, Crafting, Salvage & Barter Outposts. +25% Endgame Rewards.',
  },
  {
    id: 'proto_glass_cannon',
    name: 'Glass Cannon Protocol',
    accent: '#f45b69',
    prestigeRewardBonusPct: 30,
    ruleSummary: '+35% Flagship Attack Power, but -40% Max Hull HP & Max Deflector Shield. +30% Endgame Rewards.',
  },
  {
    id: 'proto_boss_rush',
    name: 'Boss Rush Protocol',
    accent: '#f6c445',
    prestigeRewardBonusPct: 30,
    ruleSummary: 'All Bosses deal +20% damage with +35% HP, but drop +45% bonus Boss Credits & Loot. +30% Endgame Rewards.',
  },
  {
    id: 'proto_light_hull',
    name: 'Light-Hull Protocol',
    accent: '#38bdf8',
    prestigeRewardBonusPct: 35,
    ruleSummary: 'Stripped light-frame combat calibration: +20% Crit & Action Speed, -30% Max Hull HP. +35% Endgame Rewards.',
  },
];

export const CHALLENGE_PROTOCOL_MAP: Record<ChallengeProtocolId, ChallengeProtocolDef> = Object.fromEntries(
  CHALLENGE_PROTOCOLS.map((p) => [p.id, p])
) as Record<ChallengeProtocolId, ChallengeProtocolDef>;

export function getProtocolRewardMult(active: ChallengeProtocolId[] | undefined): number {
  let bonus = 0;
  for (const id of active ?? []) {
    bonus += (CHALLENGE_PROTOCOL_MAP[id]?.prestigeRewardBonusPct ?? 0) / 100;
  }
  return Number((1 + bonus).toFixed(2));
}

export function getVeteranRankTitle(params: {
  highestSectorBossCleared: number;
  deepVoidMaxDepth: number;
  endlessBestWave: number;
  megaStages: number;
}): { title: string; badgeColor: string } {
  if (params.deepVoidMaxDepth >= 25 || params.endlessBestWave >= 50) {
    return { title: 'OMEGA SINGULARITY ARCHITECT', badgeColor: '#67e8f9' };
  }
  if (params.deepVoidMaxDepth >= 10 || params.megaStages >= 12) {
    return { title: 'DEEP-VOID SOVEREIGN', badgeColor: '#c084fc' };
  }
  if (params.highestSectorBossCleared >= 25 || params.megaStages >= 6) {
    return { title: 'HORIZON PROTOCOL CHAMPION', badgeColor: '#f6c445' };
  }
  if (params.highestSectorBossCleared >= 10) {
    return { title: 'MID-RIM FLEET ADMIRAL', badgeColor: '#38bdf8' };
  }
  if (params.highestSectorBossCleared >= 3) {
    return { title: 'FRONTIER VANGUARD CAPTAIN', badgeColor: '#34d399' };
  }
  return { title: 'STARWRIGHT PIONEER', badgeColor: '#cbd5e1' };
}

export function createInitialPhase6State(hullTier = 1): Phase6EndgameState {
  const hullDef = HULL_TIERS[Math.max(0, Math.min(HULL_TIERS.length - 1, hullTier - 1))];
  return {
    megastructures: {
      dyson_swarm: 0,
      orbital_shipyard: 0,
      hyper_relay: 0,
    },
    deepVoidMaxDepth: 0,
    deepVoidSelectedDepth: 1,
    deepVoidClears: 0,
    voidEssence: 0,
    endlessBestWave: 0,
    endlessMilestoneClaimed: 0,
    activeEndless: null,
    masteryCoresTotal: 2, // 2 starter calibration cores so commanders can experience the Mastery Web immediately upon opening!
    unlockedMasteryNodes: [],
    activeProtocols: [],
    hullRegistry: [
      {
        hullTier,
        hullName: hullDef?.name ?? 'Mk-I Scrap Prospector',
        commissionedAt: Date.now(),
      },
    ],
  };
}

// ==================== 5. BLUEPRINT CARD & SHARE CODES (SW1-...) ====================

export interface SharedBlueprintCard {
  v: 1;
  name: string;
  reg: string;
  hull: number;
  paint: ShipPaintScheme;
  doctrine: StartingDoctrineId;
  parts: Partial<Record<ShipModuleFamily, string>>;
  grid: Record<number, ReactorGridCellKind>;
  mastery: string[];
  protocols: ChallengeProtocolId[];
  megas: Record<MegastructureId, number>;
  colonies: number;
  sector: number;
  voidDepth: number;
  endlessWave: number;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64: string): string {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeBlueprintShareCode(card: SharedBlueprintCard): string {
  return `SW1-${toBase64Url(JSON.stringify(card))}`;
}

export function decodeBlueprintShareCode(code: string): SharedBlueprintCard | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('SW1-')) return null;
    const json = fromBase64Url(trimmed.slice(4));
    const parsed = JSON.parse(json) as Partial<SharedBlueprintCard>;
    if (!parsed || parsed.v !== 1 || typeof parsed.name !== 'string' || typeof parsed.hull !== 'number') {
      return null;
    }
    return {
      v: 1,
      name: parsed.name.slice(0, 32),
      reg: String(parsed.reg ?? 'NX-7401').slice(0, 12),
      hull: Math.max(1, Math.min(10, Math.round(parsed.hull))),
      paint: parsed.paint ?? 'default',
      doctrine: parsed.doctrine ?? 'prospector',
      parts: parsed.parts ?? {},
      grid: parsed.grid ?? {},
      mastery: Array.isArray(parsed.mastery) ? parsed.mastery.filter((id) => Boolean(MASTERY_WEB_NODE_MAP[id])) : [],
      protocols: Array.isArray(parsed.protocols)
        ? parsed.protocols.filter((id) => Boolean(CHALLENGE_PROTOCOL_MAP[id]))
        : [],
      megas: {
        dyson_swarm: Number(parsed.megas?.dyson_swarm ?? 0),
        orbital_shipyard: Number(parsed.megas?.orbital_shipyard ?? 0),
        hyper_relay: Number(parsed.megas?.hyper_relay ?? 0),
      },
      colonies: Number(parsed.colonies ?? 0),
      sector: Number(parsed.sector ?? 0),
      voidDepth: Number(parsed.voidDepth ?? 0),
      endlessWave: Number(parsed.endlessWave ?? 0),
    };
  } catch {
    return null;
  }
}
