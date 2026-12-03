import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Disc,
  FastForward,
  Flag,
  Lock,
  Radio,
  ScrollText,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { MISSIONS } from '../data/questsAndAchievements';
import { ITEMS } from '../data/skills';
import { PART_BLUEPRINT_MAP } from '../data/shipParts';
import {
  ACE_RIVAL_COMMANDERS,
  BLACK_BOX_INVESTIGATIONS,
  ENGINEER_BUILD_TRIALS,
  FACTION_STORYLINES,
  getStoryOpsReadyBreakdown,
  getStoryOpStageProgress,
  MULTI_STAGE_STORY_OPS,
  RADIO_CHARACTERS,
  STORY_CHAPTERS,
} from '../data/storyPhase2';
import { BakedProgressBar } from '../components/BakedProgressBar';
import { ItemBakedIcon } from '../components/SkillIcon';
import { RadioCharacterEmblem } from '../components/StoryRadioModal';
import { sfxEngine } from '../audio/sfxEngine';
import { MissionDef } from '../types/game';

type QuestHubMode = 'story' | 'factions' | 'blackbox' | 'rivals' | 'trials' | 'contracts';

export const QuestsView: React.FC = () => {
  const [hubMode, setHubMode] = useState<QuestHubMode>('story');
  const [contractTab, setContractTab] = useState<'main' | 'side' | 'completed'>('main');
  const [selectedMissionId, setSelectedMissionId] = useState<string>(MISSIONS[0].id);
  const [lineIndex, setLineIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [showingCompletion, setShowingCompletion] = useState(false);
  const [rivalDebriefs, setRivalDebriefs] = useState<Record<string, string>>({});
  const [opDebriefs, setOpDebriefs] = useState<Record<string, string>>({});

  const skills = useGameStore((s) => s.skills);
  const stats = useGameStore((s) => s.stats);
  const ship = useGameStore((s) => s.ship);
  const inventory = useGameStore((s) => s.inventory);
  const equippedParts = useGameStore((s) => s.equippedParts);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const claimedMissions = useGameStore((s) => s.claimedMissions);
  const claimMission = useGameStore((s) => s.claimMission);
  const getTotalSkillLevel = useGameStore((s) => s.getTotalSkillLevel);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const getActiveSynergies = useGameStore((s) => s.getActiveSynergies);

  const story = useGameStore((s) => s.story);
  const openStoryChapter = useGameStore((s) => s.openStoryChapter);
  const claimFactionStep = useGameStore((s) => s.claimFactionStep);
  const decodeBlackBox = useGameStore((s) => s.decodeBlackBox);
  const engageAceRival = useGameStore((s) => s.engageAceRival);
  const claimBuildTrial = useGameStore((s) => s.claimBuildTrial);
  const advanceStoryOpStage = useGameStore((s) => s.advanceStoryOpStage);

  const shipStats = getShipComputedStats();
  const activeSynergies = getActiveSynergies();
  const combatPower = Math.round(shipStats.attackPower + shipStats.maxShield * 0.12 + shipStats.maxHp * 0.08);
  const totalSkillLevel = getTotalSkillLevel();

  const getProgressValue = (m: MissionDef): number => {
    const r = m.requirement;
    if (r.type === 'skill_level' && r.targetId) return skills[r.targetId]?.level ?? 1;
    if (r.type === 'enemy_kills') return stats.totalEnemiesDefeated;
    if (r.type === 'boss_clear') return highestSectorBossCleared;
    if (r.type === 'hull_tier') return ship.hullTier;
    if (r.type === 'module_total') return Object.values(ship.modules).reduce((a, b) => a + b, 0);
    if (r.type === 'total_level') return totalSkillLevel;
    return 0;
  };

  const filteredMissions = MISSIONS.filter((m) => {
    const claimed = claimedMissions.includes(m.id);
    if (contractTab === 'completed') return claimed;
    return m.kind === contractTab && !claimed;
  });

  const activeMission = MISSIONS.find((m) => m.id === selectedMissionId) ?? filteredMissions[0] ?? MISSIONS[0];
  const isClaimed = claimedMissions.includes(activeMission.id);
  const curVal = getProgressValue(activeMission);
  const reqVal = activeMission.requirement.targetValue;
  const isReady = curVal >= reqVal;

  const lines = showingCompletion || isClaimed ? activeMission.completionDialogue : activeMission.dialogue;
  const currentLine = lines[Math.min(lineIndex, lines.length - 1)] ?? '';

  useEffect(() => {
    if (hubMode !== 'contracts' || charIndex >= currentLine.length) return;
    const timer = window.setTimeout(() => setCharIndex((c) => c + 2), 20);
    return () => window.clearTimeout(timer);
  }, [hubMode, charIndex, currentLine]);

  const speakerForMission = (kind: MissionDef['portraitKind']) =>
    kind === 'ai_core'
      ? RADIO_CHARACTERS.aria
      : kind === 'engineer'
      ? RADIO_CHARACTERS.chief_engineer
      : kind === 'science'
      ? RADIO_CHARACTERS.zero_one
      : RADIO_CHARACTERS.vex;

  const readyCounts = getStoryOpsReadyBreakdown({
    highestSectorBossCleared,
    totalActions: stats.totalActionsCompleted,
    totalKills: stats.totalEnemiesDefeated,
    hullTier: ship.hullTier,
    totalSkillLevel,
    inventory,
    equippedCount: Object.keys(equippedParts).length,
    activeSynergies: activeSynergies.length,
    attackPower: shipStats.attackPower,
    maxShield: shipStats.maxShield,
    critChance: shipStats.critChance,
    seenStoryIds: story.seenStoryIds,
    claimedFactionSteps: story.claimedFactionSteps,
    decodedBlackBoxes: story.decodedBlackBoxes,
    defeatedRivalTiers: story.defeatedRivalTiers,
    completedTrials: story.completedTrials,
    completedStoryOpStages: story.completedStoryOpStages ?? [],
  });
  const readyContractsCount = MISSIONS.filter(
    (m) => !claimedMissions.includes(m.id) && getProgressValue(m) >= m.requirement.targetValue
  ).length;

  const tabs: Array<{
    id: QuestHubMode;
    label: string;
    badge: string;
    ready: number;
    icon: React.FC<{ size?: number; color?: string }>;
    accent: string;
  }> = [
    {
      id: 'story',
      label: '5-Act Story',
      badge: `${story.seenStoryIds.length}/${STORY_CHAPTERS.length}`,
      ready: readyCounts.story,
      icon: Radio,
      accent: '#38bdf8',
    },
    {
      id: 'factions',
      label: 'Factions',
      badge: `${story.claimedFactionSteps.length}/12`,
      ready: readyCounts.factions,
      icon: Flag,
      accent: '#34d399',
    },
    {
      id: 'blackbox',
      label: 'Black-Boxes',
      badge: `${story.decodedBlackBoxes.length}/${BLACK_BOX_INVESTIGATIONS.length}`,
      ready: readyCounts.blackbox,
      icon: Disc,
      accent: '#c084fc',
    },
    {
      id: 'rivals',
      label: 'Ace Rivals',
      badge: `${Object.values(story.defeatedRivalTiers).reduce((a, b) => a + b, 0)}/7`,
      ready: readyCounts.rivals,
      icon: Crosshair,
      accent: '#fb7185',
    },
    {
      id: 'trials',
      label: 'Build Trials',
      badge: `${story.completedTrials.length}/${ENGINEER_BUILD_TRIALS.length}`,
      ready: readyCounts.trials,
      icon: Wrench,
      accent: '#f6c445',
    },
    {
      id: 'contracts',
      label: 'Command Quests',
      badge: `${claimedMissions.length}/${MISSIONS.length}`,
      ready: readyContractsCount,
      icon: ScrollText,
      accent: '#22d3ee',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', padding: 12, overflow: 'hidden' }}>
      {/* Top 6-Mode Story & Operations Switcher (Responsive Wrap — Never Clips!) */}
      <div data-tour="missions-tabs" data-onboard="quests-hub-tabs" className="baked-panel" style={{ padding: '7px 9px', display: 'flex', flexWrap: 'wrap', gap: 6, flexShrink: 0 }}>
        {tabs.map((t) => {
          const active = hubMode === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => {
                sfxEngine.playClick();
                setHubMode(t.id);
              }}
              style={{
                flex: '1 1 128px',
                minWidth: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 5,
                padding: '6px 8px',
                borderRadius: 6,
                cursor: 'pointer',
                background: active
                  ? `linear-gradient(155deg, ${t.accent}30, rgba(9, 17, 32, 0.94))`
                  : 'rgba(8, 15, 29, 0.82)',
                border: `1.5px solid ${active ? t.accent : t.ready > 0 ? `${t.accent}88` : 'rgba(148, 163, 184, 0.22)'}`,
                color: active ? '#ffffff' : '#cbd5e1',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                <Icon size={14} color={active ? t.accent : '#94a3b8'} /> {t.label}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                {t.ready > 0 && (
                  <span
                    style={{
                      minWidth: 16,
                      height: 16,
                      padding: '0 4px',
                      borderRadius: 99,
                      background: '#e11d48',
                      color: '#ffffff',
                      fontSize: 10,
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {t.ready}
                  </span>
                )}
                <span style={{ fontSize: 11, fontWeight: 800, color: active ? t.accent : '#7b90ae' }}>
                  {t.badge}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: 5-ACT MAIN STORYLINE ==================== */}
      {hubMode === 'story' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 2 }}>
          <div className="baked-panel-gold" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div className="font-display" style={{ fontSize: 19, fontWeight: 800, color: '#f6c445', letterSpacing: '0.06em' }}>
                THE HORIZON PROTOCOL — 5-ACT CAMPAIGN ARCHIVE
              </div>
              <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>
                Break the twenty-five locked Jump-Gates, uncover why the network was sealed, and confront the truth behind A.R.I.A. and Director Vex.
              </div>
            </div>
            {story.stasisChoice && (
              <span
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  background: story.stasisChoice === 'colony_recovery' ? 'rgba(52,211,153,0.18)' : 'rgba(244,91,105,0.18)',
                  border: `1px solid ${story.stasisChoice === 'colony_recovery' ? '#34d399' : '#f45b69'}`,
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                <Sparkles size={12} style={{ marginRight: 5 }} />
                STASIS VAULT: {story.stasisChoice === 'colony_recovery' ? 'COLONY ARKS (+20% XP & LOOT)' : 'ARMADA OVERCLOCK (+20% ATK & SHD)'}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            {STORY_CHAPTERS.map((ch) => {
              const unlocked = highestSectorBossCleared >= ch.triggerSectorCleared;
              const seen = story.seenStoryIds.includes(ch.id);
              const leadSpeaker = RADIO_CHARACTERS[ch.beats[0]?.speaker ?? 'aria'];

              return (
                <div
                  key={ch.id}
                  className="baked-card"
                  style={{
                    padding: '13px 15px',
                    borderColor: unlocked ? `${ch.accent}66` : 'rgba(148,163,184,0.18)',
                    opacity: unlocked ? 1 : 0.58,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="font-display" style={{ fontSize: 11.5, fontWeight: 800, color: ch.accent, letterSpacing: '0.1em' }}>
                      {ch.actLabel}
                    </span>
                    {seen ? (
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <CheckCircle2 size={12} /> RECORDED
                      </span>
                    ) : unlocked ? (
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#f6c445' }}>INCOMING TRANSMISSION</span>
                    ) : (
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Lock size={11} /> Clear Sector {String(ch.triggerSectorCleared).padStart(2, '0')} Boss
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    {unlocked ? (
                      <RadioCharacterEmblem character={leadSpeaker} size={52} />
                    ) : (
                      <div
                        className="melvor-well"
                        style={{ width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                      >
                        <Lock size={20} color="#64748b" />
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: '#ffffff' }}>
                        {unlocked ? ch.title : 'CLASSIFIED TRANSMISSION'}
                      </div>
                      <div style={{ fontSize: 12, color: '#9fb4d1' }}>
                        {unlocked ? ch.subtitle : `Encrypted behind Sector ${String(ch.triggerSectorCleared).padStart(2, '0')} Jump-Gate.`}
                      </div>
                    </div>
                  </div>

                  {unlocked && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 4 }}>
                      <span style={{ fontSize: 11.5, color: '#94a3b8' }}>
                        {ch.beats.length} Radio Logs{ch.choicePrompt ? ' • Branching Choice' : ''}
                      </span>
                      <button
                        className={`baked-btn ${seen ? 'baked-btn-primary' : 'baked-btn-gold'}`}
                        style={{ padding: '5px 12px', fontSize: 12 }}
                        onClick={() => openStoryChapter(ch.id)}
                      >
                        <Radio size={12} /> {seen ? 'Replay Transmission' : 'Open Transmission'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ==================== MULTI-STAGE STORY OPERATIONS (RECON -> LOGISTICS -> ENGAGEMENT -> DEBRIEF) ==================== */}
          <div className="baked-panel" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div className="font-display" style={{ fontSize: 16.5, fontWeight: 800, color: '#38bdf8', letterSpacing: '0.06em' }}>
                  MULTI-STAGE CAMPAIGN OPERATIONS (RECON → LOGISTICS → ENGAGEMENT → DEBRIEF)
                </div>
                <div style={{ fontSize: 12, color: '#9fb4d1' }}>
                  Complete 4-phase linked operations across Acts I–V for high-yield alloy drops, Credits, and Mk-III Epic Blueprints.
                </div>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#f6c445' }}>
                {(story.completedStoryOpStages ?? []).length} / {MULTI_STAGE_STORY_OPS.length * 4} Phases Cleared
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {MULTI_STAGE_STORY_OPS.map((op) => {
                const completedIds = story.completedStoryOpStages ?? [];
                const unlocked = highestSectorBossCleared >= op.unlockSectorCleared;
                const doneCount = op.stages.filter((s) => completedIds.includes(s.id)).length;
                const activeStage = op.stages.find((s) => !completedIds.includes(s.id)) ?? null;
                const prog = activeStage
                  ? getStoryOpStageProgress(activeStage, {
                      totalActions: stats.totalActionsCompleted,
                      totalKills: stats.totalEnemiesDefeated,
                      highestSectorBossCleared,
                      hullTier: ship.hullTier,
                      totalSkillLevel,
                      inventory,
                    })
                  : null;
                const bp = activeStage?.rewardBlueprintId ? PART_BLUEPRINT_MAP[activeStage.rewardBlueprintId] : null;
                const debriefQuote = opDebriefs[op.id] ?? (doneCount === 4 ? op.stages[3].debriefQuote : null);

                return (
                  <div
                    key={op.id}
                    className="melvor-well"
                    style={{
                      padding: '11px 13px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      borderColor: !unlocked
                        ? 'rgba(148,163,184,0.18)'
                        : doneCount === 4
                        ? 'rgba(52, 211, 153, 0.52)'
                        : prog?.ready
                        ? '#f6c445'
                        : `${op.accent}55`,
                      opacity: unlocked ? 1 : 0.56,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="font-display" style={{ fontSize: 11.5, fontWeight: 800, color: op.accent, letterSpacing: '0.09em' }}>
                        {op.code}
                      </span>
                      {!unlocked ? (
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>
                          <Lock size={11} style={{ marginRight: 3 }} /> Clear S{String(op.unlockSectorCleared).padStart(2, '0')} Boss
                        </span>
                      ) : doneCount === 4 ? (
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#34d399' }}>✦ OPERATION COMPLETE</span>
                      ) : (
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#f6c445' }}>PHASE {doneCount + 1}/4</span>
                      )}
                    </div>

                    <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, color: '#ffffff' }}>
                      {op.title}
                    </div>

                    {/* 4-Stage Pipeline Indicator (RECON -> LOGISTICS -> ENGAGEMENT -> DEBRIEF) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                      {op.stages.map((st) => {
                        const isDone = completedIds.includes(st.id);
                        const isCur = activeStage?.id === st.id && unlocked;
                        return (
                          <div
                            key={st.id}
                            style={{
                              padding: '3px 4px',
                              borderRadius: 4,
                              textAlign: 'center',
                              fontSize: 10,
                              fontWeight: 700,
                              letterSpacing: '0.04em',
                              background: isDone
                                ? 'rgba(16, 185, 129, 0.24)'
                                : isCur
                                ? `${op.accent}2c`
                                : 'rgba(15, 23, 42, 0.55)',
                              border: `1px solid ${isDone ? '#34d399' : isCur ? op.accent : 'rgba(148,163,184,0.22)'}`,
                              color: isDone ? '#86efac' : isCur ? '#ffffff' : '#94a3b8',
                            }}
                          >
                            {isDone ? '✓ ' : ''}{st.phaseLabel}
                          </div>
                        );
                      })}
                    </div>

                    {unlocked && activeStage && prog ? (
                      <>
                        <div style={{ fontSize: 12, color: '#dbe7f5', lineHeight: 1.45 }}>
                          <strong style={{ color: op.accent }}>{activeStage.phaseLabel}:</strong> {activeStage.briefing}
                        </div>
                        {activeStage.reqType !== 'claim_debrief' && (
                          <BakedProgressBar
                            progress={Math.min(1, prog.cur / Math.max(1, prog.req))}
                            color={prog.ready ? '#34d399' : op.accent}
                            label={
                              activeStage.reqType === 'deliver_item' && activeStage.deliverItemId
                                ? `${ITEMS[activeStage.deliverItemId]?.name ?? activeStage.deliverItemId}: ${prog.cur.toLocaleString()} / ${prog.req}`
                                : `${Math.min(prog.cur, prog.req).toLocaleString()} / ${prog.req.toLocaleString()}`
                            }
                            height={17}
                          />
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#7dd3fc' }}>
                            <span style={{ color: '#f6c445' }}>+{activeStage.rewardCredits.toLocaleString()} CR</span>
                            {activeStage.rewardItems.map((ri) => (
                              <span key={ri.itemId} style={{ marginLeft: 6 }}>
                                +{ri.qty} {ITEMS[ri.itemId]?.name ?? ri.itemId}
                              </span>
                            ))}
                            {bp && <span style={{ color: '#c084fc', marginLeft: 6 }}>✦ BP: {bp.name}</span>}
                          </div>
                          <button
                            className={`baked-btn ${prog.ready ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                            style={{ padding: '4px 11px', fontSize: 11.5 }}
                            disabled={!prog.ready}
                            onClick={() => {
                              const res = advanceStoryOpStage(op.id);
                              if (res.ok && res.debriefQuote) {
                                setOpDebriefs((prev) => ({ ...prev, [op.id]: res.debriefQuote! }));
                              }
                            }}
                          >
                            {activeStage.reqType === 'deliver_item'
                              ? 'Deliver & Advance'
                              : activeStage.reqType === 'claim_debrief'
                              ? 'Complete Debrief'
                              : 'Advance Phase'}
                          </button>
                        </div>
                      </>
                    ) : debriefQuote ? (
                      <div style={{ fontSize: 12, color: '#86efac', fontStyle: 'italic', lineHeight: 1.45 }}>
                        {debriefQuote}
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>{op.subtitle}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: FOUR FACTION STORYLINES ==================== */}
      {hubMode === 'factions' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, paddingRight: 2 }}>
          {FACTION_STORYLINES.map((fac) => {
            const speaker = RADIO_CHARACTERS[fac.speaker];
            const completedCount = fac.steps.filter((s) => story.claimedFactionSteps.includes(s.id)).length;
            return (
              <div key={fac.id} className="baked-panel" style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 9, borderColor: `${fac.accent}55` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <RadioCharacterEmblem character={speaker} size={50} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="font-display" style={{ fontSize: 17, fontWeight: 800, color: fac.accent }}>
                        {fac.name}
                      </span>
                      <span style={{ fontSize: 11.5, fontWeight: 800, color: '#f6c445' }}>
                        Standing {completedCount}/3
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#9fb4d1' }}>{fac.tagline}</div>
                  </div>
                </div>

                {fac.steps.map((st) => {
                  const done = story.claimedFactionSteps.includes(st.id);
                  const cur =
                    st.reqType === 'actions'
                      ? stats.totalActionsCompleted
                      : st.reqType === 'kills'
                      ? stats.totalEnemiesDefeated
                      : st.reqType === 'boss_clear'
                      ? highestSectorBossCleared
                      : st.reqType === 'hull_tier'
                      ? ship.hullTier
                      : totalSkillLevel;
                  const ready = !done && cur >= st.reqValue;
                  const bp = st.rewardBlueprintId ? PART_BLUEPRINT_MAP[st.rewardBlueprintId] : null;
                  return (
                    <div key={st.id} className="melvor-well" style={{ padding: '9px 11px', display: 'flex', flexDirection: 'column', gap: 5, borderColor: ready ? fac.accent : undefined }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: done ? '#86efac' : '#ffffff' }}>
                          Stage {st.stage}: {st.title}
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 800, color: '#f6c445' }}>+{st.rewardCredits.toLocaleString()} CR</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>{st.briefing}</div>
                      <BakedProgressBar
                        progress={Math.min(1, cur / Math.max(1, st.reqValue))}
                        color={done ? '#34d399' : fac.accent}
                        label={`${st.reqLabel}: ${Math.min(cur, st.reqValue).toLocaleString()} / ${st.reqValue.toLocaleString()}`}
                        height={17}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11, color: '#7dd3fc', fontWeight: 700 }}>
                          {st.rewardItems.map((ri) => (
                            <span key={ri.itemId}>+{ri.qty} {ITEMS[ri.itemId]?.name ?? ri.itemId}</span>
                          ))}
                          {bp && <span style={{ color: '#c084fc' }}>✦ Blueprint: {bp.name}</span>}
                        </div>
                        {done ? (
                          <span style={{ fontSize: 11.5, color: '#34d399', fontWeight: 800 }}>CLAIMED</span>
                        ) : (
                          <button
                            className={`baked-btn ${ready ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                            style={{ padding: '4px 10px', fontSize: 11.5 }}
                            disabled={!ready}
                            onClick={() => claimFactionStep(st.id)}
                          >
                            Claim Contract
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 3: BLACK-BOX WRECKAGE INVESTIGATIONS ==================== */}
      {hubMode === 'blackbox' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, paddingRight: 2 }}>
          {BLACK_BOX_INVESTIGATIONS.map((box) => {
            const unlocked = highestSectorBossCleared >= box.unlockSectorCleared;
            const decoded = story.decodedBlackBoxes.includes(box.id);
            const canAfford =
              unlocked &&
              !decoded &&
              box.decodeCost.every((c) => (inventory[c.itemId] ?? 0) >= c.qty);
            const bp = box.rewardBlueprintId ? PART_BLUEPRINT_MAP[box.rewardBlueprintId] : null;

            return (
              <div
                key={box.id}
                className="baked-panel"
                style={{
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  borderColor: decoded ? '#34d39966' : unlocked ? `${box.accent}66` : 'rgba(148,163,184,0.18)',
                  opacity: unlocked ? 1 : 0.56,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="font-display" style={{ fontSize: 11.5, fontWeight: 800, color: box.accent, letterSpacing: '0.1em' }}>
                    {box.code}
                  </span>
                  {decoded ? (
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#34d399' }}>✦ DECRYPTED</span>
                  ) : unlocked ? (
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#f6c445' }}>SIGNAL RECOVERED</span>
                  ) : (
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>
                      <Lock size={11} style={{ marginRight: 3 }} /> Clear S{String(box.unlockSectorCleared).padStart(2, '0')} Boss
                    </span>
                  )}
                </div>

                <div className="font-display" style={{ fontSize: 17.5, fontWeight: 800, color: '#ffffff' }}>
                  {unlocked ? box.title : 'ENCRYPTED DERELICT SIGNAL'}
                </div>

                <div className="melvor-well" style={{ padding: '10px 12px', minHeight: 82 }}>
                  <p className="text-justified" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: decoded ? '#e6effa' : '#7b90ae' }}>
                    {decoded
                      ? box.transcript
                      : unlocked
                      ? 'Encrypted flight-recorder core recovered. Supply telemetry materials below to decrypt the hidden blackout transcript and claim salvage rewards.'
                      : `Deep-space wreckage signal detected near Sector ${String(box.sectorFound).padStart(2, '0')}.`}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
                  <div style={{ fontSize: 11.5, color: '#f6c445', fontWeight: 700 }}>
                    Reward: +{box.rewardCredits.toLocaleString()} CR
                    {box.rewardItems.map((ri) => ` • +${ri.qty} ${ITEMS[ri.itemId]?.name ?? ri.itemId}`).join('')}
                    {bp ? ` • ✦ ${bp.name}` : ''}
                  </div>
                  {!decoded && unlocked && (
                    <button
                      className={`baked-btn ${canAfford ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                      style={{ padding: '5px 12px', fontSize: 12 }}
                      disabled={!canAfford}
                      onClick={() => decodeBlackBox(box.id)}
                    >
                      Decrypt ({box.decodeCost.map((c) => `${c.qty} ${ITEMS[c.itemId]?.name ?? c.itemId}`).join(', ')})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 4: NAMED ACE RIVAL COMMANDERS ==================== */}
      {hubMode === 'rivals' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, paddingRight: 2 }}>
          {ACE_RIVAL_COMMANDERS.map((rival) => {
            const speaker = RADIO_CHARACTERS[rival.speaker];
            const defeatedTier = story.defeatedRivalTiers[rival.id] ?? 0;
            const nextTier = rival.tiers.find((t) => t.tier === defeatedTier + 1) ?? null;
            const lastDefeated = rival.tiers.find((t) => t.tier === defeatedTier) ?? null;
            const sectorReady = nextTier ? highestSectorBossCleared + 1 >= nextTier.sectorReq : false;
            const powerReady = nextTier ? combatPower >= nextTier.powerReq : false;
            const canEngage = Boolean(nextTier && sectorReady && powerReady);
            const activeDebrief = rivalDebriefs[rival.id] ?? (nextTier ? null : lastDefeated?.defeatDebrief);

            return (
              <div key={rival.id} className="baked-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, borderColor: `${rival.accent}66` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <RadioCharacterEmblem character={speaker} size={58} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: rival.accent }}>
                      {rival.name}
                    </div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', fontWeight: 700 }}>{rival.shipName}</div>
                    <div style={{ fontSize: 11, color: '#f6c445', fontWeight: 800 }}>
                      Encounters Won: {defeatedTier} / {rival.tiers.length}
                    </div>
                  </div>
                </div>

                {nextTier ? (
                  <>
                    <div className="melvor-well" style={{ padding: '8px 10px', fontSize: 11.5 }}>
                      <div style={{ color: '#94a3b8', fontWeight: 700 }}>ADAPTIVE COUNTER-TACTIC (TIER {nextTier.tier}):</div>
                      <div style={{ color: '#ffffff', fontWeight: 800, marginTop: 2 }}>{nextTier.adaptation}</div>
                    </div>

                    <div className="melvor-well" style={{ padding: '10px 12px', flex: 1 }}>
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: rival.accent, marginBottom: 4 }}>
                        {activeDebrief ? 'LAST INTERCEPT DEBRIEF' : 'INTERCEPTED RADIO TAUNT'}
                      </div>
                      <p className="text-justified" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: '#e6effa' }}>
                        &ldquo;{activeDebrief ?? nextTier.taunt}&rdquo;
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5 }}>
                      <div style={{ color: sectorReady ? '#6ee7b7' : '#fda4af', fontWeight: 700 }}>
                        • Sector Clearance: S{String(nextTier.sectorReq).padStart(2, '0')} ({sectorReady ? 'Ready for Live Duel' : `Reach S${String(nextTier.sectorReq).padStart(2, '0')}`})
                      </div>
                      <div style={{ color: powerReady ? '#6ee7b7' : '#f6c445', fontWeight: 700 }}>
                        • Recommended Power: {combatPower.toLocaleString()} / {nextTier.powerReq.toLocaleString()} {powerReady ? '(Advantage)' : '(High Risk — Winnable with Tactics!)'}
                      </div>
                      <div style={{ color: '#f6c445', fontWeight: 700 }}>
                        • Live Duel Bounty: +{nextTier.rewardCredits.toLocaleString()} CR &amp; {nextTier.rewardItems.map((r) => `+${r.qty} ${ITEMS[r.itemId]?.name ?? r.itemId}`).join(', ')}
                      </div>
                    </div>

                    <button
                      className={`baked-btn ${sectorReady ? 'baked-btn-danger' : 'baked-btn-primary'}`}
                      style={{ width: '100%', padding: '8px 12px', fontSize: 12.5 }}
                      disabled={!sectorReady}
                      onClick={() => {
                        const res = engageAceRival(rival.id);
                        if (res.ok && res.debrief) {
                          setRivalDebriefs((prev) => ({ ...prev, [rival.id]: res.debrief! }));
                        }
                      }}
                    >
                      <Crosshair size={13} /> Launch Live Duel vs {rival.name} (Tier {nextTier.tier})
                    </button>
                  </>
                ) : (
                  <div className="melvor-well" style={{ padding: 12, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                    <p className="text-justified" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: '#86efac' }}>
                      &ldquo;{activeDebrief ?? 'All intercept tiers conquered.'}&rdquo;
                    </p>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#34d399', textAlign: 'center' }}>
                      ✦ RIVALRY MASTERED ({rival.tiers.length}/{rival.tiers.length})
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 5: CHIEF ENGINEER BUILD TRIALS ==================== */}
      {hubMode === 'trials' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, paddingRight: 2 }}>
          {ENGINEER_BUILD_TRIALS.map((trial) => {
            const done = story.completedTrials.includes(trial.id);
            const status = trial.check({
              equippedCount: Object.keys(equippedParts).length,
              activeSynergies: activeSynergies.length,
              attackPower: shipStats.attackPower,
              maxShield: shipStats.maxShield,
              critChance: shipStats.critChance,
              hullTier: ship.hullTier,
            });
            const ready = !done && status.done;

            return (
              <div
                key={trial.id}
                className="baked-panel"
                style={{
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  borderColor: done ? '#34d39966' : ready ? '#f6c445' : `${trial.accent}44`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="font-display" style={{ fontSize: 16, fontWeight: 800, color: done ? '#86efac' : trial.accent }}>
                    {trial.title}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#f6c445' }}>
                    +{trial.rewardCredits.toLocaleString()} CR
                  </span>
                </div>

                <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>{trial.challenge}</div>
                <p className="text-justified" style={{ margin: 0, fontSize: 12, color: '#9fb4d1', lineHeight: 1.5 }}>
                  {trial.hint}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: status.done ? '#34d399' : '#7dd3fc' }}>
                    Live Spec: {status.progressText}
                  </span>
                  {done ? (
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#34d399' }}>✦ CERTIFIED</span>
                  ) : (
                    <button
                      className={`baked-btn ${ready ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                      style={{ padding: '5px 12px', fontSize: 12 }}
                      disabled={!ready}
                      onClick={() => claimBuildTrial(trial.id)}
                    >
                      Verify &amp; Claim
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 6: 30 COMMAND QUESTS (CLASSIC CONTRACT LOG) ==================== */}
      {hubMode === 'contracts' && (
        <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '300px 1fr 370px', gap: 12, overflow: 'hidden' }}>
          <div className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
            <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, color: '#e5b94c', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ScrollText size={15} /> COMMAND CONTRACTS
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
              {([['main', 'Main'], ['side', 'Side'], ['completed', 'Done']] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => setContractTab(id)}
                  style={{
                    padding: '6px 5px',
                    borderRadius: 5,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: contractTab === id ? 'rgba(56,189,248,0.24)' : 'rgba(15,23,42,0.75)',
                    border: `1px solid ${contractTab === id ? '#38bdf8' : 'rgba(148,163,184,0.18)'}`,
                    color: contractTab === id ? '#f8fafc' : '#cbd5e1',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredMissions.map((m) => {
                const active = m.id === activeMission.id;
                const done = claimedMissions.includes(m.id);
                const ready = !done && getProgressValue(m) >= m.requirement.targetValue;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      sfxEngine.playClick();
                      setSelectedMissionId(m.id);
                      setShowingCompletion(false);
                      setLineIndex(0);
                      setCharIndex(0);
                    }}
                    className="baked-card"
                    style={{
                      padding: '8px 10px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: active ? '#38bdf8' : ready ? '#e5b94c' : undefined,
                      background: active ? 'rgba(56,189,248,0.16)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: done ? '#4ade80' : '#f8fafc' }}>
                        {m.title}
                      </span>
                      {ready && <span style={{ fontSize: 10.5, fontWeight: 800, color: '#e5b94c' }}>CLAIM!</span>}
                      {done && <CheckCircle2 size={14} color="#2ec486" />}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Act {m.act} • {m.speaker}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="baked-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#38bdf8', letterSpacing: '0.1em' }}>
                ACT {activeMission.act} • {activeMission.kind.toUpperCase()} OPERATION
              </div>
              <div className="font-display" style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', marginTop: 2 }}>
                {activeMission.title}
              </div>
              <p className="text-justified" style={{ fontSize: 13.5, color: '#cbd5e1', lineHeight: 1.6, margin: '8px 0 0' }}>
                {activeMission.synopsis}
              </p>
            </div>

            <div className="melvor-well" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#f6c445' }}>OBJECTIVE PROGRESS</div>
              <BakedProgressBar
                progress={Math.min(1, curVal / Math.max(1, reqVal))}
                color={isReady || isClaimed ? '#34d399' : '#38bdf8'}
                label={`${activeMission.requirement.label}: ${Math.min(curVal, reqVal).toLocaleString()} / ${reqVal.toLocaleString()}`}
                height={20}
              />
            </div>

            <div className="melvor-well" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#34d399' }}>CONTRACT REWARDS</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span className="baked-card" style={{ padding: '5px 10px', fontSize: 12.5, fontWeight: 800, color: '#f6c445' }}>
                  +{activeMission.rewardCredits.toLocaleString()} CR
                </span>
                {(activeMission.rewardItems ?? []).map((ri) => (
                  <span key={ri.itemId} className="baked-card" style={{ padding: '5px 10px', fontSize: 12.5, fontWeight: 700, color: '#e2e8f0', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ItemBakedIcon itemId={ri.itemId} size={18} /> +{ri.qty} {ITEMS[ri.itemId]?.name ?? ri.itemId}
                  </span>
                ))}
              </div>
            </div>

            <button
              className="baked-btn baked-btn-gold"
              style={{ marginTop: 'auto', padding: '10px 14px', fontSize: 13.5 }}
              disabled={!isReady || isClaimed}
              onClick={() => {
                claimMission(activeMission.id);
                setShowingCompletion(true);
                setLineIndex(0);
                setCharIndex(0);
              }}
            >
              {isClaimed ? 'Contract Completed & Claimed' : isReady ? 'Claim Operation Rewards' : 'Complete Objective First'}
            </button>
          </div>

          <div className="baked-panel-gold" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <RadioCharacterEmblem character={speakerForMission(activeMission.portraitKind)} size={66} speaking={charIndex < currentLine.length} />
              <div>
                <div className="font-display" style={{ fontSize: 16.5, fontWeight: 800, color: '#f6c445' }}>
                  {activeMission.speaker}
                </div>
                <div style={{ fontSize: 12, color: '#7dd3fc', fontWeight: 600 }}>{activeMission.speakerRank}</div>
              </div>
            </div>

            <div className="melvor-well" style={{ padding: 12, flex: 1, overflowY: 'auto' }}>
              <p className="text-justified" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: '#eef5ff' }}>
                {currentLine.slice(0, charIndex)}
                {charIndex < currentLine.length && <span style={{ color: '#38bdf8' }}>▌</span>}
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: '#94a3b8' }}>
                Line {lineIndex + 1} / {lines.length}
              </span>
              <button
                className="baked-btn baked-btn-primary"
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={() => {
                  sfxEngine.playClick();
                  if (charIndex < currentLine.length) {
                    setCharIndex(currentLine.length);
                  } else if (lineIndex < lines.length - 1) {
                    setLineIndex((i) => i + 1);
                    setCharIndex(0);
                  }
                }}
              >
                {charIndex < currentLine.length ? (
                  <><FastForward size={12} /> Reveal</>
                ) : lineIndex < lines.length - 1 ? (
                  <>Next <ChevronRight size={12} /></>
                ) : (
                  'End Log'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
