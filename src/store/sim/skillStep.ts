import { SkillActionDef, SkillDef } from '../../types/game';
import { ITEMS, levelFromXp, SKILL_MAP } from '../../data/skills';
import {
  masteryPoolCap,
  POOL_GAIN_RATIO,
  researchPointsForAction,
  richVeinChance,
  VeinState,
  veinCapacity,
  veinRespawnMs,
} from '../../data/progression';
import { sfxEngine } from '../../audio/sfxEngine';
import type { StageLootDrop } from '../useGameStore';
import { SimContext, SimDraft, pushPopup, pushVfx } from './draft';
import { getActionModifiers, resolveRecipe } from './modifiers';
import type { ShipComputedStats } from './shipStats';
import type { ComputedDisciplineEffects } from '../../data/disciplineEffects';
import { uid } from './ids';

const PULSE_HOLD_MS = 155;

export interface StepEnv {
  dtSec: number;
  nowMs: number;
  shipStats: ShipComputedStats;
  researchNodes: Record<string, number>;
  burstChargeMult: number;
  autoAdvanceQueue?: boolean;
  disciplineFx?: ComputedDisciplineEffects;
}

function freshVein(
  action: SkillActionDef,
  masteryLevel: number,
  researchNodes: Record<string, number>,
  fx?: ComputedDisciplineEffects
): VeinState {
  const max = veinCapacity(action.tier, masteryLevel, researchNodes.res_deep_veins ?? 0) + (fx?.veinCapBonus ?? 0);
  const richChance = Math.min(0.45, richVeinChance(researchNodes.res_rich_veins ?? 0) + (fx?.richVeinBonusChance ?? 0));
  return { hp: max, max, rich: Math.random() < richChance, respawnUntil: 0 };
}

/** Returns the vein for an extraction action, regenerating it once its re-scan timer has elapsed. */
export function currentVein(
  d: SimDraft,
  action: SkillActionDef,
  masteryLevel: number,
  researchNodes: Record<string, number>,
  nowMs: number,
  fx?: ComputedDisciplineEffects
): VeinState {
  const v = d.veins[action.id];
  const maxRespawn = veinRespawnMs(action.tier) + 3000;
  if (!v || (v.hp <= 0 && (v.respawnUntil <= nowMs || v.respawnUntil > nowMs + maxRespawn))) {
    const nv = freshVein(action, masteryLevel, researchNodes, fx);
    d.veins = { ...d.veins, [action.id]: nv };
    return nv;
  }
  return v;
}

export function stepActiveSkill(d: SimDraft, ctx: SimContext, env: StepEnv): void {
  const task = d.activeSkillTask;
  if (!task) return;
  const skill = SKILL_MAP[task.skillId];
  const action = skill?.actions.find((a) => a.id === task.actionId);
  if (!skill || !action) return;
  const { nowMs, dtSec } = env;
  const mods = getActionModifiers(skill, action, d.skills[skill.id], env.shipStats, env.researchNodes, 1, env.disciplineFx);
  const duration = mods.duration;

  if (task.pulseUntil > nowMs) {
    // The crisp 100% flash is visual only: progress keeps accruing so every time mode yields the same
    d.activeSkillTask = { ...task, elapsed: task.elapsed + dtSec, duration };
    return;
  }

  // Extraction: wait while the deposit is being re-scanned
  if (skill.category === 'extraction') {
    const vein = currentVein(d, action, mods.masteryLevel, env.researchNodes, nowMs, env.disciplineFx);
    if (vein.hp <= 0) {
      if (task.elapsed !== 0 || task.duration !== duration) d.activeSkillTask = { ...task, elapsed: 0, duration };
      return;
    }
  }

  const nextElapsed = task.elapsed + dtSec;
  if (nextElapsed < duration) {
    d.activeSkillTask = { ...task, elapsed: nextElapsed, duration };
    return;
  }

  const paid = resolveRecipe(d.inventory, action, task.recipe ?? 0);
  if (!paid) {
    d.activeSkillTask = null;
    pushPopup(d, ctx, `Stopped ${action.name}: Out of materials`, '#f87171', nowMs, 5);
    return;
  }
  if (paid.recipe !== (task.recipe ?? 0)) {
    pushPopup(d, ctx, `${action.name}: switched to ${paid.recipe === 1 ? 'Salvage' : 'Standard'} recipe`, '#fbbf24', nowMs, 5);
  }

  completeAction(d, ctx, env, skill, action, mods, paid.cost);

  // Phase 4: Smart Auto-Chain Queue advancement (Mine -> Refine -> Craft seamlessly, live & offline!)
  if (env.autoAdvanceQueue && d.autoChainQueue.length > 0) {
    const head = d.autoChainQueue[0];
    const reachedQuota =
      head.skillId === skill.id &&
      head.actionId === action.id &&
      head.itemId &&
      (d.inventory[head.itemId] ?? 0) >= head.targetQty;
    if (reachedQuota) {
      const rest = d.autoChainQueue.slice(1);
      d.autoChainQueue = rest;
      if (rest.length > 0) {
        const nextStep = rest[0];
        const nextSk = SKILL_MAP[nextStep.skillId];
        const nextAct = nextSk?.actions.find((a) => a.id === nextStep.actionId);
        if (nextSk && nextAct && resolveRecipe(d.inventory, nextAct, 0)) {
          const nextMods = getActionModifiers(nextSk, nextAct, d.skills[nextSk.id], env.shipStats, env.researchNodes);
          d.activeSkillTask = {
            skillId: nextSk.id,
            actionId: nextAct.id,
            elapsed: 0,
            duration: nextMods.duration,
            pulseUntil: nowMs + PULSE_HOLD_MS,
            reconStage: 0,
            recipe: 0,
            sessionCycles: 0,
            sessionXp: 0,
            sessionCredits: 0,
            sessionItems: {},
          };
          pushPopup(d, ctx, `AUTO-CHAIN STAGE → ${nextStep.label}`, '#38bdf8', nowMs, 4);
          return;
        }
      } else {
        pushPopup(d, ctx, `AUTO-CHAIN COMPLETE: ${head.label}!`, '#34d399', nowMs, 5);
      }
    }
  }

  const overflow = Math.max(0, nextElapsed - duration);
  const t = d.activeSkillTask ?? task;
  d.activeSkillTask = {
    ...t,
    recipe: paid.recipe,
    elapsed: Math.min(overflow, duration * 0.5),
    duration,
    pulseUntil: nowMs + PULSE_HOLD_MS,
    reconStage: (t.reconStage + 1) % 3,
  };
}

