import { ActiveView, GuidedOnboardingState, GuidedOnboardingStepId } from '../types/game';

/**
 * Academy stages in the order the player must clear them.
 * Combat comes before the Forge: the first fights pay the Credits that crafting and enhancing cost.
 */
export const GUIDED_STEP_ORDER: readonly GuidedOnboardingStepId[] = [
  'mining',
  'refining',
  'equip',
  'combat',
  'forge',
  'market',
  'starmap',
  'missions',
];

export const GUIDED_STEP_FLAG: Record<GuidedOnboardingStepId, keyof GuidedOnboardingState> = {
  mining: 'miningDone',
  refining: 'refiningDone',
  equip: 'equipDone',
  forge: 'forgeDone',
  combat: 'combatDone',
  market: 'marketDone',
  starmap: 'starmapDone',
  missions: 'missionsDone',
};

/** The screens each stage sends the player to (its page tour may auto-run there). */
const GUIDED_STEP_VIEWS: Record<GuidedOnboardingStepId, readonly ActiveView[]> = {
  mining: ['skill'],
  refining: ['skill'],
  equip: ['shipyard'],
  forge: ['shipyard'],
  combat: ['combat'],
  market: ['market', 'cargo'],
  starmap: ['starmap'],
  missions: ['missions'],
};

/** The first stage not yet cleared, or null when the Academy is finished. */
export function currentGuidedStep(go: GuidedOnboardingState): GuidedOnboardingStepId | null {
  return GUIDED_STEP_ORDER.find((step) => !go[GUIDED_STEP_FLAG[step]]) ?? null;
}

/** Stages only clear in order, so the checklist never jumps ahead of the objective on screen. */
export function canCompleteGuidedStep(go: GuidedOnboardingState, step: GuidedOnboardingStepId): boolean {
  return go.active && currentGuidedStep(go) === step;
}

/**
 * Whether a page's first-visit tour may open on its own.
 * While the Academy runs, only the screen of the current stage auto-opens its tour,
 * so new players are not hit by a tour on every screen they peek at.
 * The tour is still available from the Page Briefing button.
 */
export function shouldAutoRunPageTour(view: ActiveView, go: GuidedOnboardingState): boolean {
  if (!go.active || !go.storyOpeningDone) return true;
  const step = currentGuidedStep(go);
  if (!step) return true;
  return GUIDED_STEP_VIEWS[step].includes(view);
}
