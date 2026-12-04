/**
 * Shared combat harness: builds a player at a given point of the progression curve and runs the REAL
 * simulation engine (stepInto) against an enemy. Used by balanceAudit.test.ts and gameAudit.test.ts.
 */
import { useGameStore, getModuleCost, getPartEnhanceCost } from '../../store/useGameStore';
import { createDraft } from '../../store/sim/draft';
import { stepInto } from '../../store/sim/simulateStep';
import { ShipStatsInput } from '../../store/sim/shipStats';
import { ENEMY_MAP, getEffectiveWeakness, SECTORS } from '../../data/combat';
import { isCombatStyleUnlockedPure } from '../../data/phase4Systems';
import { HULL_TIERS, SHIP_MODULES } from '../../data/shipEvolution';
import { PART_BLUEPRINT_MAP, SHIP_PART_BLUEPRINTS } from '../../data/shipParts';
import { SKILLS, XP_TABLE } from '../../data/skills';
import { createDeepVoidEncounter, getMegastructureStageCost, MEGASTRUCTURES, parseDeepVoidDepth } from '../../data/phase6Endgame';
import { EnemyDef, OwnedShipPart, ShipModuleFamily } from '../../types/game';

const DT = 0.2;
const initial = useGameStore.getState();

/** Deterministic Math.random for reproducible fights (mulberry32). Returns a restore function. */
export function seedRandom(seed: number): () => void {
  const original = Math.random;
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => {
    Math.random = original;
  };
}

// ------------------------------------------------------------------ build model (same curve as balanceAudit.test.ts)
export type Gear = 'undergeared' | 'oncurve' | 'optimized';

function makeSkills(level: number) {
  const out: Record<string, { level: number; xp: number; masteryPoolXp: number; actionMastery: Record<string, number> }> = {};
  for (const s of SKILLS) out[s.id] = { level, xp: XP_TABLE[level] ?? 0, masteryPoolXp: 0, actionMastery: {} };
  return out;
}

export interface Build {
  input: ShipStatsInput;
  hullTier: number;
  modLv: number;
  partRarity: string;
  enhanceLv: number;
  partCount: number;
  megaStage: number;
  skillLv: number;
}

export function makeBuild(sector: number, gear: Gear): Build {
  let hullTier = 1;
  for (const h of HULL_TIERS) if (sector - 1 >= h.requiredSectorCleared) hullTier = h.tier;
  if (gear === 'undergeared') hullTier = Math.max(1, hullTier - 1);
  const skillLv = gear === 'undergeared' ? Math.max(1, Math.round(sector * 2.2)) : gear === 'oncurve' ? Math.min(100, Math.max(3, Math.round(sector * 3.8))) : Math.min(100, Math.max(6, Math.round(sector * 4.2)));
  const modLv = gear === 'undergeared' ? Math.max(0, Math.floor(sector * 0.35)) : gear === 'oncurve' ? Math.min(28, Math.max(1, Math.round(sector * 1.05))) : Math.min(30, Math.max(3, Math.round(sector * 1.25)));
  const modules = Object.fromEntries(SHIP_MODULES.map((m) => [m.family, modLv])) as Record<ShipModuleFamily, number>;
  const targetRarity = gear === 'undergeared' ? 'common' : sector >= 19 ? 'legendary' : sector >= 10 ? 'epic' : sector >= 4 ? 'rare' : 'common';
  const enhanceLv = gear === 'undergeared' ? 0 : gear === 'oncurve' ? Math.min(6, Math.floor(sector / 4)) : Math.min(10, Math.floor(sector / 2.5));
  const famLimit = gear === 'undergeared' ? 3 : gear === 'oncurve' ? Math.min(14, 4 + Math.floor(sector * 0.45)) : 14;
  const ownedParts: OwnedShipPart[] = [];
  const equippedParts: Partial<Record<ShipModuleFamily, string>> = {};
  for (const m of SHIP_MODULES.slice(0, famLimit)) {
    const bp = SHIP_PART_BLUEPRINTS.find((b) => b.family === m.family && b.rarity === targetRarity) ?? SHIP_PART_BLUEPRINTS.find((b) => b.family === m.family)!;
    const uid = `p_${m.family}`;
    ownedParts.push({ uid, blueprintId: bp.id, family: m.family, rarity: bp.rarity, enhanceLevel: enhanceLv, obtainedAt: 0 });
    equippedParts[m.family] = uid;
  }
  const megaStage = gear === 'optimized' && sector >= 12 ? Math.min(5, Math.floor((sector - 8) / 3)) : gear === 'oncurve' && sector >= 15 ? Math.min(3, Math.floor((sector - 12) / 4)) : 0;
  const input: ShipStatsInput = {
    ship: { hullTier, modules, doctrine: 'prospector', emblem: 'orbital_compass' },
    skills: makeSkills(skillLv),
    combatStyle: 'kinetic',
    combatStance: gear === 'optimized' ? 'overcharge' : 'balanced',
    directives: { precisionLock: gear === 'optimized', aegisHarmonic: gear === 'optimized', salvageOverride: false },
    inventory: { solar_cell_charge: 200 },
    starNodes: { vega_firepower: Math.min(10, Math.floor(sector / 2.5)), polaris_shield: Math.min(10, Math.floor(sector / 2.5)) },
    highestSectorBossCleared: Math.max(0, sector - 1),
    selectedSectorId: Math.min(25, sector),
    equippedParts,
    ownedParts,
    enemyKillCounts: {},
    ascensionPerks: {},
    unlockedHulls: Array.from({ length: hullTier }, (_, i) => i + 1),
    endgame: {
      megastructures: { dyson_swarm: megaStage, orbital_shipyard: megaStage, hyper_relay: megaStage },
      deepVoidMaxDepth: 0, deepVoidSelectedDepth: 1, deepVoidClears: 0, voidEssence: 0, endlessBestWave: 0, endlessMilestoneClaimed: 0,
      activeEndless: null, masteryCoresTotal: 2,
      unlockedMasteryNodes: gear === 'optimized' && sector >= 18 ? ['art_calib', 'art_pen', 'aeg_plate'] : [],
      activeProtocols: [], hullRegistry: [],
    },
  };
  return { input, hullTier, modLv, partRarity: targetRarity, enhanceLv, partCount: famLimit, megaStage, skillLv };
}

