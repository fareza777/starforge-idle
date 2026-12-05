import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Coins,
  Compass,
  Flame,
  Hammer,
  HelpCircle,
  Map,
  Pickaxe,
  Rocket,
  ScrollText,
  Swords,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { SKILL_MAP } from '../data/skills';
import { sfxEngine } from '../audio/sfxEngine';
import { GuidedOnboardingStepId } from '../types/game';
import { resolveAcademyCollapsed } from '../data/uiPrefs';
import { useUiPrefsStore } from '../store/uiPrefsStore';

/** Parts every doctrine starts with already mounted (see campaignSetup starterBlueprints). */
const STARTER_EQUIPPED_PARTS = 3;

interface OnboardingStageMeta {
  id: GuidedOnboardingStepId;
  num: number;
  shortLabel: string;
  title: string;
  instruction: string;
  deepTip: string;
  reward: string;
  ctaLabel: string;
  icon: React.FC<{ size?: number; color?: string }>;
  done: boolean;
  onGo: () => void;
}

/**
 * Comprehensive 8-Stage Starwright Commissioning Academy Bar:
 * Covers the ENTIRE game loop end-to-end:
 *  1. Extraction Bay (Asteroid Mining)
 *  2. Foundry Refining (Ore Refining production chain)
 *  3. 3D Ship Builder (Live 3D Hardpoint Mounting)
 *  4. Sector 01 Tactical Combat (first kill; pays the Credits the Forge needs)
 *  5. Blueprint Forge & Core Tuning (Crafting / Enhancing +1..+10)
 *  6. Cargo Hold & Starport Market (Economy & Supply Trading)
 *  7. Galactic Star-Map (25 Sectors, Anomalies & Mystery Planets)
 *  8. Story & Ops Command Hub (5-Act Campaign, Factions, Black-Boxes & Trials)
 */
