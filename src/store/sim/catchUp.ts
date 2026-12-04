import type { GameState, OfflineReport } from '../useGameStore';
import { SKILL_MAP } from '../../data/skills';
import { ENEMY_MAP } from '../../data/combat';
import { clampOfflineCargoGains, effectiveOfflineSeconds } from '../../data/progression';
import { computeDisciplineEffects } from '../../data/disciplineEffects';
import { createDraft, diffDraft, SimContext, SimDraft } from './draft';
import { stepInto } from './simulateStep';

/** Fixed simulation step for bulk catch-up (seconds). Overflow carries, so accuracy is kept. */
export const CATCH_UP_STEP_SEC = 0.2;
const CHUNK_BUDGET_MS = 14;
const ACHIEVEMENT_EVERY_STEPS = 300;

interface StoreApi {
  get: () => GameState;
  set: (patch: Partial<GameState>) => void;
}

function describeActivity(st: GameState): string {
  if (st.activeSkillTask) {
    const sk = SKILL_MAP[st.activeSkillTask.skillId];
    const act = sk?.actions.find((a) => a.id === st.activeSkillTask!.actionId);
    if (sk && act) return `${sk.name} · ${act.name}`;
  }
  if (st.activeCombat) return `Sector Combat · ${ENEMY_MAP[st.activeCombat.enemyId]?.name ?? 'Hostiles'}`;
  if (st.escortDrones.length > 0) return 'Escort Drone Operations';
  return 'Standby';
}

export function buildReport(
  before: GameState,
  after: SimDraft,
  seconds: number,
  cappedAtSec?: number,
  opts?: { effectiveSec?: number; cargoCapped?: boolean; cargoStackCap?: number }
): OfflineReport {
  const itemsGained: Record<string, number> = {};
  const itemsConsumed: Record<string, number> = {};
  const keys = new Set([...Object.keys(before.inventory), ...Object.keys(after.inventory)]);
  for (const k of keys) {
    const delta = (after.inventory[k] ?? 0) - (before.inventory[k] ?? 0);
    if (delta > 0) itemsGained[k] = delta;
    else if (delta < 0) itemsConsumed[k] = -delta;
  }
  let xpGained = 0;
  const levelsGained: { skillId: string; from: number; to: number }[] = [];
  for (const [sid, sp] of Object.entries(after.skills)) {
    const prev = before.skills[sid];
    if (!prev) continue;
    xpGained += sp.xp - prev.xp;
    if (sp.level > prev.level) levelsGained.push({ skillId: sid, from: prev.level, to: sp.level });
  }
  return {
    secondsAway: seconds,
    effectiveSec: opts?.effectiveSec,
    activityName: describeActivity(before),
    cyclesCompleted: after.stats.totalActionsCompleted - before.stats.totalActionsCompleted,
    xpGained,
    creditsGained: after.credits - before.credits,
    enemiesDefeated: after.stats.totalEnemiesDefeated - before.stats.totalEnemiesDefeated,
    itemsGained,
    itemsConsumed,
    levelsGained,
    researchGained: after.researchPoints - before.researchPoints,
    cappedAtSec,
    cargoCapped: opts?.cargoCapped,
    cargoStackCap: opts?.cargoStackCap,
    retreated: Boolean(before.activeCombat) && !after.activeCombat,
  };
}

/**
 * Re-plays `seconds` of away time using the tiered offline efficiency curve & Cargo Bay cap,
 * spread over animation frames so the UI stays responsive.
 */
export function runChunkedCatchUp(api: StoreApi, seconds: number, reason: 'offline' | 'background', cappedAtSec?: number): void {
  const before = api.get();
  if (before.catchUp || seconds <= 0) return;
  const draft = createDraft(before);
  const startFx = computeDisciplineEffects(before.skills);
  const baseSimSec = effectiveOfflineSeconds(seconds, reason);
  const simSeconds = reason === 'offline' || seconds > 180 ? baseSimSec * (1 + startFx.offlineYieldBonusPct) : baseSimSec;
  const totalSteps = Math.ceil(simSeconds / CATCH_UP_STEP_SEC);
  const startSimMs = Date.now() - simSeconds * 1000;
  let done = 0;
  api.set({ catchUp: { reason, totalSec: seconds, doneSec: 0 } });

  const runChunk = () => {
    try {
      const st = api.get();
      const t0 = performance.now();
      while (done < totalSteps && performance.now() - t0 < CHUNK_BUDGET_MS) {
        const ctx: SimContext = { silent: true, checkAchievements: done % ACHIEVEMENT_EVERY_STEPS === 0 };
        const dt = Math.min(CATCH_UP_STEP_SEC, simSeconds - done * CATCH_UP_STEP_SEC);
        done += 1;
        stepInto(st, draft, dt, startSimMs + done * CATCH_UP_STEP_SEC * 1000, ctx);
      }
      if (done < totalSteps) {
        const frac = done / Math.max(1, totalSteps);
        api.set({ catchUp: { reason, totalSec: seconds, doneSec: seconds * frac } });
        window.setTimeout(runChunk, 0);
        return;
      }
      stepInto(st, draft, 0, Date.now(), { silent: true, checkAchievements: true });

      // Enforce offline Cargo Hold per-item gain cap (only on real offline / long background sessions)
      let cargoCapped = false;
      let cargoStackCap: number | undefined;
      if (reason === 'offline' || seconds > 180) {
        const endFx = computeDisciplineEffects(draft.skills);
        const clamped = clampOfflineCargoGains(
          before.inventory,
          draft.inventory,
          draft.ship.hullTier,
          draft.ship.modules.cargo_pod ?? 0,
          1 + endFx.offlineCargoBonusPct
        );
        draft.inventory = clamped.inventory;
        cargoCapped = clamped.cargoCapped;
        cargoStackCap = clamped.cargoStackCap;
      }

      // Only write back what the replay itself changed (relative to where it started)
      const patch = diffDraft(before, draft) ?? {};
      const showReport = reason === 'offline' || seconds >= 60;
      api.set({
        ...patch,
        catchUp: null,
        offlineReport: showReport
          ? buildReport(before, draft, seconds, cappedAtSec, {
              effectiveSec: simSeconds,
              cargoCapped,
              cargoStackCap,
            })
          : st.offlineReport,
      });
    } catch {
      // Never leave the simulation permanently locked in catchUp state
      api.set({ catchUp: null });
    }
  };
  window.setTimeout(runChunk, 0);
}