/** Credits the build costs to assemble from scratch (hulls + modules + parts + enhancement + megastructures). */
export function buildCreditCost(b: Build) {
  let hull = 0;
  for (const h of HULL_TIERS) if (h.tier <= b.hullTier) hull += h.creditsCost;
  let modules = 0;
  for (const m of SHIP_MODULES) for (let l = 0; l < b.modLv; l++) modules += getModuleCost(m.family, l).credits;
  let parts = 0;
  for (const p of b.input.ownedParts) {
    parts += PART_BLUEPRINT_MAP[p.blueprintId].craftCredits;
    for (let e = 0; e < p.enhanceLevel; e++) parts += getPartEnhanceCost({ ...p, enhanceLevel: e }).credits;
  }
  let mega = 0;
  for (const m of MEGASTRUCTURES) for (let s = 0; s < b.megaStage; s++) mega += getMegastructureStageCost(m.id, s).credits;
  return { hull, modules, parts, mega, total: hull + modules + parts + mega };
}

export const REPAIR_BY_SECTOR = (s: number) => (s >= 22 ? 'omega_repair_swarm' : s >= 18 ? 'sovereign_nanites' : s >= 14 ? 'aether_regen_pack' : s >= 10 ? 'cryo_med_pack' : s >= 5 ? 'nano_repair_kit' : 'patch_gel');

/** afk = default toggles; autopilot = every toggle on (engine gates them by Tactical Command level);
 *  manual = an attentive player: parries Siege Strikes, matches weakness and cycles subsystems by hand. */
export type Policy = 'afk' | 'autopilot' | 'manual';

export function playManually(d: ReturnType<typeof createDraft>, enemy: EnemyDef): void {
  const c = d.activeCombat;
  if (!c || c.respawnTimer > 0) return;
  const weak = getEffectiveWeakness(enemy, c.enemyPhaseIndex);
  if (d.combatStyle !== weak && isCombatStyleUnlockedPure({ skills: d.skills, highestSectorBossCleared: d.highestSectorBossCleared, equippedParts: useGameStore.getState().equippedParts, ship: d.ship }, weak)) d.combatStyle = weak;
  let next = c;
  if (c.subsystems && c.targetSubsystem && c.targetSubsystem !== 'hull' && c.subsystems[c.targetSubsystem].destroyed) {
    const order = ['shield_core', 'weapon_array', 'thrusters'] as const;
    next = { ...next, targetSubsystem: order.find((k) => !c.subsystems![k].destroyed) ?? 'hull' };
  }
  if (c.bossCharging && !c.parried && d.overdriveCharge >= 50 && (c.bossChargeElapsed ?? 0) >= (c.bossChargeWindup ?? 2.6) * 0.4) {
    next = { ...next, parried: true };
    d.overdriveCharge -= 50;
  }
  if (next !== c) d.activeCombat = next;
}

export interface FightResult {
  won: boolean;
  died: boolean;
  sec: number;
  kills: number;
  creditsPerHr: number;
  partsDropped: number;
  salvageValue: number;
  repairsUsed: number;
  hpLeftPct: number;
  quantumPointsGained: number;
}

