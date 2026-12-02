import React from 'react';
import { CheckCircle2, ChevronRight, Compass, Pickaxe, Rocket, Swords, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { sfxEngine } from '../audio/sfxEngine';

/**
 * Interactive 3-step Guided Bridge Onboarding bar shown on new campaigns (skippable anytime):
 *   1. Engage Asteroid Mining & begin harvesting initial ore (+150 CR)
 *   2. Open Ship Builder & mount/enhance 1 modular part (+200 CR & +5 Ferrite Plate)
 *   3. Open Combat & defeat 1st Sector 01 hostile (+300 CR & +10 Patch Gel)
 */
export const GuidedOnboardingBar: React.FC = () => {
  const guided = useGameStore((s) => s.guidedOnboarding);
  const dismiss = useGameStore((s) => s.dismissGuidedOnboarding);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const setView = useGameStore((s) => s.setView);
  const activeView = useGameStore((s) => s.activeView);
  const activeStoryId = useGameStore((s) => s.story.activeStoryId);

  if (!guided.active || !guided.storyOpeningDone || activeStoryId) return null;

  const doneCount = (guided.miningDone ? 1 : 0) + (guided.equipDone ? 1 : 0) + (guided.combatDone ? 1 : 0);
  const allDone = doneCount === 3;

  const steps = [
    {
      id: 'mining' as const,
      done: guided.miningDone,
      label: '1. Harvest First Ore',
      instruction: 'Select any Asteroid Mining operation below to harvest your first Ferrite Ore.',
      ctaLabel: activeView === 'skill' ? 'Mining Active Deck' : 'Go to Mining',
      reward: '+150 CR',
      icon: Pickaxe,
      onGo: () => {
        sfxEngine.playClick();
        selectSkill('asteroid_mining');
      },
    },
    {
      id: 'equip' as const,
      done: guided.equipDone,
      label: '2. Mount / Upgrade Module',
      instruction: 'Open Ship Builder and mount your spare starter part (or enhance any equipped hardpoint) on your 3D flagship.',
      ctaLabel: activeView === 'shipyard' ? 'In Ship Builder' : 'Open Ship Builder',
      reward: '+200 CR & +5 Plates',
      icon: Rocket,
      onGo: () => {
        sfxEngine.playClick();
        setView('shipyard');
      },
    },
    {
      id: 'combat' as const,
      done: guided.combatDone,
      label: '3. Defeat 1st Hostile',
      instruction: 'Open Sector 01 Combat and engage the first hostile patrol to unlock deeper targets.',
      ctaLabel: activeView === 'combat' ? 'In Combat Deck' : 'Open Combat',
      reward: '+300 CR & +10 Patch Gel',
      icon: Swords,
      onGo: () => {
        sfxEngine.playClick();
        setView('combat');
      },
    },
  ];

  const currentStep = steps.find((s) => !s.done) ?? null;

  return (
    <div
      style={{
        padding: '8px 14px',
        background: allDone
          ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.24), rgba(8, 18, 34, 0.94))'
          : 'linear-gradient(90deg, rgba(14, 116, 144, 0.28), rgba(8, 15, 30, 0.95))',
        borderBottom: `1px solid ${allDone ? 'rgba(52, 211, 153, 0.58)' : 'rgba(56, 189, 248, 0.42)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        flexShrink: 0,
      }}
    >
      {/* Top Row: Step Pills + Skip / Finish */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            className="font-display"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12.5,
              fontWeight: 800,
              letterSpacing: '0.08em',
              color: allDone ? '#6ee7b7' : '#f6c445',
              whiteSpace: 'nowrap',
            }}
          >
            <Compass size={14} color={allDone ? '#6ee7b7' : '#38bdf8'} />
            {allDone ? 'COMMISSIONING COMPLETE (3/3)' : `FIRST-LAUNCH GUIDE (${doneCount}/3)`}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {steps.map((st) => {
              const Icon = st.icon;
              const isCurrent = currentStep?.id === st.id;
              return (
                <button
                  key={st.id}
                  onClick={st.onGo}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '4px 10px',
                    borderRadius: 99,
                    cursor: 'pointer',
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: st.done
                      ? 'rgba(16, 185, 129, 0.22)'
                      : isCurrent
                      ? 'rgba(56, 189, 248, 0.24)'
                      : 'rgba(8, 16, 32, 0.85)',
                    border: `1.5px solid ${
                      st.done ? '#34d399' : isCurrent ? '#38bdf8' : 'rgba(148, 163, 184, 0.28)'
                    }`,
                    boxShadow: isCurrent ? '0 0 12px rgba(56, 189, 248, 0.35)' : 'none',
                    color: st.done ? '#86efac' : '#f8fafc',
                  }}
                >
                  {st.done ? (
                    <CheckCircle2 size={12} color="#34d399" />
                  ) : (
                    <Icon size={12} color={isCurrent ? '#7dd3fc' : '#94a3b8'} />
                  )}
                  <span style={{ textDecoration: st.done ? 'line-through' : 'none' }}>{st.label}</span>
                  {!st.done && (
                    <span style={{ color: '#f6c445', fontSize: 10.5 }}>{st.reward}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={() => {
            sfxEngine.playClick();
            dismiss();
          }}
          title="Skip or close First-Launch Guide"
          style={{
            background: allDone ? 'rgba(16, 185, 129, 0.30)' : 'rgba(15, 23, 42, 0.82)',
            border: `1px solid ${allDone ? '#34d399' : 'rgba(148, 163, 184, 0.32)'}`,
            borderRadius: 5,
            padding: allDone ? '4px 12px' : '4px 9px',
            color: allDone ? '#ffffff' : '#cbd5e1',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          {allDone ? 'Complete Guide' : <><X size={12} /> Skip Guide</>}
        </button>
      </div>

      {/* Active Step Tactical Directive Strip */}
      {currentStep && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '5px 10px',
            borderRadius: 5,
            background: 'rgba(4, 10, 22, 0.72)',
            border: '1px solid rgba(56, 189, 248, 0.24)',
          }}
        >
          <span style={{ fontSize: 12, color: '#dbe7f5', lineHeight: 1.4 }}>
            <strong style={{ color: '#38bdf8' }}>NEXT OBJECTIVE:</strong> {currentStep.instruction}
          </span>
          <button
            data-onboard="guide-jump-btn"
            onClick={currentStep.onGo}
            className="baked-btn baked-btn-primary"
            style={{ padding: '4px 10px', fontSize: 11.5, flexShrink: 0 }}
          >
            {currentStep.ctaLabel} <ChevronRight size={12} />
          </button>
        </div>
      )}
    </div>
  );
};
