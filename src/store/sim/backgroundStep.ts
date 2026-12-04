import { BarterOutpostId, EscortDroneSlot, TradeConvoySlot } from '../../types/game';
import { ITEMS, SKILL_MAP, SKILLS } from '../../data/skills';
import { ACHIEVEMENTS } from '../../data/questsAndAchievements';
import { createRandomAnomaly } from '../../data/starmapData';
import { computeConvoyEconomics, pickNextTradeEvent, TRADE_EVENT_MAP } from '../../data/economyPhase3';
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
import { uid } from './ids';
import type { StageLootDrop } from '../useGameStore';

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
  const droneEff =
    (0.72 + Math.min(0.45, (d.skills.drone_warfare?.level ?? 1) * 0.005) + (env.disciplineFx?.droneSpeedBonus ?? 0)) *
    (1 + (env.researchNodes.res_drone_ai ?? 0) * 0.05);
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
    const itemsConsumed: Record<string, number> = {};
    const itemsGained: Record<string, number> = {};
    if (paid.cost && Math.random() >= mods.preserveChance) {
      for (const c of paid.cost) {
        inv[c.itemId] = Math.max(0, (inv[c.itemId] ?? 0) - c.qty);
        itemsConsumed[c.itemId] = (itemsConsumed[c.itemId] ?? 0) + c.qty;
      }
    }
    if (act.outputItemId) {
      const q = (act.outputQty ?? 1) * (Math.random() < mods.doubleChance ? 2 : 1);
      inv[act.outputItemId] = (inv[act.outputItemId] ?? 0) + q;
      itemsGained[act.outputItemId] = (itemsGained[act.outputItemId] ?? 0) + q;
    }
    if (act.bonusDropId && Math.random() < (act.bonusDropChance ?? 0) * env.shipStats.lootBonusMult) {
      inv[act.bonusDropId] = (inv[act.bonusDropId] ?? 0) + 1;
      itemsGained[act.bonusDropId] = (itemsGained[act.bonusDropId] ?? 0) + 1;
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

    const sessionItems = { ...(dr.sessionItems ?? {}) };
    for (const [iid, q] of Object.entries(itemsGained)) sessionItems[iid] = (sessionItems[iid] ?? 0) + q;

    let lastDrop = dr.lastDrop;
    const itemEntries = Object.entries(itemsGained);
    if (itemEntries.length > 0) {
      const [firstIid, firstQty] = itemEntries[0];
      const idef = ITEMS[firstIid];
      if (idef) lastDrop = { itemId: firstIid, label: idef.name, qty: firstQty, color: idef.color };
    }
    if (!ctx.silent) {
      d.telemetry = [
        ...d.telemetry,
        { timestamp: env.nowMs, xpGained: gXp, creditsGained: gCr, damageDealt: 0, itemsGained, itemsConsumed },
      ];
      const stageDrops: StageLootDrop[] = [];
      const summaryParts: string[] = [];
      for (const [iid, q] of itemEntries) {
        const idef = ITEMS[iid];
        if (!idef) continue;
        stageDrops.push({
          id: uid('ddrop'),
          itemId: iid,
          label: `D${dr.slotIndex + 1} · ${idef.name}`,
          qty: q,
          rarity: idef.rarity,
          color: '#34d399',
          source: 'skill',
          skillId: sk.id,
          timestamp: env.nowMs,
        });
        summaryParts.push(`+${q} ${idef.name}`);
      }
      if (gCr > 0) {
        summaryParts.push(`+${gCr} CR`);
      }
      if (stageDrops.length > 0) {
        d.stageLootDrops = [...d.stageLootDrops.slice(-18), ...stageDrops];
      }
      const msg = summaryParts.length > 0
        ? `DRONE #${dr.slotIndex + 1}: ${summaryParts.join(', ')} (+${gXp} XP)`
        : `DRONE #${dr.slotIndex + 1}: +${gXp} XP`;
      pushPopup(d, ctx, msg, '#34d399', env.nowMs, 3);
    }

    next.push({
      ...dr,
      elapsed: overflow,
      duration: dur,
      sessionCycles: dr.sessionCycles + 1,
      sessionItems,
      lastDrop,
    });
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
    pushPopup(d, ctx, `COMMENDATION UNLOCKED: ${ach.title} — Claim +${ach.rewardCredits.toLocaleString()} CR in Achievements`, '#fbbf24', nowMs, 5);
    const desk = (window as unknown as { starforgeDesktop?: { unlockAchievement: (id: string) => void } }).starforgeDesktop;
    desk?.unlockAchievement(ach.steamId);
  }
}


/**
 * Phase 3 Economy Simulation (runs live at 60fps AND during offline catch-up!):
 *  1. Rotates timed Galactic Trade Bulletin economic events cleanly.
 *  2. Advances Automated Trade Convoys (retired Hulls T1..T9 flying sector-to-sector arbitrage),
 *     depositing Credits, Brokerage/Logistics XP, and Outpost Standing on every docking cycle.
 */
