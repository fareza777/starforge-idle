import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, FastForward, Radio, ScrollText } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { MISSIONS } from '../data/questsAndAchievements';
import { ITEMS } from '../data/skills';
import { BakedProgressBar } from '../components/BakedProgressBar';
import { ItemBakedIcon } from '../components/SkillIcon';
import { sfxEngine } from '../audio/sfxEngine';
import { MissionDef } from '../types/game';

/** Modest stylized sci-fi helmeted officer / holographic AI portraits (100% clean & cohesive). */
const OfficerPortrait: React.FC<{ kind: MissionDef['portraitKind'] }> = ({ kind }) => {
  const palette = {
    engineer: { visor: '#e5b94c', bg: '#1e2430', trim: '#f59e0b' },
    tactical: { visor: '#e04f5f', bg: '#26141a', trim: '#ef4444' },
    science: { visor: '#38bdf8', bg: '#102030', trim: '#38bdf8' },
    ai_core: { visor: '#2ec486', bg: '#0c2420', trim: '#2ec486' },
  }[kind];

  return (
    <div
      style={{
        width: 72,
        height: 72,
        borderRadius: 10,
        background: `radial-gradient(circle at 50% 35%, ${palette.bg}, #070b14)`,
        border: `1.5px solid ${palette.trim}77`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: `0 0 18px ${palette.trim}30`,
      }}
    >
      <svg width="52" height="52" viewBox="0 0 64 64" fill="none">
        {kind === 'ai_core' ? (
          <>
            <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" stroke={palette.trim} strokeWidth="2.5" fill="rgba(14,35,34,0.75)" />
            <circle cx="32" cy="32" r="11" stroke={palette.visor} strokeWidth="2.5" fill={`${palette.visor}33`} />
            <circle cx="32" cy="32" r="4" fill={palette.visor} />
          </>
        ) : (
          <>
            {/* Armored space-fleet helmet silhouette with glowing tactical visor */}
            <path d="M16 54 C16 42 22 38 32 38 C42 38 48 42 48 54" fill="#1e293b" stroke={palette.trim} strokeWidth="2" />
            <path d="M19 26 C19 14 25 9 32 9 C39 9 45 14 45 26 C45 34 40 39 32 39 C24 39 19 34 19 26 Z" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
            <path d="M22 23 L42 23 L40 29 L24 29 Z" fill={palette.visor} opacity="0.92" />
            <line x1="25" y1="26" x2="39" y2="26" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
          </>
        )}
      </svg>
    </div>
  );
};