/** Runs the real combat engine (stepInto) against one enemy for up to maxSec. */
export function runFight(b: Build, enemyId: string, policy: Policy, maxSec: number, opts: { stopOnFirstKill: boolean; repairs?: number; priorVoidRecord?: number } = { stopOnFirstKill: true }): FightResult {
  const enemy = ENEMY_MAP[enemyId] ?? createDeepVoidEncounter(parseDeepVoidDepth(enemyId) ?? 1);
  const sector = Math.min(25, enemy.sectorId);
  useGameStore.setState(initial, true);
  const kills: Record<string, number> = {};
  if (ENEMY_MAP[enemyId]) for (const e of SECTORS[sector - 1].enemies) if (e.orderIndex < enemy.orderIndex) kills[e.id] = 1;
  const repairId = REPAIR_BY_SECTOR(sector);
  const repairs = opts.repairs ?? 12;
  const s = b.input;
  useGameStore.setState({
    ship: { ...initial.ship, ...s.ship },
    skills: s.skills,
    combatStyle: s.combatStyle,
    combatStance: s.combatStance,
    directives: s.directives,
    inventory: { ...s.inventory, [repairId]: repairs },
    starNodes: s.starNodes,
    highestSectorBossCleared: Math.max(s.highestSectorBossCleared, !ENEMY_MAP[enemyId] ? 25 : 0),
    selectedSectorId: s.selectedSectorId,
    equippedParts: s.equippedParts,
    ownedParts: s.ownedParts,
    enemyKillCounts: kills,
    unlockedHulls: s.unlockedHulls!,
    endgame: { ...initial.endgame, ...s.endgame! },
    equippedRepairItemId: repairId,
    autoRepairThresholdPct: 45,
    autopilot: policy === 'autopilot'
      ? { autoMatchWeakness: true, autoTargetSubsystem: true, autoParryAssist: true, autoAdvanceQueue: true }
      : { ...initial.autopilot },
  });
  const stats = useGameStore.getState().getShipComputedStats();
  useGameStore.setState({ ship: { ...useGameStore.getState().ship, currentHp: stats.maxHp, currentShield: stats.maxShield } });
  if (ENEMY_MAP[enemyId]) useGameStore.getState().startCombat(enemyId);
  else {
    const depth = enemy.sectorId - 25;
    useGameStore.setState({ endgame: { ...useGameStore.getState().endgame, deepVoidMaxDepth: Math.max(depth - 1, opts.priorVoidRecord ?? 0) } });
    useGameStore.getState().launchDeepVoidSortie(depth);
  }
  const st = useGameStore.getState();
  if (!st.activeCombat) return { won: false, died: false, sec: 0, kills: 0, creditsPerHr: 0, partsDropped: 0, salvageValue: 0, repairsUsed: 0, hpLeftPct: 0, quantumPointsGained: 0 };
  const d = createDraft(st);
  const credits0 = d.credits;
  const qp0 = d.quantumPoints;
  const parts0 = d.ownedParts.length;
  const t0 = Date.now();
  const steps = Math.ceil(maxSec / DT);
  let sec = 0;
  let died = false;
  for (let i = 1; i <= steps; i++) {
    if (policy === 'manual') playManually(d, enemy);
    stepInto(st, d, DT, t0 + i * DT * 1000, { silent: true, checkAchievements: false });
    sec = i * DT;
    if (!d.activeCombat) {
      if ((d.enemyKillCounts[enemyId] ?? 0) === 0 && !(d.endgame?.deepVoidClears ?? 0)) died = true;
      break;
    }
    if (opts.stopOnFirstKill && (d.enemyKillCounts[enemyId] ?? 0) >= 1) break;
  }
  const k = d.enemyKillCounts[enemyId] ?? (d.endgame.deepVoidClears > 0 ? 1 : 0);
  const newParts = d.ownedParts.slice(0, d.ownedParts.length - parts0);
  const salvageValue = newParts.reduce((acc, p) => acc + (p.looted ? 0 : Math.round((PART_BLUEPRINT_MAP[p.blueprintId]?.craftCredits ?? 0) * (0.45 + p.enhanceLevel * 0.08))), 0);
  return {
    won: k >= 1,
    died,
    sec: Number(sec.toFixed(1)),
    kills: k,
    creditsPerHr: Math.round(((d.credits - credits0) / Math.max(1, sec)) * 3600),
    partsDropped: newParts.length,
    salvageValue,
    repairsUsed: repairs - (d.inventory[repairId] ?? 0),
    quantumPointsGained: d.quantumPoints - qp0,
    hpLeftPct: Math.round(((d.ship.currentHp + d.ship.currentShield) / (stats.maxHp + stats.maxShield)) * 100),
  };
}