function completeAction(
  d: SimDraft,
  ctx: SimContext,
  env: StepEnv,
  skill: SkillDef,
  action: SkillActionDef,
  mods: ReturnType<typeof getActionModifiers>,
  cost: { itemId: string; qty: number }[] | undefined
): void {
  const { nowMs } = env;
  const itemsConsumed: Record<string, number> = {};
  const itemsGained: Record<string, number> = {};
  const inv = { ...d.inventory };

  const preserved = cost && Math.random() < mods.preserveChance;
  if (cost && !preserved) {
    for (const c of cost) {
      inv[c.itemId] = (inv[c.itemId] ?? 0) - c.qty;
      itemsConsumed[c.itemId] = (itemsConsumed[c.itemId] ?? 0) + c.qty;
    }
  }

  // Vein yield (extraction) — rich veins double the haul
  let veinMult = 1;
  if (skill.category === 'extraction') {
    const v = d.veins[action.id];
    if (v) {
      veinMult = v.rich ? 2 : 1;
      const hp = v.hp - 1;
      d.veins = {
        ...d.veins,
        [action.id]: { ...v, hp, respawnUntil: hp <= 0 ? nowMs + veinRespawnMs(action.tier) : 0 },
      };
    }
  }

  const isDouble = Math.random() < mods.doubleChance;
  if (action.outputItemId) {
    const qty = (action.outputQty ?? 1) * (isDouble ? 2 : 1) * veinMult;
    inv[action.outputItemId] = (inv[action.outputItemId] ?? 0) + qty;
    itemsGained[action.outputItemId] = qty;
  }
  if (action.bonusDropId && Math.random() < (action.bonusDropChance ?? 0) * env.shipStats.lootBonusMult * (env.disciplineFx?.rareBonusDropMult ?? 1)) {
    inv[action.bonusDropId] = (inv[action.bonusDropId] ?? 0) + 1;
    itemsGained[action.bonusDropId] = (itemsGained[action.bonusDropId] ?? 0) + 1;
  }
  d.inventory = inv;

  const gainedXp = Math.round(action.xp * mods.xpMult);
  const gainedCr = Math.round(action.creditsReward * mods.creditMult);
  d.credits += gainedCr;

  // Skill XP + action mastery + mastery pool
  const prev = d.skills[skill.id];
  const nextXp = prev.xp + gainedXp;
  const nextLvl = levelFromXp(nextXp);
  const leveledUp = nextLvl > prev.level;
  const mxp = Math.round(action.masteryXp * mods.masteryXpMult);
  const cap = masteryPoolCap(skill);
  d.skills = {
    ...d.skills,
    [skill.id]: {
      xp: nextXp,
      level: nextLvl,
      masteryPoolXp: Math.min(cap, prev.masteryPoolXp + Math.round(mxp * POOL_GAIN_RATIO)),
      actionMastery: { ...prev.actionMastery, [action.id]: (prev.actionMastery[action.id] ?? 0) + mxp },
    },
  };
  if (skill.category === 'science') {
    d.researchPoints += Math.max(1, Math.round(researchPointsForAction(action) * (env.disciplineFx?.researchPointMult ?? 1)));
  }

  d.stats = {
    ...d.stats,
    totalActionsCompleted: d.stats.totalActionsCompleted + 1,
    totalCreditsEarned: d.stats.totalCreditsEarned + gainedCr,
  };
  d.resonanceCharge = Math.min(100, d.resonanceCharge + 14 * env.burstChargeMult);

  const task = d.activeSkillTask;
  if (task) {
    const sessionItems = { ...(task.sessionItems ?? {}) };
    for (const [iid, q] of Object.entries(itemsGained)) sessionItems[iid] = (sessionItems[iid] ?? 0) + q;
    d.activeSkillTask = {
      ...task,
      sessionCycles: (task.sessionCycles ?? 0) + 1,
      sessionXp: (task.sessionXp ?? 0) + gainedXp,
      sessionCredits: (task.sessionCredits ?? 0) + gainedCr,
      sessionItems,
    };
  }

  if (ctx.silent) return;
  presentCompletion(d, ctx, env, skill, action, { itemsGained, itemsConsumed, gainedXp, gainedCr, leveledUp, nextLvl, isDouble, veinMult, preserved: Boolean(preserved) });
}

