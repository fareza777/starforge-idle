import { EscortDroneSlot } from '../../types/game';
import { ITEMS, SKILL_MAP, SKILLS } from '../../data/skills';
import { ACHIEVEMENTS } from '../../data/questsAndAchievements';
import { createRandomAnomaly } from '../../data/starmapData';
import {
  LOGISTICS_XP_PER_UNIT,
  logisticsPremium,
  logisticsRate,
  masteryPoolCap,
  POOL_GAIN_RATIO,
  researchPointsForAction,
} from '../../data/progression';
import { SimContext, SimDraft, grantSkillXp, pushPopup } from './draft';
import { getActionModifiers, isSkillUnlockedPure, resolveRecipe } from './modifiers';
import type { StepEnv } from './skillStep';

const POPUP_TTL_MS = 3600;
const STAGE_DROP_TTL_MS = 2100;
const RARE_BANNER_TTL_MS = 5200;
const VFX_TTL_MS = 1400;
const TELEMETRY_WINDOW_MS = 600000;
const OUT_OF_COMBAT_HULL_REGEN = 0.04;

export function stepAnomalies(d: SimDraft, nowMs: number): void {
  const alive = d.sectorAnomalies.filter((a) => a.expiresAt > nowMs);
  if (alive.length !== d.sectorAnomalies.length) d.sectorAnomalies = alive;
  if (nowMs >= d.nextAnomalyAt && d.sectorAnomalies.length < 2) {
    const highestUnlocked = Math.min(25, d.highestSectorBossCleared + 1);
    d.sectorAnomalies = [...d.sectorAnomalies, createRandomAnomaly(highestUnlocked, nowMs, d.sectorAnomalies.map((a) => a.sectorId))];
    d.nextAnomalyAt = nowMs + 42000 + Math.floor(Math.random() * 24000);
  }
}

export function pruneTransient(d: SimDraft, nowMs: number): void {
  if (d.lootPopups.some((p) => nowMs - p.createdAt > POPUP_TTL_MS)) d.lootPopups = d.lootPopups.filter((p) => nowMs - p.createdAt <= POPUP_TTL_MS);
  if (d.stageLootDrops.some((x) => nowMs - x.timestamp > STAGE_DROP_TTL_MS)) d.stageLootDrops = d.stageLootDrops.filter((x) => nowMs - x.timestamp <= STAGE_DROP_TTL_MS);
  if (d.rareDropBanner && nowMs - d.rareDropBanner.timestamp > RARE_BANNER_TTL_MS) d.rareDropBanner = null;
  if (d.vfxQueue.some((v) => nowMs - v.timestamp > VFX_TTL_MS)) d.vfxQueue = d.vfxQueue.filter((v) => nowMs - v.timestamp <= VFX_TTL_MS);
  if (d.telemetry.length > 0 && nowMs - d.telemetry[0].timestamp > TELEMETRY_WINDOW_MS) d.telemetry = d.telemetry.filter((t) => nowMs - t.timestamp <= TELEMETRY_WINDOW_MS);
}

export function stepPassiveRegen(d: SimDraft, env: StepEnv): void {
  if (d.activeCombat) return;
  const { shipStats, dtSec } = env;
  if (d.ship.currentShield < shipStats.maxShield || d.ship.currentHp < shipStats.maxHp) {
    d.ship = {
      ...d.ship,
      currentShield: Math.min(shipStats.maxShield, d.ship.currentShield + shipStats.shieldRegenPerSec * dtSec),
      currentHp: Math.min(shipStats.maxHp, d.ship.currentHp + shipStats.maxHp * OUT_OF_COMBAT_HULL_REGEN * dtSec),
    };
  }
}

