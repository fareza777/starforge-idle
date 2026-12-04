import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Cpu,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  HeartPulse,
  Lock,
  Pickaxe,
  Radar,
  Shield,
  Sparkles,
  Truck,
} from 'lucide-react';
import { SKILLS, SKILL_MAP } from '../data/skills';
import {
  DepartmentId,
  SHIP_DEPARTMENTS,
  SKILL_TO_DEPARTMENT_MAP,
} from '../data/departments';
import { useGameStore } from '../store/useGameStore';
import { SkillIcon } from './SkillIcon';

const DEPT_ICONS: Record<DepartmentId, React.FC<{ size?: number; color?: string }>> = {
  dept_mining: Pickaxe,
  dept_harvest: Sparkles,
  dept_metallurgy: Flame,
  dept_engineering: Cpu,
  dept_lifesupport: HeartPulse,
  dept_gunnery: Crosshair,
  dept_defense: Shield,
  dept_astrogation: Compass,
  dept_recon: Radar,
  dept_commerce: Truck,
};

/**
 * STARWRIGHT 10-DEPARTMENT COMMAND CONSOLE (10 Departments × 5 Specializations = 50 Disciplines):
 * Uses Progressive Unfolding by default: only departments & specializations unlocked by your
 * campaign progress appear on the bridge console, keeping the opening hour clean and rewarding
 * every discovery. Commanders can toggle "Classified" at any time to preview locked disciplines.
 */
