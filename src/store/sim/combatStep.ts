import { EnemyDef, OwnedShipPart } from '../../types/game';
import { ITEMS } from '../../data/skills';
import {
  BOSS_CHARGE_BASE_WINDUP_SEC,
  BOSS_CHARGE_DAMAGE_MULT,
  BOSS_CHARGE_INTERVAL_SEC,
  BOSS_PARRY_STUN_MS,
  BOSS_REARM_SEC,
  BOSS_REPEAT_PART_CHANCE,
  BOSS_REPEAT_REWARD_MULT,
  BOSS_S1_SIEGE_EHP_PCT,
  BOSS_SIEGE_EHP_PCT,
  ENEMY_MAP,
  getEffectiveWeakness,
  SECTORS,
} from '../../data/combat';
import { BOSS_GAUNTLET_MAP, BOSS_SUBSYSTEM_MAP, GAUNTLET_REARM_MS, createInitialBossSubsystems, isAutopilotRuleUnlocked, isCombatStyleUnlockedPure } from '../../data/phase4Systems';
import { computeMegastructureBonuses, createDeepVoidEncounter, getProtocolRewardMult, parseDeepVoidDepth } from '../../data/phase6Endgame';
import { RARITY_META, SHIP_PART_BLUEPRINTS } from '../../data/shipParts';
import { sfxEngine } from '../../audio/sfxEngine';
import type { ActiveCombatState, GameState, StageLootDrop } from '../useGameStore';
import { SimContext, SimDraft, grantSkillXp, pushPopup, pushVfx } from './draft';
import type { StepEnv } from './skillStep';
import { uid } from './ids';

const STYLE_SKILL: Record<string, string> = {
  kinetic: 'kinetic_ballistics',
  energy: 'directed_energy',
  ordnance: 'ordnance_missiles',
  drone: 'drone_warfare',
};

/** Settings the combat step reads but never writes. */
export type CombatSettings = Pick<
  GameState,
  'combatStyle' | 'combatStance' | 'directives' | 'equippedRepairItemId' | 'autoRepairThresholdPct' | 'ascensionPerks' | 'autopilot' | 'equippedParts' | 'ownedDroneCount'
>;

function logLine(c: ActiveCombatState, ctx: SimContext, text: string, color: string): void {
  if (ctx.silent) return;
  c.combatLog = [{ id: uid('clog'), text, color, time: new Date().toLocaleTimeString() }, ...c.combatLog.slice(0, 24)];
}

export function resolveCombatEnemy(enemyId: string): EnemyDef | null {
  if (ENEMY_MAP[enemyId]) return ENEMY_MAP[enemyId];
  const depth = parseDeepVoidDepth(enemyId);
  if (depth !== null) return createDeepVoidEncounter(depth);
  return null;
}

export function stepCombat(d: SimDraft, ctx: SimContext, env: StepEnv, cfg: CombatSettings): void {
  const active = d.activeCombat;
  if (!active || active.paused) return;
  const enemy = resolveCombatEnemy(active.enemyId);
  if (!enemy) return;
  const { dtSec, shipStats } = env;
  const c: ActiveCombatState = { ...active, playerAttackInterval: shipStats.attackInterval };

  if (d.ship.currentShield < shipStats.maxShield) {
    d.ship = { ...d.ship, currentShield: Math.min(shipStats.maxShield, d.ship.currentShield + shipStats.shieldRegenPerSec * dtSec) };
  }

  // Respawn delay: destroyed hostile vanishes, next one warps in
  if (c.respawnTimer > 0) {
    c.respawnTimer = Math.max(0, c.respawnTimer - dtSec);
    c.playerAttackElapsed = 0;
    c.enemyAttackElapsed = 0;
    if (c.respawnTimer <= 0) {
      const next = resolveCombatEnemy(c.enemyId) ?? enemy;
      c.enemyHp = next.maxHp;
      c.enemyMaxHp = next.maxHp;
      c.enemyShield = next.maxShield;
      c.enemyMaxShield = next.maxShield;
      c.enemyAttackInterval = next.attackInterval;
      c.enemyPhaseIndex = 0;
      c.bossCharging = false;
      c.bossChargeIn = BOSS_CHARGE_INTERVAL_SEC;
      c.parried = false;
      if (next.isBoss) {
        c.subsystems = createInitialBossSubsystems(next.maxHp);
        c.targetSubsystem = 'shield_core';
      } else {
        c.subsystems = undefined;
        c.targetSubsystem = 'hull';
      }
    }
    d.activeCombat = c;
    return;
  }

  // Ensure bosses always have initialized subsystems (backward-compatible with older activeCombat objects)
  if (enemy.isBoss && !c.subsystems) {
    c.subsystems = createInitialBossSubsystems(enemy.maxHp);
    c.targetSubsystem = c.targetSubsystem ?? 'shield_core';
  }

  // Tactical Autopilot Rule 1: Auto-Match Combat Style to Enemy/Boss current phase weakness (only unlocked styles!)
  if (cfg.autopilot?.autoMatchWeakness && isAutopilotRuleUnlocked('autoMatchWeakness', d.skills)) {
    const targetWeak = getEffectiveWeakness(enemy, c.enemyPhaseIndex);
    const unlocked = isCombatStyleUnlockedPure(
      {
        skills: d.skills,
        highestSectorBossCleared: d.highestSectorBossCleared,
        equippedParts: cfg.equippedParts,
        ship: d.ship,
        ownedDroneCount: cfg.ownedDroneCount,
      },
      targetWeak
    );
    if (unlocked && d.combatStyle !== targetWeak) {
      d.combatStyle = targetWeak;
    }
  }

  // Tactical Autopilot Rule 2: Auto-Cycle Boss Subsystems (Shield Core -> Weapon Array -> Thrusters -> Hull)
  if (enemy.isBoss && c.subsystems && cfg.autopilot?.autoTargetSubsystem && isAutopilotRuleUnlocked('autoTargetSubsystem', d.skills)) {
    const curSub = c.targetSubsystem ?? 'shield_core';
    if (curSub !== 'hull' && c.subsystems[curSub]?.destroyed) {
      const order: Array<'shield_core' | 'weapon_array' | 'thrusters'> = ['shield_core', 'weapon_array', 'thrusters'];
      const nextAlive = order.find((k) => !c.subsystems![k].destroyed);
      c.targetSubsystem = nextAlive ?? 'hull';
    }
  }

  // Boss Shield Core Harmonic Pulse: while shields remain active & Shield Core is unbroken, Boss recharges 1.6% Max Shield/sec!
  if (enemy.isBoss && c.subsystems && !c.subsystems.shield_core.destroyed && c.enemyMaxShield > 0 && c.enemyShield > 0 && c.enemyShield < c.enemyMaxShield) {
    c.enemyShield = Math.min(c.enemyMaxShield, c.enemyShield + c.enemyMaxShield * 0.016 * dtSec);
  }

  playerAttack(d, ctx, env, cfg, c, enemy);
  if (!d.activeCombat) return;
  if (c.respawnTimer > 0) {
    d.activeCombat = c;
    return;
  }
  if (enemy.isBoss && c.enemyPhaseIndex >= 1 && bossSiegeStrike(d, ctx, env, cfg, c, enemy)) return;
  enemyAttack(d, ctx, env, cfg, c, enemy);
}

