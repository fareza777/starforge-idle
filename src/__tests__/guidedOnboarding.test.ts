import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  canCompleteGuidedStep,
  currentGuidedStep,
  GUIDED_STEP_ORDER,
  isGuideStepAlreadyMet,
  resolveGuideStep,
  shouldAutoRunPageTour,
} from '../data/guidedOnboarding';
import { STARTING_DOCTRINES } from '../data/campaignSetup';
import { getPartEnhanceCost, useGameStore } from '../store/useGameStore';
import { GuidedOnboardingState } from '../types/game';

function freshAcademy(overrides: Partial<GuidedOnboardingState> = {}): GuidedOnboardingState {
  return {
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
    ...overrides,
  };
}

describe('Academy stage order', () => {
  it('the current stage is the first one not cleared', () => {
    expect(currentGuidedStep(freshAcademy())).toBe('mining');
    expect(currentGuidedStep(freshAcademy({ miningDone: true, refiningDone: true }))).toBe('equip');
    const allDone = freshAcademy(Object.fromEntries(GUIDED_STEP_ORDER.map((s) => [`${s}Done`, true])));
    expect(currentGuidedStep(allDone)).toBeNull();
  });

  it('puts combat before the forge so the first fights pay for crafting', () => {
    expect(GUIDED_STEP_ORDER.indexOf('combat')).toBeLessThan(GUIDED_STEP_ORDER.indexOf('forge'));
  });

  it('only the current stage may complete', () => {
    expect(canCompleteGuidedStep(freshAcademy(), 'mining')).toBe(true);
    expect(canCompleteGuidedStep(freshAcademy(), 'combat')).toBe(false);
    expect(canCompleteGuidedStep(freshAcademy({ active: false }), 'mining')).toBe(false);
  });
});

describe('page tours and the step-by-step guide', () => {
  it('never auto-open while the guide runs', () => {
    for (const v of ['skill', 'combat', 'starmap', 'stronghold'] as const) expect(shouldAutoRunPageTour(v, freshAcademy())).toBe(false);
  });

  it('stay quiet on screens the finished guide already covered, but still open on new screens', () => {
    const finished = freshAcademy({ active: false, ...Object.fromEntries(GUIDED_STEP_ORDER.map((s) => [`${s}Done`, true])) });
    expect(shouldAutoRunPageTour('combat', finished)).toBe(false);
    expect(shouldAutoRunPageTour('stronghold', finished)).toBe(true);
  });

  it('fall back to first-visit tours when the guide was skipped', () => {
    expect(shouldAutoRunPageTour('combat', freshAcademy({ active: false }))).toBe(true);
  });
});

describe('guide step resolution', () => {
  const ctx = { view: 'skill' as const, selectedSkillId: 'asteroid_mining', inCombat: false };

  it('walks each stage from the nav highlight to the control on that page', () => {
    const atRail = resolveGuideStep(freshAcademy(), { ...ctx, view: 'combat' });
    expect(atRail?.selectors[0]).toBe('[data-guide-dept="dept_mining"]');
    expect(resolveGuideStep(freshAcademy(), ctx)?.selectors[0]).toBe('[data-guide="skill-engage"]');

    const combat = freshAcademy({ miningDone: true, refiningDone: true, equipDone: true });
    expect(resolveGuideStep(combat, ctx)?.selectors[0]).toBe('[data-nav-anchor="combat"]');
    expect(resolveGuideStep(combat, { ...ctx, view: 'combat' })?.badge).toBe('CLICK FIGHT');
    expect(resolveGuideStep(combat, { ...ctx, view: 'combat', inCombat: true })?.selectors[0]).toBe('[data-tour="combat-arena"]');
  });

  it('numbers the stages 1..8 and lets walk-through screens be confirmed', () => {
    const atStarmap = freshAcademy({ miningDone: true, refiningDone: true, equipDone: true, combatDone: true, forgeDone: true, marketDone: true });
    const spec = resolveGuideStep(atStarmap, { ...ctx, view: 'starmap' });
    expect(spec?.stageNum).toBe(7);
    expect(spec?.stageCount).toBe(8);
    expect(spec?.confirmLabel).toBeTruthy();
  });

  it('shows nothing before the opening story or after the guide ends', () => {
    expect(resolveGuideStep(freshAcademy({ storyOpeningDone: false }), ctx)).toBeNull();
    expect(resolveGuideStep(freshAcademy({ active: false }), ctx)).toBeNull();
  });
});

describe('progress made ahead of the guide', () => {
  const none = { miningStarted: false, refiningStarted: false, equippedCount: 3, hasUpgrade: false, enemiesDefeated: 0 };

  it('the starter loadout does not count as mounting a part', () => {
    expect(isGuideStepAlreadyMet('equip', none)).toBe(false);
    expect(isGuideStepAlreadyMet('equip', { ...none, equippedCount: 4 })).toBe(true);
  });

  it('walk-through screens always need the player to confirm them', () => {
    const everything = { miningStarted: true, refiningStarted: true, equippedCount: 9, hasUpgrade: true, enemiesDefeated: 5 };
    expect(isGuideStepAlreadyMet('combat', everything)).toBe(true);
    expect(isGuideStepAlreadyMet('market', everything)).toBe(false);
    expect(isGuideStepAlreadyMet('starmap', everything)).toBe(false);
  });
});

describe('Academy store integration', () => {
  let snap: ReturnType<typeof useGameStore.getState>;
  beforeEach(() => {
    snap = useGameStore.getState();
    useGameStore.setState({ guidedOnboarding: freshAcademy(), saveGame: () => undefined });
  });
  afterEach(() => {
    useGameStore.setState(snap, true);
  });

  it('ignores a later stage triggered out of order and keeps its reward for later', () => {
    const credits = useGameStore.getState().credits;
    useGameStore.getState().completeGuidedStep('combat');
    expect(useGameStore.getState().guidedOnboarding.combatDone).toBe(false);
    expect(useGameStore.getState().credits).toBe(credits);

    useGameStore.getState().completeGuidedStep('mining');
    expect(useGameStore.getState().guidedOnboarding.miningDone).toBe(true);
    expect(useGameStore.getState().credits).toBeGreaterThan(credits);
  });

  it('every doctrine can afford its first +1 enhance once the stages before the Forge are cleared', () => {
    for (const doc of STARTING_DOCTRINES) {
      useGameStore.setState({ credits: doc.starterCredits, guidedOnboarding: freshAcademy() });
      for (const step of GUIDED_STEP_ORDER.slice(0, GUIDED_STEP_ORDER.indexOf('forge'))) {
        useGameStore.getState().completeGuidedStep(step);
      }
      const cheapestEnhance = Math.min(
        ...doc.starterBlueprints.map(
          (bpId) => getPartEnhanceCost({ uid: bpId, blueprintId: bpId, family: 'turret', rarity: 'common', enhanceLevel: 0, obtainedAt: 0 }).credits
        )
      );
      expect(useGameStore.getState().credits, doc.id).toBeGreaterThanOrEqual(cheapestEnhance);
    }
  });

  it('opening a fight does not clear the combat stage; only the first kill does', () => {
    useGameStore.setState({
      guidedOnboarding: freshAcademy({ miningDone: true, refiningDone: true, equipDone: true }),
    });
    useGameStore.getState().startCombat('s1_e1');
    expect(useGameStore.getState().guidedOnboarding.combatDone).toBe(false);
  });
});
