import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeDisciplineEffects } from '../data/disciplineEffects';
import { HULL_TIERS } from '../data/shipEvolution';
import { getPlanetVisitReward, UNCHARTED_PLANETS } from '../data/endgameSystems';
import { getMegastructureStageCost } from '../data/phase6Endgame';
import { computeReactorGridBonuses } from '../data/phase4Systems';
import { getStrongholdBuildingCost, STRONGHOLD_PLANETS } from '../data/phase5Stronghold';
import { SECTORS } from '../data/combat';
import { createDraft } from '../store/sim/draft';
import { stepInto } from '../store/sim/simulateStep';
import { computeShipStatsUncached, ShipStatsInput } from '../store/sim/shipStats';
import { useGameStore } from '../store/useGameStore';
import { makeBuild } from './helpers/combatHarness';
import { ReactorGridState } from '../types/game';

// Levels 60 and 74 sit in the same R50 milestone band, so only the discipline's own effect can differ.
const LOW = 60;
const HIGH = 74;
const GRID: ReactorGridState = { cells: { 6: 'shield_relay', 7: 'reactor', 8: 'capacitor' } };

function withSkill(input: ShipStatsInput, skillId: string, level: number): ShipStatsInput {
  const skills = Object.fromEntries(Object.entries(input.skills).map(([id, sp]) => [id, { ...sp, level: LOW }]));
  return { ...input, skills: { ...skills, [skillId]: { ...skills[skillId], level } } };
}

function fxFor(skillId: string, level: number) {
  return computeDisciplineEffects({ [skillId]: { level } });
}