export const GuidedOnboardingBar: React.FC = () => {
  const guided = useGameStore((s) => s.guidedOnboarding);
  const dismiss = useGameStore((s) => s.dismissGuidedOnboarding);
  const startPageTour = useGameStore((s) => s.startPageTour);
  const completeGuidedStep = useGameStore((s) => s.completeGuidedStep);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const startSkillAction = useGameStore((s) => s.startSkillAction);
  const startCombat = useGameStore((s) => s.startCombat);
  const setView = useGameStore((s) => s.setView);
  const activeView = useGameStore((s) => s.activeView);
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const activeStoryId = useGameStore((s) => s.story.activeStoryId);
  const activeSkillId = useGameStore((s) => s.activeSkillTask?.skillId ?? null);
  const miningXp = useGameStore((s) => s.skills.asteroid_mining?.xp ?? 0);
  const miningLv = useGameStore((s) => s.skills.asteroid_mining?.level ?? 1);
  const refiningXp = useGameStore((s) => s.skills.ore_refining?.xp ?? 0);
  const refiningLv = useGameStore((s) => s.skills.ore_refining?.level ?? 1);
  const hasMiningDrone = useGameStore((s) => s.escortDrones.some((d) => d.skillId === 'asteroid_mining'));
  const hasRefiningDrone = useGameStore((s) => s.escortDrones.some((d) => d.skillId === 'ore_refining'));
  const equippedCount = useGameStore((s) => Object.keys(s.equippedParts).length);
  const hasEnhancedOrMod = useGameStore(
    (s) =>
      s.ownedParts.some((p) => (p.enhanceLevel ?? 0) > 0) ||
      Object.values(s.ship.modules).some((lv) => lv > 0) ||
      s.ownedParts.length > 4 ||
      s.ship.hullTier > 1
  );
  const totalEnemiesDefeated = useGameStore(
    (s) => s.stats.totalEnemiesDefeated + Object.values(s.enemyKillCounts).reduce((a, b) => a + b, 0)
  );
  const [manualOpen, setManualOpen] = useState(false);
  const academyCollapsedPref = useUiPrefsStore((s) => s.academyCollapsedPref);
  const setAcademyCollapsedPref = useUiPrefsStore((s) => s.setAcademyCollapsedPref);
  const collapsed = resolveAcademyCollapsed(academyCollapsedPref, window.innerHeight);

  // Re-check real player progress so a stage done ahead of time clears as soon as it becomes current
  // (completeGuidedStep ignores any stage that is not the current one, so the checklist never jumps ahead).
  useEffect(() => {
    if (!guided.active || !guided.storyOpeningDone) return;
    if (!guided.miningDone && (activeSkillId === 'asteroid_mining' || miningXp > 0 || miningLv > 1 || hasMiningDrone)) {
      completeGuidedStep('mining');
    }
    if (!guided.refiningDone && (activeSkillId === 'ore_refining' || refiningXp > 0 || refiningLv > 1 || hasRefiningDrone)) {
      completeGuidedStep('refining');
    }
    // Every doctrine starts with 3 parts mounted, so the stage needs a 4th (the spare) or a later upgrade.
    if (!guided.equipDone && (equippedCount > STARTER_EQUIPPED_PARTS || hasEnhancedOrMod)) {
      completeGuidedStep('equip');
    }
    if (!guided.forgeDone && hasEnhancedOrMod) {
      completeGuidedStep('forge');
    }
    if (!guided.combatDone && totalEnemiesDefeated > 0) {
      completeGuidedStep('combat');
    }
    if (!guided.marketDone && (activeView === 'market' || activeView === 'cargo')) {
      completeGuidedStep('market');
    }
    if (!guided.starmapDone && activeView === 'starmap') {
      completeGuidedStep('starmap');
    }
    if (!guided.missionsDone && activeView === 'missions') {
      completeGuidedStep('missions');
    }
  }, [
    guided.active,
    guided.storyOpeningDone,
    guided.miningDone,
    guided.refiningDone,
    guided.equipDone,
    guided.forgeDone,
    guided.combatDone,
    guided.marketDone,
    guided.starmapDone,
    guided.missionsDone,
    activeSkillId,
    miningXp,
    miningLv,
    refiningXp,
    refiningLv,
    hasMiningDrone,
    hasRefiningDrone,
    equippedCount,
    hasEnhancedOrMod,
    totalEnemiesDefeated,
    activeView,
    completeGuidedStep,
  ]);

  if (!guided.active || !guided.storyOpeningDone || activeStoryId) return null;

  const stages: OnboardingStageMeta[] = [
    {
      id: 'mining',
      num: 1,
      shortLabel: '1. Mining',
      title: 'Extraction Bay — Harvest First Ore',
      instruction: 'Start any Asteroid Mining operation on the Extraction Bay deck to harvest raw Ferrite Ore and begin gaining Discipline XP & Mastery.',
      deepTip: 'The left rail groups all 50 disciplines into 10 Departments; more open up as you progress. Operations keep running while you are offline.',
      reward: '+30 CR & +8 Ore',
      ctaLabel: activeView === 'skill' && selectedSkillId === 'asteroid_mining' ? 'Start Mining' : 'Open Mining',
      icon: Pickaxe,
      done: guided.miningDone,
      onGo: () => {
        sfxEngine.playClick();
        if (activeView === 'skill' && selectedSkillId === 'asteroid_mining' && !guided.miningDone) {
          const firstAct = SKILL_MAP.asteroid_mining?.actions[0];
          if (firstAct) startSkillAction('asteroid_mining', firstAct.id);
        } else {
          selectSkill('asteroid_mining');
        }
      },
    },
    {
      id: 'refining',
      num: 2,
      shortLabel: '2. Refining',
      title: 'Starwright Foundry — Smelt Ferrite Plates',
      instruction: 'Switch to Ore Refining (Foundry & Arms department) and smelt raw Ferrite Ore into Ferrite Plates for ship construction and upgrades.',
      deepTip: 'Extraction feeds Fabrication! Refined alloys unlock blueprint crafting, part enhancement (+1 to +10), and Hull Tier evolutions (T1 → T10).',
      reward: '+40 CR & +4 Plates',
      ctaLabel: activeView === 'skill' && selectedSkillId === 'ore_refining' ? 'Start Refining' : 'Open Ore Refining',
      icon: Flame,
      done: guided.refiningDone,
      onGo: () => {
        sfxEngine.playClick();
        if (activeView === 'skill' && selectedSkillId === 'ore_refining' && !guided.refiningDone) {
          const firstAct = SKILL_MAP.ore_refining?.actions[0];
          if (firstAct) startSkillAction('ore_refining', firstAct.id);
        } else {
          selectSkill('ore_refining');
        }
      },
    },
    {
      id: 'equip',
      num: 3,
      shortLabel: '3. 3D Equip',
      title: '3D Ship Builder — Mount Modular Hardware',
      instruction: 'Open Ship Builder and click "Equip 3D" on a spare modular part to watch it assemble live onto your rotating 3D flagship hull.',
      deepTip: 'Every flagship has 14 live 3D hardpoints, 6 Modular Set Synergies, 3 Loadout Presets (Mining / Boss / Speed), and 6 paint coatings.',
      reward: '+45 CR & +4 Plates',
      ctaLabel: activeView === 'shipyard' ? 'In Ship Builder' : 'Open Ship Builder',
      icon: Rocket,
      done: guided.equipDone,
      onGo: () => {
        sfxEngine.playClick();
        setView('shipyard');
      },
    },
    {
      id: 'combat',
      num: 4,
      shortLabel: '4. Combat',
      title: 'Tactical Bridge — Defeat 1st Sector Hostile',
      instruction: 'Deploy to Sector 01 Combat and click Fight on the first hostile patrol. Match weapon styles to enemy weaknesses and use Overdrive / Shield Surge!',
      deepTip: 'Auto-Repair spends a Repair Kit whenever hull HP drops below your threshold, so keep some Patch Gel in the hold.',
      reward: '+55 CR & +8 Patch Gel',
      ctaLabel: activeView === 'combat' ? 'Engage S01 Hostile' : 'Open Combat',
      icon: Swords,
      done: guided.combatDone,
      onGo: () => {
        sfxEngine.playClick();
        if (activeView === 'combat' && !guided.combatDone) {
          startCombat('s1_e1');
        } else {
          setView('combat');
        }
      },
    },
    {
      id: 'forge',
      num: 5,
      shortLabel: '5. Forge',
      title: 'Blueprint Forge & Core Tuning',
      instruction: 'Spend your first Credits in Ship Builder: enhance an equipped part to +1, craft a blueprint, or calibrate a hardpoint under "Core Tuning".',
      deepTip: 'Rare, Epic, and Legendary blueprints drop from Sector Bosses, Uncharted Mystery Planets, Factions, and Black-Box decodes!',
      reward: '+50 CR & +1 Nav Core',
      ctaLabel: activeView === 'shipyard' ? 'Open Craft / Tune' : 'Open Ship Builder',
      icon: Hammer,
      done: guided.forgeDone,
      onGo: () => {
        sfxEngine.playClick();
        setView('shipyard');
      },
    },
    {
      id: 'market',
      num: 6,
      shortLabel: '6. Market',
      title: 'Cargo Hold & Starport Exchange',
      instruction: 'Open Cargo Hold or Market to sell surplus ore/loot for Credits, or purchase emergency Repair Kits & alloys in ×1 / ×5 / ×25 batches.',
      deepTip: 'Keep essential alloys stocked for hull evolutions while selling excess common salvage to fund module tuning and repair supplies.',
      reward: '+60 CR & +10 Bio-Algae',
      ctaLabel: activeView === 'market' || activeView === 'cargo' ? 'In Trade Deck' : 'Open Market',
      icon: Coins,
      done: guided.marketDone,
      onGo: () => {
        sfxEngine.playClick();
        setView('market');
      },
    },
    {
      id: 'starmap',
      num: 7,
      shortLabel: '7. Star Map',
      title: 'Galactic Star-Map — 25 Sectors & Mystery Planets',
      instruction: 'Open the Star Map to survey all 3 galactic regions (25 Sectors), click pulsing Sector Anomalies for bonus loot, and inspect Uncharted Mystery Planets.',
      deepTip: 'Each Sector grants a unique passive Location Buff. Exploring Uncharted Mystery Planets guarantees rare 3D Ship Part Blueprints!',
      reward: '+65 CR & +4 Cryo',
      ctaLabel: activeView === 'starmap' ? 'Confirm Star Map' : 'Open Star Map',
      icon: Map,
      done: guided.starmapDone,
      onGo: () => {
        sfxEngine.playClick();
        if (activeView === 'starmap' && !guided.starmapDone) {
          completeGuidedStep('starmap');
        } else {
          setView('starmap');
        }
      },
    },
    {
      id: 'missions',
      num: 8,
      shortLabel: '8. Story & Ops',
      title: 'Command Hub — 5-Act Story, Factions & Rivals',
      instruction: 'Open Story & Ops to replay Story Transmissions, advance 4 Faction Contracts, decode Black-Box Wreckage, challenge Ace Rivals, and complete Build Trials.',
      deepTip: 'Clearing Sector 05, 10, 15, 18, 20, and 25 bosses unlocks voiced Story Acts—including a permanent campaign choice at Sector 15!',
      reward: '+75 CR & +2 Titanium',
      ctaLabel: activeView === 'missions' ? 'Graduate Academy' : 'Open Story & Ops',
      icon: ScrollText,
      done: guided.missionsDone,
      onGo: () => {
        sfxEngine.playClick();
        if (activeView === 'missions' && !guided.missionsDone) {
          completeGuidedStep('missions');
        } else {
          setView('missions');
        }
      },
    },
  ];

  const doneCount = stages.filter((s) => s.done).length;
  const totalCount = stages.length;
  const allDone = doneCount === totalCount;
  const pct = Math.round((doneCount / totalCount) * 100);
  const currentStep = stages.find((s) => !s.done) ?? null;

  // Compact one-row strip: progress, current objective and its button only (full brief one click away).
  if (collapsed) {
    return (
      <div className={`guided-bar-shell ${allDone ? 'is-complete' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span
            className="font-display guided-bar-title"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, letterSpacing: '0.07em', whiteSpace: 'nowrap' }}
          >
            <Compass size={14} />
            {allDone ? 'ACADEMY GRADUATED' : `ACADEMY ${doneCount}/${totalCount}`}
          </span>
          {currentStep && (
            <span
              className="guided-directive-text"
              title={currentStep.instruction}
              style={{ flex: 1, minWidth: 0, fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              <strong className="guided-accent-label">STAGE {currentStep.num}/8:</strong> {currentStep.title}
            </span>
          )}
          {!currentStep && <span style={{ flex: 1 }} />}
          {currentStep && (
            <button
              data-onboard="guide-jump-btn"
              onClick={currentStep.onGo}
              className="baked-btn baked-btn-primary"
              style={{ padding: '4px 11px', fontSize: 12, flexShrink: 0 }}
            >
              {currentStep.ctaLabel} <ChevronRight size={12} />
            </button>
          )}
          <button
            onClick={() => {
              sfxEngine.playClick();
              setAcademyCollapsedPref(false);
            }}
            className="guided-ctrl-btn"
            title="Show the full Academy briefing"
            aria-expanded={false}
          >
            <ChevronDown size={12} /> Brief
          </button>
          <button
            onClick={() => {
              sfxEngine.playClick();
              dismiss();
            }}
            className={`guided-ctrl-btn ${allDone ? 'is-finish' : ''}`}
            title="Dismiss Starwright Academy Guide"
          >
            {allDone ? 'Finish Academy' : <><X size={12} /> Skip</>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`guided-bar-shell ${allDone ? 'is-complete' : ''}`}>
      {/* Row 1: Title, Progress Bar, 8 Interactive Stage Chips, Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
          <span
            className="font-display guided-bar-title"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12.5,
              fontWeight: 700,
              letterSpacing: '0.07em',
              whiteSpace: 'nowrap',
            }}
          >
            <Compass size={14} />
            {allDone ? `ACADEMY GRADUATED (${doneCount}/${totalCount})` : `STARWRIGHT ACADEMY (${doneCount}/${totalCount} • ${pct}%)`}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            {stages.map((st) => {
              const Icon = st.icon;
              const isCurrent = currentStep?.id === st.id;
              return (
                <button
                  key={st.id}
                  onClick={st.onGo}
                  title={`${st.title} — Reward: ${st.reward}`}
                  className={`guided-chip ${st.done ? 'is-done' : isCurrent ? 'is-current' : ''}`}
                >
                  {st.done ? <CheckCircle2 size={11} /> : <Icon size={11} />}
                  <span style={{ textDecoration: st.done ? 'line-through' : 'none' }}>{st.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
          <button
            onClick={() => {
              sfxEngine.playClick();
              setManualOpen(false);
              setAcademyCollapsedPref(true);
            }}
            className="guided-ctrl-btn"
            title="Collapse the Academy strip to one line"
            aria-expanded={true}
          >
            <ChevronUp size={12} /> Hide
          </button>
          <button
            onClick={() => {
              sfxEngine.playClick();
              startPageTour(activeView);
            }}
            className="guided-ctrl-btn"
            title="Open Interactive Page Spotlight Briefing for current deck"
          >
            <HelpCircle size={12} /> Page Briefing
          </button>
          <button
            onClick={() => {
              sfxEngine.playClick();
              setManualOpen((v) => !v);
            }}
            className="guided-ctrl-btn"
            title="Expand Complete 8-Stage Starwright Field Manual"
          >
            <BookOpen size={12} /> Field Manual {manualOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          <button
            onClick={() => {
              sfxEngine.playClick();
              dismiss();
            }}
            className={`guided-ctrl-btn ${allDone ? 'is-finish' : ''}`}
            title="Dismiss Starwright Academy Guide"
          >
            {allDone ? 'Finish Academy' : <><X size={12} /> Skip</>}
          </button>
        </div>
      </div>

      {/* Row 2: Active Objective Tactical Directive Strip */}
      {currentStep && (
        <div className="guided-directive-strip">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 12.5, lineHeight: 1.4 }} className="guided-directive-text">
              <strong className="guided-accent-label">STAGE {currentStep.num}/8 — {currentStep.title.toUpperCase()}:</strong>{' '}
              {currentStep.instruction}{' '}
              <span className="guided-reward-pill">{currentStep.reward}</span>
            </div>
            <div style={{ fontSize: 11.5, lineHeight: 1.35 }} className="guided-tip-text">
              <strong>TACTICAL BRIEF:</strong> {currentStep.deepTip}
            </div>
          </div>
          <button
            data-onboard="guide-jump-btn"
            onClick={currentStep.onGo}
            className="baked-btn baked-btn-primary"
            style={{ padding: '4px 11px', fontSize: 11.5, flexShrink: 0 }}
          >
            {currentStep.ctaLabel} <ChevronRight size={12} />
          </button>
        </div>
      )}

      {/* Optional Expandable Full 8-Stage Starwright Field Manual */}
      {manualOpen && (
        <div className="guided-manual-drawer">
          {stages.map((st) => {
            const Icon = st.icon;
            const isCurrent = currentStep?.id === st.id;
            return (
              <div
                key={st.id}
                className={`guided-manual-card ${st.done ? 'is-done' : isCurrent ? 'is-current' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <div className="font-display" style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                    {st.done ? <CheckCircle2 size={13} color="#10b981" /> : <Icon size={13} />}
                    {st.num}. {st.title}
                  </div>
                  <span className="guided-reward-pill">{st.done ? 'DONE' : st.reward}</span>
                </div>
                <p style={{ margin: '4px 0 3px', fontSize: 11.5, lineHeight: 1.45 }} className="guided-directive-text">
                  {st.instruction}
                </p>
                <p style={{ margin: 0, fontSize: 11, lineHeight: 1.4 }} className="guided-tip-text">
                  {st.deepTip}
                </p>
                {!st.done && (
                  <div style={{ marginTop: 6, display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => {
                        setManualOpen(false);
                        st.onGo();
                      }}
                      className="baked-btn baked-btn-primary"
                      style={{ padding: '3px 9px', fontSize: 11 }}
                    >
                      {st.ctaLabel} <ChevronRight size={11} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
