import { SkillActionDef, SkillDef } from '../types/game';

// =====================================================================================
// ACTION MASTERY (per operation, Lv 1..99) + SKILL MASTERY POOL (per discipline)
// =====================================================================================

export const MASTERY_MAX_LEVEL = 99;
const MASTERY_CURVE_MULT = 6;
const MASTERY_CURVE_EXP = 1.6;

/** Total action-mastery XP needed to reach `level` (scales with how much mastery the action grants). */
export function masteryXpForLevel(level: number, actionMasteryXp: number): number {
  const l = Math.max(1, Math.min(MASTERY_MAX_LEVEL, level));
  return Math.round(Math.max(1, actionMasteryXp) * MASTERY_CURVE_MULT * Math.pow(l - 1, MASTERY_CURVE_EXP));
}

export function masteryLevelFromXp(xp: number, actionMasteryXp: number): number {
  const unit = Math.max(1, actionMasteryXp) * MASTERY_CURVE_MULT;
  let lvl = Math.max(1, Math.min(MASTERY_MAX_LEVEL, 1 + Math.floor(Math.pow(Math.max(0, xp) / unit, 1 / MASTERY_CURVE_EXP))));
  // Snap to the rounded thresholds so this is an exact inverse of masteryXpForLevel
  while (lvl < MASTERY_MAX_LEVEL && xp >= masteryXpForLevel(lvl + 1, actionMasteryXp)) lvl += 1;
  while (lvl > 1 && xp < masteryXpForLevel(lvl, actionMasteryXp)) lvl -= 1;
  return lvl;
}

export interface MasteryEffects {
  speedPct: number; // shorter action duration
  doublePct: number; // extra double-output chance
  preservePct: number; // chance that inputs are not consumed
  veinBonus: number; // extra vein capacity (extraction)
}

export function masteryEffects(level: number): MasteryEffects {
  return {
    speedPct: level * 0.002,
    doublePct: level * 0.0015,
    preservePct: level >= 25 ? (level - 24) * 0.002 : 0,
    veinBonus: Math.floor(level / 5),
  };
}

/** Fraction of action mastery XP that also flows into the skill-wide pool. */
export const POOL_GAIN_RATIO = 0.5;

export function masteryPoolCap(skill: SkillDef): number {
  return skill.actions.reduce((acc, a) => acc + a.masteryXp, 0) * 150;
}

export interface PoolCheckpoint {
  pct: number;
  label: string;
  xpPct?: number;
  speedPct?: number;
  doublePct?: number;
  lootPct?: number;
  preservePct?: number;
}

export const POOL_CHECKPOINTS: PoolCheckpoint[] = [
  { pct: 0.1, label: '+5% Skill XP', xpPct: 0.05 },
  { pct: 0.25, label: '+5% Action Speed', speedPct: 0.05 },
  { pct: 0.5, label: '+5% Double Output', doublePct: 0.05 },
  { pct: 0.95, label: '+10% Credits & Loot, +5% Preserve', lootPct: 0.1, preservePct: 0.05 },
];

export interface PoolBonuses {
  xpPct: number;
  speedPct: number;
  doublePct: number;
  lootPct: number;
  preservePct: number;
}

export function poolBonuses(poolXp: number, cap: number): PoolBonuses {
  const ratio = cap > 0 ? poolXp / cap : 0;
  const out: PoolBonuses = { xpPct: 0, speedPct: 0, doublePct: 0, lootPct: 0, preservePct: 0 };
  for (const cp of POOL_CHECKPOINTS) {
    if (ratio < cp.pct) continue;
    out.xpPct += cp.xpPct ?? 0;
    out.speedPct += cp.speedPct ?? 0;
    out.doublePct += cp.doublePct ?? 0;
    out.lootPct += cp.lootPct ?? 0;
    out.preservePct += cp.preservePct ?? 0;
  }
  return out;
}

/** Pool XP required to push an action from its current mastery level to the next. */
export function poolCostForNextLevel(currentXp: number, action: SkillActionDef): number | null {
  const lvl = masteryLevelFromXp(currentXp, action.masteryXp);
  if (lvl >= MASTERY_MAX_LEVEL) return null;
  return Math.max(1, masteryXpForLevel(lvl + 1, action.masteryXp) - currentXp);
}

// =====================================================================================
// EXTRACTION VEINS — deposits deplete, re-scan, and sometimes surface as RICH veins
// =====================================================================================

export interface VeinState {
  hp: number;
  max: number;
  rich: boolean;
  respawnUntil: number; // epoch ms; > now while the deposit is being re-scanned
}

export function veinCapacity(tier: number, masteryLevel: number, researchRank: number): number {
  return 18 + tier * 3 + masteryEffects(masteryLevel).veinBonus + researchRank * 4;
}

export function veinRespawnMs(tier: number): number {
  return Math.round((4.5 + tier * 0.4) * 1000);
}

export function richVeinChance(researchRank: number): number {
  return 0.07 + researchRank * 0.02;
}

// =====================================================================================
// SCIENCE RESEARCH TREE — science disciplines generate Research Points (RP)
// =====================================================================================

export interface ResearchNodeDef {
  id: string;
  name: string;
  description: string;
  maxRank: number;
  baseCost: number;
  costMult: number;
  accent: string;
  requires?: string;
}

