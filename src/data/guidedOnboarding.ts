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

export interface GuidedStepReward {
  cr: number;
  itemId: string;
  qty: number;
}

/** One-time reward for clearing each stage (replaying the guide never pays twice). */
export const GUIDED_STEP_REWARDS: Record<GuidedOnboardingStepId, GuidedStepReward> = {
  mining: { cr: 30, itemId: 'ferrite_ore', qty: 8 },
  refining: { cr: 40, itemId: 'ferrite_plate', qty: 4 },
  equip: { cr: 45, itemId: 'ferrite_plate', qty: 4 },
  combat: { cr: 55, itemId: 'patch_gel', qty: 8 },
  forge: { cr: 50, itemId: 'nav_data_core', qty: 1 },
  market: { cr: 60, itemId: 'bio_algae', qty: 10 },
  starmap: { cr: 65, itemId: 'cryo_crystal', qty: 4 },
  missions: { cr: 75, itemId: 'titanium_alloy', qty: 2 },
};

/** The screens each stage takes the player to. */
const GUIDED_STEP_VIEWS: Record<GuidedOnboardingStepId, readonly ActiveView[]> = {
  mining: ['skill'],
  refining: ['skill'],
  equip: ['shipyard'],
  combat: ['combat'],
  forge: ['shipyard'],
  market: ['cargo', 'market'],
  starmap: ['starmap'],
  missions: ['missions'],
};

/** The first stage not yet cleared, or null when the guide is finished. */
export function currentGuidedStep(go: GuidedOnboardingState): GuidedOnboardingStepId | null {
  return GUIDED_STEP_ORDER.find((step) => !go[GUIDED_STEP_FLAG[step]]) ?? null;
}

/** Stages only clear in order, so the guide never jumps ahead of the objective on screen. */
export function canCompleteGuidedStep(go: GuidedOnboardingState, step: GuidedOnboardingStepId): boolean {
  return go.active && currentGuidedStep(go) === step;
}

/** 1-based stage number shown to the player. */
export function guidedStageNumber(step: GuidedOnboardingStepId): number {
  return GUIDED_STEP_ORDER.indexOf(step) + 1;
}

/**
 * Whether a page's first-visit tour may open on its own.
 * The step-by-step guide is the only tutorial while it runs, and the screens it already
 * walked through stay quiet after it is finished. Every tour is still available from the "?" button.
 */
export function shouldAutoRunPageTour(view: ActiveView, go: GuidedOnboardingState): boolean {
  const guideFinished = currentGuidedStep(go) === null;
  if (go.active && !guideFinished) return !go.storyOpeningDone;
  if (!guideFinished) return true;
  return !Object.values(GUIDED_STEP_VIEWS).some((views) => views.includes(view));
}

/** Progress that can already satisfy a stage before the guide reaches it (e.g. a part mounted early). */
export interface GuideProgress {
  miningStarted: boolean;
  refiningStarted: boolean;
  /** Parts mounted on the ship; every doctrine starts with 3. */
  equippedCount: number;
  /** Any part enhanced, crafted, hardpoint tuned or hull evolved. */
  hasUpgrade: boolean;
  enemiesDefeated: number;
}

/** Every doctrine starts with 3 parts mounted (see campaignSetup starterBlueprints). */
export const STARTER_EQUIPPED_PARTS = 3;

/** Whether the player already did what a stage asks, so it clears as soon as it becomes current. */
export function isGuideStepAlreadyMet(step: GuidedOnboardingStepId, p: GuideProgress): boolean {
  switch (step) {
    case 'mining':
      return p.miningStarted;
    case 'refining':
      return p.refiningStarted;
    case 'equip':
      return p.equippedCount > STARTER_EQUIPPED_PARTS || p.hasUpgrade;
    case 'combat':
      return p.enemiesDefeated > 0;
    case 'forge':
      return p.hasUpgrade;
    default:
      // Market, Star Map and Story & Ops are walk-throughs the player confirms on that screen.
      return false;
  }
}

export type GuideSpeaker = 'aria' | 'chief_engineer' | 'vex';

