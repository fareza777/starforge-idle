import React, { useEffect, useState } from 'react';
import { Crosshair, Cpu, Flame, Pickaxe, Shield, Layers } from 'lucide-react';
import { SKILLS, SKILL_MAP } from '../data/skills';
import { SkillCategory } from '../types/game';
import { useGameStore } from '../store/useGameStore';
import { SkillIcon } from './SkillIcon';

const SHIP_DECKS: {
  id: SkillCategory;
  code: string;
  label: string;
  color: string;
  Icon: React.FC<{ size?: number; color?: string }>;
}[] = [
  { id: 'combat', code: 'TAC', label: 'Tactical Bridge', color: '#f43f5e', Icon: Crosshair },
  { id: 'extraction', code: 'EXT', label: 'Extraction Bay', color: '#f59e0b', Icon: Pickaxe },
  { id: 'fabrication', code: 'FAB', label: 'Starwright Foundry', color: '#38bdf8', Icon: Flame },
  { id: 'science', code: 'SCI', label: 'Science Deck', color: '#a855f7', Icon: Cpu },
  { id: 'operations', code: 'OPS', label: 'Fleet Operations', color: '#10b981', Icon: Shield },
];

/**
 * ORIGINAL STARFORGE "5 SHIP DECK COMPARTMENTS" NAVIGATION CONSOLE:
 * Replaces Melvor's endless 50-icon vertical strip with an authentic starship compartment
 * deck console (TAC / EXT / FAB / SCI / OPS + ALL toggle) displaying clean deck systems,
 * live pulsing operation beacons, and Ranks (1-100).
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

  const initialCat = SKILL_MAP[selectedSkillId]?.category ?? 'extraction';
  const [activeDeck, setActiveDeck] = useState<'all' | SkillCategory>(initialCat);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Sync compartment automatically when navigating to a skill via quests / mini-HUD / unlocks
  useEffect(() => {
    if (activeView === 'skill' && activeDeck !== 'all') {
      const skCat = SKILL_MAP[selectedSkillId]?.category;
      if (skCat && skCat !== activeDeck) {
        setActiveDeck(skCat);
      }
    }
  }, [selectedSkillId, activeView]);

  const activeRunningCat = activeSkillId ? SKILL_MAP[activeSkillId]?.category : null;
  const visibleSkills = activeDeck === 'all' ? SKILLS : SKILLS.filter((s) => s.category === activeDeck);
  const hoveredSkill = hoveredId ? SKILLS.find((s) => s.id === hoveredId) : null;
  const activeDeckMeta = SHIP_DECKS.find((d) => d.id === activeDeck);

  return (
    <aside
      data-tour="skill-deck-rail"
      className="ship-deck-rail"
      style={{
        width: 238,
        height: '100%',
        background: 'linear-gradient(180deg, rgba(8, 15, 29, 0.90) 0%, rgba(5, 10, 20, 0.95) 100%)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRight: '1px solid rgba(56, 189, 248, 0.24)',
        display: 'flex',
        flexDirection: 'column',
        padding: '9px 8px',
        gap: 8,
        zIndex: 25,
        position: 'relative',
        flexShrink: 0,
      }}
    >
      {/* 5 Ship Compartment Deck Selector Grid + ALL Toggle */}
      <div
        style={{
          padding: '8px',
          background: 'rgba(5, 10, 22, 0.78)',
          border: '1px solid rgba(56, 189, 248, 0.20)',
          clipPath: 'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
          <span className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.08em' }}>
            SHIP DECKS
          </span>
          <button
            onClick={() => setActiveDeck(activeDeck === 'all' ? (SKILL_MAP[selectedSkillId]?.category ?? 'extraction') : 'all')}
            title="Show All 50 Ship Systems"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 4,
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
              background: activeDeck === 'all' ? 'rgba(240, 190, 74, 0.24)' : 'rgba(15, 25, 44, 0.85)',
              border: `1px solid ${activeDeck === 'all' ? '#f0be4a' : 'rgba(148, 178, 214, 0.28)'}`,
              color: activeDeck === 'all' ? '#fde047' : '#cbd5e1',
            }}
          >
            <Layers size={12} /> ALL 50
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
          {SHIP_DECKS.map((deck) => {
            const selected = activeDeck === deck.id;
            const hasActiveRun = activeRunningCat === deck.id;
            const IconComp = deck.Icon;
            return (
              <button
                key={deck.id}
                onClick={() => setActiveDeck(deck.id)}
                title={`${deck.label} Compartment`}
                style={{
                  position: 'relative',
                  height: 36,
                  padding: 0,
                  borderRadius: 4,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  background: selected ? `${deck.color}30` : 'rgba(13, 22, 40, 0.84)',
                  border: `1px solid ${selected ? deck.color : hasActiveRun ? '#34d399' : 'rgba(56, 189, 248, 0.18)'}`,
                  boxShadow: selected ? `0 0 10px ${deck.color}33` : undefined,
                  color: '#ffffff',
                }}
              >
                <IconComp size={14} color={selected ? deck.color : '#9fb4d1'} />
                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.03em', color: selected ? '#ffffff' : '#cbd5e1' }}>
                  {deck.code}
                </span>
                {hasActiveRun && (
                  <span
                    className="live-skill-dot"
                    style={{ position: 'absolute', top: -2, right: -2, width: 7, height: 7 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: 13, fontWeight: 700, color: activeDeckMeta ? activeDeckMeta.color : '#f0be4a', textAlign: 'center', paddingTop: 1 }}>
          {activeDeckMeta ? activeDeckMeta.label : 'All 50 Ship Systems'}
        </div>
      </div>

      {/* Scrollable Deck System Console List */}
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
        {visibleSkills.map((sk) => {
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
                minHeight: 42,
                padding: '6px 8px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                textAlign: 'left',
                cursor: 'pointer',
                clipPath: 'polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)',
                background: isRunning
                  ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.24), rgba(10, 22, 36, 0.90))'
                  : isSelected
                  ? `linear-gradient(90deg, ${sk.accent}30, rgba(12, 22, 42, 0.92))`
                  : unlocked
                  ? 'rgba(12, 21, 38, 0.72)'
                  : 'rgba(6, 11, 22, 0.52)',
                border: isRunning
                  ? '1px solid #34d399'
                  : isSelected
                  ? `1px solid ${sk.accent}`
                  : '1px solid rgba(56, 189, 248, 0.14)',
                opacity: unlocked ? 1 : 0.62,
                transition: 'all 0.12s ease',
              }}
            >
              <div
                key={levelUpSkillId === sk.id ? levelUpEventId : undefined}
                className={levelUpSkillId === sk.id ? 'rail-levelup' : undefined}
                style={{ position: 'relative', flexShrink: 0, borderRadius: 6 }}
              >
                <SkillIcon skillId={sk.id} size={26} locked={!unlocked} />
                {isRunning && (
                  <span
                    className="live-skill-dot"
                    style={{ position: 'absolute', top: -2, right: -2, width: 7, height: 7 }}
                  />
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    lineHeight: 1.2,
                    fontWeight: isSelected || isRunning ? 600 : 400,
                    color: isRunning ? '#6ee7b7' : isSelected ? '#ffffff' : '#d8e4f5',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                  }}
                >
                  {sk.name}
                </div>
              </div>

              {unlocked ? (
                <span
                  className="font-display"
                  style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: isRunning ? '#6ee7b7' : '#f0be4a',
                    background: 'rgba(5, 10, 22, 0.80)',
                    padding: '2px 6px',
                    borderRadius: 4,
                    border: '1px solid rgba(255,255,255,0.10)',
                    flexShrink: 0,
                  }}
                >
                  R{sp?.level ?? 1}
                </span>
              ) : (
                <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, flexShrink: 0 }}>LOCK</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Crisp Hover Telemetry Tooltip */}
      {hoveredSkill && (
        <div
          className="baked-card"
          style={{
            position: 'fixed',
            left: 248,
            top: 86,
            width: 280,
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
              <div style={{ fontSize: 12.5, color: hoveredSkill.accent, fontWeight: 700 }}>
                {isSkillUnlocked(hoveredSkill.id)
                  ? `Rank ${skills[hoveredSkill.id]?.level ?? 1} / 100`
                  : `Locked • ${hoveredSkill.unlockReq.label}`}
              </div>
            </div>
          </div>
          <div style={{ fontSize: 13, color: '#dbe6f5', lineHeight: 1.45 }}>
            {hoveredSkill.description}
          </div>
        </div>
      )}
    </aside>
  );
};
