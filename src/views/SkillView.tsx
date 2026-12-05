import React, { useMemo, useState } from 'react';
import { Play, Square, Compass, Zap, Sparkles, Hammer, Lock } from 'lucide-react';
import { useGameStore, XP_TABLE, MAX_SKILL_LEVEL } from '../store/useGameStore';
import { ITEMS, SKILL_MAP } from '../data/skills';
import { SKILL_TO_DEPARTMENT_MAP } from '../data/departments';
import {
  DISCIPLINE_SIGNATURE_MAP,
  getSynergiesForSkill,
} from '../data/disciplineEffects';
import { ESCORT_DRONE_BLUEPRINTS } from '../data/phase4Systems';
import { getActionModifiers } from '../store/sim/modifiers';
import { ActionCard } from '../components/skill/ActionCard';
import { MasteryPoolBar, RecipeToggle, ResearchPanel, VeinMeter } from '../components/skill/SkillSystemsPanels';
import { BakedProgressBar } from '../components/BakedProgressBar';
import { ItemBakedIcon, SkillIcon } from '../components/SkillIcon';
import { SkillAnimationStage } from '../components/SkillAnimationStage';
import { SkillActionDef, SkillDef } from '../types/game';

/** Isolated 10Hz progress-bar cell so ticking `activeSkillTask.elapsed` NEVER re-renders SkillView or ActionCards! */
const SkillCycleProgressCell: React.FC<{
  skill: SkillDef;
  activeAction: SkillActionDef | null;
  standbyDuration: number;
}> = React.memo(({ skill, activeAction, standbyDuration }) => {
  const activeSkillTask = useGameStore((s) => (s.activeSkillTask?.skillId === skill.id ? s.activeSkillTask : null));
  const activeVein = useGameStore((s) =>
    skill.category === 'extraction' && activeAction ? s.veins[activeAction.id] : undefined
  );
  const isThisSkillActive = Boolean(activeSkillTask);
  const now = Date.now();
  const isPulsing = Boolean(activeSkillTask && activeSkillTask.pulseUntil > now);
  const progress = activeSkillTask ? activeSkillTask.elapsed / Math.max(0.1, activeSkillTask.duration) : 0;
  const veinRescanLeftSec =
    isThisSkillActive && activeVein && activeVein.hp <= 0
      ? Math.max(0, (activeVein.respawnUntil - now) / 1000)
      : 0;
  const isVeinRescanning = isThisSkillActive && Boolean(activeVein && activeVein.hp <= 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: '#d5e2f2', marginBottom: 4 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: isThisSkillActive ? '#6ee7b7' : '#cbd5e1' }}>
          <Zap size={13} color={isThisSkillActive ? '#34d399' : '#64748b'} />
          {isThisSkillActive ? activeAction?.name : `${activeAction?.name ?? skill.name} (Standby)`}
        </span>
        <span style={{ color: '#f0be4a' }}>
          {isThisSkillActive ? `${activeSkillTask?.duration.toFixed(2)}s` : `${standbyDuration.toFixed(2)}s`}
        </span>
      </div>
      <BakedProgressBar
        progress={isVeinRescanning ? Math.max(0.15, 1 - veinRescanLeftSec / 6) : isThisSkillActive ? progress : 0}
        isCompletePulse={isThisSkillActive && isPulsing}
        color={isVeinRescanning ? '#38bdf8' : skill.accent}
        label={
          isVeinRescanning
            ? `RE-SCANNING DEPOSIT (${veinRescanLeftSec.toFixed(1)}s)...`
            : isThisSkillActive
            ? isPulsing
              ? '100.0% SYNCED!'
              : `${(progress * 100).toFixed(1)}%`
            : 'STANDBY'
        }
        height={24}
      />
    </div>
  );
});