export type GuideJump = { kind: 'skill'; skillId: string } | { kind: 'view'; view: ActiveView };

/** What the spotlight highlights and says right now. Kept short: one action, one optional tip. */
export interface GuideStepSpec {
  step: GuidedOnboardingStepId;
  stageNum: number;
  stageCount: number;
  speaker: GuideSpeaker;
  title: string;
  /** The one thing to do now. */
  body: string;
  /** Why it matters, in one short line. */
  tip?: string;
  /** Tried in order; the first visible match is highlighted. */
  selectors: string[];
  badge: string;
  /** Shortcut button for when the highlighted control is off screen or missing. */
  jump?: GuideJump;
  /** Set on walk-through screens: the stage clears when the player presses this button. */
  confirmLabel?: string;
}

export interface GuideContext {
  view: ActiveView;
  selectedSkillId: string;
  inCombat: boolean;
}

type StepContent = Omit<GuideStepSpec, 'step' | 'stageNum' | 'stageCount'>;

const NAV = (view: ActiveView): string => `[data-nav-anchor="${view}"]`;

interface SkillStepText {
  skillId: string;
  deptId: string;
  deptName: string;
  speaker: GuideSpeaker;
  openTitle: string;
  openTip: string;
  runTitle: string;
  runBody: string;
  runTip: string;
}

function skillStep(ctx: GuideContext, t: SkillStepText): StepContent {
  if (ctx.view !== 'skill' || ctx.selectedSkillId !== t.skillId) {
    return {
      speaker: t.speaker,
      title: t.openTitle,
      body: `Click ${t.deptName} on the left rail.`,
      tip: t.openTip,
      selectors: [`[data-guide-dept="${t.deptId}"]`],
      badge: `OPEN ${t.deptName.toUpperCase()}`,
      jump: { kind: 'skill', skillId: t.skillId },
    };
  }
  return {
    speaker: t.speaker,
    title: t.runTitle,
    body: t.runBody,
    tip: t.runTip,
    selectors: ['[data-guide="skill-engage"]'],
    badge: 'CLICK ENGAGE',
  };
}

function navStep(view: ActiveView, label: string, speaker: GuideSpeaker, title: string, tip: string): StepContent {
  return {
    speaker,
    title,
    body: `Click ${label} in the top bar.`,
    tip,
    selectors: [NAV(view)],
    badge: `OPEN ${label.toUpperCase()}`,
    jump: { kind: 'view', view },
  };
}

