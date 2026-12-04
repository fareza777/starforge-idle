/**
 * Full-game audit: item-flow graph, economy pacing and combat difficulty measured with the REAL sim engine.
 * Opt-in only (slow):  AUDIT=1 npx vitest run src/__tests__/gameAudit.test.ts
 * Writes machine-readable results to audit/out/*.json.
 */
import { describe, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { getModuleCost } from '../store/useGameStore';
import { computeShipStatsUncached } from '../store/sim/shipStats';
import { buildCreditCost, FightResult, makeBuild, runFight } from './helpers/combatHarness';
import { ENEMY_MAP, SECTORS } from '../data/combat';
import { HULL_TIERS, SHIP_MODULES } from '../data/shipEvolution';
import { ITEM_FARM_SKILL_MAP, SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { ITEMS, SKILLS, SKILL_MAP } from '../data/skills';
import { createDeepVoidEncounter, getDeepVoidEnemyId, getMegastructureStageCost, MEGASTRUCTURES } from '../data/phase6Endgame';
import * as economyData from '../data/economyPhase3';
import * as endgameData from '../data/endgameSystems';
import * as phase4Data from '../data/phase4Systems';
import * as strongholdData from '../data/phase5Stronghold';
import * as storyData from '../data/storyPhase2';
import * as questData from '../data/questsAndAchievements';
import * as starmapData from '../data/starmapData';

const RUN = Boolean(process.env.AUDIT);
const OUT_DIR = path.resolve(process.cwd(), 'audit', 'out');

function writeOut(name: string, data: unknown) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(data, null, 2));
}

// ------------------------------------------------------------------ static item-flow walker
type Flow = { producers: Set<string>; consumers: Set<string> };
const flow: Record<string, Flow> = {};
const touch = (id: string) => (flow[id] ??= { producers: new Set(), consumers: new Set() });
const SOURCE_KEYS = /reward|receive|bonus|drop|starter|rawOre|refinedAlloy|output/i;
const SINK_KEYS = /cost|give|deliver|input|material|require|alloy|decode|secondary/i;

function walk(node: unknown, label: string, parentKey: string, depth = 0) {
  if (depth > 8 || node == null) return;
  if (Array.isArray(node)) { node.forEach((n) => walk(n, label, parentKey, depth + 1)); return; }
  if (typeof node !== 'object') {
    if (typeof node === 'string' && ITEMS[node] && /itemid|alloy|rawore|refined|secondary/i.test(parentKey)) {
      if (SOURCE_KEYS.test(parentKey)) touch(node).producers.add(label);
      else if (SINK_KEYS.test(parentKey)) touch(node).consumers.add(label);
    }
    return;
  }
  const obj = node as Record<string, unknown>;
  if (typeof obj.itemId === 'string' && ITEMS[obj.itemId]) {
    if (SOURCE_KEYS.test(parentKey)) touch(obj.itemId).producers.add(label);
    else if (SINK_KEYS.test(parentKey)) touch(obj.itemId).consumers.add(label);
  }
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'itemId') continue;
    walk(v, label, SOURCE_KEYS.test(k) || SINK_KEYS.test(k) ? k : parentKey, depth + 1);
  }
}

