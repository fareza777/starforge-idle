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
import { HULL_TIERS, SHIP_MODULES } from '../data/shipEvolution';
import { SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { ITEMS, SKILLS } from '../data/skills';
import { BLACK_BOX_INVESTIGATIONS, MULTI_STAGE_STORY_OPS } from '../data/storyPhase2';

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
});
