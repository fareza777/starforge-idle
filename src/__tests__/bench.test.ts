import { describe, expect, it } from 'vitest';
import { useGameStore } from '../store/useGameStore';
import { createDraft } from '../store/sim/draft';
import { stepInto } from '../store/sim/simulateStep';
import { CATCH_UP_STEP_SEC } from '../store/sim/catchUp';

describe('offline catch-up performance', () => {
  it('re-simulates 24h of mining in a few seconds', () => {
    useGameStore.getState().startSkillAction('asteroid_mining', 'asteroid_mining_act_1');
    const st = useGameStore.getState();
    const d = createDraft(st);
    const t0 = performance.now();
    const steps = Math.ceil(86400 / CATCH_UP_STEP_SEC);
    const start = Date.now() - 86400 * 1000;
    for (let i = 1; i <= steps; i++) stepInto(st, d, CATCH_UP_STEP_SEC, start + i * 200, { silent: true, checkAchievements: i % 300 === 0 });
    const ms = performance.now() - t0;
    expect(d.skills.asteroid_mining.level).toBeGreaterThan(30);
    expect(ms).toBeLessThan(8000);
  }, 20000);
});
