import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../store/useGameStore';
import { createDraft } from '../store/sim/draft';
import { stepInto } from '../store/sim/simulateStep';
import { ENEMY_MAP, getEffectiveWeakness } from '../data/combat';
import {
  AUTOPILOT_RULE_LEVEL,
  BOSS_GAUNTLETS,
  computeArmadaBonuses,
  computeReactorGridBonuses,
  isAutopilotRuleUnlocked,
  previewSubComponentCraft,
  simulateFiringRange,
} from '../data/phase4Systems';

const initial = useGameStore.getState();

beforeEach(() => {
  useGameStore.setState(initial, true);
});

describe('Phase 4: Serious Tactical Combat, Armada, Forging, Reactor Grid & Automation', () => {
  it('computes Internal Hull Reactor Grid adjacency synergies and boosts flagship stats', () => {
    const baseStats = useGameStore.getState().getShipComputedStats();
    // Bay 7 is unlocked at T1 (center); Bay 8 is adjacent to Bay 7!
    useGameStore.setState({
      credits: 2000,
      inventory: { cobalt_steel_bar: 20, solar_cell_charge: 20, cryo_crystal: 20, ferrite_plate: 20, railgun_slug_pack: 20 },
      reactorGrid: { cells: { 7: 'reactor' } },
    });
    const okCap = useGameStore.getState().installReactorGridCell(8, 'capacitor');
    expect(okCap).toBe(true);
    const gridB = computeReactorGridBonuses(useGameStore.getState().reactorGrid, 1);
    expect(gridB.adjacencyLinks.length).toBe(1);
    expect(gridB.attackPct).toBeGreaterThan(0.04); // 4% * 1.35 adjacency = 5.4%
    const boosted = useGameStore.getState().getShipComputedStats();
    expect(boosted.attackPower).toBeGreaterThan(baseStats.attackPower);
  });

  it('forges a bespoke Sub-Component Part (Barrel + Core + Cooling + Frame) and mounts it live', () => {
    const sel = { barrelId: 'bar_rail', coreId: 'core_ferrite', coolingId: 'cool_fins', frameId: 'frm_riveted' };
    const prev = previewSubComponentCraft(sel, 'Vanguard Rail-X');
    expect(prev.valid).toBe(true);
    useGameStore.setState({
      credits: 5000,
      inventory: { ferrite_plate: 50, railgun_slug_pack: 20, copper_ferrite_ore: 30, salvage_scrap: 30 },
    });
    const beforeAtk = useGameStore.getState().getShipComputedStats().attackPower;
    const crafted = useGameStore.getState().forgeCustomPart(sel, 'Vanguard Rail-X');
    expect(crafted).toBe(true);
    const mountedUid = useGameStore.getState().equippedParts.turret;
    const mountedPart = useGameStore.getState().ownedParts.find((p) => p.uid === mountedUid);
    expect(mountedPart?.customName).toBe('Vanguard Rail-X');
    expect(useGameStore.getState().getShipComputedStats().attackPower).toBeGreaterThan(beforeAtk);
  });

  it('activates Armada Wingman Escorts & Formation bonuses in Ship Stats', () => {
    useGameStore.setState({
      unlockedHulls: [1, 2],
      ship: { ...initial.ship, hullTier: 2 },
    });
    useGameStore.getState().assignArmadaShipRole(1, 'wingman_left');
    useGameStore.getState().setArmadaFormation('spearhead');
    const b = computeArmadaBonuses(useGameStore.getState().armada, [1, 2], 2);
    expect(b.wingmanLeftTier).toBe(1);
    expect(b.wingmanAttackFlat).toBeGreaterThan(0);
    expect(b.attackPct).toBeGreaterThan(0.08);
  });

  it('supports Boss Subsystem Targeting, Perfect Parry Chains, and Autopilot Auto-Match Weakness', () => {
    const boss = ENEMY_MAP.s1_boss;
    useGameStore.setState({
      enemyKillCounts: { s1_e1: 1, s1_e2: 1, s1_e3: 1, s1_e4: 1, s1_e5: 1, s1_e6: 1 },
      skills: {
        ...initial.skills,
        kinetic_ballistics: { ...initial.skills.kinetic_ballistics, level: 6, xp: 600 },
        // Auto-Match Weakness is earned through Tactical Command training
        tactical_command: { ...initial.skills.tactical_command, level: AUTOPILOT_RULE_LEVEL.autoMatchWeakness },
      },
      combatStyle: 'kinetic',
      autopilot: { autoMatchWeakness: true, autoTargetSubsystem: true, autoParryAssist: false, autoAdvanceQueue: true },
    });
    useGameStore.getState().startCombat(boss.id);
    const c = useGameStore.getState().activeCombat!;
    expect(c.subsystems).toBeDefined();
    expect(c.targetSubsystem).toBe('shield_core');

    // Simulate a parried Siege Strike -> builds Parry Chain x1 and matches weakness via Autopilot!
    useGameStore.setState({
      activeCombat: {
        ...c,
        enemyHp: Math.round(boss.maxHp * 0.55),
        enemyPhaseIndex: 1,
        bossCharging: true,
        bossChargeElapsed: 2.5,
        bossChargeWindup: 2.6,
        parried: true,
        playerAttackElapsed: 0,
        playerAttackInterval: 99,
      },
    });
    const st = useGameStore.getState();
    const d = createDraft(st);
    stepInto(st, d, 0.2, Date.now(), { silent: true, checkAchievements: false });
    expect(d.combatStyle).toBe(getEffectiveWeakness(boss, 1));
    expect(d.activeCombat?.parryChain).toBe(1);
    expect((d.activeCombat?.parryBuffUntil ?? 0)).toBeGreaterThan(Date.now());
  });

  it('keeps autopilot rules locked until Tactical Command reaches their level', () => {
    expect(isAutopilotRuleUnlocked('autoMatchWeakness', initial.skills)).toBe(false);
    expect(isAutopilotRuleUnlocked('autoParryAssist', initial.skills)).toBe(false);
    expect(isAutopilotRuleUnlocked('autoAdvanceQueue', initial.skills)).toBe(true);
    useGameStore.setState({ autopilot: { ...initial.autopilot, autoParryAssist: false } });
    useGameStore.getState().toggleAutopilotRule('autoParryAssist');
    expect(useGameStore.getState().autopilot.autoParryAssist).toBe(false);
  });

  it('runs Smart Auto-Chain Queue from Mine -> Refine automatically when quota is reached', () => {
    useGameStore.setState({
      inventory: { ferrite_ore: 0, ferrite_plate: 0 },
      autopilot: { autoMatchWeakness: false, autoTargetSubsystem: true, autoParryAssist: false, autoAdvanceQueue: true },
    });
    const started = useGameStore.getState().startAutoChain('ore_refining', 'ore_refining_act_1', 3);
    expect(started).toBe(true);
    expect(useGameStore.getState().autoChainQueue.length).toBeGreaterThanOrEqual(2);
    expect(useGameStore.getState().activeSkillTask?.skillId).toBe('asteroid_mining');

    // Run simulation for 180s -> should finish mining 6+ Ferrite Ore and auto-advance into ore_refining!
    const st = useGameStore.getState();
    const d = createDraft(st);
    const t0 = Date.now();
    for (let i = 1; i <= 900; i++) {
      stepInto(st, d, 0.2, t0 + i * 200, { silent: true, checkAchievements: false });
    }
    expect(d.inventory.ferrite_plate ?? 0).toBeGreaterThan(0);
  });

  it('launches Boss Gauntlet (5-boss rush) and produces deterministic Firing Range TTK verdict', () => {
    useGameStore.setState({ highestSectorBossCleared: 5 });
    const launched = useGameStore.getState().startBossGauntlet(BOSS_GAUNTLETS[0].id);
    expect(launched).toBe(true);
    expect(useGameStore.getState().bossGauntlet?.waveIndex).toBe(0);
    expect(useGameStore.getState().activeCombat?.enemyId).toBe('s1_boss');

    const boss = ENEMY_MAP.s1_boss;
    const stats = useGameStore.getState().getShipComputedStats();
    const sim = simulateFiringRange({
      enemyName: boss.name,
      enemyMaxHp: boss.maxHp,
      enemyMaxShield: boss.maxShield,
      enemyAttackPower: boss.attackPower,
      enemyAttackInterval: boss.attackInterval,
      enemyDefense: boss.defense,
      enemyWeakness: getEffectiveWeakness(boss, 0),
      isBoss: true,
      playerAttackPower: stats.attackPower,
      playerAttackInterval: stats.attackInterval,
      playerCritChance: stats.critChance,
      playerMaxHp: stats.maxHp,
      playerMaxShield: stats.maxShield,
      playerShieldRegen: stats.shieldRegenPerSec,
      playerDefense: stats.defense,
      playerStyle: 'kinetic',
    });
    expect(sim.playerDps).toBeGreaterThan(0);
    expect(sim.estimatedTtkSec).toBeGreaterThan(0);
  });

  it('requires Escort Drones to be fabricated before deployment and unlocks Combat Weapon Styles progressively', () => {
    // At fresh Minute 0: Kinetic is unlocked, Ordnance & Drone are locked, and Drone #1 cannot be deployed before fabrication
    expect(useGameStore.getState().isCombatStyleUnlocked('kinetic')).toBe(true);
    expect(useGameStore.getState().isCombatStyleUnlocked('ordnance')).toBe(false);
    expect(useGameStore.getState().isCombatStyleUnlocked('drone')).toBe(false);

    // Even when Mining reaches Lv 5 (slot unlocked), deploy fails until Drone #1 is actually fabricated!
    useGameStore.setState({
      credits: 2000,
      inventory: { ferrite_plate: 20, salvage_scrap: 12 },
      skills: { ...initial.skills, asteroid_mining: { ...initial.skills.asteroid_mining, level: 5, xp: 500 } },
    });
    useGameStore.getState().assignDroneTask(0, 'asteroid_mining', 'asteroid_mining_act_1');
    expect(useGameStore.getState().escortDrones.length).toBe(0);

    // Fabricate Drone #1 -> deducts materials/CR, increments ownedDroneCount, unlocks Drone style & allows deployment!
    const built = useGameStore.getState().buildEscortDrone(0);
    expect(built).toBe(true);
    expect(useGameStore.getState().ownedDroneCount).toBe(1);
    expect(useGameStore.getState().isCombatStyleUnlocked('drone')).toBe(true);

    useGameStore.getState().assignDroneTask(0, 'asteroid_mining', 'asteroid_mining_act_1');
    expect(useGameStore.getState().escortDrones.length).toBe(1);

    // Sector 01 enemies only roll Kinetic / Energy weakness (never unreachable Ordnance / Drone!)
    for (let i = 1; i <= 6; i++) {
      expect(['kinetic', 'energy']).toContain(ENEMY_MAP[`s1_e${i}`].weakness);
    }
    expect(['kinetic', 'energy']).toContain(ENEMY_MAP.s1_boss.weakness);
  });

  it('allows targeting any unlocked operation with an Escort Drone and emits live loot drop notifications', () => {
    useGameStore.setState({
      credits: 1000,
      ownedDroneCount: 1,
      skills: {
        ...initial.skills,
        asteroid_mining: { ...initial.skills.asteroid_mining, level: 8, xp: 1500 },
      },
    });

    // Target specific second vein (asteroid_mining_act_2 -> Copper-Ferrite Vein)
    useGameStore.getState().assignDroneTask(0, 'asteroid_mining', 'asteroid_mining_act_2');
    expect(useGameStore.getState().escortDrones[0]?.actionId).toBe('asteroid_mining_act_2');

    // Step live simulation (silent = false) long enough for at least 1 drone cycle to complete
    const st = useGameStore.getState();
    const draft = createDraft(st);
    const now = Date.now();
    let sawStageDrop = false;
    let sawToast = false;
    for (let t = 1; t <= 24; t++) {
      stepInto(st, draft, 0.5, now + t * 500, { silent: false, checkAchievements: false });
      if (draft.stageLootDrops.some((x) => x.label.startsWith('D1 · '))) sawStageDrop = true;
      if (draft.lootPopups.some((p) => p.text.startsWith('DRONE #1: +'))) sawToast = true;
    }

    const dr = draft.escortDrones[0];
    expect(dr.sessionCycles).toBeGreaterThanOrEqual(1);
    expect(dr.lastDrop).toBeDefined();
    expect(dr.lastDrop?.qty).toBeGreaterThanOrEqual(1);
    expect(Object.keys(dr.sessionItems ?? {}).length).toBeGreaterThan(0);
    expect(sawStageDrop).toBe(true);
    expect(sawToast).toBe(true);
    expect(draft.telemetry.some((e) => e.xpGained > 0 && Object.keys(e.itemsGained).length > 0)).toBe(true);
  });
});
