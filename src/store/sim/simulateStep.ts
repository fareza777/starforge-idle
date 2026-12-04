import type { GameState } from '../useGameStore';
import { computeShipStats } from './shipStats';
import { createDraft, diffDraft, SimContext, SimDraft } from './draft';
import { stepActiveSkill, StepEnv } from './skillStep';
import { stepCombat } from './combatStep';
import { checkAchievements, pruneTransient, stepAnomalies, stepDrones, stepEconomy, stepLogistics, stepPassiveRegen } from './backgroundStep';
import { stepStrongholds } from './strongholdStep';
import { stepEndgame } from './endgameStep';
import { getLogisticsSlotCount } from './modifiers';
import { computeDisciplineEffectsCached } from '../../data/disciplineEffects';

/**
 * Advances the whole game world by `dtSec` of simulated time ending at `nowMs`.
 * Pure with respect to the store: reads `st`, writes only into `d`.
 * Used by the live 60fps tick, the background catch-up and offline progress alike.
 */
export function stepInto(st: GameState, d: SimDraft, dtSec: number, nowMs: number, ctx: SimContext): void {
  const shipStats = computeShipStats({
    ship: d.ship,
    skills: d.skills,
    inventory: d.inventory,
    highestSectorBossCleared: d.highestSectorBossCleared,
    enemyKillCounts: d.enemyKillCounts,
    ownedParts: d.ownedParts,
    combatStyle: d.combatStyle,
    combatStance: st.combatStance,
    directives: st.directives,
    starNodes: st.starNodes,
    selectedSectorId: st.selectedSectorId,
    equippedParts: st.equippedParts,
    ascensionPerks: st.ascensionPerks,
    unlockedHulls: st.unlockedHulls,
    armada: st.armada,
    reactorGrid: st.reactorGrid,
    endgame: d.endgame,
    story: st.story,
  });
  const disciplineFx = computeDisciplineEffectsCached(d.skills);
  const env: StepEnv = {
    dtSec,
    nowMs,
    shipStats,
    researchNodes: st.researchNodes,
    burstChargeMult: (1 + (st.ascensionPerks?.asc_overdrive_charge ?? 0) * 0.25) * disciplineFx.overdriveChargeMult,
    autoAdvanceQueue: st.autopilot?.autoAdvanceQueue ?? true,
    disciplineFx,
  };

  stepAnomalies(d, nowMs);
  if (!ctx.silent) pruneTransient(d, nowMs);
  stepPassiveRegen(d, env);
  stepActiveSkill(d, ctx, env);
  stepCombat(d, ctx, env, st);
  stepDrones(d, ctx, env);
  stepEconomy(d, ctx, env);
  stepStrongholds(d, ctx, env);
  stepEndgame(d, ctx, env);
  if (d.logisticsRoutes.length > 0) {
    stepLogistics(d, ctx, env, getLogisticsSlotCount({ skills: d.skills, highestSectorBossCleared: d.highestSectorBossCleared, ship: d.ship, researchNodes: st.researchNodes }));
  }
  if (ctx.checkAchievements) checkAchievements(d, ctx, nowMs);
}

export function simulateStep(st: GameState, dtSec: number, nowMs: number, ctx: SimContext): Partial<GameState> | null {
  const d = createDraft(st);
  stepInto(st, d, dtSec, nowMs, ctx);
  return diffDraft(st, d);
}
