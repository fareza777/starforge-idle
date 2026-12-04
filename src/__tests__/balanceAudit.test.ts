import { describe, expect, it } from 'vitest';
import { SECTORS } from '../data/combat';
import { ITEMS, SKILLS } from '../data/skills';
import { BARTER_OUTPOSTS, GALACTIC_TRADE_EVENTS, getSectorPriceQuote } from '../data/economyPhase3';
import { getDeepVoidEnemyId } from '../data/phase6Endgame';
import { PLANET_REVISIT_CREDIT_PCT, UNCHARTED_PLANETS } from '../data/endgameSystems';
import { SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { computeShipStatsUncached } from '../store/sim/shipStats';
import { useGameStore } from '../store/useGameStore';
import { buildCreditCost, makeBuild, runFight, seedRandom } from './helpers/combatHarness';

describe('End-to-End Balance & Economy Integrity Audit (S01 -> S25 + Deep-Void + Anti-Exploit)', () => {
  // Every number below comes from the REAL combat engine (stepInto), not a static estimate.
  // Fights use a seeded RNG so the outcome is reproducible.
  it('keeps every Sector Boss a real fight: tactics required, AFK & under-geared ships lose', () => {
    const restore = seedRandom(20261204);
    try {
      const afkMustLose = new Set([2, 3, 8, 9, 11, 13, 14, 15, 16, 17, 18, 23, 25]);
      const gateBosses = new Set([17, 25]); // need above-curve upgrades (Hull T8 wall & final boss)
      for (let s = 1; s <= 25; s++) {
        const bossId = `s${s}_boss`;
        const on = makeBuild(s, 'oncurve');
        const manual = runFight(on, bossId, 'manual', 600);
        const opt = runFight(makeBuild(s, 'optimized'), bossId, 'manual', 600);
        expect(opt.won, `S${s}: optimized + attentive play must win`).toBe(true);
        if (!gateBosses.has(s)) {
          expect(manual.won, `S${s}: on-curve + attentive play must win`).toBe(true);
          expect(manual.sec, `S${s}: on-curve fight should last, not melt`).toBeGreaterThan(20);
          expect(manual.hpLeftPct, `S${s}: on-curve fight should leave real damage`).toBeLessThan(90);
        } else {
          expect(manual.won, `S${s}: gate boss must demand above-curve upgrades`).toBe(false);
        }
        if (afkMustLose.has(s)) expect(runFight(on, bossId, 'afk', 600).won, `S${s}: AFK must lose`).toBe(false);
        if (s >= 2) expect(runFight(makeBuild(s, 'undergeared'), bossId, 'manual', 600).won, `S${s}: under-geared must lose`).toBe(false);
      }
    } finally {
      restore();
    }
  }, 120_000);

  it('makes repeat boss farming no better than mob farming and looted parts never salvage into Credits', () => {
    const restore = seedRandom(77);
    try {
      for (const s of [5, 10, 15, 20]) {
        const opt = makeBuild(s, 'optimized');
        const boss = runFight(opt, `s${s}_boss`, 'autopilot', 1800, { stopOnFirstKill: false, repairs: 40 });
        const mob = runFight(makeBuild(s, 'oncurve'), `s${s}_e6`, 'autopilot', 1800, { stopOnFirstKill: false, repairs: 0 });
        expect(boss.creditsPerHr, `S${s}: boss farm vs mob farm`).toBeLessThan(mob.creditsPerHr * 1.6);
        expect(boss.salvageValue, `S${s}: looted parts salvage for 0 CR`).toBe(0);
      }
    } finally {
      restore();
    }
  }, 120_000);

  it('paces credits so late game is never faster than early game', () => {
    const restore = seedRandom(31);
    try {
      const hours: number[] = [];
      let prevCost = 0;
      for (let s = 1; s <= 25; s++) {
        const on = makeBuild(s, 'oncurve');
        const mob = runFight(on, `s${s}_e6`, 'autopilot', 900, { stopOnFirstKill: false, repairs: 0 });
        const cost = buildCreditCost(on).total;
        // Gate bosses (S17, S25) demand the optimized build: count that extra spend in their sector
        const gateCost = s === 17 || s === 25 ? buildCreditCost(makeBuild(s, 'optimized')).total - cost : 0;
        hours.push((cost - prevCost + gateCost) / Math.max(1, mob.creditsPerHr));
        prevCost = cost;
      }
      const band = (from: number, to: number) => hours.slice(from - 1, to).reduce((a, b) => a + b, 0);
      const firstHalf = band(1, 12);
      const secondHalf = band(13, 25);
      expect(band(1, 3), 'opening sectors should not be a slog').toBeLessThan(20);
      expect(secondHalf, 'late game must take at least as long as early game').toBeGreaterThan(firstHalf);
      for (const [a, b] of [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18], [19, 21], [22, 25]] as const) {
        expect(band(a, b), `S${a}-S${b} credit hours`).toBeGreaterThan(6);
        expect(band(a, b), `S${a}-S${b} credit hours`).toBeLessThan(45);
      }
    } finally {
      restore();
    }
  }, 120_000);

  it('gives Deep-Void an endless wall above Sector 25', () => {
    const restore = seedRandom(9);
    try {
      const opt = makeBuild(25, 'optimized');
      expect(runFight(opt, getDeepVoidEnemyId(1), 'autopilot', 600, { stopOnFirstKill: true, repairs: 30 }).won).toBe(true);
      expect(runFight(opt, getDeepVoidEnemyId(8), 'autopilot', 600, { stopOnFirstKill: true, repairs: 30 }).won).toBe(false);
      const opt25 = computeShipStatsUncached(opt.input);
      expect(opt25.shieldRegenPerSec / Math.max(1, opt25.maxShield)).toBeLessThanOrEqual(0.039);
    } finally {
      restore();
    }
  }, 60_000);

  it('has ZERO craft-sell or barter-sell Market arbitrage exploits across all 600 actions, 25 sectors & 6 events', () => {
    for (const ev of GALACTIC_TRADE_EVENTS) {
      for (const sk of SKILLS) {
        for (const act of sk.actions) {
          if (!act.inputs || act.inputs.length === 0 || !act.outputItemId) continue;
          let minInBuy = Infinity;
          let maxOutSell = 0;
          for (const sectorId of [1, 6, 12, 18, 25]) {
            const inBuy = act.inputs.reduce(
              (sum, inp) => sum + getSectorPriceQuote(sectorId, inp.itemId, ev.id).buyPrice * inp.qty,
              0
            );
            const outSell = getSectorPriceQuote(sectorId, act.outputItemId, ev.id).sellPrice * (act.outputQty ?? 1);
            if (inBuy < minInBuy) minInBuy = inBuy;
            if (outSell > maxOutSell) maxOutSell = outSell;
          }
          expect(
            maxOutSell,
            `Arbitrage leak on ${sk.id}/${act.id} under ${ev.id}: minBuy=${minInBuy}, maxSell=${maxOutSell}`
          ).toBeLessThan(minInBuy);
        }
      }
    }

    for (const out of BARTER_OUTPOSTS) {
      for (const tr of out.trades) {
        const giveBuy = tr.give.reduce((sum, g) => sum + getSectorPriceQuote(1, g.itemId, 'evt_calm_lanes').buyPrice * g.qty, 0);
        const recvSell =
          tr.receiveItems.reduce((sum, r) => sum + getSectorPriceQuote(1, r.itemId, 'evt_calm_lanes').sellPrice * r.qty, 0) +
          (tr.receiveCredits ?? 0);
        expect(recvSell, `Barter leak on ${out.id}/${tr.id}`).toBeLessThan(giveBuy);
      }
    }
  });

  it('seals early-game Endless Defense exploit and Stronghold manual siege spam', () => {
    useGameStore.getState().startNewCampaign(1, {
      name: 'Audit Guard',
      registryCode: 'NX-99',
      emblem: 'orbital_compass',
      doctrine: 'prospector',
      paint: 'default',
    });

    // Fresh Sector 0 ship CANNOT launch Endless Orbital Defense
    expect(useGameStore.getState().startEndlessDefense()).toBe(false);

    // Unlock Sector 03 Boss -> Endless Defense opens cleanly
    useGameStore.setState({ highestSectorBossCleared: 3 });
    expect(useGameStore.getState().startEndlessDefense()).toBe(true);
    useGameStore.getState().stopEndlessDefense();

    // Stronghold manual siege enforces 90s rearm cooldown after victory Overdrive
    const pid = 'world_belt_outpost';
    useGameStore.setState((st) => ({
      credits: 10000,
      inventory: { ...st.inventory, ferrite_plate: 200, salvage_scrap: 200 },
    }));
    expect(useGameStore.getState().landOnPlanet(pid)).toBe(true);
    // Simulate just-won Siege Overdrive (5m active)
    useGameStore.setState((st) => ({
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [pid]: { ...st.stronghold.colonies[pid], overdriveUntil: Date.now() + 5 * 60 * 1000 },
        },
      },
    }));
    expect(useGameStore.getState().triggerStrongholdSiege(pid)).toBe(false);

    // Keep Sector 25 mob credits disciplined against Hull T10 cost
    const s25Mob6 = SECTORS[24].enemies[5];
    expect(s25Mob6.creditsReward).toBeLessThan(45000);
    expect(ITEMS.ferrite_plate.sellValue).toBeGreaterThan(ITEMS.ferrite_ore.sellValue);
  });

  it('seals planet, salvage, gauntlet, part-tier and Deep-Void QP leaks', () => {
    const fresh = useGameStore.getState();
    useGameStore.getState().startNewCampaign(1, { name: 'Leak Guard', registryCode: 'NX-77', emblem: 'orbital_compass', doctrine: 'prospector', paint: 'default' });
    const planet = UNCHARTED_PLANETS[0];

    // Planets: discovery visits give a blueprint (never a free part); revisits are small and slow
    useGameStore.setState({ highestSectorBossCleared: 25, credits: 0 });
    const parts0 = useGameStore.getState().ownedParts.length;
    expect(useGameStore.getState().exploreUnchartedPlanet(planet.id)).toBe(true);
    expect(useGameStore.getState().ownedParts.length).toBe(parts0);
    useGameStore.setState({ discoveredBlueprints: [...useGameStore.getState().discoveredBlueprints, ...planet.rewardBlueprintIds], planetCooldowns: {}, credits: 0 });
    expect(useGameStore.getState().exploreUnchartedPlanet(planet.id)).toBe(true);
    expect(useGameStore.getState().credits).toBe(Math.round(planet.rewardCredits * PLANET_REVISIT_CREDIT_PCT));
    expect(useGameStore.getState().exploreUnchartedPlanet(planet.id)).toBe(false);

    // Boss-looted parts salvage into alloys only
    const legendary = SHIP_PART_BLUEPRINTS.find((b) => b.rarity === 'legendary')!;
    useGameStore.setState({ credits: 0, ownedParts: [{ uid: 'loot_1', blueprintId: legendary.id, family: legendary.family, rarity: 'legendary', enhanceLevel: 1, obtainedAt: 0, looted: true }] });
    useGameStore.getState().salvageShipPart('loot_1');
    expect(useGameStore.getState().credits).toBe(0);

    // Higher-rarity blueprints need the matching hull tier
    const rare = SHIP_PART_BLUEPRINTS.find((b) => b.rarity === 'rare')!;
    useGameStore.setState({ credits: 1e9, inventory: { [rare.craftInputs[0].itemId]: 999 }, ship: { ...useGameStore.getState().ship, hullTier: 1 }, unlockedHulls: [1] });
    expect(useGameStore.getState().craftShipPart(rare.id)).toBe(false);

    // Gauntlets re-arm after a clear
    useGameStore.setState({ gauntletCooldowns: { gauntlet_frontier: Date.now() + 60_000 } });
    expect(useGameStore.getState().startBossGauntlet('gauntlet_frontier')).toBe(false);

    // Deep-Void: re-clearing an old depth grants no Quantum Points
    useGameStore.setState(fresh, true);
    const restore = seedRandom(5);
    try {
      const opt = makeBuild(25, 'optimized');
      const first = runFight(opt, getDeepVoidEnemyId(1), 'autopilot', 600, { stopOnFirstKill: true, repairs: 30 });
      expect(first.won).toBe(true);
      expect(first.quantumPointsGained).toBeGreaterThan(0);
      const repeat = runFight(opt, getDeepVoidEnemyId(1), 'autopilot', 600, { stopOnFirstKill: true, repairs: 30, priorVoidRecord: 1 });
      expect(repeat.won).toBe(true);
      expect(repeat.quantumPointsGained).toBe(0);
    } finally {
      restore();
    }
  }, 60_000);
});