function playerAttack(d: SimDraft, ctx: SimContext, env: StepEnv, cfg: CombatSettings, c: ActiveCombatState, enemy: EnemyDef): void {
  const { nowMs, dtSec, shipStats } = env;
  const nextP = c.playerAttackElapsed + dtSec;
  if (c.playerPulseUntil > nowMs) {
    c.playerAttackElapsed = nextP; // pulse is visual only
    return;
  }
  if (nextP < c.playerAttackInterval) {
    c.playerAttackElapsed = nextP;
    return;
  }

  const directiveActive = cfg.directives.precisionLock || cfg.directives.aegisHarmonic || cfg.directives.salvageOverride;
  // Munitions Synthesis: a share of directive volleys fire without spending a Photonic Cell.
  if (directiveActive && (d.inventory.solar_cell_charge ?? 0) > 0 && Math.random() < 0.25 && !(Math.random() < (env.disciplineFx?.directiveSaveChance ?? 0))) {
    d.inventory = { ...d.inventory, solar_cell_charge: Math.max(0, (d.inventory.solar_cell_charge ?? 0) - 1) };
  }

  const activeStyle = d.combatStyle ?? cfg.combatStyle;
  const weakness = getEffectiveWeakness(enemy, c.enemyPhaseIndex);
  // Adaptive Boss Deflector: matching weakness deals 1.30x; ignoring a Boss's weakness suffers 0.84x glancing deflection!
  const weaknessMult = activeStyle === weakness ? 1.30 : enemy.isBoss ? 0.84 : 1.0;
  const bossMult = enemy.isBoss ? 1 + (env.researchNodes.res_boss_analysis ?? 0) * 0.06 : 1;
  const fx = env.disciplineFx;
  const voidDmgMult = parseDeepVoidDepth(enemy.id) !== null
    ? (1 + computeMegastructureBonuses(d.endgame?.megastructures).deepVoidDmgPct) * (fx?.deepVoidDmgMult ?? 1)
    : 1;

  // Phase 4: Boss Subsystem break modifiers & Perfect Parry Chain counter-strike buff!
  const shieldCoreBroken = Boolean(c.subsystems?.shield_core.destroyed);
  const thrustersBroken = Boolean(c.subsystems?.thrusters.destroyed);
  const parryActive = (c.parryBuffUntil ?? 0) > nowMs;
  const parryAtkMult = parryActive ? 1 + Math.min(5, c.parryChain ?? 0) * 0.12 : 1;

  const effectiveCritChance = Math.min(0.92, shipStats.critChance + (thrustersBroken ? 0.14 : 0));
  const isCrit = Math.random() < effectiveCritChance;
  const critDmgMult = isCrit ? (thrustersBroken ? 1.85 : 1.65) : 1.0;
  const effectiveEnemyDef = shieldCoreBroken ? enemy.defense * 0.85 : enemy.defense;

  const rawDmg = shipStats.attackPower * weaknessMult * bossMult * voidDmgMult * parryAtkMult * (0.88 + Math.random() * 0.24) * critDmgMult;
  const dmg = Math.max(1, Math.round(rawDmg - effectiveEnemyDef * 0.22));

  // Focus damage against targeted Boss Subsystem (while full damage still chips Boss Shield/Hull)
  const targetSub = enemy.isBoss ? (c.targetSubsystem ?? 'hull') : 'hull';
  const shieldPenMult = targetSub === 'shield_core' ? 1.45 : 1.0;

  let remDmg = dmg;
  let nextEShield = c.enemyShield;
  if (nextEShield > 0) {
    const shieldHit = Math.round(remDmg * shieldPenMult);
    const absorbed = Math.min(nextEShield, shieldHit);
    nextEShield -= absorbed;
    remDmg = Math.max(0, Math.round((shieldHit - absorbed) / shieldPenMult));
  }
  const nextEHp = Math.max(0, c.enemyHp - remDmg);

  if (enemy.isBoss && c.subsystems && targetSub !== 'hull' && !c.subsystems[targetSub].destroyed) {
    const prevSub = c.subsystems[targetSub];
    const subDmg = Math.max(1, Math.round(dmg * 0.85 * (fx?.subsystemDmgMult ?? 1)));
    const nextSubHp = Math.max(0, prevSub.hp - subDmg);
    const justBroken = nextSubHp <= 0;
    c.subsystems = {
      ...c.subsystems,
      [targetSub]: { ...prevSub, hp: nextSubHp, destroyed: justBroken },
    };
    if (justBroken) {
      const meta = BOSS_SUBSYSTEM_MAP[targetSub];
      if (targetSub === 'shield_core') nextEShield = 0; // shattering Shield Core strips remaining deflector!
      pushVfx(d, ctx, { kind: 'boss_phase', value: `${meta.name.toUpperCase()} SHATTERED!`, color: meta.color, timestamp: nowMs });
      logLine(c, ctx, `SUBSYSTEM DESTROYED: ${meta.name} — ${meta.effectBroken}`, meta.color);
      if (!ctx.silent) sfxEngine.playExplosion();
    }
  }

  if (enemy.isBoss && enemy.phases) {
    const pct = nextEHp / c.enemyMaxHp;
    const coreIntact = Boolean(c.subsystems && !c.subsystems.shield_core.destroyed);
    if (pct <= 0.33 && c.enemyPhaseIndex < 2) {
      c.enemyPhaseIndex = 2;
      if (coreIntact && c.enemyMaxShield > 0) {
        nextEShield = Math.min(c.enemyMaxShield, nextEShield + Math.round(c.enemyMaxShield * 0.15));
      }
      pushVfx(d, ctx, { kind: 'boss_phase', value: `${enemy.phases[2]} — WEAKNESS SHIFTED`, color: '#f43f5e', timestamp: nowMs });
    } else if (pct <= 0.66 && c.enemyPhaseIndex < 1) {
      c.enemyPhaseIndex = 1;
      c.bossChargeIn = 2.5; // first Siege Strike comes quickly after the phase change
      if (coreIntact && c.enemyMaxShield > 0) {
        nextEShield = Math.min(c.enemyMaxShield, nextEShield + Math.round(c.enemyMaxShield * 0.15));
      }
      pushVfx(d, ctx, { kind: 'boss_phase', value: enemy.phases[1], color: '#fbbf24', timestamp: nowMs });
    }
  }

  d.stats = { ...d.stats, totalDamageDealt: d.stats.totalDamageDealt + dmg };
  d.overdriveCharge = Math.min(100, d.overdriveCharge + (isCrit ? 16 : 11) * env.burstChargeMult);
  if (!ctx.silent) {
    if (isCrit) d.screenShakeUntil = nowMs + 140;
    sfxEngine.playWeaponFire(isCrit);
    pushVfx(d, ctx, { kind: isCrit ? 'player_crit' : 'player_hit', value: `${dmg}${isCrit ? '!' : ''}`, color: isCrit ? '#fbbf24' : '#22d3ee', timestamp: nowMs });
    d.telemetry = [...d.telemetry, { timestamp: nowMs, xpGained: 0, creditsGained: 0, damageDealt: dmg, itemsGained: {}, itemsConsumed: {} }];
  }

  c.enemyHp = nextEHp;
  c.enemyShield = nextEShield;
  c.playerAttackElapsed = Math.min(nextP - c.playerAttackInterval, c.playerAttackInterval * 0.5);
  c.playerPulseUntil = nowMs + 145;

  if (c.enemyHp <= 0) onEnemyDefeated(d, ctx, env, cfg, c, enemy);
}