const STAR_CONSTELLATION_NODES = [
  { id: 'orion_yield', name: 'Orion Belt Array', bonus: '+5% Double Resource Output / rank', x: 18, y: 30 },
  { id: 'cygnus_speed', name: 'Cygnus Drift Beacon', bonus: '+4% Global Action Speed / rank', x: 46, y: 18 },
  { id: 'vega_firepower', name: 'Vega Tactical Lens', bonus: '+6% Flagship Attack Power / rank', x: 78, y: 28 },
  { id: 'polaris_shield', name: 'Polaris Aegis Node', bonus: '+6% Max Deflector Shield / rank', x: 26, y: 68 },
  { id: 'kepler_xp', name: 'Kepler Research Array', bonus: '+6% Global Skill XP / rank', x: 56, y: 64 },
  { id: 'horizon_loot', name: 'Horizon Deep Relay', bonus: '+8% Loot & Credit Yield / rank', x: 82, y: 72 },
];

/**
 * ORIGINAL STARFORGE "CINEMATIC COMMAND DECK" LAYOUT (100% Distinct from Melvor 2!):
 * - TOP PANORAMIC HERO VIEWPORT (~42% height, FULL WIDTH): Widescreen space window showcasing
 *   your evolving 3D Flagship & 14-Mode Contextual Operation Animation directly over the nebula,
 *   paired with a sleek bottom-docked Bridge Telemetry Bar (100% Sync Cycle, Rank XP, Yields, Engage/Abort).
 * - BOTTOM TACTICAL OPERATIONS DECK (~58% height, FULL WIDTH): Clean 2-column horizontal
 *   Aerospace Flight-Deck Contract Strips with recessed 3D icon pedestals and quick Engage triggers!
 */
