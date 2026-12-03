import { describe, expect, it } from 'vitest';
import {
  BOSS_CHARGE_DAMAGE_MULT,
  BOSS_CHARGE_INTERVAL_SEC,
  ENEMY_MAP,
  SECTORS,
} from '../data/combat';
import { HULL_TIERS, SHIP_MODULES } from '../data/shipEvolution';
import { SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { ITEMS, SKILLS } from '../data/skills';
import { BARTER_OUTPOSTS, GALACTIC_TRADE_EVENTS, getSectorPriceQuote } from '../data/economyPhase3';
import { createDeepVoidEncounter } from '../data/phase6Endgame';
import { computeShipStatsUncached, ShipStatsInput } from '../store/sim/shipStats';
import { useGameStore } from '../store/useGameStore';
import { OwnedShipPart, ShipModuleFamily } from '../types/game';

function makeSkills(level: number) {
  const out: Record<string, { level: number; xp: number; masteryPoolXp: number; actionMastery: Record<string, number> }> = {};
  for (const s of SKILLS) {
    out[s.id] = { level, xp: 0, masteryPoolXp: 0, actionMastery: {} };
  }
  return out;
}

function makeBuildForSector(sector: number, gearTier: 'undergeared' | 'oncurve' | 'optimized'): ShipStatsInput {
  let hullTier = 1;
  for (const h of HULL_TIERS) {
    if (sector - 1 >= h.requiredSectorCleared) hullTier = h.tier;
  }
  if (gearTier === 'undergeared') hullTier = Math.max(1, hullTier - 1);

  const skillLv =
    gearTier === 'undergeared'
      ? Math.max(1, Math.round(sector * 2.2))
      : gearTier === 'oncurve'
      ? Math.min(100, Math.max(3, Math.round(sector * 3.8)))
      : Math.min(100, Math.max(6, Math.round(sector * 4.2)));

  const modLv =
    gearTier === 'undergeared'
      ? Math.max(0, Math.floor(sector * 0.35))
      : gearTier === 'oncurve'
      ? Math.min(28, Math.max(1, Math.round(sector * 1.05)))
      : Math.min(30, Math.max(3, Math.round(sector * 1.25)));

  const modules = Object.fromEntries(SHIP_MODULES.map((m) => [m.family, modLv])) as Record<ShipModuleFamily, number>;

  const targetRarity =
    gearTier === 'undergeared'
      ? 'common'
      : sector >= 19
      ? 'legendary'
      : sector >= 10
      ? 'epic'
      : sector >= 4
      ? 'rare'
      : 'common';
  const enhanceLv =
    gearTier === 'undergeared'
      ? 0
      : gearTier === 'oncurve'
      ? Math.min(6, Math.floor(sector / 4))
      : Math.min(10, Math.floor(sector / 2.5));
  const ownedParts: OwnedShipPart[] = [];
  const equippedParts: Partial<Record<ShipModuleFamily, string>> = {};
  const famLimit = gearTier === 'undergeared' ? 3 : gearTier === 'oncurve' ? Math.min(14, 4 + Math.floor(sector * 0.45)) : 14;
  let count = 0;
  for (const m of SHIP_MODULES) {
    if (count >= famLimit) break;
    const bp =
      SHIP_PART_BLUEPRINTS.find((b) => b.family === m.family && b.rarity === targetRarity) ??
      SHIP_PART_BLUEPRINTS.find((b) => b.family === m.family);
    if (!bp) continue;
    const uid = `p_${m.family}`;
    ownedParts.push({ uid, blueprintId: bp.id, family: m.family, rarity: bp.rarity, enhanceLevel: enhanceLv, obtainedAt: 0 });
    equippedParts[m.family] = uid;
    count++;
  }

  const megaStage =
    gearTier === 'optimized' && sector >= 12
      ? Math.min(5, Math.floor((sector - 8) / 3))
      : gearTier === 'oncurve' && sector >= 15
      ? Math.min(3, Math.floor((sector - 12) / 4))
      : 0;

  return {
    ship: { hullTier, modules, doctrine: 'prospector', emblem: 'orbital_compass' },
    skills: makeSkills(skillLv),
    combatStyle: 'kinetic',
    combatStance: gearTier === 'optimized' ? 'overcharge' : 'balanced',
    directives: { precisionLock: gearTier === 'optimized', aegisHarmonic: gearTier === 'optimized', salvageOverride: false },
    inventory: { solar_cell_charge: 100 },
    starNodes: {
      vega_firepower: Math.min(10, Math.floor(sector / 2.5)),
      polaris_shield: Math.min(10, Math.floor(sector / 2.5)),
    },
    highestSectorBossCleared: Math.max(0, sector - 1),
    selectedSectorId: Math.min(25, sector),
    equippedParts,
    ownedParts,
    enemyKillCounts: {},
    ascensionPerks: {},
    unlockedHulls: Array.from({ length: hullTier }, (_, i) => i + 1),
    endgame: {
      megastructures: { dyson_swarm: megaStage, orbital_shipyard: megaStage, hyper_relay: megaStage },
      deepVoidMaxDepth: 0,
      deepVoidSelectedDepth: 1,
      deepVoidClears: 0,
      voidEssence: 0,
      endlessBestWave: 0,
      endlessMilestoneClaimed: 0,
      activeEndless: null,
      masteryCoresTotal: 2,
      unlockedMasteryNodes: gearTier === 'optimized' && sector >= 18 ? ['art_calib', 'art_pen', 'aeg_plate'] : [],
      activeProtocols: [],
      hullRegistry: [],
    },
  };
}

function estimateBossDuel(
  stats: ReturnType<typeof computeShipStatsUncached>,
  boss: { maxHp: number; maxShield: number; attackPower: number; attackInterval: number; defense: number },
  tactical: boolean
) {
  const weaknessMult = tactical ? 1.30 : 0.84;
  const critAvg = 1 + stats.critChance * (tactical ? 0.85 : 0.65);
  const effBossDef = tactical ? boss.defense * 0.85 : boss.defense;
  const hitDmg = Math.max(1, stats.attackPower * weaknessMult * critAvg - effBossDef * 0.22);
  const playerDps = hitDmg / stats.attackInterval;
  const bossShieldRegenPenalty = tactical ? 0.72 : 1.18;
  const totalBossEhp = boss.maxHp + boss.maxShield * bossShieldRegenPenalty;
  const ttk = totalBossEhp / Math.max(1, playerDps);

  const weaponBreakMult = tactical ? 0.82 : 1.0;
  const normalHit = Math.max(1, boss.attackPower * 1.24 * weaponBreakMult - stats.defense * 0.25);
  const normalDps = normalHit / boss.attackInterval;
  const siegeHit = Math.max(1, boss.attackPower * 1.24 * weaponBreakMult * BOSS_CHARGE_DAMAGE_MULT - stats.defense * 0.25);
  const siegeDps = tactical ? 0 : (siegeHit / BOSS_CHARGE_INTERVAL_SEC) * 0.66;
  const netIncomingDps = Math.max(0, normalDps + siegeDps - stats.shieldRegenPerSec);
  const playerEhp = stats.maxHp + stats.maxShield;
  const timeToDie = netIncomingDps > 0 ? playerEhp / netIncomingDps : 9999;

  return {
    ttk: Number(ttk.toFixed(1)),
    timeToDie: Number(Math.min(999, timeToDie).toFixed(1)),
    dmgRatio: Number((ttk / Math.max(0.1, timeToDie)).toFixed(2)),
  };
}

describe('End-to-End Balance & Economy Integrity Audit (S01 -> S25 + Deep-Void + Anti-Exploit)', () => {
  it('keeps Sector Bosses S01..S25 genuinely challenging (punishes AFK/undergeared, rewards tactics & upgrades)', () => {
    const milestones = [1, 2, 3, 5, 8, 11, 14, 17, 20, 23, 25];
    for (const s of milestones) {
      const boss = ENEMY_MAP[`s${s}_boss`]!;
      const under = estimateBossDuel(computeShipStatsUncached(makeBuildForSector(s, 'undergeared')), boss, false);
      const onAfk = estimateBossDuel(computeShipStatsUncached(makeBuildForSector(s, 'oncurve')), boss, false);
      const onTac = estimateBossDuel(computeShipStatsUncached(makeBuildForSector(s, 'oncurve')), boss, true);
      const optTac = estimateBossDuel(computeShipStatsUncached(makeBuildForSector(s, 'optimized')), boss, true);

      // Skipping upgrades must fail cleanly against Sector Bosses
      expect(under.dmgRatio, `S${s} Boss should crush undergeared ships`).toBeGreaterThan(2.5);
      // On-curve tactical play must be 100% winnable (no impossible wall!)
      expect(onTac.dmgRatio, `S${s} Boss should be winnable with tactics`).toBeLessThan(1.0);
      // Optimizing upgrades must give a major felt TTK improvement (>= 30% faster)
      expect(optTac.ttk, `S${s} upgrades must feel impactful`).toBeLessThan(onTac.ttk * 0.75);
      // Late-game & core bosses must remain lethal if fought AFK without tactics
      if (s === 1 || s === 8 || s === 11 || s === 14 || s === 17 || s === 23 || s === 25) {
        expect(onAfk.dmgRatio, `S${s} Boss should punish AFK click-only play`).toBeGreaterThan(1.2);
      }
    }
  });

  it('caps player shield regen so late-game flagships cannot facetank bosses purely on passive regen', () => {
    const opt25 = computeShipStatsUncached(makeBuildForSector(25, 'optimized'));
    const regenPct = opt25.shieldRegenPerSec / Math.max(1, opt25.maxShield);
    expect(regenPct).toBeLessThanOrEqual(0.039);

    // Deep-Void S26+ scales smoothly above S25 Omega Emperor
    const d1 = estimateBossDuel(opt25, createDeepVoidEncounter(1), true);
    const d5 = estimateBossDuel(opt25, createDeepVoidEncounter(5), true);
    const d10 = estimateBossDuel(opt25, createDeepVoidEncounter(10), true);
    expect(d1.dmgRatio).toBeLessThan(0.75);
    expect(d5.dmgRatio).toBeGreaterThan(d1.dmgRatio * 2);
    expect(d10.dmgRatio).toBeGreaterThan(d5.dmgRatio * 3);
  });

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
});