function onEnemyDefeated(d: SimDraft, ctx: SimContext, env: StepEnv, cfg: CombatSettings, c: ActiveCombatState, enemy: EnemyDef): void {
  const { nowMs, shipStats } = env;
  if (!ctx.silent) sfxEngine.playExplosion();
  const bossRushCrMult = enemy.isBoss && d.endgame?.activeProtocols?.includes('proto_boss_rush') ? 1.45 : 1.0;
  // Repeat boss / Deep-Void kills pay a fraction: the first victory is the prize, farming is not.
  const isRepeatBoss = enemy.isBoss && !enemy.isRival && (d.enemyKillCounts[enemy.id] ?? 0) >= 1;
  const repeatMult = isRepeatBoss ? BOSS_REPEAT_REWARD_MULT : 1;
  const gainedCr = Math.round(enemy.creditsReward * shipStats.lootBonusMult * bossRushCrMult * repeatMult);
  const gainedXp = Math.round(enemy.xpReward * shipStats.xpMult);
  d.credits += gainedCr;

  const styleSkillId = STYLE_SKILL[cfg.combatStyle] ?? 'kinetic_ballistics';
  for (const [sid, frac] of [[styleSkillId, 0.55], ['hull_integrity', 0.25], ['deflector_shields', 0.2], ['evasive_piloting', 0.1]] as const) {
    grantSkillXp(d, ctx, sid, Math.max(1, Math.round(gainedXp * frac)), nowMs);
  }
  if (enemy.isBoss) {
    grantSkillXp(d, ctx, 'electronic_warfare', Math.max(2, Math.round(gainedXp * 0.12)), nowMs);
    grantSkillXp(d, ctx, 'tactical_command', Math.max(2, Math.round(gainedXp * 0.12)), nowMs);
  }
  // Ship Maintenance: automated post-battle hull patch
  const postHealPct = env.disciplineFx?.postBattleHealPct ?? 0;
  if (postHealPct > 0 && d.ship.currentHp > 0 && d.ship.currentHp < shipStats.maxHp) {
    d.ship = { ...d.ship, currentHp: Math.min(shipStats.maxHp, d.ship.currentHp + Math.round(shipStats.maxHp * postHealPct)) };
  }

  // Loot
  const itemsGained: Record<string, number> = {};
  const inv = { ...d.inventory };
  const drops: StageLootDrop[] = [];
  for (const drop of enemy.drops) {
    if (Math.random() > Math.min(1, drop.chance * repeatMult * shipStats.lootBonusMult)) continue;
    const qty = drop.minQty + Math.floor(Math.random() * (drop.maxQty - drop.minQty + 1));
    inv[drop.itemId] = (inv[drop.itemId] ?? 0) + qty;
    itemsGained[drop.itemId] = (itemsGained[drop.itemId] ?? 0) + qty;
    const idef = ITEMS[drop.itemId];
    if (!idef || ctx.silent) continue;
    drops.push({ id: uid('cdrop'), itemId: drop.itemId, label: idef.name, qty, rarity: idef.rarity, color: idef.color, source: 'combat', timestamp: nowMs });
    if (idef.rarity === 'rare' || idef.rarity === 'epic' || idef.rarity === 'legendary') {
      d.rareDropBanner = {
        id: uid('rare'),
        itemId: drop.itemId,
        title: idef.name,
        subtitle: enemy.isBoss ? `SECTOR BOSS LOOT • ${enemy.name}` : `Rare Salvage from ${enemy.name}`,
        rarity: idef.rarity,
        color: idef.color,
        qty,
        timestamp: nowMs,
      };
      sfxEngine.playRareDrop();
    }
  }
  // Guaranteed first-clear Boss Blueprint drop so Hull Evolution never stalls on RNG
  const isFirstSectorBoss = enemy.isBoss && !enemy.isRival && parseDeepVoidDepth(enemy.id) === null && (d.enemyKillCounts[enemy.id] ?? 0) === 0;
  if (isFirstSectorBoss) {
    const bpItemId = enemy.sectorId >= 20 ? 'omega_blueprint' : 'boss_blueprint';
    if ((itemsGained[bpItemId] ?? 0) < 1) {
      inv[bpItemId] = (inv[bpItemId] ?? 0) + 1;
      itemsGained[bpItemId] = 1;
    }
  }
  d.inventory = inv;
  if (!ctx.silent) {
    drops.push({ id: uid('cdrop'), label: 'CR', qty: gainedCr, rarity: 'common', color: '#e5b94c', source: 'combat', timestamp: nowMs + 60 });
    d.stageLootDrops = [...d.stageLootDrops.slice(-18), ...drops];
  }

  const sessionItems = { ...(c.sessionItems ?? {}) };
  for (const [itemId, q] of Object.entries(itemsGained)) sessionItems[itemId] = (sessionItems[itemId] ?? 0) + q;
  c.sessionKills = (c.sessionKills ?? 0) + 1;
  c.sessionCredits = (c.sessionCredits ?? 0) + gainedCr;
  c.sessionItems = sessionItems;
  const best = drops.find((x) => Boolean(x.itemId)) ?? drops[0];
  if (best) c.lastLootDrop = { itemId: best.itemId, label: best.label, qty: best.qty, color: best.color, killedName: enemy.name };

  d.enemyKillCounts = { ...d.enemyKillCounts, [enemy.id]: (d.enemyKillCounts[enemy.id] ?? 0) + 1 };
  const wasFirstKill = d.enemyKillCounts[enemy.id] === 1;
  if (enemy.isBoss && !enemy.isRival && enemy.sectorId > d.highestSectorBossCleared) d.highestSectorBossCleared = enemy.sectorId;

  progressBounty(d, ctx, env, enemy, gainedXp, nowMs);

  d.stats = {
    ...d.stats,
    totalEnemiesDefeated: d.stats.totalEnemiesDefeated + 1,
    totalBossesDefeated: d.stats.totalBossesDefeated + (enemy.isBoss ? 1 : 0),
    totalCreditsEarned: d.stats.totalCreditsEarned + gainedCr,
  };

  if (!ctx.silent) {
    d.telemetry = [...d.telemetry, { timestamp: nowMs, xpGained: gainedXp, creditsGained: gainedCr, damageDealt: 0, itemsGained, itemsConsumed: {} }];
    if (enemy.isRival) {
      pushPopup(
        d,
        ctx,
        `ACE RIVAL DEFEATED: ${enemy.name}! +${gainedCr.toLocaleString()} CR`,
        '#f6c445',
        nowMs,
        2
      );
      pushVfx(d, ctx, { kind: 'enemy_kill', value: 'ACE RIVAL DEFEATED!', color: '#fbbf24', timestamp: nowMs });
      logLine(c, ctx, `ACE RIVAL DUEL WON vs ${enemy.name}! +${gainedXp} XP, +${gainedCr} CR.`, '#f6c445');
    } else {
      if (wasFirstKill || enemy.isBoss) {
        pushPopup(
          d,
          ctx,
          enemy.isBoss ? `BOSS DEFEATED: ${enemy.name}! SECTOR ${enemy.sectorId + 1} OPEN!` : `NEW HOSTILE UNLOCKED IN SECTOR ${String(enemy.sectorId).padStart(2, '0')}!`,
          '#f6c445',
          nowMs,
          2
        );
      }
      pushVfx(d, ctx, { kind: 'enemy_kill', value: enemy.isBoss ? 'BOSS DESTROYED!' : 'TARGET DESTROYED', color: '#fbbf24', timestamp: nowMs });
      const unlockNotice = wasFirstKill ? (enemy.isBoss ? ` SECTOR ${enemy.sectorId + 1} JUMP GATE UNLOCKED!` : ' NEXT HOSTILE UNLOCKED!') : '';
      logLine(c, ctx, `Destroyed ${enemy.name}! +${gainedXp} XP, +${gainedCr} CR.${unlockNotice}`, '#4ade80');
    }
  }

  if (enemy.isBoss && !enemy.isRival) rollBossPart(d, ctx, enemy, wasFirstKill, nowMs);

  // Live Ace Rival duels & Deep-Void S26+ Sorties conclude cleanly upon victory!
  const voidDepth = parseDeepVoidDepth(enemy.id);
  if (voidDepth !== null && d.endgame) {
    const protoMult = getProtocolRewardMult(d.endgame.activeProtocols);
    const isNewRecord = voidDepth > d.endgame.deepVoidMaxDepth;
    const essenceGain = Math.max(2, Math.round((2 + voidDepth * 1.4) * protoMult));
    // Quantum Points only for pushing a new record depth — re-clearing shallow rifts cannot max Ascension.
    const qpGain = isNewRecord ? Math.max(1, Math.round((1 + Math.floor(voidDepth / 4)) * protoMult)) : 0;
    const coreGain = isNewRecord && (voidDepth === 1 || voidDepth % 2 === 0) ? Math.max(1, Math.round(1 * protoMult)) : 0;
    d.quantumPoints += qpGain;
    d.endgame = {
      ...d.endgame,
      deepVoidMaxDepth: Math.max(d.endgame.deepVoidMaxDepth, voidDepth),
      deepVoidSelectedDepth: Math.max(d.endgame.deepVoidSelectedDepth, voidDepth + 1),
      deepVoidClears: d.endgame.deepVoidClears + 1,
      voidEssence: d.endgame.voidEssence + essenceGain,
      masteryCoresTotal: d.endgame.masteryCoresTotal + coreGain,
    };
    pushPopup(
      d,
      ctx,
      `DEEP-VOID DEPTH ${voidDepth} CLEARED! +${essenceGain} Void Essence${qpGain > 0 ? `, +${qpGain} QP` : ''}${coreGain > 0 ? `, +${coreGain} Mastery Core!` : '!'}`,
      '#c084fc',
      nowMs,
      5
    );
    c.enemyHp = 0;
    c.enemyShield = 0;
    d.activeCombat = null;
    return;
  }

  if (enemy.isRival) {
    c.enemyHp = 0;
    c.enemyShield = 0;
    d.activeCombat = null;
    return;
  }

  // Phase 4: Boss Gauntlet (5-Boss Region Rush) — advance seamlessly to next boss wave or award Gauntlet Victory!
  if (d.bossGauntlet) {
    const gDef = BOSS_GAUNTLET_MAP[d.bossGauntlet.gauntletId];
    const nextWave = d.bossGauntlet.waveIndex + 1;
    if (gDef && nextWave < d.bossGauntlet.bossIds.length) {
      const nextBoss = ENEMY_MAP[d.bossGauntlet.bossIds[nextWave]];
      if (nextBoss) {
        d.bossGauntlet = { ...d.bossGauntlet, waveIndex: nextWave };
        c.enemyId = nextBoss.id;
        c.enemyHp = 0;
        c.enemyMaxHp = nextBoss.maxHp;
        c.enemyShield = 0;
        c.enemyMaxShield = nextBoss.maxShield;
        c.enemyAttackInterval = nextBoss.attackInterval;
        c.enemyPhaseIndex = 0;
        c.playerAttackElapsed = 0;
        c.enemyAttackElapsed = 0;
        c.bossCharging = false;
        c.respawnDuration = 2.0;
        c.respawnTimer = 2.0;
        pushPopup(d, ctx, `GAUNTLET WAVE ${nextWave + 1}/${gDef.bossIds.length}: ${nextBoss.name} INBOUND!`, gDef.accent, nowMs, 4);
        logLine(c, ctx, `Gauntlet Wave ${nextWave}/${gDef.bossIds.length} cleared! Next Boss: ${nextBoss.name}.`, gDef.accent);
        return;
      }
    } else if (gDef) {
      // Gauntlet Complete!
      const isFirst = !d.clearedGauntletIds.includes(gDef.id);
      const bonusCr = isFirst ? gDef.firstClearCredits : gDef.repeatCredits;
      d.credits += bonusCr;
      d.stats = { ...d.stats, totalCreditsEarned: d.stats.totalCreditsEarned + bonusCr };
      const inv2 = { ...d.inventory };
      for (const r of gDef.rewardItems) inv2[r.itemId] = (inv2[r.itemId] ?? 0) + r.qty;
      d.inventory = inv2;
      if (isFirst) {
        d.clearedGauntletIds = [...d.clearedGauntletIds, gDef.id];
        if (!d.discoveredBlueprints.includes(gDef.firstClearBlueprintId)) {
          d.discoveredBlueprints = [...d.discoveredBlueprints, gDef.firstClearBlueprintId];
        }
      }
      d.gauntletCooldowns = { ...d.gauntletCooldowns, [gDef.id]: nowMs + GAUNTLET_REARM_MS };
      pushPopup(d, ctx, `BOSS GAUNTLET CLEARED: ${gDef.name}! +${bonusCr.toLocaleString()} CR`, '#f6c445', nowMs, 5);
      d.bossGauntlet = null;
      d.activeCombat = null;
      return;
    }
  }

  if (wasFirstKill && (cfg.ascensionPerks?.asc_auto_advance ?? 0) > 0 && !enemy.isBoss) {
    const nextEn = SECTORS.find((s) => s.id === enemy.sectorId)?.enemies[enemy.orderIndex + 1];
    if (nextEn) {
      c.enemyId = nextEn.id;
      c.enemyMaxHp = nextEn.maxHp;
      c.enemyMaxShield = nextEn.maxShield;
      c.enemyAttackInterval = nextEn.attackInterval;
    }
  }

  c.enemyHp = 0;
  c.enemyShield = 0;
  c.enemyPhaseIndex = 0;
  c.playerAttackElapsed = 0;
  c.enemyAttackElapsed = 0;
  c.bossCharging = false;
  c.respawnDuration = enemy.isBoss ? BOSS_REARM_SEC : 3.0;
  c.respawnTimer = c.respawnDuration;
}

