import { describe, expect, it } from 'vitest';
import {
  BARTER_OUTPOSTS,
  BULK_SUPPLY_CONTRACTS,
  computeConvoyEconomics,
  GALACTIC_TRADE_EVENTS,
  getMaxConvoySlots,
  getSectorPriceQuote,
  getUnlockedConvoyCommodities,
} from '../data/economyPhase3';
import { SECTORS } from '../data/combat';
import { EXPEDITIONS } from '../data/endgameSystems';
import { MISSIONS } from '../data/questsAndAchievements';
import { HULL_TIERS, SHIP_MODULES } from '../data/shipEvolution';
import { SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { ITEMS, SKILLS } from '../data/skills';
import {
  BLACK_BOX_INVESTIGATIONS,
  ENGINEER_BUILD_TRIALS,
  FACTION_STORYLINES,
  MULTI_STAGE_STORY_OPS,
} from '../data/storyPhase2';
import {
  clampOfflineCargoGains,
  effectiveOfflineSeconds,
  offlineCapSec,
  offlineCargoItemCap,
} from '../data/progression';
import { createDraft } from '../store/sim/draft';
import { stepInto } from '../store/sim/simulateStep';
import { CATCH_UP_STEP_SEC } from '../store/sim/catchUp';
import { useGameStore } from '../store/useGameStore';

describe('Phase 3 economy anti-inflation & interconnection guardrails', () => {
  it('has zero buy-cheap sell-high infinite money exploits across all 56 items, 25 sectors & 6 events', () => {
    for (const ev of GALACTIC_TRADE_EVENTS) {
      for (const itemId of Object.keys(ITEMS)) {
        let minBuy = Infinity;
        let maxSell = 0;
        for (let s = 1; s <= 25; s++) {
          const q = getSectorPriceQuote(s, itemId, ev.id);
          if (q.buyPrice < minBuy) minBuy = q.buyPrice;
          if (q.sellPrice > maxSell) maxSell = q.sellPrice;
        }
        expect(maxSell, `${itemId} under ${ev.id} allows buy(${minBuy})->sell(${maxSell})`).toBeLessThan(minBuy);
      }
    }
  });

  it('connects 100% of all 56 items to at least one real sink beyond plain selling', () => {
    const used = new Set<string>(['solar_cell_charge']); // consumed by Combat Directives
    for (const s of SKILLS) {
      for (const a of s.actions) {
        for (const inp of [...(a.inputs ?? []), ...(a.altInputs ?? [])]) used.add(inp.itemId);
      }
    }
    for (const o of BARTER_OUTPOSTS) {
      for (const tr of o.trades) {
        for (const g of tr.give) used.add(g.itemId);
      }
    }
    for (const c of BULK_SUPPLY_CONTRACTS) {
      for (const d of c.deliver) used.add(d.itemId);
    }
    for (const h of HULL_TIERS) used.add(h.alloyItemId);
    for (const m of SHIP_MODULES) used.add(m.alloyItemId);
    for (const bp of SHIP_PART_BLUEPRINTS) {
      for (const inp of bp.craftInputs) used.add(inp.itemId);
    }
    for (const op of MULTI_STAGE_STORY_OPS) {
      for (const st of op.stages) if (st.deliverItemId) used.add(st.deliverItemId);
    }
    for (const bb of BLACK_BOX_INVESTIGATIONS) {
      for (const c of bb.decodeCost) used.add(c.itemId);
    }

    const deadEnds = Object.keys(ITEMS).filter((id) => !used.has(id) && !ITEMS[id].healAmount);
    expect(deadEnds).toEqual([]);
  });

  it('keeps Trade Convoys tightly balanced and sector-gated (zero early-game money printing)', () => {
    // Fresh start (S01 uncleared, 1 hull): 0 convoy slots until player clears S01 Boss or evolves T2!
    expect(getMaxConvoySlots(4, 0, 1)).toBe(0);
    expect(getMaxConvoySlots(4, 1, 1)).toBe(1);
    expect(getMaxConvoySlots(7, 1, 2)).toBe(2);
    expect(getMaxConvoySlots(12, 5, 4)).toBe(3);

    // Sector 1 cannot haul late-game commodities
    const s1Items = getUnlockedConvoyCommodities(0).map((c) => c.itemId);
    expect(s1Items).not.toContain('aether_composite');
    expect(s1Items).not.toContain('iridium_bulkhead');

    // T1 Empty Charter stays tightly bounded (<= 750 CR/hr, never trivializing Hull T2's 2,800 CR)
    const t1 = computeConvoyEconomics({
      hullTier: 1,
      fromSectorId: 1,
      toSectorId: 2,
      itemId: 'ferrite_plate',
      escorted: true,
      activeEventId: 'evt_drydock_boom',
      brokerageLevel: 1,
      logisticsLevel: 1,
    });
    expect(t1.charterCrPerHr).toBeLessThanOrEqual(750);
    expect(t1.cargoHaulCrPerHr).toBeGreaterThan(t1.charterCrPerHr);

    // T10 endgame convoy scales meaningfully for late-game sinks without overflowing
    const t10 = computeConvoyEconomics({
      hullTier: 10,
      fromSectorId: 18,
      toSectorId: 25,
      itemId: 'aether_composite',
      escorted: true,
      activeEventId: 'evt_drydock_boom',
      brokerageLevel: 60,
      logisticsLevel: 60,
    });
    expect(t10.charterCrPerHr).toBeGreaterThan(40000);
    expect(t10.charterCrPerHr).toBeLessThan(350000);
  });

  it('keeps Act I Story Op and Bulk Supply Contracts disciplined against Hull T2 progression', () => {
    const hullT2Cost = HULL_TIERS[1].creditsCost;
    const act1OpCr = MULTI_STAGE_STORY_OPS[0].stages.reduce((acc, s) => acc + s.rewardCredits, 0);
    expect(act1OpCr).toBeLessThan(hullT2Cost);

    for (const c of BULK_SUPPLY_CONTRACTS) {
      const deliveredBaseVal = c.deliver.reduce((acc, d) => acc + (ITEMS[d.itemId]?.sellValue ?? 10) * d.qty, 0);
      // Contract cash stays around fair market value (<= 2.2x base sell value, since Standing + bonus items add the rest)
      expect(c.rewardCredits, `${c.id} credit payout too inflated`).toBeLessThanOrEqual(deliveredBaseVal * 2.2);
    }
  });

  it('prevents early-game skill money printers, trial jackpots, free expeditions, and onboarding replay exploits', () => {
    // 1. Extraction & Fabrication earn Credits through selling/refining output — never printing free direct cash
    for (const sk of SKILLS) {
      if (sk.category === 'extraction' || sk.category === 'fabrication') {
        for (const a of sk.actions) {
          expect(a.creditsReward, `${a.id} should not mint free direct CR`).toBe(0);
        }
      }
      // Early-accessible skills (starter / skill_level / Sector 1 boss) Tier 1 must never print > 3,800 CR/hr
      const isEarlyAccessible =
        sk.unlockReq.type === 'starter' ||
        sk.unlockReq.type === 'skill_level' ||
        (sk.unlockReq.type === 'sector_boss' && (sk.unlockReq.sectorId ?? 99) <= 1);
      if (isEarlyAccessible) {
        const a = sk.actions[0];
        const outVal = a.outputItemId ? (ITEMS[a.outputItemId]?.sellValue ?? 0) * (a.outputQty ?? 1) : 0;
        const inVal = (a.inputs ?? []).reduce((s, c) => s + (ITEMS[c.itemId]?.sellValue ?? 0) * c.qty, 0);
        const totalHr = ((a.creditsReward + Math.max(0, outVal - inVal)) / a.baseTime) * 3600;
        expect(totalHr, `${sk.id} T1 prints ${Math.round(totalHr)} CR/hr`).toBeLessThanOrEqual(3800);
      }
    }

    // 1b. Sector 01 normal combat enemies stay strictly calibrated (no 14k-30k CR/hr early combat money printer!)
    const s1Normal = SECTORS[0].enemies.filter((e) => !e.isBoss);
    for (const en of s1Normal) {
      const killsPerHr = 3600 / 4.8; // brisk ~2.4s kill + 2.4s respawn
      const rawCrHr = en.creditsReward * killsPerHr;
      const avgDropVal = en.drops.reduce(
        (acc, d) => acc + d.chance * ((d.minQty + d.maxQty) / 2) * (ITEMS[d.itemId]?.sellValue ?? 0),
        0
      );
      const totalCrHr = (en.creditsReward + avgDropVal) * killsPerHr;
      expect(rawCrHr, `${en.id} raw combat CR/hr = ${Math.round(rawCrHr)}`).toBeLessThanOrEqual(4500);
      expect(totalCrHr, `${en.id} total combat value/hr = ${Math.round(totalCrHr)}`).toBeLessThanOrEqual(6500);
    }

    // 2. Engineering Build Trials stay disciplined (no 122k Sector 1 windfall) and Trial VI requires Hull T3+
    const totalTrialCr = ENGINEER_BUILD_TRIALS.reduce((acc, t) => acc + t.rewardCredits, 0);
    expect(totalTrialCr).toBeLessThanOrEqual(15000);
    const tripleSyn = ENGINEER_BUILD_TRIALS.find((t) => t.id === 'trial_triple_synergy')!;
    expect(
      tripleSyn.check({
        equippedCount: 6,
        activeSynergies: 3,
        attackPower: 100,
        maxShield: 300,
        critChance: 0.15,
        hullTier: 1,
      }).done
    ).toBe(false);

    // 3. Combined Sector 01 one-time payouts stay below 3,000 CR so Hull T2 (2,800 CR) + parts require real play
    const act1MainCr = MISSIONS.filter((m) => m.kind === 'main' && m.act === 1).reduce((a, m) => a + m.rewardCredits, 0);
    const act1OpCr = MULTI_STAGE_STORY_OPS[0].stages.reduce((a, s) => a + s.rewardCredits, 0);
    const facStage1Cr = FACTION_STORYLINES.reduce((a, f) => a + f.steps[0].rewardCredits, 0);
    const bb1Cr = BLACK_BOX_INVESTIGATIONS[0].rewardCredits;
    expect(act1MainCr + act1OpCr + facStage1Cr + bb1Cr).toBeLessThanOrEqual(3000);

    // 4. Starter Expedition requires Sector 01 Boss cleared and stays <= 1,800 CR/hr total value
    const beltExp = EXPEDITIONS[0];
    expect(beltExp.minSectorCleared).toBeGreaterThanOrEqual(1);
    const beltItemVal = beltExp.rewardItems.reduce((a, r) => a + (ITEMS[r.itemId]?.sellValue ?? 0) * r.qty, 0);
    const beltCrHr = ((beltExp.rewardCredits + beltItemVal) / beltExp.durationSec) * 3600;
    expect(beltCrHr).toBeLessThanOrEqual(1800);

    // 5. Replaying Guided Onboarding never awards Credits a second time
    const snap = useGameStore.getState();
    useGameStore.setState({
      credits: 100,
      guidedOnboarding: {
        active: true,
        storyOpeningDone: true,
        miningDone: false,
        refiningDone: false,
        equipDone: false,
        forgeDone: false,
        combatDone: false,
        marketDone: false,
        starmapDone: false,
        missionsDone: false,
        rewardedSteps: [],
      },
    });
    useGameStore.getState().completeGuidedStep('mining');
    const afterFirst = useGameStore.getState().credits;
    expect(afterFirst).toBeGreaterThan(100);
    useGameStore.getState().replayGuidedOnboarding();
    useGameStore.getState().completeGuidedStep('mining');
    expect(useGameStore.getState().credits).toBe(afterFirst);
    useGameStore.setState(snap, true);
  });

  it('prevents 12-hour offline combat from inflating Credits or flooding Cargo Hold (Economy 3.0)', () => {
    const snap = useGameStore.getState();
    try {
      // Progressive offline cap: 8h base at Hull T1, scales with Hull Tier & Telemetry Relay research
      expect(offlineCapSec({}, 1)).toBe(8 * 3600);
      expect(offlineCapSec({}, 5)).toBe(12 * 3600);
      expect(offlineCapSec({ res_offline_cap: 4 }, 1)).toBe(24 * 3600);

      // Diminishing-return offline curve (brief background tab switch stays 100%)
      expect(effectiveOfflineSeconds(120, 'background')).toBe(120);
      expect(effectiveOfflineSeconds(2 * 3600, 'offline')).toBeCloseTo(1.4 * 3600, 0);
      expect(effectiveOfflineSeconds(8 * 3600, 'offline')).toBeCloseTo(3.2 * 3600, 0);

      // Simulate 12 hours away while fighting Sector 01 hostile on a Hull T1 flagship
      useGameStore.setState({
        credits: 0,
        inventory: { patch_gel: 50 },
        unlockedAchievements: [],
        claimedAchievements: [],
        enemyKillCounts: {},
      });
      useGameStore.getState().startCombat('s1_e1');
      const st = useGameStore.getState();
      const rawCap = Math.min(12 * 3600, offlineCapSec(st.researchNodes, st.ship.hullTier));
      const effSec = effectiveOfflineSeconds(rawCap, 'offline');
      const d = createDraft(st);
      const steps = Math.ceil(effSec / CATCH_UP_STEP_SEC);
      const startMs = Date.now() - effSec * 1000;
      for (let i = 1; i <= steps; i++) {
        stepInto(st, d, CATCH_UP_STEP_SEC, startMs + i * CATCH_UP_STEP_SEC * 1000, {
          silent: true,
          checkAchievements: i % 300 === 0,
        });
      }
      stepInto(st, d, 0, Date.now(), { silent: true, checkAchievements: true });
      const clamped = clampOfflineCargoGains(st.inventory, d.inventory, d.ship.hullTier, d.ship.modules.cargo_pod ?? 0);

      // 1. Offline credits stay genuinely precious (strictly < 5,500 CR, NEVER 300,000 CR!)
      expect(d.credits).toBeGreaterThan(200);
      expect(d.credits).toBeLessThan(5500);

      // 2. Achievements unlock cleanly without silently dumping Credits during AFK
      expect(d.unlockedAchievements.length).toBeGreaterThan(0);
      expect(st.claimedAchievements).toHaveLength(0);

      // 3. Offline Cargo Hold cap prevents thousands of items flooding into inventory at Hull T1
      const t1Cap = offlineCargoItemCap(1, 0);
      expect(t1Cap).toBe(120);
      for (const [itemId, qty] of Object.entries(clamped.inventory)) {
        const gain = qty - (st.inventory[itemId] ?? 0);
        expect(gain, `${itemId} offline gain ${gain} exceeded cap ${t1Cap}`).toBeLessThanOrEqual(t1Cap);
      }

      // 4. Even after manually claiming all unlocked S01 achievements, total stays disciplined (< 12,000 CR)
      useGameStore.setState({
        credits: d.credits,
        unlockedAchievements: d.unlockedAchievements,
        claimedAchievements: [],
      });
      useGameStore.getState().claimAllAchievements();
      expect(useGameStore.getState().credits).toBeLessThan(12000);
    } finally {
      useGameStore.setState(snap, true);
    }
  });
});