function stepContent(step: GuidedOnboardingStepId, ctx: GuideContext): StepContent {
  switch (step) {
    case 'mining':
      return skillStep(ctx, {
        skillId: 'asteroid_mining',
        deptId: 'dept_mining',
        deptName: 'Deep-Belt Mining',
        speaker: 'aria',
        openTitle: 'Open Asteroid Mining',
        openTip: 'Operations are how your ship gathers everything it needs.',
        runTitle: 'Start mining',
        runBody: 'Press Engage to fire the mining laser.',
        runTip: 'It keeps running on its own, even while you are offline.',
      });
    case 'refining':
      return skillStep(ctx, {
        skillId: 'ore_refining',
        deptId: 'dept_metallurgy',
        deptName: 'Foundry & Arms',
        speaker: 'chief_engineer',
        openTitle: 'Open Ore Refining',
        openTip: 'Raw ore becomes alloy here, and alloy builds ship parts.',
        runTitle: 'Smelt your first alloy',
        runBody: 'Press Engage to start Ore Refining.',
        runTip: 'Your ship runs one operation at a time, so mining pauses while it smelts.',
      });
    case 'equip':
      if (ctx.view !== 'shipyard') {
        return navStep('shipyard', 'Ship Builder', 'chief_engineer', 'Open Ship Builder', 'Every part you mount appears on your 3D ship.');
      }
      return {
        speaker: 'chief_engineer',
        title: 'Mount your spare part',
        body: 'Press Equip 3D on the spare part.',
        tip: 'Mounted parts add their stats to your ship right away.',
        selectors: ['[data-onboard="shipyard-equip-action"]', '[data-onboard="shipyard-armory-tab"]'],
        badge: 'CLICK EQUIP 3D',
      };
    case 'combat':
      if (ctx.view !== 'combat') {
        return navStep('combat', 'Combat', 'vex', 'Open Combat', 'Fights pay Credits, and you will spend them next.');
      }
      if (!ctx.inCombat) {
        return {
          speaker: 'vex',
          title: 'Pick your first target',
          body: 'Press Fight on the first Sector 01 hostile.',
          tip: 'Once a fight starts, your ship battles on its own.',
          selectors: ['[data-onboard="combat-first-enemy"] button', '[data-onboard="combat-first-enemy"]'],
          badge: 'CLICK FIGHT',
        };
      }
      return {
        speaker: 'aria',
        title: 'Destroy the hostile',
        body: 'Your ship fires on its own. Wait for the kill.',
        tip: 'Overdrive and Surge add burst damage and defense when charged.',
        selectors: ['[data-tour="combat-arena"]'],
        badge: 'AUTO-BATTLE IN PROGRESS',
      };
    case 'forge':
      if (ctx.view !== 'shipyard') {
        return navStep('shipyard', 'Ship Builder', 'chief_engineer', 'Spend your Credits', 'Upgrading parts is the main way your ship grows stronger.');
      }
      return {
        speaker: 'chief_engineer',
        title: 'Enhance a part',
        body: 'Press Enhance on a mounted part to raise it to +1.',
        tip: 'Each level adds stats permanently.',
        selectors: ['[data-onboard="shipyard-enhance-action"]:not([disabled])', '[data-onboard="shipyard-armory-tab"]'],
        badge: 'CLICK ENHANCE',
      };
    case 'market':
      if (ctx.view !== 'cargo' && ctx.view !== 'market') {
        return navStep('cargo', 'Cargo', 'aria', 'Check your cargo', 'Everything you mine, refine and loot is stored here.');
      }
      return {
        speaker: 'aria',
        title: 'Your Cargo Hold',
        body: 'Pick an item, then press Sell to turn surplus into Credits.',
        tip: 'The Market sells Repair Kits and alloys when you run short.',
        selectors: ['[data-onboard="cargo-first-sell"]', '[data-tour="cargo-grid"]', '[data-tour="market-tabs"]'],
        badge: 'SELL SURPLUS',
        confirmLabel: 'Next',
      };
    case 'starmap':
      if (ctx.view !== 'starmap') {
        return navStep('starmap', 'Star Map', 'aria', 'Open the Star Map', 'This is where your journey goes next.');
      }
      return {
        speaker: 'aria',
        title: 'The frontier',
        body: "Beat a sector's boss to open the next of 25 sectors.",
        tip: 'Pulsing anomalies on the map give bonus loot.',
        selectors: ['[data-tour="starmap-canvas"]', '[data-onboard="starmap-canvas"]'],
        badge: '25 SECTORS',
        confirmLabel: 'Next',
      };
    case 'missions':
      if (ctx.view !== 'missions') {
        return navStep('missions', 'Story & Ops', 'vex', 'Open Story & Ops', 'Last stop of the tour.');
      }
      return {
        speaker: 'vex',
        title: 'Story & Ops',
        body: 'Story chapters, faction contracts and side missions live here.',
        tip: 'They pay the biggest early rewards. Good hunting, Captain.',
        selectors: ['[data-onboard="quests-hub-tabs"]'],
        badge: 'MISSIONS',
        confirmLabel: 'Finish guide',
      };
  }
}

/** The single step-by-step guide: one highlight and one instruction at a time, across every screen. */
export function resolveGuideStep(go: GuidedOnboardingState, ctx: GuideContext): GuideStepSpec | null {
  if (!go.active || !go.storyOpeningDone) return null;
  const step = currentGuidedStep(go);
  if (!step) return null;
  return {
    step,
    stageNum: guidedStageNumber(step),
    stageCount: GUIDED_STEP_ORDER.length,
    ...stepContent(step, ctx),
  };
}
