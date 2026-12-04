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
import {
  getUnlockedBridgeDecks,
  SHIP_DEPARTMENTS,
  SKILL_TO_DEPARTMENT_MAP,
} from '../data/departments';
import {
  computeDisciplineEffects,
  DISCIPLINE_SIGNATURE_MAP,
  DISCIPLINE_SIGNATURES,
  DISCIPLINE_SYNERGIES,
} from '../data/disciplineEffects';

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

describe('10 Naval Departments & Progressive Unfolding', () => {
  it('maps all 50 skills 1-to-1 into 10 Departments of 5 Specializations each', () => {
    expect(SHIP_DEPARTMENTS).toHaveLength(10);
    const seen = new Set<string>();
    for (const dept of SHIP_DEPARTMENTS) {
      expect(dept.skillIds).toHaveLength(5);
      for (const id of dept.skillIds) {
        expect(seen.has(id), `Duplicate skill ${id} across departments`).toBe(false);
        seen.add(id);
        expect(SKILL_TO_DEPARTMENT_MAP[id]?.department.id).toBe(dept.id);
      }
    }
    expect(seen.size).toBe(SKILLS.length);
    for (const sk of SKILLS) {
      expect(seen.has(sk.id), `Skill ${sk.id} missing from SHIP_DEPARTMENTS`).toBe(true);
    }
  });

  it('unfolds bridge decks cleanly from fresh start through late-game milestones', () => {
    const fresh = getUnlockedBridgeDecks({
      activeView: 'skill',
      highestSectorBossCleared: 0,
      hullTier: 1,
      credits: 100,
      ascensionCount: 0,
      totalActionsCompleted: 0,
      totalEnemiesDefeated: 0,
      miningLevel: 1,
      strongholdLandedCount: 0,
    });
    expect(fresh.combat).toBe(true);
    expect(fresh.shipyard).toBe(true);
    expect(fresh.cargo).toBe(true);
    expect(fresh.missions).toBe(true);
    expect(fresh.market).toBe(false);
    expect(fresh.starmap).toBe(false);
    expect(fresh.stronghold).toBe(false);
    expect(fresh.ascension).toBe(false);

    const mid = getUnlockedBridgeDecks({
      activeView: 'skill',
      highestSectorBossCleared: 1,
      hullTier: 2,
      credits: 2000,
      ascensionCount: 0,
      totalActionsCompleted: 40,
      totalEnemiesDefeated: 12,
      miningLevel: 8,
      strongholdLandedCount: 0,
    });
    expect(mid.market).toBe(true);
    expect(mid.starmap).toBe(true);
    expect(mid.stronghold).toBe(true);
    expect(mid.codex).toBe(true);
    expect(mid.ascension).toBe(false);

    const late = getUnlockedBridgeDecks({
      activeView: 'skill',
      highestSectorBossCleared: 3,
      hullTier: 3,
      credits: 25000,
      ascensionCount: 0,
      totalActionsCompleted: 200,
      totalEnemiesDefeated: 50,
      miningLevel: 15,
      strongholdLandedCount: 1,
    });
    expect(late.ascension).toBe(true);
  });

  it('gives every single one of the 50 skills a unique systemic signature and valid cross-discipline synergies', () => {
    expect(DISCIPLINE_SIGNATURES).toHaveLength(SKILLS.length);
    const titles = new Set<string>();
    for (const sk of SKILLS) {
      const sig = DISCIPLINE_SIGNATURE_MAP[sk.id];
      expect(sig, `Missing signature effect for ${sk.id}`).toBeDefined();
      expect(titles.has(sig.title), `Duplicate signature title ${sig.title}`).toBe(false);
      titles.add(sig.title);
      expect(sig.formatLiveBonus(1).length).toBeGreaterThan(2);
      expect(sig.formatLiveBonus(50).length).toBeGreaterThan(2);
    }

    const skillIds = new Set(SKILLS.map((s) => s.id));
    for (const syn of DISCIPLINE_SYNERGIES) {
      expect(skillIds.has(syn.skillA), `Invalid synergy skillA ${syn.skillA}`).toBe(true);
      expect(skillIds.has(syn.skillB), `Invalid synergy skillB ${syn.skillB}`).toBe(true);
      expect(syn.skillA).not.toBe(syn.skillB);
    }

    // Verify systemic effects scale meaningfully from Rank 1 to Rank 50
    const lv1 = computeDisciplineEffects(Object.fromEntries(SKILLS.map((s) => [s.id, { level: 1 }])));
    const lv50 = computeDisciplineEffects(Object.fromEntries(SKILLS.map((s) => [s.id, { level: 50 }])));
    expect(lv50.bossWarningBonusSec).toBeGreaterThan(lv1.bossWarningBonusSec + 0.3);
    expect(lv50.subsystemDmgMult).toBeGreaterThan(lv1.subsystemDmgMult + 0.15);
    expect(lv50.offlineCargoBonusPct).toBeGreaterThan(lv1.offlineCargoBonusPct + 0.5);
    expect(lv50.activeSynergyIds).toHaveLength(DISCIPLINE_SYNERGIES.length);
  });
});
