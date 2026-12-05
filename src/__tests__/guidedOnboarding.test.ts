import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  canCompleteGuidedStep,
  currentGuidedStep,
  GUIDED_STEP_ORDER,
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

describe('page tours during the Academy', () => {
  it('auto-open only on the screen the current stage points to', () => {
    const go = freshAcademy();
    expect(shouldAutoRunPageTour('skill', go)).toBe(true);
    expect(shouldAutoRunPageTour('combat', go)).toBe(false);
    expect(shouldAutoRunPageTour('starmap', go)).toBe(false);

    const atCombat = freshAcademy({ miningDone: true, refiningDone: true, equipDone: true });
    expect(shouldAutoRunPageTour('combat', atCombat)).toBe(true);
    expect(shouldAutoRunPageTour('skill', atCombat)).toBe(false);
  });

  it('behave as before once the Academy is skipped or finished', () => {
    expect(shouldAutoRunPageTour('combat', freshAcademy({ active: false }))).toBe(true);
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