function progressBounty(d: SimDraft, ctx: SimContext, env: StepEnv, enemy: EnemyDef, gainedXp: number, nowMs: number): void {
  if (d.bounty.enemyId !== enemy.id) return;
  const nextCount = d.bounty.currentCount + 1;
  if (nextCount < d.bounty.targetCount) {
    d.bounty = { ...d.bounty, currentCount: nextCount };
    return;
  }
  const payout = Math.round(d.bounty.rewardCredits * (env.disciplineFx?.bountyRewardMult ?? 1));
  d.credits += payout;
  d.stats = { ...d.stats, totalCreditsEarned: d.stats.totalCreditsEarned + payout };
  grantSkillXp(d, ctx, 'bounty_hunting', Math.round(gainedXp * 1.4), nowMs);
  pushPopup(d, ctx, `BOUNTY COMPLETE! +${payout.toLocaleString()} CR`, '#fbbf24', nowMs, 5);
  const nextEnemyId = enemy.orderIndex < 5 ? `s${enemy.sectorId}_e${enemy.orderIndex + 2}` : enemy.id;
  const chosen = ENEMY_MAP[nextEnemyId] ? nextEnemyId : enemy.id;
  d.bounty = {
    enemyId: chosen,
    targetCount: 8 + Math.min(32, Math.floor(d.stats.totalEnemiesDefeated / 8)),
    currentCount: 0,
    rewardCredits: Math.max(10, Math.round((ENEMY_MAP[chosen]?.creditsReward ?? 4) * 3.5)),
  };
}