interface CompletionInfo {
  itemsGained: Record<string, number>;
  itemsConsumed: Record<string, number>;
  gainedXp: number;
  gainedCr: number;
  leveledUp: boolean;
  nextLvl: number;
  isDouble: boolean;
  veinMult: number;
  preserved: boolean;
}

/** Live-only juice: telemetry, stage drops, banners, SFX and the level-up celebration. */
function presentCompletion(d: SimDraft, ctx: SimContext, env: StepEnv, skill: SkillDef, action: SkillActionDef, info: CompletionInfo): void {
  const { nowMs } = env;
  d.telemetry = [
    ...d.telemetry,
    { timestamp: nowMs, xpGained: info.gainedXp, creditsGained: info.gainedCr, damageDealt: 0, itemsGained: info.itemsGained, itemsConsumed: info.itemsConsumed },
  ];

  const outDef = action.outputItemId ? ITEMS[action.outputItemId] : null;
  const outQty = action.outputItemId ? info.itemsGained[action.outputItemId] : 1;
  if (info.leveledUp) {
    d.levelUpEvent = { id: uid('lvl'), skillId: skill.id, level: info.nextLvl, at: nowMs };
  } else if (info.isDouble || info.veinMult > 1) {
    const tag = info.veinMult > 1 && info.isDouble ? '4× RICH + BONUS' : info.veinMult > 1 ? 'RICH VEIN' : '2× BONUS YIELD';
    pushPopup(d, ctx, `${tag}: +${outQty} ${outDef?.name ?? action.name}`, '#f6c445', nowMs, 2);
  }
  if (info.preserved) pushPopup(d, ctx, `Materials preserved — ${action.name}`, '#38bdf8', nowMs, 2);

  const drops: StageLootDrop[] = [];
  for (const [iid, q] of Object.entries(info.itemsGained)) {
    const idef = ITEMS[iid];
    if (!idef) continue;
    drops.push({ id: uid('sdrop'), itemId: iid, label: idef.name, qty: q, rarity: idef.rarity, color: idef.color, source: 'skill', skillId: skill.id, timestamp: nowMs });
    if (idef.rarity === 'rare' || idef.rarity === 'epic' || idef.rarity === 'legendary') {
      d.rareDropBanner = {
        id: uid('rare'),
        itemId: iid,
        title: idef.name,
        subtitle: `Acquired from ${skill.name} · ${action.name}`,
        rarity: idef.rarity,
        color: idef.color,
        qty: q,
        timestamp: nowMs,
      };
      sfxEngine.playRareDrop();
    }
  }
  if (info.gainedCr > 0) {
    drops.push({ id: uid('sdrop'), label: 'CR', qty: info.gainedCr, rarity: 'common', color: '#e5b94c', source: 'skill', skillId: skill.id, timestamp: nowMs + 80 });
  }
  d.stageLootDrops = [...d.stageLootDrops.slice(-18), ...drops];
  sfxEngine.playLootPop();

  pushVfx(d, ctx, {
    kind: info.leveledUp ? 'level_up' : 'skill_complete',
    value: info.leveledUp ? `${skill.shortName} LV ${info.nextLvl}!` : `+${info.gainedXp} XP`,
    color: info.leveledUp ? '#fbbf24' : skill.accent,
    skillId: skill.id,
    timestamp: nowMs,
  });

  if (info.leveledUp) sfxEngine.playUpgrade();
  else if (skill.category === 'extraction') sfxEngine.playComplete('mining');
  else if (skill.category === 'fabrication') sfxEngine.playComplete('forge');
  else sfxEngine.playComplete('scan');

  const task = d.activeSkillTask;
  const latest = drops.find((x) => Boolean(x.itemId)) ?? drops[0];
  if (task && latest) {
    d.activeSkillTask = { ...task, lastDrop: { itemId: latest.itemId, label: latest.label, qty: latest.qty, color: latest.color } };
  }
  if (info.leveledUp && info.nextLvl % 10 === 0) {
    d.screenShakeUntil = nowMs + 280;
    pushPopup(d, ctx, `RANK ${info.nextLvl} MILESTONE: ${skill.name.toUpperCase()}!`, '#f6c445', nowMs);
  }
}
