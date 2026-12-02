import { describe, expect, it } from 'vitest';
import {
  masteryLevelFromXp,
  masteryPoolCap,
  masteryXpForLevel,
  poolBonuses,
  poolCostForNextLevel,
  veinCapacity,
} from '../data/progression';
import { SKILLS } from '../data/skills';
import { ALL_ENEMIES } from '../data/combat';

describe('action mastery curve', () => {
  it('level and xp functions are inverses', () => {
    for (const mxp of [8, 37, 120]) {
      for (let lvl = 1; lvl <= 99; lvl++) {
        expect(masteryLevelFromXp(masteryXpForLevel(lvl, mxp), mxp)).toBe(lvl);
        if (lvl > 1) expect(masteryLevelFromXp(masteryXpForLevel(lvl, mxp) - 1, mxp)).toBe(lvl - 1);
      }
    }
  });

  it('caps at level 99 and stops offering pool upgrades', () => {
    const action = SKILLS[0].actions[0];
    expect(masteryLevelFromXp(1e12, action.masteryXp)).toBe(99);
    expect(poolCostForNextLevel(1e12, action)).toBeNull();
    expect(poolCostForNextLevel(0, action)).toBe(masteryXpForLevel(2, action.masteryXp));
  });
});

describe('mastery pool checkpoints', () => {
  it('unlock bonuses cumulatively', () => {
    const cap = masteryPoolCap(SKILLS[10]);
    expect(poolBonuses(0, cap).xpPct).toBe(0);
    expect(poolBonuses(cap * 0.1, cap).xpPct).toBeCloseTo(0.05);
    const full = poolBonuses(cap, cap);
    expect(full.speedPct).toBeCloseTo(0.05);
    expect(full.doublePct).toBeCloseTo(0.05);
    expect(full.lootPct).toBeCloseTo(0.1);
  });
});

describe('veins', () => {
  it('grow with tier, mastery and research', () => {
    expect(veinCapacity(5, 1, 0)).toBeGreaterThan(veinCapacity(0, 1, 0));
    expect(veinCapacity(0, 50, 0)).toBeGreaterThan(veinCapacity(0, 1, 0));
    expect(veinCapacity(0, 1, 2)).toBe(veinCapacity(0, 1, 0) + 8);
  });
});

describe('production-chain economy', () => {
  const produced = new Set<string>();
  for (const s of SKILLS) for (const a of s.actions) if (a.outputItemId) produced.add(a.outputItemId);
  for (const e of ALL_ENEMIES) for (const dr of e.drops) produced.add(dr.itemId);

  it('only extraction disciplines produce from nothing', () => {
    for (const s of SKILLS) {
      for (const a of s.actions) {
        if (s.category === 'extraction') expect(a.inputs ?? []).toHaveLength(0);
        else expect(a.inputs?.length ?? 0, `${a.id} has no feedstock`).toBeGreaterThan(0);
      }
    }
  });

  it('never consumes its own output and every input is obtainable', () => {
    for (const s of SKILLS) {
      for (const a of s.actions) {
        for (const c of [...(a.inputs ?? []), ...(a.altInputs ?? [])]) {
          expect(c.itemId === a.outputItemId && c.qty >= (a.outputQty ?? 1), `${a.id} loops on itself`).toBe(false);
          expect(produced.has(c.itemId), `${a.id} needs unobtainable ${c.itemId}`).toBe(true);
          expect(c.qty).toBeGreaterThan(0);
        }
      }
    }
  });
});