function rollBossPart(d: SimDraft, ctx: SimContext, enemy: EnemyDef, wasFirstKill: boolean, nowMs: number): void {
  if (!ctx.silent) d.screenShakeUntil = nowMs + 420;
  const dropTier = enemy.sectorId >= 18 ? 'legendary' : enemy.sectorId >= 8 ? 'epic' : 'rare';
  const pool = SHIP_PART_BLUEPRINTS.filter((b) => b.rarity === dropTier);
  if (pool.length === 0 || !(wasFirstKill || Math.random() < BOSS_REPEAT_PART_CHANCE)) return;
  const undiscovered = pool.filter((b) => !d.discoveredBlueprints.includes(b.id));
  const picked = undiscovered.length > 0 ? undiscovered[0] : pool[Math.floor(Math.random() * pool.length)];
  if (!d.discoveredBlueprints.includes(picked.id)) d.discoveredBlueprints = [...d.discoveredBlueprints, picked.id];
  const part: OwnedShipPart = {
    uid: uid('part'),
    blueprintId: picked.id,
    family: picked.family,
    rarity: picked.rarity,
    enhanceLevel: wasFirstKill ? 1 : 0,
    obtainedAt: nowMs,
    looted: true,
  };
  d.ownedParts = [part, ...d.ownedParts];
  if (!ctx.silent) {
    d.rareDropBanner = {
      id: uid('rare'),
      title: `${picked.name} (3D Ship Part!)`,
      subtitle: `Looted from ${enemy.name} — Equip in 3D Ship Builder!`,
      rarity: picked.rarity === 'omega' ? 'legendary' : (picked.rarity as 'rare' | 'epic' | 'legendary'),
      color: RARITY_META[picked.rarity].color,
      qty: 1,
      timestamp: nowMs,
    };
  }
}