export const SkillView: React.FC = () => {
  const [filter, setFilter] = useState<'available' | 'all' | 'locked'>('available');
  const [droneTargetBySkill, setDroneTargetBySkill] = useState<Record<string, string>>({});
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const allSkills = useGameStore((s) => s.skills);
  const sp = allSkills[selectedSkillId];
  const inventory = useGameStore((s) => s.inventory);
  const activeTaskSkillId = useGameStore((s) => s.activeSkillTask?.skillId ?? null);
  const activeTaskActionId = useGameStore((s) => s.activeSkillTask?.actionId ?? null);
  const activeReconStage = useGameStore((s) => s.activeSkillTask?.reconStage ?? 0);
  const starNodes = useGameStore((s) => s.starNodes);
  const researchNodes = useGameStore((s) => s.researchNodes);
  const isSkillUnlocked = useGameStore((s) => s.isSkillUnlocked);
  const startSkillAction = useGameStore((s) => s.startSkillAction);
  const stopSkillAction = useGameStore((s) => s.stopSkillAction);
  const upgradeStarNode = useGameStore((s) => s.upgradeStarNode);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const setView = useGameStore((s) => s.setView);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const resonanceCharge = useGameStore((s) => s.resonanceCharge);
  const triggerSkillResonance = useGameStore((s) => s.triggerSkillResonance);
  const credits = useGameStore((s) => s.credits);
  const ownedDroneCount = useGameStore((s) => s.ownedDroneCount);
  // Primitive drone signature ignoring 10Hz `elapsed` so SkillView NEVER re-renders 10×/sec!
  const droneSig = useGameStore((s) =>
    s.escortDrones
      .map((d) => `${d.slotIndex}:${d.skillId}:${d.actionId}:${d.sessionCycles}:${d.lastDrop?.itemId ?? ''}:${d.lastDrop?.qty ?? 0}`)
      .join('|')
  );
  const escortDrones = useMemo(() => useGameStore.getState().escortDrones, [droneSig]);
  const getMaxDroneSlots = useGameStore((s) => s.getMaxDroneSlots);
  const buildEscortDrone = useGameStore((s) => s.buildEscortDrone);
  const assignDroneTask = useGameStore((s) => s.assignDroneTask);
  const stopDroneTask = useGameStore((s) => s.stopDroneTask);
  const maxDroneSlots = getMaxDroneSlots();

  const skill = SKILL_MAP[selectedSkillId];
  if (!skill) return null;

  const unlocked = isSkillUnlocked(skill.id);
  const rank = sp?.level ?? 1;
  const curXp = sp?.xp ?? 0;
  const prevReq = XP_TABLE[rank] ?? 0;
  const nextReq = XP_TABLE[Math.min(MAX_SKILL_LEVEL, rank + 1)] ?? prevReq + 1;
  const xpRatio = rank >= MAX_SKILL_LEVEL ? 1 : Math.max(0, Math.min(1, (curXp - prevReq) / Math.max(1, nextReq - prevReq)));

  const shipStats = getShipComputedStats();
  const isThisSkillActive = activeTaskSkillId === skill.id;
  const activeAction = isThisSkillActive
    ? skill.actions.find((a) => a.id === activeTaskActionId) ?? null
    : skill.actions[0];
  const unlockedSkillActions = skill.actions.filter((a) => rank >= a.levelReq);
  const selectedDroneActionId =
    droneTargetBySkill[skill.id] && unlockedSkillActions.some((a) => a.id === droneTargetBySkill[skill.id])
      ? droneTargetBySkill[skill.id]
      : (activeAction && rank >= activeAction.levelReq ? activeAction.id : unlockedSkillActions[0]?.id ?? skill.actions[0]?.id);

  if (!unlocked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 24 }}>
        <div className="baked-panel" style={{ maxWidth: 520, width: '100%', padding: 28, textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
            <SkillIcon skillId={skill.id} size={72} locked />
          </div>
          <div className="font-display" style={{ fontSize: 25, fontWeight: 800, color: '#ffffff', letterSpacing: '0.04em' }}>
            {skill.name.toUpperCase()} — OFFLINE
          </div>
          <p className="text-justified" style={{ fontSize: 13.5, color: '#c8d6ea', lineHeight: 1.6, margin: '10px 0 18px' }}>
            {skill.description}
          </p>
          <div style={{ padding: '10px 14px', borderRadius: 6, background: 'rgba(190, 24, 54, 0.24)', border: '1px solid rgba(244, 63, 94, 0.55)', color: '#ffd6dc', fontSize: 13.5, fontWeight: 700, marginBottom: 18 }}>
            System Authorization Required: {skill.unlockReq.label}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
            {skill.unlockReq.type === 'skill_level' && skill.unlockReq.skillId && (
              <button className="baked-btn baked-btn-primary" onClick={() => selectSkill(skill.unlockReq.skillId!)}>
                Open {SKILL_MAP[skill.unlockReq.skillId]?.shortName}
              </button>
            )}
            {skill.unlockReq.type === 'sector_boss' && (
              <button className="baked-btn baked-btn-danger" onClick={() => setView('starmap')}>
                Open Star-Map
              </button>
            )}
            {skill.unlockReq.type === 'hull_tier' && (
              <button className="baked-btn baked-btn-gold" onClick={() => setView('shipyard')}>
                Open 3D Hangar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Default view: everything unlocked plus only the NEXT locked operation (less noise)
  const nextLocked = skill.actions.find((a) => rank < a.levelReq);
  const visibleActions = skill.actions.filter((a) => {
    if (filter === 'available') return rank >= a.levelReq || a === nextLocked;
    if (filter === 'locked') return rank < a.levelReq;
    return true;
  });
  const activeMods = activeAction ? getActionModifiers(skill, activeAction, sp, shipStats, researchNodes) : null;
  const signatureDef = DISCIPLINE_SIGNATURE_MAP[skill.id];
  const linkedSynergies = getSynergiesForSkill(skill.id);
  const deptEntry = SKILL_TO_DEPARTMENT_MAP[skill.id];
  const deptSpecs = deptEntry
    ? deptEntry.department.skillIds
        .map((id) => SKILL_MAP[id])
        .filter((sk): sk is NonNullable<typeof sk> => Boolean(sk && isSkillUnlocked(sk.id)))
    : [];

  return (
    <div className="command-deck-layout">
      {/* ==================== TOP PANORAMIC HERO VIEWPORT (WIDESCREEN SPACE BRIDGE!) ==================== */}
      <section className="command-viewport-section">
        {/* Live Unboxed Widescreen Space Canvas */}
        <div data-tour="skill-stage" data-loot-source="skill-stage" style={{ position: 'relative', flex: 1, minHeight: 165, width: '100%' }}>
          <SkillAnimationStage skillId={skill.id} />

          {/* Top-Left Subtle System Mission Briefing Badge + Department Context */}
          <div
            style={{
              position: 'absolute',
              left: 12,
              top: 8,
              maxWidth: 'calc(100% - 185px)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 11px',
              background: 'rgba(6, 12, 24, 0.72)',
              backdropFilter: 'blur(10px)',
              border: `1px solid ${skill.accent}55`,
              clipPath: 'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)',
              pointerEvents: 'none',
            }}
          >
            <SkillIcon skillId={skill.id} size={24} />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                <span className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#ffffff', letterSpacing: '0.05em' }}>
                  {skill.name.toUpperCase()}
                </span>
                {deptEntry && (
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      color: deptEntry.department.accent,
                      background: `${deptEntry.department.accent}22`,
                      border: `1px solid ${deptEntry.department.accent}55`,
                      padding: '1px 6px',
                      borderRadius: 4,
                      letterSpacing: '0.05em',
                    }}
                  >
                    {deptEntry.department.name.toUpperCase()}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12, color: '#cbd9ec', lineHeight: 1.32, whiteSpace: 'normal' }}>
                {skill.description}
              </div>
            </div>
          </div>

          {/* Bottom-Left Quick Specialization Switcher (only shows unlocked specializations in this Department) */}
          {deptSpecs.length > 1 && (
            <div
              style={{
                position: 'absolute',
                left: 12,
                bottom: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                flexWrap: 'wrap',
              }}
            >
              {deptSpecs.map((spec) => {
                const isCur = spec.id === skill.id;
                const isSpecRunning = activeTaskSkillId === spec.id;
                return (
                  <button
                    key={spec.id}
                    onClick={() => selectSkill(spec.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 9px',
                      borderRadius: 4,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: isCur ? `${spec.accent}36` : 'rgba(6, 12, 24, 0.78)',
                      border: `1px solid ${isCur ? spec.accent : isSpecRunning ? '#34d399' : 'rgba(148, 178, 214, 0.28)'}`,
                      color: isCur ? '#ffffff' : '#cbd5e1',
                      backdropFilter: 'blur(8px)',
                    }}
                  >
                    {isSpecRunning && <span className="live-skill-dot" style={{ width: 6, height: 6 }} />}
                    {spec.shortName}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sleek Bottom-Docked Bridge Telemetry Strip (100% Sync Cycle + Rank XP + Live Yields + Trigger) */}
        <div
          data-tour="skill-telemetry"
          className="baked-panel"
          style={{
            padding: '8px 11px',
            display: 'grid',
            gridTemplateColumns: 'minmax(125px, 1.1fr) minmax(125px, 1fr) auto auto',
            alignItems: 'center',
            gap: 10,
            flexShrink: 0,
          }}
        >
          {/* Operation Cycle 100% Sync Bar (isolated 10Hz subcomponent) */}
          <SkillCycleProgressCell
            skill={skill}
            activeAction={activeAction}
            standbyDuration={activeMods?.duration ?? activeAction?.baseTime ?? 0}
          />

          {/* System Rank XP Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: '#d5e2f2', marginBottom: 4 }}>
              <span>Rank {rank}/{MAX_SKILL_LEVEL}</span>
              <span style={{ color: '#38bdf8' }}>{(xpRatio * 100).toFixed(1)}%</span>
            </div>
            <BakedProgressBar
              progress={xpRatio}
              color="#22b8cf"
              label={`${curXp.toLocaleString()} / ${nextReq.toLocaleString()} XP`}
              height={24}
            />
          </div>

          {/* Compact Telemetry Metrics + Output Preview */}
          <div className="command-telemetry-metrics" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {skill.category === 'extraction' && activeAction && <VeinMeter action={activeAction} />}
            {isThisSkillActive && activeAction && <RecipeToggle action={activeAction} />}
            <div className="melvor-well" style={{ padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
              {activeAction?.outputItemId && <ItemBakedIcon itemId={activeAction.outputItemId} size={22} />}
              <span style={{ color: '#ffffff' }}>+{activeAction?.outputQty ?? 1}</span>
              <span style={{ color: '#64748b' }}>|</span>
              <Sparkles size={13} color="#f0be4a" />
              <span style={{ color: '#f0be4a' }}>{Math.round((activeAction?.bonusDropChance ?? 0.1) * 100)}%</span>
            </div>
            <div className="melvor-well" style={{ padding: '5px 10px', fontSize: 12.5, color: '#cbd5e1', display: 'flex', gap: 9 }}>
              <span>SPD <strong style={{ color: '#6ee7b7' }}>{(shipStats.actionSpeedMult * 100).toFixed(0)}%</strong></span>
              <span>2× <strong style={{ color: '#f0be4a' }}>{((activeMods?.doubleChance ?? shipStats.doubleOutputChance) * 100).toFixed(0)}%</strong></span>
            </div>
          </div>

          {/* Quick Engage / Abort + 5× Hyper-Resonance Active Burst Trigger */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {isThisSkillActive && (
              <button
                className="baked-btn baked-btn-gold"
                disabled={resonanceCharge < 100}
                onClick={triggerSkillResonance}
                title="Active Play Burst: Instantly harvest 5× cycles & bonus crystals when charged to 100%!"
                style={{
                  padding: '5px 9px',
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                  boxShadow: resonanceCharge >= 100 ? '0 0 16px rgba(246,196,69,0.58)' : undefined,
                }}
              >
                <Sparkles size={12} /> {resonanceCharge >= 100 ? '5× PULSE!' : `${Math.floor(resonanceCharge)}%`}
              </button>
            )}
            {isThisSkillActive ? (
              <button className="baked-btn baked-btn-danger" style={{ padding: '5px 10px', fontSize: 12, whiteSpace: 'nowrap' }} onClick={stopSkillAction}>
                <Square size={11} /> Abort
              </button>
            ) : (
              <button
                data-guide="skill-engage"
                className="baked-btn baked-btn-primary"
                style={{ padding: '5px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                onClick={() => activeAction && startSkillAction(skill.id, activeAction.id)}
              >
                <Play size={11} /> Engage
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ==================== BOTTOM TACTICAL OPERATIONS DECK (HORIZONTAL FLIGHT-DECK CONTRACTS!) ==================== */}
      <section data-tour="skill-operations" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', paddingRight: 4 }}>
        {/* Filter & Mastery Header Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span className="font-display" style={{ fontSize: 13.5, color: '#7dd3fc', fontWeight: 800, letterSpacing: '0.07em' }}>
              OPERATIONS DECK:
            </span>
            {(['available', 'all', 'locked'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: '4px 12px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  cursor: 'pointer',
                  clipPath: 'polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)',
                  background: filter === f ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.42), rgba(14, 116, 144, 0.52))' : 'rgba(10, 18, 34, 0.82)',
                  border: `1px solid ${filter === f ? '#34d399' : 'rgba(56, 189, 248, 0.24)'}`,
                  color: '#ffffff',
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Unique Discipline Signature Effect + Cross-Discipline Synergies */}
        {signatureDef && (
          <div
            className="baked-panel"
            style={{
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              borderColor: `${skill.accent}55`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: `${skill.accent}28`,
                    border: `1px solid ${skill.accent}66`,
                    color: skill.accent,
                    letterSpacing: '0.07em',
                  }}
                >
                  {signatureDef.systemTag} SPECIALTY
                </span>
                <span className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#ffffff' }}>
                  {signatureDef.title}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#6ee7b7',
                    background: 'rgba(16, 185, 129, 0.14)',
                    border: '1px solid rgba(52, 211, 153, 0.35)',
                    padding: '1px 7px',
                    borderRadius: 4,
                  }}
                >
                  {signatureDef.formatLiveBonus(rank)}
                </span>
              </div>

              {skill.category === 'combat' && (
                <button
                  className="baked-btn baked-btn-danger"
                  style={{ padding: '4px 10px', fontSize: 11.5 }}
                  onClick={() => setView('combat')}
                >
                  Train in Live Combat →
                </button>
              )}
            </div>

            <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.45 }}>
              {signatureDef.summary}{' '}
              <span style={{ color: rank >= 50 ? '#fde047' : '#94a3b8', fontWeight: 700 }}>
                ({rank >= 50 ? '✓ ACTIVE — ' : ''}{signatureDef.keystoneLv50})
              </span>
            </div>

            {linkedSynergies.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 1 }}>
                {linkedSynergies.map((syn) => {
                  const partnerId = syn.skillA === skill.id ? syn.skillB : syn.skillA;
                  const partnerSkill = SKILL_MAP[partnerId];
                  const partnerLv = allSkills[partnerId]?.level ?? 1;
                  const active = rank >= syn.reqLevel && partnerLv >= syn.reqLevel;
                  return (
                    <button
                      key={syn.id}
                      onClick={() => partnerSkill && selectSkill(partnerSkill.id)}
                      title={`Cross-Discipline Synergy with ${partnerSkill?.name ?? partnerId} (click to open)`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '3px 8px',
                        borderRadius: 5,
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: active ? `${syn.accent}24` : 'rgba(10, 18, 34, 0.78)',
                        border: `1px solid ${active ? syn.accent : 'rgba(148, 163, 184, 0.25)'}`,
                        color: active ? '#ffffff' : '#94a3b8',
                      }}
                    >
                      <span style={{ color: syn.accent }}>{active ? '★' : '◇'} {syn.name}</span>
                      <span>
                        ({partnerSkill?.shortName ?? partnerId} R{partnerLv}/{syn.reqLevel}) → {syn.bonusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <MasteryPoolBar skill={skill} />
        {skill.category === 'science' && <ResearchPanel />}

        {/* Special Interactive Star Cartography Constellation Grid */}
        {skill.id === 'star_cartography' && (
          <div className="baked-panel" style={{ padding: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: '#a5b4fc', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Compass size={15} /> STELLAR CONSTELLATION TELEMETRY
              </span>
              <span style={{ fontSize: 11.5, color: '#38bdf8', fontWeight: 700 }}>
                Nav-Data Cores: {(inventory.nav_data_core ?? 0).toLocaleString()}
              </span>
            </div>
            <div style={{ position: 'relative', height: 138, borderRadius: 6, background: 'rgba(6, 11, 24, 0.84)', border: '1px solid rgba(56, 189, 248, 0.22)' }}>
              <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                <line x1="18%" y1="30%" x2="46%" y2="18%" stroke="rgba(165,180,252,0.45)" strokeWidth="2" />
                <line x1="46%" y1="18%" x2="78%" y2="28%" stroke="rgba(165,180,252,0.45)" strokeWidth="2" />
                <line x1="18%" y1="30%" x2="26%" y2="68%" stroke="rgba(165,180,252,0.45)" strokeWidth="2" />
                <line x1="26%" y1="68%" x2="56%" y2="64%" stroke="rgba(165,180,252,0.45)" strokeWidth="2" />
                <line x1="56%" y1="64%" x2="82%" y2="72%" stroke="rgba(165,180,252,0.45)" strokeWidth="2" />
              </svg>
              {STAR_CONSTELLATION_NODES.map((node) => {
                const nRank = starNodes[node.id] ?? 0;
                const cost = nRank + 1;
                const canAfford = nRank < 5 && (inventory.nav_data_core ?? 0) >= cost;
                return (
                  <button
                    key={node.id}
                    onClick={() => upgradeStarNode(node.id)}
                    title={`${node.name}: ${node.bonus}`}
                    style={{
                      position: 'absolute', left: `${node.x}%`, top: `${node.y}%`, transform: 'translate(-50%, -50%)',
                      padding: '4px 8px', borderRadius: 5, background: nRank > 0 ? 'rgba(20, 82, 102, 0.88)' : 'rgba(10, 17, 32, 0.90)',
                      border: `1.5px solid ${canAfford ? '#f0be4a' : nRank > 0 ? '#38bdf8' : 'rgba(148,163,184,0.3)'}`,
                      color: '#fff', cursor: canAfford ? 'pointer' : 'default', fontSize: 10.5, fontWeight: 700,
                    }}
                  >
                    <div>{node.name}</div>
                    <div style={{ color: '#f0be4a', fontSize: 9.5 }}>Rank {nRank}/5 {nRank < 5 ? `(${cost} Core)` : 'MAX'}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Special 3-Stage Automated Recon Strip */}
        {skill.id === 'deep_recon' && (
          <div className="baked-panel" style={{ padding: '7px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#38bdf8' }}>AUTOMATED RECON STAGES</span>
            <div style={{ display: 'flex', gap: 6, fontSize: 11.5, fontWeight: 700 }}>
              {['1. Scan', '2. Track', '3. Intercept'].map((stLabel, idx) => {
                const curStage = isThisSkillActive ? activeReconStage : -1;
                const active = curStage === idx;
                return (
                  <span key={stLabel} style={{ padding: '3px 9px', borderRadius: 4, background: active ? 'rgba(16, 185, 129, 0.45)' : 'rgba(8, 14, 28, 0.85)', border: `1px solid ${active ? '#34d399' : 'rgba(56,189,248,0.22)'}`, color: '#fff' }}>
                    {stLabel}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Parallel Automated Escort Drone Hangar & Fabrication Strip */}
        <div data-tour="skill-drones" className="baked-panel" style={{ padding: '7px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#34d399', letterSpacing: '0.06em' }}>
              ESCORT DRONES ({escortDrones.length}/{ownedDroneCount} ACTIVE • {maxDroneSlots}/3 BAYS):
            </span>
            {maxDroneSlots > 0 && ownedDroneCount > 0 && unlockedSkillActions.length > 0 && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#cbd5e1', fontWeight: 700 }}>
                <span>Target:</span>
                <select
                  value={selectedDroneActionId}
                  onChange={(e) => setDroneTargetBySkill((prev) => ({ ...prev, [skill.id]: e.target.value }))}
                  style={{
                    padding: '3px 7px',
                    borderRadius: 5,
                    background: 'rgba(8, 15, 29, 0.92)',
                    border: '1px solid rgba(52, 211, 153, 0.45)',
                    color: '#ffffff',
                    fontSize: 11.5,
                    fontWeight: 700,
                    maxWidth: 210,
                  }}
                >
                  {unlockedSkillActions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} (R{a.levelReq})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {maxDroneSlots === 0 ? (
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>
                Reach Asteroid Mining Rank 5 (or Clear S01 Boss) to unlock Drone Bay #1 for fabrication!
              </span>
            ) : (
              Array.from({ length: maxDroneSlots }, (_, idx) => {
                const bp = ESCORT_DRONE_BLUEPRINTS[idx];
                const isBuilt = idx < ownedDroneCount;
                const dr = escortDrones.find((d) => d.slotIndex === idx);
                const dSk = dr ? SKILL_MAP[dr.skillId] : null;
                const dAct = dSk?.actions.find((a) => a.id === dr?.actionId);

                if (!isBuilt && bp) {
                  const isNextToBuild = idx === ownedDroneCount;
                  const canAfford =
                    isNextToBuild &&
                    credits >= bp.creditsCost &&
                    bp.materials.every((m) => (inventory[m.itemId] ?? 0) >= m.qty);
                  const costLabel = `${bp.creditsCost.toLocaleString()} CR + ${bp.materials
                    .map((m) => `${m.qty}× ${ITEMS[m.itemId]?.name ?? m.itemId}`)
                    .join(', ')}`;
                  return (
                    <button
                      key={idx}
                      disabled={!canAfford}
                      onClick={() => buildEscortDrone(idx)}
                      title={`Fabricate ${bp.name} — Cost: ${costLabel}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px',
                        borderRadius: 5,
                        cursor: canAfford ? 'pointer' : 'not-allowed',
                        opacity: canAfford ? 1 : 0.68,
                        background: canAfford ? 'rgba(246, 196, 69, 0.22)' : 'rgba(10, 18, 34, 0.82)',
                        border: `1.5px solid ${canAfford ? '#f6c445' : 'rgba(148,163,184,0.3)'}`,
                        color: canAfford ? '#fde68a' : '#cbd5e1',
                        fontSize: 11.5,
                        fontWeight: 800,
                      }}
                    >
                      <Hammer size={12} color={canAfford ? '#f6c445' : '#94a3b8'} />
                      <span>
                        Build Drone #{idx + 1} ({bp.creditsCost.toLocaleString()} CR
                        {bp.materials.map((m) => ` • ${inventory[m.itemId] ?? 0}/${m.qty} ${ITEMS[m.itemId]?.name?.split(' ')[0] ?? m.itemId}`).join('')})
                      </span>
                    </button>
                  );
                }

                return (
                  <div
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '3px 9px',
                      borderRadius: 5,
                      background: dr ? 'rgba(16,185,129,0.20)' : 'rgba(10,18,34,0.82)',
                      border: `1px solid ${dr ? '#34d399' : 'rgba(56,189,248,0.28)'}`,
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#ffffff',
                    }}
                  >
                    {dr && dSk ? (
                      <>
                        <span className="live-skill-dot" />
                        <span>D{idx + 1}: {dSk.shortName} · {dAct?.name} ({dr.sessionCycles})</span>
                        {dr.lastDrop && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, color: '#6ee7b7', background: 'rgba(6, 12, 24, 0.72)', padding: '1px 5px', borderRadius: 4 }}>
                            {dr.lastDrop.itemId && <ItemBakedIcon itemId={dr.lastDrop.itemId} size={13} />}
                            +{dr.lastDrop.qty}
                          </span>
                        )}
                        {(dr.skillId !== skill.id || dr.actionId !== selectedDroneActionId) && selectedDroneActionId && (
                          <button
                            onClick={() => assignDroneTask(idx, skill.id, selectedDroneActionId)}
                            style={{ background: 'rgba(56,189,248,0.18)', border: '1px solid rgba(56,189,248,0.45)', borderRadius: 4, color: '#7dd3fc', cursor: 'pointer', fontWeight: 800, padding: '1px 5px', fontSize: 10.5 }}
                            title="Reassign this drone to the selected Target operation above"
                          >
                            Move Here
                          </button>
                        )}
                        <button
                          onClick={() => stopDroneTask(idx)}
                          style={{ background: 'none', border: 'none', color: '#fda4af', cursor: 'pointer', fontWeight: 800, padding: '0 2px', fontSize: 12 }}
                          title="Recall Drone"
                        >
                          ✕
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => selectedDroneActionId && assignDroneTask(idx, skill.id, selectedDroneActionId)}
                        disabled={!selectedDroneActionId}
                        style={{ background: 'none', border: 'none', color: '#7dd3fc', cursor: 'pointer', fontWeight: 800, padding: 0, fontSize: 12 }}
                        title="Deploy fabricated Escort Drone to the selected Target operation above!"
                      >
                        + Deploy Drone #{idx + 1} Here
                      </button>
                    )}
                  </div>
                );
              })
            )}
            {maxDroneSlots < 3 && (
              <span style={{ fontSize: 11, color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Lock size={11} /> Next Bay: {ESCORT_DRONE_BLUEPRINTS[maxDroneSlots]?.unlockHint}
              </span>
            )}
          </div>
          <span style={{ fontSize: 11.5, color: '#9fb4d1' }}>
            Fabricated drones fly live on the Skill Stage &amp; farm even during Combat!
          </span>
        </div>

        {/* 2-Column Horizontal Aerospace Flight-Deck Contract Cards */}
        <div className="command-contract-grid" style={{ paddingBottom: 8 }}>
          {visibleActions.map((act, idx) => (
            <div
              key={act.id}
              data-onboard={
                idx === 0
                  ? skill.id === 'asteroid_mining'
                    ? 'mining-first-action'
                    : 'skill-first-action'
                  : undefined
              }
            >
              <ActionCard skill={skill} action={act} rank={rank} shipStats={shipStats} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