describe.runIf(RUN)('GAME AUDIT', () => {
  it('1. item flow, unlock reachability & dead references', () => {
    const skillGate: Record<string, string> = {};
    for (const sk of SKILLS) {
      const r = sk.unlockReq;
      skillGate[sk.id] = r.type === 'starter' ? 'start' : r.type === 'sector_boss' ? `boss S${r.sectorId}` : r.type === 'hull_tier' ? `hull T${r.hullTier}` : `${r.skillId} Lv${r.level}`;
      for (const a of sk.actions) {
        if (a.outputItemId) touch(a.outputItemId).producers.add(`skill:${sk.id}@Lv${a.levelReq}`);
        if (a.bonusDropId) touch(a.bonusDropId).producers.add(`bonus:${sk.id}`);
        for (const c of a.inputs ?? []) touch(c.itemId).consumers.add(`input:${sk.id}@Lv${a.levelReq}`);
        for (const c of a.altInputs ?? []) touch(c.itemId).consumers.add(`altInput:${sk.id}`);
      }
    }
    for (const sec of SECTORS) for (const e of sec.enemies) for (const dr of e.drops) touch(dr.itemId).producers.add(`drop:S${sec.id}${e.isBoss ? 'boss' : ''}`);
    for (const h of HULL_TIERS) if (h.alloyCost > 0) touch(h.alloyItemId).consumers.add(`hull:T${h.tier}`);
    for (const m of SHIP_MODULES) touch(m.alloyItemId).consumers.add(`module:${m.family}`);
    for (const bp of SHIP_PART_BLUEPRINTS) for (const c of bp.craftInputs) touch(c.itemId).consumers.add(`part:${bp.id}`);
    for (const it of Object.values(ITEMS)) if (it.healAmount) touch(it.id).consumers.add('combat:auto-repair');
    touch('solar_cell_charge').consumers.add('combat:directives');
    for (const [lbl, mod] of Object.entries({ economy: economyData, endgame: endgameData, phase4: phase4Data, stronghold: strongholdData, story: storyData, quests: questData, starmap: starmapData })) {
      for (const [exp, val] of Object.entries(mod)) if (typeof val === 'object') walk(val, `${lbl}.${exp}`, '');
    }
    for (const m of MEGASTRUCTURES) for (let s = 0; s < 8; s++) for (const c of getMegastructureStageCost(m.id, s).materials) touch(c.itemId).consumers.add(`mega:${m.id}`);

    const deadEnds: string[] = []; // produced but never consumed (only sellable)
    const unobtainable: string[] = [];
    const table: Record<string, { producers: string[]; consumers: string[] }> = {};
    for (const id of Object.keys(ITEMS)) {
      const f = touch(id);
      table[id] = { producers: [...f.producers], consumers: [...f.consumers] };
      if (f.consumers.size === 0) deadEnds.push(id);
      if (f.producers.size === 0) unobtainable.push(id);
    }
    const badFarmMap = Object.entries(ITEM_FARM_SKILL_MAP).filter(([, sid]) => !SKILL_MAP[sid]).map(([i, s]) => `${i} -> ${s}`);
    const wrongFarmMap = Object.entries(ITEM_FARM_SKILL_MAP).filter(([i, sid]) => SKILL_MAP[sid] && !SKILL_MAP[sid].actions.some((a) => a.outputItemId === i)).map(([i, s]) => `${i} -> ${s}`);

    // Lowest skill level that can craft each hull / module / part alloy
    const minLevelFor = (itemId: string) => {
      let best: { skill: string; level: number; gate: string } | null = null;
      for (const sk of SKILLS) for (const a of sk.actions) if (a.outputItemId === itemId && (!best || a.levelReq < best.level)) best = { skill: sk.id, level: a.levelReq, gate: skillGate[sk.id] };
      return best;
    };
    const hullMaterials = HULL_TIERS.filter((h) => h.alloyCost > 0).map((h) => ({ tier: h.tier, sectorReq: h.requiredSectorCleared, item: h.alloyItemId, qty: h.alloyCost, craftedBy: minLevelFor(h.alloyItemId), drops: [...touch(h.alloyItemId).producers].filter((p) => p.startsWith('drop')) }));
    const moduleMaterials = SHIP_MODULES.map((m) => ({ family: m.family, item: m.alloyItemId, craftedBy: minLevelFor(m.alloyItemId), qtyToLv30: Array.from({ length: 30 }, (_, l) => getModuleCost(m.family, l).alloyQty).reduce((a, b) => a + b, 0), creditsToLv30: Array.from({ length: 30 }, (_, l) => getModuleCost(m.family, l).credits).reduce((a, b) => a + b, 0) }));
    writeOut('itemFlow.json', { deadEnds, unobtainable, badFarmMap, wrongFarmMap, hullMaterials, moduleMaterials, skillGate, table });
    console.log('DEAD-END items (no consumer):', deadEnds);
    console.log('UNOBTAINABLE items:', unobtainable);
    console.log('Bad farm-map skill ids:', badFarmMap);
    console.log('Farm-map points to skill that does not make it:', wrongFarmMap.length);
  });

  it('2. combat + economy per sector with the real engine', () => {
    const rows: unknown[] = [];
    let prevCost = 0;
    const fmt = (r: FightResult) => (r.won ? `${r.sec}s/${r.hpLeftPct}%` : r.died ? 'DIED' : 'timeout');
    for (let s = 1; s <= 25; s++) {
      const on = makeBuild(s, 'oncurve');
      const under = makeBuild(s, 'undergeared');
      const opt = makeBuild(s, 'optimized');
      const bossId = `s${s}_boss`;
      const boss = ENEMY_MAP[bossId];
      const onStats = computeShipStatsUncached(on.input);
      const bossAfk = runFight(on, bossId, 'afk', 900);
      const bossAuto = runFight(on, bossId, 'autopilot', 900);
      const bossManual = runFight(on, bossId, 'manual', 900);
      const bossUnderManual = runFight(under, bossId, 'manual', 900);
      const bossOptManual = runFight(opt, bossId, 'manual', 900);
      const mob6 = runFight(on, `s${s}_e6`, 'autopilot', 900, { stopOnFirstKill: false, repairs: 0 });
      const bossFarm = runFight(opt, bossId, 'autopilot', 3600, { stopOnFirstKill: false, repairs: 40 });
      const cost = buildCreditCost(on);
      const deltaCost = cost.total - prevCost;
      prevCost = cost.total;
      const row = {
        sector: s,
        build: { hull: on.hullTier, modLv: on.modLv, parts: `${on.partCount}x ${on.partRarity}+${on.enhanceLv}`, skillLv: on.skillLv, mega: on.megaStage },
        player: { atk: onStats.attackPower, hp: onStats.maxHp, shd: onStats.maxShield, def: onStats.defense },
        boss: { hp: boss.maxHp, shd: boss.maxShield, atk: boss.attackPower, def: boss.defense, cr: boss.creditsReward },
        bossAfk, bossAuto, bossManual, bossUnderManual, bossOptManual,
        mob6Farm: { died: mob6.died, kills: mob6.kills, crPerHr: mob6.creditsPerHr },
        bossFarm: { kills: bossFarm.kills, died: bossFarm.died, crPerHr: bossFarm.creditsPerHr, parts: bossFarm.partsDropped, salvageCrPerHr: Math.round(bossFarm.salvageValue * (3600 / Math.max(1, bossFarm.sec))) },
        buildCost: cost,
        mobFarmHours: mob6.creditsPerHr > 0 ? Number((deltaCost / mob6.creditsPerHr).toFixed(1)) : null,
        extraHoursToOptimized: mob6.creditsPerHr > 0 ? Number(((buildCreditCost(opt).total - cost.total) / mob6.creditsPerHr).toFixed(1)) : null,
      };
      rows.push(row);
      console.log(`S${s} afk=${fmt(bossAfk)} auto=${fmt(bossAuto)} manual=${fmt(bossManual)} under=${fmt(bossUnderManual)} opt=${fmt(bossOptManual)} | mob6 ${mob6.creditsPerHr}/h | bossFarm ${bossFarm.creditsPerHr}/h salvage ${row.bossFarm.salvageCrPerHr}/h kills ${bossFarm.kills} | ${row.mobFarmHours}h`);
    }
    writeOut('sectors.json', rows);
  }, 900_000);

  it('3. deep-void scaling and late-game sinks', () => {
    const opt = makeBuild(25, 'optimized');
    const rows: unknown[] = [];
    for (const d of [1, 2, 3, 5, 8, 10, 15, 20, 30]) {
      const enemy = createDeepVoidEncounter(d);
      const r = runFight(opt, getDeepVoidEnemyId(d), 'autopilot', 900, { stopOnFirstKill: true, repairs: 30 });
      rows.push({ depth: d, enemy: { hp: enemy.maxHp, atk: enemy.attackPower, def: enemy.defense, cr: enemy.creditsReward }, result: r });
      console.log(`Void depth ${d}: ${r.won ? 'WON in ' + r.sec + 's' : r.died ? 'DIED' : 'timeout'} (enemy cr ${enemy.creditsReward})`);
    }
    const megaSink = MEGASTRUCTURES.map((m) => ({ id: m.id, stageCosts: Array.from({ length: 12 }, (_, s) => getMegastructureStageCost(m.id, s).credits) }));
    writeOut('deepVoid.json', { rows, megaSink });
  }, 600_000);
});
