import { ResourceCost, SkillActionDef, SkillDef, SkillProgress } from '../../types/game';
import { SKILL_MAP } from '../../data/skills';
import {
  masteryEffects,
  masteryLevelFromXp,
  masteryPoolCap,
  poolBonuses,
} from '../../data/progression';
import type { ShipComputedStats } from './shipStats';
import type { ComputedDisciplineEffects } from '../../data/disciplineEffects';

interface UnlockInput {
  skills: Record<string, SkillProgress>;
  highestSectorBossCleared: number;
  ship: { hullTier: number };
}

export function isSkillUnlockedPure(st: UnlockInput, skillId: string): boolean {
  const sk = SKILL_MAP[skillId];
  if (!sk) return false;
  const req = sk.unlockReq;
  if (req.type === 'starter') return true;
  if (req.type === 'skill_level' && req.skillId && req.level) return (st.skills[req.skillId]?.level ?? 1) >= req.level;
  if (req.type === 'sector_boss' && req.sectorId) return st.highestSectorBossCleared >= req.sectorId;
  if (req.type === 'hull_tier' && req.hullTier) return st.ship.hullTier >= req.hullTier;
  return false;
}

export interface ActionModifiers {
  masteryLevel: number;
  duration: number;
  doubleChance: number;
  preserveChance: number;
  xpMult: number;
  creditMult: number;
  masteryXpMult: number;
}

/** Effective numbers for one operation: ship stats + action mastery + skill pool + research. */
export function getActionModifiers(
  skill: SkillDef,
  action: SkillActionDef,
  sp: SkillProgress | undefined,
  shipStats: ShipComputedStats,
  researchNodes: Record<string, number>,
  speedEfficiency = 1,
  disciplineFx?: ComputedDisciplineEffects
): ActionModifiers {
  const masteryLevel = masteryLevelFromXp(sp?.actionMastery?.[action.id] ?? 0, action.masteryXp);
  const me = masteryEffects(masteryLevel);
  const pb = poolBonuses(sp?.masteryPoolXp ?? 0, masteryPoolCap(skill));
  const hasInputs = Boolean(action.inputs?.length || action.altInputs?.length);
  const catSpeedBonus =
    skill.category === 'fabrication' || skill.category === 'science'
      ? disciplineFx?.fabSpeedBonus ?? 0
      : 0;
  const catDoubleBonus = skill.category === 'extraction' ? disciplineFx?.extractionDoubleBonus ?? 0 : 0;
  const catPreserveBonus = skill.category === 'fabrication' ? disciplineFx?.fabPreserveBonus ?? 0 : 0;
  const speed = (shipStats.actionSpeedMult + me.speedPct + pb.speedPct + catSpeedBonus) * speedEfficiency;
  return {
    masteryLevel,
    duration: Math.max(0.65, action.baseTime / speed),
    doubleChance: Math.min(0.9, shipStats.doubleOutputChance + me.doublePct + pb.doublePct + catDoubleBonus),
    preserveChance: hasInputs
      ? Math.min(0.55, me.preservePct + pb.preservePct + (researchNodes.res_material_saver ?? 0) * 0.02 + catPreserveBonus)
      : 0,
    xpMult: shipStats.xpMult + pb.xpPct,
    creditMult: shipStats.lootBonusMult + pb.lootPct,
    masteryXpMult: 1 + (researchNodes.res_mastery_accel ?? 0) * 0.06 + (disciplineFx?.masteryXpBonusPct ?? 0),
  };
}

export function canAfford(inventory: Record<string, number>, cost: ResourceCost[] | undefined): boolean {
  if (!cost) return true;
  return cost.every((c) => (inventory[c.itemId] ?? 0) >= c.qty);
}

/** Picks the recipe to pay with: the preferred one, else the other if only that is affordable. */
export function resolveRecipe(
  inventory: Record<string, number>,
  action: SkillActionDef,
  preferred: 0 | 1
): { recipe: 0 | 1; cost: ResourceCost[] | undefined } | null {
  const primary = action.inputs;
  const alt = action.altInputs;
  if (!primary || primary.length === 0) return { recipe: 0, cost: undefined };
  const order: (0 | 1)[] = preferred === 1 && alt ? [1, 0] : [0, 1];
  for (const r of order) {
    const cost = r === 1 ? alt : primary;
    if (cost && canAfford(inventory, cost)) return { recipe: r, cost };
  }
  return null;
}

export function getLogisticsSlotCount(st: UnlockInput & { researchNodes: Record<string, number> }): number {
  let slots = 0;
  if (isSkillUnlockedPure(st, 'trade_brokerage')) slots += 1;
  if (isSkillUnlockedPure(st, 'cargo_logistics')) slots += 1;
  if (slots > 0) slots += st.researchNodes.res_logistics ?? 0;
  return slots;
}