export const RESEARCH_NODES: ResearchNodeDef[] = [
  { id: 'res_deep_veins', name: 'Deep-Core Scanning', description: '+4 vein capacity per rank on every extraction deposit.', maxRank: 5, baseCost: 40, costMult: 1.9, accent: '#f59e0b' },
  { id: 'res_rich_veins', name: 'Resonant Geo-Mapping', description: '+2% chance per rank that a fresh deposit surfaces as a RICH vein (2× yield).', maxRank: 5, baseCost: 60, costMult: 1.9, accent: '#fbbf24', requires: 'res_deep_veins' },
  { id: 'res_material_saver', name: 'Lattice Recycling', description: '+2% chance per rank to preserve crafting inputs.', maxRank: 5, baseCost: 50, costMult: 1.85, accent: '#38bdf8' },
  { id: 'res_mastery_accel', name: 'Neural Drill Simulators', description: '+6% action mastery XP per rank.', maxRank: 5, baseCost: 70, costMult: 1.9, accent: '#a855f7' },
  { id: 'res_logistics', name: 'Autonomous Freight AI', description: '+1 Logistics Route slot per rank.', maxRank: 2, baseCost: 120, costMult: 2.4, accent: '#10b981' },
  { id: 'res_boss_analysis', name: 'Boss Pattern Analysis', description: '+6% damage against Sector Bosses per rank and +0.4s parry window.', maxRank: 5, baseCost: 90, costMult: 1.95, accent: '#f43f5e' },
  { id: 'res_drone_ai', name: 'Swarm Cognition', description: '+5% escort drone efficiency per rank.', maxRank: 5, baseCost: 80, costMult: 1.9, accent: '#34d399', requires: 'res_mastery_accel' },
  { id: 'res_offline_cap', name: 'Long-Range Telemetry Relay', description: '+4 hours to the offline progress cap per rank (base 8h, +1h per Hull Tier).', maxRank: 4, baseCost: 100, costMult: 2.1, accent: '#22d3ee' },
];

export const RESEARCH_MAP: Record<string, ResearchNodeDef> = Object.fromEntries(RESEARCH_NODES.map((n) => [n.id, n]));

export function researchCost(node: ResearchNodeDef, currentRank: number): number {
  return Math.round(node.baseCost * Math.pow(node.costMult, currentRank));
}

/** RP granted per completed science operation. */
export function researchPointsForAction(action: SkillActionDef): number {
  return 1 + Math.floor(action.tier / 2);
}

/** Progressive offline window: 8h base + 1h per Hull Tier above T1 + 4h per Telemetry Relay rank. */
export const BASE_OFFLINE_CAP_SEC = 8 * 3600;

export function offlineCapSec(researchNodes: Record<string, number>, hullTier = 1): number {
  const hullBonusSec = Math.max(0, hullTier - 1) * 3600;
  return BASE_OFFLINE_CAP_SEC + hullBonusSec + (researchNodes.res_offline_cap ?? 0) * 4 * 3600;
}

/**
 * Diminishing-return offline efficiency curve so brief breaks stay rewarding while half-day AFK
 * never explodes early-game Credits or skips Hull Tiers:
 *   - Brief tab switch (background <= 3m): 100%
 *   - 0..2h offline: 70% efficiency
 *   - 2..6h offline: 35% efficiency
 *   - 6h+ offline:   20% efficiency
 */
export function effectiveOfflineSeconds(rawSec: number, reason: 'offline' | 'background' = 'offline'): number {
  if (rawSec <= 0) return 0;
  if (reason === 'background' && rawSec <= 180) return rawSec;
  const tier1 = Math.min(rawSec, 2 * 3600);
  const tier2 = Math.min(Math.max(0, rawSec - 2 * 3600), 4 * 3600);
  const tier3 = Math.max(0, rawSec - 6 * 3600);
  return tier1 * 0.70 + tier2 * 0.35 + tier3 * 0.20;
}

/** Max units gained per item type during a single offline session (scales with Hull Tier & Cargo Pods). */
export function offlineCargoItemCap(hullTier: number, cargoPodLevel = 0, bonusMult = 1): number {
  return Math.round(120 * Math.pow(1.45, Math.max(0, hullTier - 1)) * (1 + Math.max(0, cargoPodLevel) * 0.12) * Math.max(1, bonusMult));
}

export function clampOfflineCargoGains(
  beforeInv: Record<string, number>,
  afterInv: Record<string, number>,
  hullTier: number,
  cargoPodLevel = 0,
  bonusMult = 1
): { inventory: Record<string, number>; cargoCapped: boolean; cargoStackCap: number } {
  const cargoStackCap = offlineCargoItemCap(hullTier, cargoPodLevel, bonusMult);
  let cargoCapped = false;
  let nextInv: Record<string, number> | null = null;
  for (const [itemId, afterQty] of Object.entries(afterInv)) {
    const beforeQty = beforeInv[itemId] ?? 0;
    const gain = afterQty - beforeQty;
    if (gain > cargoStackCap) {
      if (!nextInv) nextInv = { ...afterInv };
      nextInv[itemId] = beforeQty + cargoStackCap;
      cargoCapped = true;
    }
  }
  return { inventory: nextInv ?? afterInv, cargoCapped, cargoStackCap };
}

// =====================================================================================
// OPERATIONS LOGISTICS ROUTES — automated freight that sells surplus at a premium
// =====================================================================================

export interface LogisticsRoute {
  slot: number;
  itemId: string | null;
  reserve: number; // never sell below this stock
  progress: number; // fractional units accumulated
  soldTotal: number;
  creditsTotal: number;
}

export function logisticsPremium(tradeBrokerageLevel: number): number {
  return 1.0 + Math.min(0.28, tradeBrokerageLevel * 0.003);
}

/** Units shipped per second on one route. */
export function logisticsRate(cargoLogisticsLevel: number): number {
  return (6 + cargoLogisticsLevel * 0.2) / 60;
}

export const LOGISTICS_XP_PER_UNIT = 2;
