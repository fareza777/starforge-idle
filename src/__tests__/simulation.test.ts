import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../store/useGameStore';
import { createDraft } from '../store/sim/draft';
import { stepInto } from '../store/sim/simulateStep';
import { CATCH_UP_STEP_SEC } from '../store/sim/catchUp';
import { ENEMY_MAP } from '../data/combat';

const initial = useGameStore.getState();

function runSilent(seconds: number, step = CATCH_UP_STEP_SEC) {
  const st = useGameStore.getState();
  const d = createDraft(st);
  const start = Date.now();
  const n = Math.ceil(seconds / step);
  for (let i = 1; i <= n; i++) stepInto(st, d, step, start + i * step * 1000, { silent: true, checkAchievements: false });
  return d;
}

beforeEach(() => {
  useGameStore.setState(initial, true);
});

describe('fixed-step simulation', () => {
  it('mining for 10 minutes yields ore, xp, mastery and depletes veins', () => {
    useGameStore.getState().startSkillAction('asteroid_mining', 'asteroid_mining_act_1');
    const d = runSilent(600);
    expect(d.inventory.ferrite_ore ?? 0).toBeGreaterThan(100);
    expect(d.skills.asteroid_mining.xp).toBeGreaterThan(1000);
    expect(d.skills.asteroid_mining.actionMastery.asteroid_mining_act_1).toBeGreaterThan(0);
    expect(d.skills.asteroid_mining.masteryPoolXp).toBeGreaterThan(0);
    expect(d.veins.asteroid_mining_act_1).toBeDefined();
  });

  it('coarse catch-up steps match fine live steps within 2%', () => {
    useGameStore.getState().startSkillAction('asteroid_mining', 'asteroid_mining_act_1');
    const coarse = runSilent(300, CATCH_UP_STEP_SEC).stats.totalActionsCompleted;
    useGameStore.setState(initial, true);
    useGameStore.getState().startSkillAction('asteroid_mining', 'asteroid_mining_act_1');
    const fine = runSilent(300, 1 / 60).stats.totalActionsCompleted;
    expect(Math.abs(coarse - fine) / fine).toBeLessThan(0.02);
  });

  it('crafting consumes feedstock and stops when materials run out', () => {
    useGameStore.setState({ inventory: { ferrite_ore: 6 } });
    useGameStore.getState().startSkillAction('ore_refining', 'ore_refining_act_1');
    expect(useGameStore.getState().activeSkillTask).not.toBeNull();
    const d = runSilent(300);
    expect(d.inventory.ferrite_plate ?? 0).toBeGreaterThan(0);
    expect(d.activeSkillTask).toBeNull();
  });

  it('science operations generate research points', () => {
    useGameStore.setState({ inventory: { helium3_gas: 500 }, skills: { ...initial.skills, asteroid_mining: { ...initial.skills.asteroid_mining, level: 10, xp: 5000 } } });
    useGameStore.getState().startSkillAction('star_cartography', 'star_cartography_act_1');
    expect(useGameStore.getState().activeSkillTask).not.toBeNull();
    const d = runSilent(120);
    expect(d.researchPoints).toBeGreaterThan(0);
  });

  it('combat keeps fighting offline and records kills', () => {
    useGameStore.getState().startCombat('s1_e1');
    const d = runSilent(300);
    expect(d.stats.totalEnemiesDefeated).toBeGreaterThan(5);
    expect(d.enemyKillCounts.s1_e1).toBeGreaterThan(5);
  });

  it('logistics routes sell surplus above the reserve', () => {
    useGameStore.setState({
      inventory: { ferrite_ore: 100 },
      skills: { ...initial.skills, ore_refining: { ...initial.skills.ore_refining, level: 10, xp: 99999 } },
    });
    expect(useGameStore.getState().getLogisticsSlots()).toBeGreaterThan(0);
    useGameStore.getState().setLogisticsRoute(0, 'ferrite_ore', 90);
    const credits0 = useGameStore.getState().credits;
    const d = runSilent(600);
    expect(d.inventory.ferrite_ore).toBe(90);
    expect(d.credits).toBeGreaterThan(credits0);
  });
});

describe('save safety', () => {
  it('does not persist while an offline replay is running', () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
      clear: () => mem.clear(),
    });
    useGameStore.setState({ catchUp: { reason: 'offline', totalSec: 3600, doneSec: 0 } });
    useGameStore.getState().saveGame();
    expect(localStorage.getItem('starforge_idle_horizon_v1')).toBeNull();
    useGameStore.setState({ catchUp: null });
    useGameStore.getState().saveGame();
    expect(localStorage.getItem('starforge_idle_horizon_v1')).not.toBeNull();
  });
});

describe('boss siege strike', () => {
  function bossFight(parry: boolean) {
    const boss = ENEMY_MAP.s1_boss;
    useGameStore.setState({ enemyKillCounts: { s1_e1: 1, s1_e2: 1, s1_e3: 1, s1_e4: 1, s1_e5: 1, s1_e6: 1 } });
    useGameStore.getState().startCombat(boss.id);
    const c = useGameStore.getState().activeCombat;
    if (!c) throw new Error('boss combat did not start');
    useGameStore.setState({
      activeCombat: { ...c, enemyHp: Math.round(boss.maxHp * 0.6), enemyShield: 0, enemyPhaseIndex: 1, bossCharging: true, bossChargeElapsed: 2.5, bossChargeWindup: 2.6, parried: parry, playerAttackElapsed: 0, playerAttackInterval: 99 },
      ship: { ...useGameStore.getState().ship, currentShield: 0, currentHp: 120 },
      autoRepairThresholdPct: 0,
    });
    const st = useGameStore.getState();
    const d = createDraft(st);
    stepInto(st, d, 0.2, Date.now(), { silent: true, checkAchievements: false });
    return d;
  }

  it('an unparried strike hits hard', () => {
    const d = bossFight(false);
    expect(d.ship.currentHp).toBeLessThan(120);
  });

  it('a parried strike deals no damage and stuns the boss', () => {
    const d = bossFight(true);
    expect(d.ship.currentHp).toBe(120);
    expect(d.activeCombat?.enemyStunUntil ?? 0).toBeGreaterThan(Date.now());
  });
});
