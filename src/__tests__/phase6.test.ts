import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../store/useGameStore';
import {
  computeMasteryWebBonuses,
  computeMegastructureBonuses,
  createDeepVoidEncounter,
  createInitialPhase6State,
  decodeBlueprintShareCode,
  getDeepVoidModifiers,
  getMegastructureStageCost,
  getProtocolRewardMult,
  MEGASTRUCTURES,
} from '../data/phase6Endgame';
import { resolveCombatEnemy } from '../store/sim/combatStep';

describe('Phase 6 — 3D Orbital Megastructures, Deep-Void S26+, Endless Defense, Mastery Web & Share Codes', () => {
  beforeEach(() => {
    useGameStore.getState().startNewCampaign(1, {
      name: 'U.S.S. Horizon Test',
      registryCode: 'NX-7401',
      emblem: 'orbital_compass',
      doctrine: 'prospector',
      paint: 'default',
    });
  });

  it('has all 6 Blender 5.3 baked Phase 6 Megastructure & Endgame .webp assets on disk', () => {
    const dir = path.resolve(process.cwd(), 'public/assets/baked/megastructures');
    const expected = [
      'mega_dyson_swarm.webp',
      'mega_orbital_shipyard.webp',
      'mega_hyper_relay.webp',
      'mega_citadel_fortress.webp',
      'mega_void_rift.webp',
      'mega_mastery_core.webp',
    ];
    for (const file of expected) {
      const full = path.join(dir, file);
      expect(fs.existsSync(full), `Missing baked asset: ${file}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(8000);
    }
    for (const def of MEGASTRUCTURES) {
      const full = path.resolve(process.cwd(), 'public', def.asset);
      expect(fs.existsSync(full), `Missing asset for ${def.id}`).toBe(true);
    }
  });

  it('constructs Orbital Megastructure Stages 1–5 + Infinite Overclock, boosts ship stats, and awards Mastery Cores', () => {
    const s0 = useGameStore.getState();
    const baseAtk = s0.getShipComputedStats().attackPower;
    const baseCores = s0.endgame.masteryCoresTotal;

    // Unlock Dyson Swarm requirements (Sector 3+, Hull Tier 2+) and stock resources
    useGameStore.setState((st) => ({
      highestSectorBossCleared: 12,
      credits: 25_000_000,
      ship: { ...st.ship, hullTier: 5 },
      inventory: {
        ...st.inventory,
        cobalt_steel_bar: 5000,
        titanium_alloy: 5000,
        tungsten_plate: 5000,
        iridium_bulkhead: 5000,
        aether_composite: 5000,
        solar_cell_charge: 5000,
        omega_blueprint: 50,
      },
    }));

    for (let stage = 1; stage <= 6; stage++) {
      const prevCost = getMegastructureStageCost('dyson_swarm', stage - 1);
      expect(prevCost.isOverclock).toBe(stage > 5);
      useGameStore.getState().buildMegastructureStage('dyson_swarm');
      expect(useGameStore.getState().endgame.megastructures.dyson_swarm).toBe(stage);
    }

    const sAfter = useGameStore.getState();
    const bonuses = computeMegastructureBonuses(sAfter.endgame.megastructures);
    expect(bonuses.attackPct).toBeCloseTo(0.55, 4); // 5*10% + 1*5% OC
    expect(sAfter.getShipComputedStats().attackPower).toBeGreaterThan(baseAtk * 1.4);
    expect(sAfter.endgame.masteryCoresTotal).toBeGreaterThanOrEqual(baseCores + 1);
  });

  it('scales procedural Deep-Void S26+ Bosses with rotating Void Modifiers and pays out Essence, QP & Mastery Core on clear', () => {
    const d1 = createDeepVoidEncounter(1);
    const d10 = createDeepVoidEncounter(10);
    const d30 = createDeepVoidEncounter(30);

    expect(getDeepVoidModifiers(1).length).toBe(1);
    expect(getDeepVoidModifiers(10).length).toBe(2);
    expect(getDeepVoidModifiers(30).length).toBe(3);
    expect(d10.maxHp).toBeGreaterThan(d1.maxHp * 3);
    expect(d30.maxHp).toBeGreaterThan(d10.maxHp * 10);
    expect(resolveCombatEnemy('deep_void_d1')?.name).toBe(d1.name);

    // Unlock Deep-Void (Sector 25 Boss cleared) and launch Depth 1 Sortie
    useGameStore.setState((st) => ({
      highestSectorBossCleared: 25,
      ship: { ...st.ship, hullTier: 10, currentHp: 999999, currentShield: 999999 },
    }));
    const prevCores = useGameStore.getState().endgame.masteryCoresTotal;
    const prevQp = useGameStore.getState().quantumPoints;

    useGameStore.getState().launchDeepVoidSortie(1);
    expect(useGameStore.getState().activeCombat?.enemyId).toBe('deep_void_d1');

    // Bring Deep-Void Boss down to 1 HP and tick combat to claim victory cleanly
    useGameStore.setState((st) => ({
      activeCombat: st.activeCombat
        ? { ...st.activeCombat, enemyHp: 1, enemyShield: 0, playerAttackElapsed: 10 }
        : null,
    }));
    useGameStore.getState().tick(1.0, Date.now());

    const after = useGameStore.getState();
    expect(after.endgame.deepVoidMaxDepth).toBe(1);
    expect(after.endgame.deepVoidClears).toBe(1);
    expect(after.endgame.voidEssence).toBeGreaterThanOrEqual(3);
    expect(after.quantumPoints).toBeGreaterThan(prevQp);
    expect(after.endgame.masteryCoresTotal).toBe(prevCores + 1);
  });

  it('runs Endless Orbital Defense waves, fires active Citadel abilities, and awards Wave 5 deterministic Milestone', () => {
    // Give the flagship strong late-midgame power so it sweeps waves 1-5 smoothly
    useGameStore.setState((st) => ({
      ship: { ...st.ship, hullTier: 8 },
      highestSectorBossCleared: 18,
    }));

    const prevCores = useGameStore.getState().endgame.masteryCoresTotal;
    const prevQp = useGameStore.getState().quantumPoints;

    useGameStore.getState().startEndlessDefense();
    expect(useGameStore.getState().endgame.activeEndless?.wave).toBe(1);

    // Trigger both active abilities
    useGameStore.getState().triggerCitadelOvercharge();
    expect((useGameStore.getState().endgame.activeEndless?.overchargeUntil ?? 0)).toBeGreaterThan(Date.now());
    const hpBeforeBarrage = useGameStore.getState().endgame.activeEndless!.enemyHp;
    useGameStore.getState().triggerAetherBarrage();
    expect(useGameStore.getState().endgame.activeEndless!.enemyHp).toBeLessThan(hpBeforeBarrage);

    // Step simulation cleanly through Wave 5+
    let simNow = Date.now();
    for (let i = 0; i < 65; i++) {
      simNow += 500;
      useGameStore.getState().tick(0.5, simNow);
      if (useGameStore.getState().endgame.endlessMilestoneClaimed >= 5) break;
    }

    const mid = useGameStore.getState();
    expect(mid.endgame.endlessBestWave).toBeGreaterThanOrEqual(5);
    expect(mid.endgame.endlessMilestoneClaimed).toBeGreaterThanOrEqual(5);
    expect(mid.endgame.masteryCoresTotal).toBeGreaterThan(prevCores);
    expect(mid.quantumPoints).toBeGreaterThan(prevQp);

    useGameStore.getState().stopEndlessDefense();
    expect(useGameStore.getState().endgame.activeEndless).toBeNull();
  });

  it('enforces Engineering Mastery Web prerequisites, Keystone tradeoffs, and 100% free Respec', () => {
    // Cannot unlock tier-2 node without prerequisite
    useGameStore.getState().unlockMasteryWebNode('art_pen');
    expect(useGameStore.getState().endgame.unlockedMasteryNodes).toEqual([]);

    // Grant 10 Mastery Cores to unlock the full Artillery branch + Keystone
    useGameStore.setState((st) => ({
      endgame: { ...st.endgame, masteryCoresTotal: 10 },
    }));

    const baseStats = useGameStore.getState().getShipComputedStats();
    useGameStore.getState().unlockMasteryWebNode('art_calib');
    useGameStore.getState().unlockMasteryWebNode('art_pen');
    useGameStore.getState().unlockMasteryWebNode('ks_overclock_salvo');

    const unlocked = useGameStore.getState().endgame.unlockedMasteryNodes;
    expect(unlocked).toEqual(['art_calib', 'art_pen', 'ks_overclock_salvo']);

    const webBonuses = computeMasteryWebBonuses(unlocked);
    expect(webBonuses.attackPct).toBeCloseTo(0.65, 4);
    expect(webBonuses.shieldPct).toBeCloseTo(-0.18, 4);

    const boostedStats = useGameStore.getState().getShipComputedStats();
    expect(boostedStats.attackPower).toBeGreaterThan(baseStats.attackPower * 1.45);
    expect(boostedStats.maxShield).toBeLessThan(baseStats.maxShield);

    // Free Respec clears all nodes cleanly without losing total cores
    useGameStore.getState().respecMasteryWeb();
    expect(useGameStore.getState().endgame.unlockedMasteryNodes).toEqual([]);
    expect(useGameStore.getState().endgame.masteryCoresTotal).toBe(10);
  });

  it('applies NG+ Challenge Protocols and round-trips SW1-... Blueprint Share Codes cleanly', () => {
    // Pure Barter blocks cash Market purchases
    useGameStore.setState({ credits: 50_000 });
    useGameStore.getState().toggleChallengeProtocol('proto_pure_barter');
    const crBefore = useGameStore.getState().credits;
    useGameStore.getState().buyMarketItem('iron_ore', 5);
    expect(useGameStore.getState().credits).toBe(crBefore);

    // Glass Cannon raises Attack and lowers Max HP
    const beforeGc = useGameStore.getState().getShipComputedStats();
    useGameStore.getState().toggleChallengeProtocol('proto_glass_cannon');
    const afterGc = useGameStore.getState().getShipComputedStats();
    expect(afterGc.attackPower).toBeGreaterThan(beforeGc.attackPower * 1.25);
    expect(afterGc.maxHp).toBeLessThan(beforeGc.maxHp * 0.7);
    expect(getProtocolRewardMult(useGameStore.getState().endgame.activeProtocols)).toBeCloseTo(1.55, 2);

    // Blueprint Share Code round-trip + malformed code rejection
    const code = useGameStore.getState().generateBlueprintShareCode();
    expect(code.startsWith('SW1-')).toBe(true);
    const decoded = useGameStore.getState().inspectBlueprintShareCode(code);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe(useGameStore.getState().ship.name);
    expect(decoded?.protocols).toContain('proto_pure_barter');
    expect(decoded?.protocols).toContain('proto_glass_cannon');
    expect(decodeBlueprintShareCode('INVALID-CODE')).toBeNull();

    // Save/load migration preserves Phase 6 state
    const initialP6 = createInitialPhase6State(3);
    expect(initialP6.hullRegistry[0].hullTier).toBe(3);
    useGameStore.getState().saveGame();
    useGameStore.getState().loadSlot(1);
    expect(useGameStore.getState().endgame.activeProtocols).toContain('proto_pure_barter');
  });
});