/** Applies hostile damage to the flagship (shield first), with auto-repair. Returns true if the hull broke. */
function damageShip(d: SimDraft, ctx: SimContext, env: StepEnv, cfg: CombatSettings, rawDamage: number): { hullBroken: boolean; absorbedOnly: boolean } {
  const { shipStats, nowMs } = env;
  let rem = rawDamage;
  let curShield = d.ship.currentShield;
  let curHp = d.ship.currentHp;
  if (curShield > 0) {
    const abs = Math.min(curShield, rem);
    curShield -= abs;
    rem -= abs;
  }
  curHp = Math.max(0, curHp - rem);

  const repairItem = ITEMS[cfg.equippedRepairItemId];
  if (curHp > 0 && curHp / shipStats.maxHp <= cfg.autoRepairThresholdPct / 100 && repairItem?.healAmount && (d.inventory[cfg.equippedRepairItemId] ?? 0) > 0) {
    const activeEnemy = d.activeCombat ? resolveCombatEnemy(d.activeCombat.enemyId) : null;
    const isBossFight = Boolean(activeEnemy?.isBoss);
    const preserveProb = isBossFight ? 0 : (env.disciplineFx?.repairPreserveChance ?? 0);
    const preservedKit = preserveProb > 0 && Math.random() < preserveProb;
    if (!preservedKit) {
      d.inventory = { ...d.inventory, [cfg.equippedRepairItemId]: (d.inventory[cfg.equippedRepairItemId] ?? 0) - 1 };
    }
    const effectiveHeal = Math.round(repairItem.healAmount * (isBossFight ? 1 : (env.disciplineFx?.repairHealMult ?? 1)));
    curHp = Math.min(shipStats.maxHp, curHp + effectiveHeal);
    if (!ctx.silent) sfxEngine.playRepair();
    pushVfx(d, ctx, { kind: 'repair', value: preservedKit ? `AUTO +${effectiveHeal} (SAVED)` : `AUTO +${effectiveHeal}`, color: '#4ade80', timestamp: nowMs });
  }
  d.ship = { ...d.ship, currentHp: curHp, currentShield: curShield };
  return { hullBroken: curHp <= 0, absorbedOnly: rem === 0 };
}