export const LeftSkillRail: React.FC = () => {
  const levelUpSkillId = useGameStore((s) => s.levelUpEvent?.skillId);
  const levelUpEventId = useGameStore((s) => s.levelUpEvent?.id);
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const activeView = useGameStore((s) => s.activeView);
  const activeSkillId = useGameStore((s) => s.activeSkillTask?.skillId ?? null);
  const skills = useGameStore((s) => s.skills);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const isSkillUnlocked = useGameStore((s) => s.isSkillUnlocked);

  const initialDeptId = SKILL_TO_DEPARTMENT_MAP[selectedSkillId]?.department.id ?? 'dept_mining';
  const [expandedDeptId, setExpandedDeptId] = useState<DepartmentId>(initialDeptId);
  const [showClassified, setShowClassified] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Sync expanded department automatically when navigating to a skill via quests, Jump-to-Farm, or mini-HUD
  useEffect(() => {
    if (activeView === 'skill') {
      const mapped = SKILL_TO_DEPARTMENT_MAP[selectedSkillId]?.department.id;
      if (mapped && mapped !== expandedDeptId) {
        setExpandedDeptId(mapped);
      }
    }
  }, [selectedSkillId, activeView]);

  const activeRunningDeptId = activeSkillId ? SKILL_TO_DEPARTMENT_MAP[activeSkillId]?.department.id ?? null : null;
  const totalUnlockedCount = SKILLS.filter((sk) => isSkillUnlocked(sk.id)).length;
  const hoveredSkill = hoveredId ? SKILL_MAP[hoveredId] : null;

  const visibleDepartments = SHIP_DEPARTMENTS.filter((dept) => {
    if (showClassified) return true;
    const hasUnlocked = dept.skillIds.some((id) => isSkillUnlocked(id));
    return hasUnlocked || dept.id === expandedDeptId || dept.id === activeRunningDeptId;
  });

  const hiddenDeptCount = SHIP_DEPARTMENTS.length - visibleDepartments.length;

  return (
    <aside
      data-tour="skill-deck-rail"
      className="ship-deck-rail"
      style={{
        width: 244,
        height: '100%',
        background: 'linear-gradient(180deg, rgba(8, 15, 29, 0.92) 0%, rgba(5, 10, 20, 0.96) 100%)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRight: '1px solid rgba(56, 189, 248, 0.24)',
        display: 'flex',
        flexDirection: 'column',
        padding: '9px 8px',
        gap: 7,
        zIndex: 25,
        position: 'relative',
        flexShrink: 0,
      }}
    >
      {/* Top Department Console Header */}
      <div
        style={{
          padding: '8px 9px',
          background: 'rgba(5, 10, 22, 0.80)',
          border: '1px solid rgba(56, 189, 248, 0.22)',
          clipPath: 'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <div>
            <div className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.08em' }}>
              DEPARTMENTS
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700 }}>
              {totalUnlockedCount} / {SKILLS.length} Specializations Online
            </div>
          </div>
          <button
            onClick={() => setShowClassified((v) => !v)}
            title={showClassified ? 'Hide locked departments & specializations' : 'Preview locked departments & unlock requirements'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '3px 7px',
              borderRadius: 4,
              fontSize: 10.5,
              fontWeight: 800,
              cursor: 'pointer',
              background: showClassified ? 'rgba(240, 190, 74, 0.22)' : 'rgba(15, 25, 44, 0.88)',
              border: `1px solid ${showClassified ? '#f0be4a' : 'rgba(148, 178, 214, 0.28)'}`,
              color: showClassified ? '#fde047' : '#cbd5e1',
              flexShrink: 0,
            }}
          >
            {showClassified ? <Eye size={11} /> : <EyeOff size={11} />}
            {showClassified ? 'ALL' : 'AUTO'}
          </button>
        </div>
      </div>

      {/* Scrollable 10-Department Accordion */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          paddingRight: 2,
        }}
      >
        {visibleDepartments.map((dept) => {
          const DeptIcon = DEPT_ICONS[dept.id];
          const deptSkills = dept.skillIds.map((id) => SKILL_MAP[id]).filter(Boolean);
          const unlockedSpecs = deptSkills.filter((sk) => isSkillUnlocked(sk.id));
          const lockedCount = deptSkills.length - unlockedSpecs.length;
          const isExpanded = expandedDeptId === dept.id;
          const hasRunning = activeRunningDeptId === dept.id;
          const hasSelected = activeView === 'skill' && dept.skillIds.includes(selectedSkillId);
          const deptUnlocked = unlockedSpecs.length > 0;
          const shownSpecs = showClassified ? deptSkills : unlockedSpecs;

          const handleDeptClick = () => {
            setExpandedDeptId(dept.id);
            const target = unlockedSpecs[0] ?? deptSkills[0];
            if (target && !dept.skillIds.includes(selectedSkillId)) {
              selectSkill(target.id);
            } else if (target && activeView !== 'skill') {
              selectSkill(target.id);
            }
          };

          return (
            <div
              key={dept.id}
              style={{
                borderRadius: 6,
                background: isExpanded ? 'rgba(10, 19, 36, 0.86)' : 'rgba(8, 15, 29, 0.62)',
                border: hasRunning
                  ? '1px solid rgba(52, 211, 153, 0.65)'
                  : isExpanded || hasSelected
                  ? `1px solid ${dept.accent}88`
                  : '1px solid rgba(56, 189, 248, 0.14)',
                opacity: deptUnlocked ? 1 : 0.62,
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              {/* Department Header Row */}
              <button
                onClick={handleDeptClick}
                title={`${dept.name} — ${dept.tagline}`}
                style={{
                  width: '100%',
                  padding: '7px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  background: isExpanded
                    ? `linear-gradient(90deg, ${dept.accent}24, rgba(10, 18, 34, 0.6))`
                    : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 5,
                    background: `${dept.accent}22`,
                    border: `1px solid ${dept.accent}66`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    flexShrink: 0,
                  }}
                >
                  {deptUnlocked ? (
                    <DeptIcon size={13} color={dept.accent} />
                  ) : (
                    <Lock size={12} color="#94a3b8" />
                  )}
                  {hasRunning && (
                    <span
                      className="live-skill-dot"
                      style={{ position: 'absolute', top: -2, right: -2, width: 7, height: 7 }}
                    />
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    className="font-display"
                    style={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: isExpanded ? '#ffffff' : '#dbe7f8',
                      letterSpacing: '0.02em',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {dept.name}
                  </div>
                </div>

                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    color: deptUnlocked ? dept.accent : '#64748b',
                    padding: '1px 5px',
                    borderRadius: 4,
                    background: 'rgba(5, 10, 22, 0.72)',
                    flexShrink: 0,
                  }}
                >
                  {unlockedSpecs.length}/5
                </span>
                {isExpanded ? (
                  <ChevronDown size={13} color="#94a3b8" />
                ) : (
                  <ChevronRight size={13} color="#64748b" />
                )}
              </button>

              {/* Expanded Department Specializations */}
              {isExpanded && (
                <div
                  style={{
                    padding: '4px 6px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    borderTop: '1px solid rgba(56, 189, 248, 0.12)',
                  }}
                >
                  {shownSpecs.map((sk) => {
                    const unlocked = isSkillUnlocked(sk.id);
                    const sp = skills[sk.id];
                    const isSelected = activeView === 'skill' && selectedSkillId === sk.id;
                    const isRunning = activeSkillId === sk.id;

                    return (
                      <button
                        key={sk.id}
                        onClick={() => selectSkill(sk.id)}
                        onMouseEnter={() => setHoveredId(sk.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        style={{
                          position: 'relative',
                          width: '100%',
                          minHeight: 36,
                          padding: '5px 7px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderRadius: 5,
                          background: isRunning
                            ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.24), rgba(10, 22, 36, 0.90))'
                            : isSelected
                            ? `linear-gradient(90deg, ${sk.accent}32, rgba(12, 22, 42, 0.92))`
                            : unlocked
                            ? 'rgba(13, 23, 42, 0.72)'
                            : 'rgba(6, 11, 22, 0.50)',
                          border: isRunning
                            ? '1px solid #34d399'
                            : isSelected
                            ? `1px solid ${sk.accent}`
                            : '1px solid rgba(56, 189, 248, 0.12)',
                          opacity: unlocked ? 1 : 0.62,
                          transition: 'all 0.12s ease',
                        }}
                      >
                        <div
                          key={levelUpSkillId === sk.id ? levelUpEventId : undefined}
                          className={levelUpSkillId === sk.id ? 'rail-levelup' : undefined}
                          style={{ position: 'relative', flexShrink: 0, borderRadius: 5 }}
                        >
                          <SkillIcon skillId={sk.id} size={23} locked={!unlocked} />
                          {isRunning && (
                            <span
                              className="live-skill-dot"
                              style={{ position: 'absolute', top: -2, right: -2, width: 6, height: 6 }}
                            />
                          )}
                        </div>

                        <div
                          style={{
                            flex: 1,
                            minWidth: 0,
                            fontSize: 12.5,
                            lineHeight: 1.2,
                            fontWeight: isSelected || isRunning ? 700 : 500,
                            color: isRunning ? '#6ee7b7' : isSelected ? '#ffffff' : '#d8e4f5',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {sk.name}
                        </div>

                        {unlocked ? (
                          <span
                            className="font-display"
                            style={{
                              fontSize: 11.5,
                              fontWeight: 800,
                              color: isRunning ? '#6ee7b7' : '#f0be4a',
                              background: 'rgba(5, 10, 22, 0.80)',
                              padding: '1px 5px',
                              borderRadius: 4,
                              border: '1px solid rgba(255,255,255,0.10)',
                              flexShrink: 0,
                            }}
                          >
                            R{sp?.level ?? 1}
                          </span>
                        ) : (
                          <Lock size={11} color="#64748b" />
                        )}
                      </button>
                    );
                  })}

                  {!showClassified && lockedCount > 0 && (
                    <button
                      onClick={() => setShowClassified(true)}
                      style={{
                        width: '100%',
                        padding: '4px 6px',
                        borderRadius: 4,
                        background: 'rgba(15, 23, 42, 0.55)',
                        border: '1px dashed rgba(148, 163, 184, 0.25)',
                        color: '#94a3b8',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      +{lockedCount} Classified Specialization{lockedCount > 1 ? 's' : ''}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {!showClassified && hiddenDeptCount > 0 && (
          <button
            onClick={() => setShowClassified(true)}
            style={{
              width: '100%',
              padding: '7px 8px',
              borderRadius: 6,
              background: 'rgba(8, 15, 29, 0.55)',
              border: '1px dashed rgba(56, 189, 248, 0.24)',
              color: '#94a3b8',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            +{hiddenDeptCount} Classified Department{hiddenDeptCount > 1 ? 's' : ''} · Unlocks via Progress
          </button>
        )}
      </div>

      {/* Crisp Hover Telemetry Tooltip */}
      {hoveredSkill && (
        <div
          className="baked-card"
          style={{
            position: 'fixed',
            left: 254,
            top: 86,
            width: 288,
            padding: '12px 14px',
            zIndex: 60,
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
            <SkillIcon skillId={hoveredSkill.id} size={30} locked={!isSkillUnlocked(hoveredSkill.id)} />
            <div>
              <div className="font-display" style={{ fontWeight: 800, fontSize: 15, color: '#ffffff' }}>
                {hoveredSkill.name}
              </div>
              <div style={{ fontSize: 12, color: hoveredSkill.accent, fontWeight: 700 }}>
                {isSkillUnlocked(hoveredSkill.id)
                  ? `${SKILL_TO_DEPARTMENT_MAP[hoveredSkill.id]?.department.shortName ?? 'Bridge'} · Rank ${skills[hoveredSkill.id]?.level ?? 1}/100`
                  : `Classified • ${hoveredSkill.unlockReq.label}`}
              </div>
            </div>
          </div>
          <div style={{ fontSize: 12.5, color: '#dbe6f5', lineHeight: 1.45 }}>
            {hoveredSkill.description}
          </div>
        </div>
      )}
    </aside>
  );
};