describe('discipline signature effects change real game numbers', () => {
  const snap = useGameStore.getState();
  afterEach(() => {
    vi.restoreAllMocks();
    useGameStore.setState(snap, true);
  });

  it('Weaponry Assembly amplifies equipped weapon part attack', () => {
    const base = makeBuild(12, 'optimized').input;
    const lo = computeShipStatsUncached(withSkill(base, 'weaponry_assembly', LOW));
    const hi = computeShipStatsUncached(withSkill(base, 'weaponry_assembly', HIGH));
    expect(hi.attackPower).toBeGreaterThan(lo.attackPower);
  });

  it('Shield Engineering amplifies equipped shield part capacity', () => {
    const base = makeBuild(12, 'optimized').input;
    const lo = computeShipStatsUncached(withSkill(base, 'shield_engineering', LOW));
    const hi = computeShipStatsUncached(withSkill(base, 'shield_engineering', HIGH));
    expect(hi.maxShield).toBeGreaterThan(lo.maxShield);
  });

  it('Nanotech Assembly raises the stat gain per part Enhance level', () => {
    const base = makeBuild(12, 'optimized').input;
    const lo = computeShipStatsUncached(withSkill(base, 'nanotech_assembly', LOW));
    const hi = computeShipStatsUncached(withSkill(base, 'nanotech_assembly', HIGH));
    expect(hi.attackPower).toBeGreaterThan(lo.attackPower);
    expect(hi.maxHp).toBeGreaterThan(lo.maxHp);
  });

  it('Reactor Physics and Cryo-Chemistry amplify Reactor Grid bonuses', () => {
    const raw = computeReactorGridBonuses(GRID, 1);
    expect(raw.attackPct).toBeGreaterThan(0);
    const boosted = computeReactorGridBonuses(GRID, 1, 1.2);
    expect(boosted.attackPct).toBeCloseTo(raw.attackPct * 1.2, 6);
    expect(boosted.shieldPct).toBeCloseTo(raw.shieldPct * 1.2, 6);

    const base = { ...makeBuild(12, 'optimized').input, reactorGrid: GRID };
    for (const skillId of ['reactor_physics', 'cryo_chemistry']) {
      const lo = computeShipStatsUncached(withSkill(base, skillId, LOW));
      const hi = computeShipStatsUncached(withSkill(base, skillId, HIGH));
      expect(hi.attackPower, skillId).toBeGreaterThan(lo.attackPower);
    }
  });

  it('Hull Forging lowers the alloy actually consumed by a Hull Evolution', () => {
    const next = HULL_TIERS[1];
    const discount = fxFor('hull_forging', 100).hullAlloyDiscountPct;
    expect(discount).toBeGreaterThan(0);
    const expected = Math.ceil(next.alloyCost * (1 - discount));
    expect(expected).toBeLessThan(next.alloyCost);

    useGameStore.setState({
      highestSectorBossCleared: 25,
      credits: 10_000_000,
      ship: { ...snap.ship, hullTier: 1 },
      unlockedHulls: [1],
      skills: { ...snap.skills, hull_forging: { ...snap.skills.hull_forging, level: 100 } },
      inventory: { [next.alloyItemId]: expected },
    });
    expect(useGameStore.getState().evolveHull()).toBe(true);
    expect(useGameStore.getState().inventory[next.alloyItemId] ?? 0).toBe(0);
  });

  it('Deep-Space Recon shortens the Uncharted Planet cooldown that is actually set', () => {
    const planet = UNCHARTED_PLANETS[0];
    const mult = fxFor('deep_recon', 100).planetCooldownMult;
    expect(mult).toBeLessThan(1);
    const baseCd = getPlanetVisitReward(planet, []).cooldownMs;
    expect(getPlanetVisitReward(planet, [], mult).cooldownMs).toBe(Math.round(baseCd * mult));

    useGameStore.setState({
      highestSectorBossCleared: 25,
      planetCooldowns: {},
      discoveredBlueprints: [],
      skills: { ...snap.skills, deep_recon: { ...snap.skills.deep_recon, level: 100 } },
    });
    const before = Date.now();
    expect(useGameStore.getState().exploreUnchartedPlanet(planet.id)).toBe(true);
    const cdUntil = useGameStore.getState().planetCooldowns[planet.id];
    expect(cdUntil - before).toBeLessThan(baseCd);
  });

  it('Citadel Construction lowers Stronghold and Megastructure credit costs that are actually charged', () => {
    const mult = fxFor('citadel_construction', 100).citadelCostMult;
    expect(mult).toBeLessThan(1);
    const planet = STRONGHOLD_PLANETS[0];
    const sh = getStrongholdBuildingCost(planet, 'extractor', 2);
    expect(getStrongholdBuildingCost(planet, 'extractor', 2, mult).credits).toBe(Math.round(sh.credits * mult));

    const mega = getMegastructureStageCost('dyson_swarm', 0);
    const discounted = getMegastructureStageCost('dyson_swarm', 0, mult);
    expect(discounted.credits).toBe(Math.round(mega.credits * mult));

    const inv = Object.fromEntries(mega.materials.map((m) => [m.itemId, m.qty]));
    useGameStore.setState({
      highestSectorBossCleared: 25,
      credits: discounted.credits,
      inventory: inv,
      skills: { ...snap.skills, citadel_construction: { ...snap.skills.citadel_construction, level: 100 } },
    });
    expect(useGameStore.getState().buildMegastructureStage('dyson_swarm')).toBe(true);
    expect(useGameStore.getState().credits).toBe(0);
  });

  it('Munitions Synthesis lets Combat Directives fire without spending Photonic Cells', () => {
    // Fixed roll 0.1: the 25% spend roll always hits; the save roll only succeeds when saveChance > 0.1.
    expect(fxFor('munitions_synthesis', 30).directiveSaveChance).toBeLessThan(0.1);
    expect(fxFor('munitions_synthesis', 45).directiveSaveChance).toBeGreaterThan(0.1);

    const cellsSpent = (level: number): number => {
      useGameStore.setState(snap, true);
      const b = makeBuild(5, 'optimized').input;
      useGameStore.setState({
        ship: { ...snap.ship, ...b.ship },
        skills: { ...b.skills, munitions_synthesis: { ...b.skills.munitions_synthesis, level } },
        directives: { precisionLock: true, aegisHarmonic: false, salvageOverride: false },
        inventory: { solar_cell_charge: 500 },
        equippedParts: b.equippedParts,
        ownedParts: b.ownedParts,
        unlockedHulls: b.unlockedHulls!,
        highestSectorBossCleared: 4,
        selectedSectorId: 5,
      });
      const enemy = SECTORS[4].enemies.find((e) => !e.isBoss)!;
      useGameStore.getState().startCombat(enemy.id);
      vi.spyOn(Math, 'random').mockReturnValue(0.1);
      const st = useGameStore.getState();
      const d = createDraft(st);
      const t0 = Date.now();
      for (let i = 1; i <= 150; i++) stepInto(st, d, 0.2, t0 + i * 200, { silent: true, checkAchievements: false });
      vi.restoreAllMocks();
      return 500 - (d.inventory.solar_cell_charge ?? 0);
    };

    const spentLow = cellsSpent(30);
    const spentHigh = cellsSpent(45);
    expect(spentLow).toBeGreaterThan(0);
    expect(spentHigh).toBe(0);
  });
});