function emergencyWarp(d: SimDraft, ctx: SimContext, env: StepEnv, c: ActiveCombatState): void {
  logLine(c, ctx, 'Hull critical! Emergency Warp engaged — retreated safely to Drydock.', '#f43f5e');
  d.ship = { ...d.ship, currentHp: Math.round(env.shipStats.maxHp * 0.5), currentShield: env.shipStats.maxShield };
  d.bossGauntlet = null;
  d.activeCombat = null;
}

/** Boss Siege Strike: telegraphed heavy hit; Shield Surge during the wind-up parries it and builds Perfect Parry Chains. */
function bossSiegeStrike(d: SimDraft, ctx: SimContext, env: StepEnv, cfg: CombatSettings, c: ActiveCombatState, enemy: EnemyDef): boolean {
  const { dtSec, nowMs, shipStats } = env;
  const weaponBroken = Boolean(c.subsystems?.weapon_array.destroyed);
  const warningBonus = env.disciplineFx?.bossWarningBonusSec ?? 0;
  const windup =
    BOSS_CHARGE_BASE_WINDUP_SEC +
    (env.researchNodes.res_boss_analysis ?? 0) * 0.4 +
    (weaponBroken ? 0.75 : 0) +
    warningBonus;
  if (!c.bossCharging) {
    c.bossChargeIn = (c.bossChargeIn ?? BOSS_CHARGE_INTERVAL_SEC) - dtSec;
    if (c.bossChargeIn > 0) return false;
    c.bossCharging = true;
    c.bossChargeElapsed = 0;
    c.bossChargeWindup = windup;
    c.parried = false;
    pushVfx(d, ctx, { kind: 'boss_phase', value: 'SIEGE STRIKE CHARGING — SHIELD SURGE TO PARRY!', color: '#f97316', timestamp: nowMs });
    d.activeCombat = c;
    return true;
  }

  c.bossChargeElapsed = (c.bossChargeElapsed ?? 0) + dtSec;
  // Tactical Autopilot Rule 3: Auto-Parry Assist (triggers near end of windup when Overdrive >= 50%)
  if (cfg.autopilot?.autoParryAssist && isAutopilotRuleUnlocked('autoParryAssist', d.skills) && !c.parried && d.overdriveCharge >= 50 && c.bossChargeElapsed >= (c.bossChargeWindup ?? windup) * 0.65) {
    d.overdriveCharge = Math.max(0, d.overdriveCharge - 50);
    c.parried = true;
    pushVfx(d, ctx, { kind: 'shield_absorb', value: 'AUTOPILOT PARRY ENGAGED!', color: '#38bdf8', timestamp: nowMs });
  }

  if (c.bossChargeElapsed < (c.bossChargeWindup ?? windup)) {
    d.activeCombat = c;
    return true;
  }

  c.bossCharging = false;
  c.bossChargeIn = BOSS_CHARGE_INTERVAL_SEC;
  c.enemyAttackElapsed = 0;
  if (c.parried) {
    c.parried = false;
    const nextChain = Math.min(5, (c.parryChain ?? 0) + 1);
    c.parryChain = nextChain;
    c.parryBuffUntil = nowMs + 8500;
    c.enemyStunUntil = nowMs + BOSS_PARRY_STUN_MS + (nextChain - 1) * 450;
    d.overdriveCharge = Math.min(100, d.overdriveCharge + 25 + nextChain * 5);
    // Perfect Parry Counter-Shockwave damages boss immediately (boosted by Electronic Warfare)!
    const counterDmg = Math.max(10, Math.round(shipStats.attackPower * (0.9 + nextChain * 0.25) * (1 + (env.disciplineFx?.parryCounterBonusPct ?? 0))));
    c.enemyHp = Math.max(1, c.enemyHp - counterDmg);
    pushVfx(d, ctx, {
      kind: 'shield_absorb',
      value: nextChain > 1 ? `PARRY CHAIN ×${nextChain}! COUNTER -${counterDmg}` : `PERFECT PARRY! COUNTER -${counterDmg}`,
      color: '#38bdf8',
      timestamp: nowMs,
    });
    logLine(c, ctx, `Perfect Parry Chain ×${nextChain} vs ${enemy.name}! +${nextChain * 12}% Counter ATK (8.5s) & -${counterDmg} shockwave.`, '#38bdf8');
    d.activeCombat = c;
    return true;
  }

  // Unparried Siege Strike resets Parry Chain
  c.parryChain = 0;
  const phaseBoost = 1 + c.enemyPhaseIndex * 0.24;
  const weaponPenalty = weaponBroken ? 0.75 : 1.0;
  const bossRushMult = enemy.isBoss && d.endgame?.activeProtocols?.includes('proto_boss_rush') ? 1.2 : 1.0;
  const stanceMult = cfg.combatStance === 'defensive' ? 0.5 : 1;
  const flatHit = enemy.attackPower * phaseBoost * weaponPenalty * bossRushMult * BOSS_CHARGE_DAMAGE_MULT - shipStats.defense * 0.25;
  // A share of total EHP so Siege Strikes stay a parry-or-suffer threat at every gear level.
  const siegePct = enemy.sectorId === 1 ? BOSS_S1_SIEGE_EHP_PCT : BOSS_SIEGE_EHP_PCT;
  const ehpHit = (shipStats.maxHp + shipStats.maxShield) * siegePct * weaponPenalty * bossRushMult;
  const dmg = Math.max(1, Math.round(Math.max(flatHit, ehpHit) * stanceMult));
  const res = damageShip(d, ctx, env, cfg, dmg);
  if (!ctx.silent) {
    d.screenShakeUntil = nowMs + 380;
    sfxEngine.playEnemyHit();
  }
  pushVfx(d, ctx, { kind: 'enemy_hit', value: `SIEGE STRIKE -${dmg}`, color: '#f97316', timestamp: nowMs });
  if (res.hullBroken) emergencyWarp(d, ctx, env, c);
  else d.activeCombat = c;
  return true;
}