export const QuestsView: React.FC = () => {
  const [tab, setTab] = useState<'main' | 'side' | 'completed'>('main');
  const [selectedId, setSelectedId] = useState<string>(MISSIONS[0].id);
  const [lineIndex, setLineIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [showingCompletion, setShowingCompletion] = useState(false);

  const skills = useGameStore((s) => s.skills);
  const stats = useGameStore((s) => s.stats);
  const ship = useGameStore((s) => s.ship);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const claimedMissions = useGameStore((s) => s.claimedMissions);
  const claimMission = useGameStore((s) => s.claimMission);
  const getTotalSkillLevel = useGameStore((s) => s.getTotalSkillLevel);

  const getProgressValue = (m: MissionDef): number => {
    const r = m.requirement;
    if (r.type === 'skill_level' && r.targetId) return skills[r.targetId]?.level ?? 1;
    if (r.type === 'enemy_kills') return stats.totalEnemiesDefeated;
    if (r.type === 'boss_clear') return highestSectorBossCleared;
    if (r.type === 'hull_tier') return ship.hullTier;
    if (r.type === 'module_total') return Object.values(ship.modules).reduce((a, b) => a + b, 0);
    if (r.type === 'total_level') return getTotalSkillLevel();
    return 0;
  };

  const filteredMissions = MISSIONS.filter((m) => {
    const claimed = claimedMissions.includes(m.id);
    if (tab === 'completed') return claimed;
    return m.kind === tab && !claimed;
  });

  const activeMission = MISSIONS.find((m) => m.id === selectedId) ?? filteredMissions[0] ?? MISSIONS[0];
  const isClaimed = claimedMissions.includes(activeMission.id);
  const curVal = getProgressValue(activeMission);
  const reqVal = activeMission.requirement.targetValue;
  const isReady = curVal >= reqVal;

  const lines = showingCompletion || isClaimed ? activeMission.completionDialogue : activeMission.dialogue;
  const currentLine = lines[Math.min(lineIndex, lines.length - 1)] ?? '';

  // Smooth RPG Typewriter Text Reveal
  useEffect(() => {
    if (charIndex >= currentLine.length) return;
    const timer = window.setTimeout(() => {
      setCharIndex((c) => c + 2);
    }, 22);
    return () => window.clearTimeout(timer);
  }, [charIndex, currentLine]);

  const selectMission = (m: MissionDef) => {
    sfxEngine.playClick();
    setSelectedId(m.id);
    setShowingCompletion(false);
    setLineIndex(0);
    setCharIndex(0);
  };

  const handleAdvanceDialogue = () => {
    sfxEngine.playClick();
    if (charIndex < currentLine.length) {
      setCharIndex(currentLine.length);
    } else if (lineIndex < lines.length - 1) {
      setLineIndex((i) => i + 1);
      setCharIndex(0);
    }
  };

  const handleClaim = () => {
    claimMission(activeMission.id);
    setShowingCompletion(true);
    setLineIndex(0);
    setCharIndex(0);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr 390px', gap: 14, height: '100%', padding: 14, overflow: 'hidden' }}>
      {/* COL 1: MAIN QUESTS / SIDE QUESTS / COMPLETED LIST */}
      <div className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
        <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#e5b94c', display: 'flex', alignItems: 'center', gap: 6 }}>
          <ScrollText size={16} /> COMMAND QUEST LOG
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
          {(
            [
              ['main', 'Main'],
              ['side', 'Side'],
              ['completed', 'Done'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                padding: '6px 5px',
                borderRadius: 5,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                background: tab === id ? 'rgba(56,189,248,0.24)' : 'rgba(15,23,42,0.75)',
                border: `1px solid ${tab === id ? '#38bdf8' : 'rgba(148,163,184,0.18)'}`,
                color: tab === id ? '#f8fafc' : '#cbd5e1',
              }}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filteredMissions.length === 0 ? (
            <div style={{ padding: 14, fontSize: 12, color: '#64748b', textAlign: 'center' }}>
              No quests in this category.
            </div>
          ) : (
            filteredMissions.map((m) => {
              const ready = getProgressValue(m) >= m.requirement.targetValue;
              const claimed = claimedMissions.includes(m.id);
              const sel = activeMission.id === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => selectMission(m)}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: sel ? 'rgba(56,189,248,0.18)' : 'rgba(15,23,42,0.7)',
                    border: `1px solid ${sel ? '#38bdf8' : ready && !claimed ? '#2ec486' : 'rgba(148,163,184,0.16)'}`,
                    color: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                    <span style={{ color: m.kind === 'main' ? '#e5b94c' : '#38bdf8', fontWeight: 700, textTransform: 'uppercase' }}>
                      {m.kind === 'main' ? `Main • Act ${m.act}` : `Side Contract`}
                    </span>
                    {claimed ? (
                      <CheckCircle2 size={14} color="#2ec486" />
                    ) : ready ? (
                      <span style={{ color: '#4ade80', fontWeight: 700 }}>READY</span>
                    ) : null}
                  </div>
                  <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, marginTop: 3 }}>{m.title}</div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* COL 2: QUEST DETAILS, OBJECTIVE PROGRESS BAR & REWARDS */}
      <div className="baked-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflowY: 'auto' }}>
        <div>
          <span
            style={{
              display: 'inline-block',
              padding: '2px 8px',
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              background: activeMission.kind === 'main' ? 'rgba(229,185,76,0.18)' : 'rgba(56,189,248,0.18)',
              color: activeMission.kind === 'main' ? '#e5b94c' : '#38bdf8',
              marginBottom: 6,
            }}
          >
            {activeMission.kind === 'main' ? `Main Story Campaign • Act ${activeMission.act}` : 'Side Engineering Commission'}
          </span>
          <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: '#f8fafc', marginBottom: 8 }}>
            {activeMission.title}
          </div>
          <p className="text-justified" style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, margin: '0 0 16px' }}>
            {activeMission.synopsis}
          </p>

          <div style={{ padding: 12, borderRadius: 8, background: 'rgba(2,6,23,0.6)', border: '1px solid rgba(148,163,184,0.16)', marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>OBJECTIVE TRACKER</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', marginBottom: 8 }}>
              {activeMission.requirement.label}
            </div>
            <BakedProgressBar
              progress={Math.min(1, curVal / Math.max(1, reqVal))}
              isCompletePulse={isReady}
              color={isReady ? '#2ec486' : '#38bdf8'}
              label={`${Math.min(curVal, reqVal).toLocaleString()} / ${reqVal.toLocaleString()}`}
              height={22}
            />
          </div>

          <div style={{ padding: 12, borderRadius: 8, background: 'rgba(229,185,76,0.08)', border: '1px solid rgba(229,185,76,0.28)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#e5b94c', marginBottom: 6 }}>COMPLETION REWARDS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
              <span style={{ padding: '4px 10px', borderRadius: 5, background: 'rgba(2,6,23,0.7)', color: '#e5b94c', fontWeight: 700 }}>
                +{activeMission.rewardCredits.toLocaleString()} Credits
              </span>
              {activeMission.rewardItems?.map((r) => (
                <span key={r.itemId} style={{ padding: '4px 10px', borderRadius: 5, background: 'rgba(2,6,23,0.7)', color: ITEMS[r.itemId]?.color ?? '#f8fafc', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <ItemBakedIcon itemId={r.itemId} size={18} />
                  +{r.qty} {ITEMS[r.itemId]?.name ?? r.itemId}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          {isClaimed ? (
            <div style={{ textAlign: 'center', color: '#4ade80', fontWeight: 700, fontSize: 13, padding: 10 }}>
              ✓ Quest Completed &amp; Rewards Transferred to Cargo Hold
            </div>
          ) : (
            <button
              className="baked-btn baked-btn-gold"
              style={{ width: '100%' }}
              disabled={!isReady}
              onClick={handleClaim}
            >
              {isReady ? 'Complete Quest & Claim Rewards' : 'Objective In Progress...'}
            </button>
          )}
        </div>
      </div>

      {/* COL 3: RPG-STYLE COMMS DIALOGUE BOX WITH TYPEWRITER REVEAL */}
      <div className="baked-panel-gold" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Radio size={14} /> ENCRYPTED BRIDGE COMMS
            </span>
            <span style={{ fontSize: 10, color: '#94a3b8' }}>
              Line {Math.min(lineIndex + 1, lines.length)} / {lines.length}
            </span>
          </div>

          {/* Officer Portrait + Nameplate */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 8, background: 'rgba(2,6,23,0.68)', border: '1px solid rgba(148,163,184,0.18)', marginBottom: 12 }}>
            <OfficerPortrait kind={activeMission.portraitKind} />
            <div>
              <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
                {activeMission.speaker}
              </div>
              <div style={{ fontSize: 10, color: '#e5b94c', letterSpacing: '0.08em', fontWeight: 700 }}>
                {activeMission.speakerRank}
              </div>
            </div>
          </div>

          {/* Typewriter Dialogue Box */}
          <div
            onClick={handleAdvanceDialogue}
            style={{
              minHeight: 165,
              padding: 14,
              borderRadius: 8,
              background: 'rgba(5, 9, 18, 0.84)',
              border: '1px solid rgba(56, 189, 248, 0.28)',
              cursor: 'pointer',
              fontSize: 13.5,
              lineHeight: 1.65,
              color: '#e2e8f0',
            }}
            className="text-justified"
          >
            “{currentLine.slice(0, charIndex)}”
            {charIndex < currentLine.length && (
              <span style={{ display: 'inline-block', width: 7, height: 14, background: '#38bdf8', marginLeft: 3, verticalAlign: 'middle' }} />
            )}
          </div>
        </div>

        {/* RPG Dialogue Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 8 }}>
          <button
            className="baked-btn baked-btn-primary"
            style={{ flex: 1 }}
            onClick={handleAdvanceDialogue}
          >
            {charIndex < currentLine.length ? (
              <>
                <FastForward size={13} /> Reveal Text
              </>
            ) : lineIndex < lines.length - 1 ? (
              <>
                Next Transmission <ChevronRight size={14} />
              </>
            ) : (
              'End of Briefing'
            )}
          </button>
          <button
            onClick={() => {
              setLineIndex(lines.length - 1);
              setCharIndex(lines[lines.length - 1].length);
            }}
            style={{
              padding: '8px 12px',
              borderRadius: 6,
              background: 'rgba(15,23,42,0.8)',
              border: '1px solid rgba(148,163,184,0.22)',
              color: '#94a3b8',
              fontSize: 11,
              cursor: 'pointer',
            }}
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
};