/** Escort drones run their own operations in parallel (primary recipe, salvage fallback; no vein depletion). */
export function stepDrones(d: SimDraft, ctx: SimContext, env: StepEnv): void {
  if (d.escortDrones.length === 0) return;
  const droneEff = (0.72 + Math.min(0.45, (d.skills.drone_warfare?.level ?? 1) * 0.005)) * (1 + (env.researchNodes.res_drone_ai ?? 0) * 0.05);
  const next: EscortDroneSlot[] = [];
  for (const dr of d.escortDrones) {
    const sk = SKILL_MAP[dr.skillId];
    const act = sk?.actions.find((a) => a.id === dr.actionId);
    if (!sk || !act) continue;
    const mods = getActionModifiers(sk, act, d.skills[sk.id], env.shipStats, env.researchNodes, droneEff);
    const dur = Math.max(0.85, mods.duration);
    const nextEl = dr.elapsed + env.dtSec;
    if (nextEl < dur) {
      next.push({ ...dr, elapsed: nextEl, duration: dur });
      continue;
    }
    const overflow = Math.min(nextEl - dur, dur * 0.5);
    const paid = resolveRecipe(d.inventory, act, 0);
    if (!paid) {
      next.push({ ...dr, elapsed: overflow, duration: dur });
      continue;
    }
    const inv = { ...d.inventory };
    if (paid.cost && Math.random() >= mods.preserveChance) {
      for (const c of paid.cost) inv[c.itemId] = Math.max(0, (inv[c.itemId] ?? 0) - c.qty);
    }
    if (act.outputItemId) {
      const q = (act.outputQty ?? 1) * (Math.random() < mods.doubleChance ? 2 : 1);
      inv[act.outputItemId] = (inv[act.outputItemId] ?? 0) + q;
    }
    d.inventory = inv;
    const gXp = Math.round(act.xp * mods.xpMult);
    const gCr = Math.round(act.creditsReward * mods.creditMult);
    d.credits += gCr;
    grantSkillXp(d, ctx, sk.id, gXp, env.nowMs);
    const sp = d.skills[sk.id];
    const mxp = Math.round(act.masteryXp * mods.masteryXpMult);
    d.skills = {
      ...d.skills,
      [sk.id]: {
        ...sp,
        masteryPoolXp: Math.min(masteryPoolCap(sk), sp.masteryPoolXp + Math.round(mxp * POOL_GAIN_RATIO)),
        actionMastery: { ...sp.actionMastery, [act.id]: (sp.actionMastery[act.id] ?? 0) + mxp },
      },
    };
    if (sk.category === 'science') d.researchPoints += researchPointsForAction(act);
    d.stats = { ...d.stats, totalActionsCompleted: d.stats.totalActionsCompleted + 1, totalCreditsEarned: d.stats.totalCreditsEarned + gCr };
    next.push({ ...dr, elapsed: overflow, duration: dur, sessionCycles: dr.sessionCycles + 1 });
  }
  d.escortDrones = next;
}

/** Operations logistics: each configured route ships surplus above its reserve at a premium. */
export function stepLogistics(d: SimDraft, ctx: SimContext, env: StepEnv, slots: number): void {
  if (d.logisticsRoutes.length === 0 || slots <= 0) return;
  const rate = logisticsRate(d.skills.cargo_logistics?.level ?? 1);
  const premium = logisticsPremium(d.skills.trade_brokerage?.level ?? 1);
  let touched = false;
  const routes = d.logisticsRoutes.map((r) => {
    if (!r.itemId || r.slot >= slots) return r;
    const item = ITEMS[r.itemId];
    if (!item) return r;
    touched = true;
    const progress = r.progress + rate * env.dtSec;
    const units = Math.floor(progress);
    if (units <= 0) return { ...r, progress };
    const available = Math.max(0, (d.inventory[r.itemId] ?? 0) - r.reserve);
    const sold = Math.min(units, available);
    if (sold <= 0) return { ...r, progress: progress - units };
    const cr = Math.round(item.sellValue * premium * sold);
    d.inventory = { ...d.inventory, [r.itemId]: (d.inventory[r.itemId] ?? 0) - sold };
    d.credits += cr;
    d.stats = { ...d.stats, totalCreditsEarned: d.stats.totalCreditsEarned + cr };
    grantSkillXp(d, ctx, 'trade_brokerage', sold * LOGISTICS_XP_PER_UNIT, env.nowMs);
    grantSkillXp(d, ctx, 'cargo_logistics', sold * LOGISTICS_XP_PER_UNIT, env.nowMs);
    return { ...r, progress: progress - units, soldTotal: r.soldTotal + sold, creditsTotal: r.creditsTotal + cr };
  });
  if (touched) d.logisticsRoutes = routes;
}

export function checkAchievements(d: SimDraft, ctx: SimContext, nowMs: number): void {
  const proxy = {
    stats: d.stats,
    highestSectorBossCleared: d.highestSectorBossCleared,
    ship: d.ship,
    unlockedSkillCount: SKILLS.filter((sk) => isSkillUnlockedPure(d, sk.id)).length,
    totalSkillLevel: Object.values(d.skills).reduce((a, b) => a + b.level, 0),
  };
  for (const ach of ACHIEVEMENTS) {
    if (d.unlockedAchievements.includes(ach.id) || !ach.check(proxy)) continue;
    d.unlockedAchievements = [...d.unlockedAchievements, ach.id];
    d.credits += ach.rewardCredits;
    pushPopup(d, ctx, `ACHIEVEMENT: ${ach.title} (+${ach.rewardCredits.toLocaleString()} CR)`, '#fbbf24', nowMs, 5);
    const desk = (window as unknown as { starforgeDesktop?: { unlockAchievement: (id: string) => void } }).starforgeDesktop;
    desk?.unlockAchievement(ach.steamId);
  }
}