function enemyAttack(d: SimDraft, ctx: SimContext, env: StepEnv, cfg: CombatSettings, c: ActiveCombatState, enemy: EnemyDef): void {
  const { dtSec, nowMs, shipStats } = env;
  if ((c.enemyStunUntil ?? 0) > nowMs) {
    d.activeCombat = c;
    return;
  }
  const nextE = c.enemyAttackElapsed + dtSec;
  if (c.enemyPulseUntil > nowMs) {
    c.enemyAttackElapsed = nextE; // pulse is visual only
    d.activeCombat = c;
    return;
  }
  const effectiveInterval = c.enemyAttackInterval * (enemy.isBoss ? 1 : 1 + (env.disciplineFx?.bossAttackSlowPct ?? 0));
  if (nextE < effectiveInterval) {
    c.enemyAttackElapsed = nextE;
    d.activeCombat = c;
    return;
  }
  const phaseBoost = 1 + c.enemyPhaseIndex * 0.24;
  const weaponPenalty = c.subsystems?.weapon_array.destroyed ? 0.75 : 1.0;
  const bossRushMult = enemy.isBoss && d.endgame?.activeProtocols?.includes('proto_boss_rush') ? 1.2 : 1.0;
  const rawEDmg = enemy.attackPower * phaseBoost * weaponPenalty * bossRushMult * (0.85 + Math.random() * 0.3);
  // Evasive Graze protects against patrols passively, and against Bosses when actively defending or riding a Parry Chain!
  const canGraze = !enemy.isBoss || cfg.combatStance === 'defensive' || (c.parryBuffUntil ?? 0) > nowMs;
  const grazed = canGraze && Math.random() < (env.disciplineFx?.evadeGrazeChance ?? 0);
  const finalDmg = Math.max(1, Math.round((rawEDmg - shipStats.defense * 0.25) * (grazed ? 0.5 : 1)));
  const res = damageShip(d, ctx, env, cfg, finalDmg);
  if (!ctx.silent) sfxEngine.playEnemyHit();
  pushVfx(d, ctx, {
    kind: res.absorbedOnly ? 'shield_absorb' : 'enemy_hit',
    value: grazed ? `GRAZE -${finalDmg}` : res.absorbedOnly ? `SHIELD -${finalDmg}` : `-${finalDmg}`,
    color: grazed ? '#67e8f9' : res.absorbedOnly ? '#38bdf8' : '#f43f5e',
    timestamp: nowMs,
  });
  c.enemyAttackElapsed = Math.min(nextE - effectiveInterval, effectiveInterval * 0.5);
  c.enemyPulseUntil = nowMs + 145;
  if (res.hullBroken) emergencyWarp(d, ctx, env, c);
  else d.activeCombat = c;
}