export function stepEconomy(d: SimDraft, ctx: SimContext, env: StepEnv): void {
  const econ = d.economy;
  if (!econ) return;
  let nextEcon = econ;
  let changed = false;

  // 1. Timed Galactic Trade Bulletin Rotation
  if (env.nowMs >= econ.eventExpiresAt) {
    const nextEv = pickNextTradeEvent(econ.activeEventId);
    nextEcon = {
      ...nextEcon,
      activeEventId: nextEv.id,
      eventExpiresAt: env.nowMs + nextEv.durationSec * 1000,
    };
    changed = true;
    pushPopup(d, ctx, `TRADE BULLETIN: ${nextEv.title}`, nextEv.accent, env.nowMs, 4);
  }

  // 2. Automated Trade Convoys
  if (nextEcon.convoys.length > 0) {
    const brokerageLvl = d.skills.trade_brokerage?.level ?? 1;
    const logisticsLvl = d.skills.cargo_logistics?.level ?? 1;
    const nextConvoys: TradeConvoySlot[] = [];
    let convoyEarnedCr = 0;
    let convoyRuns = 0;
    let standingUpdated = false;
    const standingCopy = { ...nextEcon.outpostStanding };

    for (const cv of nextEcon.convoys) {
      const calc = computeConvoyEconomics({
        hullTier: cv.hullTier,
        fromSectorId: cv.fromSectorId,
        toSectorId: cv.toSectorId,
        itemId: cv.itemId,
        escorted: cv.escorted,
        activeEventId: nextEcon.activeEventId,
        brokerageLevel: brokerageLvl,
        logisticsLevel: logisticsLvl,
      });
      const dur = Math.max(8, calc.durationSec * (env.disciplineFx?.voyageTimeMult ?? 1));
      const nextProg = cv.progress + env.dtSec / dur;
      if (nextProg < 1) {
        nextConvoys.push({ ...cv, progress: nextProg, durationSec: dur });
        continue;
      }

      const completedCycles = Math.floor(nextProg);
      const remProg = nextProg - completedCycles;

      // Supply-Linked Convoy: consumes real Cargo Hold units for full arbitrage profit; falls back to modest Light Charter if out of stock!
      const stockHave = d.inventory[cv.itemId] ?? 0;
      const neededUnits = calc.batchUnits * completedCycles;
      const shippedUnits = Math.min(stockHave, neededUnits);
      const convoyBonusMult = 1 + (env.disciplineFx?.convoyProfitBonus ?? 0);
      let runCr = 0;
      if (shippedUnits > 0) {
        d.inventory = { ...d.inventory, [cv.itemId]: stockHave - shippedUnits };
        const fullFrac = shippedUnits / Math.max(1, neededUnits);
        runCr = Math.round(
          (calc.cargoHaulCredits * completedCycles * fullFrac +
            calc.charterCredits * completedCycles * (1 - fullFrac)) *
            convoyBonusMult
        );
      } else {
        runCr = Math.round(calc.charterCredits * completedCycles * convoyBonusMult);
      }

      // Smuggler Interception: chance to seize bonus contraband salvage on convoy docking
      if ((env.disciplineFx?.convoyBonusCargoChance ?? 0) > 0 && Math.random() < (env.disciplineFx?.convoyBonusCargoChance ?? 0)) {
        d.inventory = { ...d.inventory, salvage_scrap: (d.inventory.salvage_scrap ?? 0) + Math.max(1, cv.hullTier) };
      }

      convoyEarnedCr += runCr;
      convoyRuns += completedCycles;

      // Grant matching specialty Outpost Standing on each convoy docking (boosted by Fleet Diplomacy)
      const itemCat = ITEMS[cv.itemId]?.category;
      const targetOutpost: BarterOutpostId =
        itemCat === 'ration'
          ? 'verdant_bio'
          : itemCat === 'gas'
          ? 'cryo_syndicate'
          : itemCat === 'artifact'
          ? 'precursor_clearing'
          : 'salvage_guild';
      const standingGain = Math.max(1, Math.round(calc.standingPerRun * completedCycles * (env.disciplineFx?.standingGainMult ?? 1)));
      standingCopy[targetOutpost] = (standingCopy[targetOutpost] ?? 0) + standingGain;
      standingUpdated = true;

      nextConvoys.push({
        ...cv,
        progress: remProg,
        durationSec: dur,
        runsCompleted: cv.runsCompleted + completedCycles,
        totalCreditsEarned: cv.totalCreditsEarned + runCr,
      });
    }

    if (convoyEarnedCr > 0) {
      d.credits += convoyEarnedCr;
      d.stats = { ...d.stats, totalCreditsEarned: d.stats.totalCreditsEarned + convoyEarnedCr };
      grantSkillXp(d, ctx, 'trade_brokerage', Math.max(6, Math.round(convoyRuns * 18)), env.nowMs);
      grantSkillXp(d, ctx, 'cargo_logistics', Math.max(6, Math.round(convoyRuns * 14)), env.nowMs);
      if (!ctx.silent) {
        const evAccent = TRADE_EVENT_MAP[nextEcon.activeEventId]?.accent ?? '#f6c445';
        d.telemetry = [
          ...d.telemetry,
          { timestamp: env.nowMs, xpGained: convoyRuns * 32, creditsGained: convoyEarnedCr, damageDealt: 0, itemsGained: {}, itemsConsumed: {} },
        ];
        pushPopup(d, ctx, `CONVOY DOCKED: +${convoyEarnedCr.toLocaleString()} CR`, evAccent, env.nowMs, 4);
      }
    }

    nextEcon = {
      ...nextEcon,
      convoys: nextConvoys,
      outpostStanding: standingUpdated ? standingCopy : nextEcon.outpostStanding,
      totalConvoyCredits: nextEcon.totalConvoyCredits + convoyEarnedCr,
    };
    changed = true;
  }

  if (changed) d.economy = nextEcon;
}
