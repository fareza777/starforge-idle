import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Crosshair, ExternalLink, Pause, Play, X } from 'lucide-react';
import { MAX_SKILL_LEVEL, useGameStore, XP_TABLE } from '../store/useGameStore';
import { resolveCombatEnemy } from '../store/sim/combatStep';
import { ITEMS, SKILL_MAP } from '../data/skills';
import { ItemBakedIcon, NavBakedIcon, SkillIcon } from './SkillIcon';
import { isDenseHudView, resolveAcademyCollapsed } from '../data/uiPrefs';
import { useUiPrefsStore } from '../store/uiPrefsStore';

/**
 * UNIFIED FLOATING LIVE ACTIVITY & LOOT MINI-HUD:
 * Appears automatically whenever ANY background activity is running while browsing another view:
 *  - LIVE COMBAT (when fighting an enemy/boss and viewing Hangar / Skills / Market / Cargo / Quests)
 *  - LIVE SKILL OPERATION (when running ANY of the 50 skills and viewing another Skill / Hangar / Combat / Cargo / Market)
 * Shows real-time progress bar (100% sync), HP/XP bars, session kills/cycles, +CR earned,
 * accumulated 3D item loot chips, persistent LATEST drop row, and quick Open / Minimize / Stop buttons!
 */
export const ActiveCombatMiniHud: React.FC = () => {
  const [userMinimized, setUserMinimized] = useState(false);
  const activeView = useGameStore((s) => s.activeView);
  const miniHudOpen = useUiPrefsStore((s) => s.miniHudOpen);
  const setMiniHudOpen = useUiPrefsStore((s) => s.setMiniHudOpen);
  const academyCollapsed = resolveAcademyCollapsed(useUiPrefsStore((s) => s.academyCollapsedPref), window.innerHeight);
  // Dense management screens (Combat, Ship Builder, Cargo, Market...) dock the HUD in the bottom bar so it
  // never covers their panels; the player opens it on demand from there.
  const denseView = isDenseHudView(activeView, window.innerWidth);
  const minimized = !denseView && userMinimized;
  const setMinimized = (v: boolean) => {
    if (denseView) setMiniHudOpen(!v);
    else setUserMinimized(v);
  };
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const activeCombat = useGameStore((s) => s.activeCombat);
  const activeSkillTask = useGameStore((s) => s.activeSkillTask);
  const skills = useGameStore((s) => s.skills);
  const ship = useGameStore((s) => s.ship);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const setView = useGameStore((s) => s.setView);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const togglePauseCombat = useGameStore((s) => s.togglePauseCombat);
  const stopCombat = useGameStore((s) => s.stopCombat);
  const stopSkillAction = useGameStore((s) => s.stopSkillAction);
  const guidedActive = useGameStore((s) => s.guidedOnboarding.active && s.guidedOnboarding.storyOpeningDone);

  const showCombatHud = Boolean(activeCombat && activeView !== 'combat');
  const showSkillHud = Boolean(
    !showCombatHud &&
      activeSkillTask &&
      (activeView !== 'skill' || selectedSkillId !== activeSkillTask.skillId)
  );

  if (!showCombatHud && !showSkillHud) return null;
  if (denseView && !miniHudOpen) return null;

  // Smart non-blocking anchor:
  // - On Skill views: stay cleanly below Guided Onboarding bar if active, or top-right over open sky
  // - On Star-Map: float cleanly at bottom-left over open map margin so right-side Sector Dossier is 100% clear!
  // - Elsewhere: float cleanly at bottom-right above telemetry bar
  // Docked (dense) screens: the on-demand HUD opens right above the bottom bar button that toggles it.
  const positionStyle: React.CSSProperties =
    denseView
      ? { bottom: 50, top: 'auto', right: 16, left: 'auto' }
      : activeView === 'skill'
      ? { top: guidedActive ? (academyCollapsed ? 118 : 174) : 76, bottom: 'auto', right: 16, left: 'auto' }
      : activeView === 'starmap'
      ? { bottom: 50, top: 'auto', left: 222, right: 'auto' }
      : { bottom: 50, top: 'auto', right: 16, left: 'auto' };

  // ==================== MODE A: LIVE COMBAT MINI-HUD ====================
  if (showCombatHud && activeCombat) {
    const enemy = resolveCombatEnemy(activeCombat.enemyId);
    if (!enemy) return null;

    const shipStats = getShipComputedStats();
    const isRespawning = activeCombat.respawnTimer > 0;
    const enemyHpPct = isRespawning
      ? Math.max(0, Math.min(100, (1 - activeCombat.respawnTimer / Math.max(0.1, activeCombat.respawnDuration)) * 100))
      : Math.max(0, Math.min(100, (activeCombat.enemyHp / Math.max(1, activeCombat.enemyMaxHp)) * 100));
    const curHpInt = Math.max(0, Math.ceil(ship.currentHp));
    const maxHpInt = Math.max(1, Math.round(shipStats.maxHp));
    const curShdInt = Math.max(0, Math.floor(ship.currentShield));
    const maxShdInt = Math.max(1, Math.round(shipStats.maxShield));
    const playerHpPct = Math.max(0, Math.min(100, (curHpInt / maxHpInt) * 100));
    const playerShdPct = Math.max(0, Math.min(100, (curShdInt / maxShdInt) * 100));
    const atkPct = Math.max(0, Math.min(100, (activeCombat.playerAttackElapsed / Math.max(0.1, activeCombat.playerAttackInterval)) * 100));

    const lastDrop = activeCombat.lastLootDrop;
    const sessionLootSummary = Object.entries(activeCombat.sessionItems ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    if (minimized) {
      return (
        <div
          className="combat-mini-hud"
          style={{ ...positionStyle, width: 'auto', padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          onClick={() => setMinimized(false)}
        >
          <span className="live-combat-dot" />
          <img src={enemy.asset} alt={enemy.name} style={{ width: 24, height: 24, objectFit: 'contain' }} />
          <div style={{ lineHeight: 1.15 }}>
            <div className="font-display" style={{ fontSize: 11.5, fontWeight: 800, color: '#ffffff' }}>
              {enemy.name} • {isRespawning ? `Warp ${activeCombat.respawnTimer.toFixed(1)}s` : `${Math.round(enemyHpPct)}% HP`}
            </div>
            <div style={{ fontSize: 10.5, color: '#f6c445', fontWeight: 700 }}>
              Kills: {activeCombat.sessionKills ?? 0} • +{(activeCombat.sessionCredits ?? 0).toLocaleString()} CR
            </div>
          </div>
          <button onClick={(e) => { e.stopPropagation(); setMinimized(false); }} title="Expand Battle HUD" style={miniIconBtn}>
            <ChevronUp size={13} />
          </button>
        </div>
      );
    }

    return (
      <div className="combat-mini-hud" style={positionStyle}>
        <div
          style={{
            padding: '8px 10px',
            background: 'linear-gradient(90deg, rgba(225, 29, 72, 0.30) 0%, rgba(15, 23, 42, 0.72) 100%)',
            borderBottom: '1px solid rgba(244, 91, 105, 0.32)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <span className="live-combat-dot" />
            <span className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#fda4af', letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>
              {activeCombat.paused ? 'COMBAT PAUSED' : 'LIVE COMBAT'}
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#f6c445', whiteSpace: 'nowrap' }}>
              • S{String(enemy.sectorId).padStart(2, '0')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              onClick={() => setView('combat')}
              title="Open Combat Arena"
              style={{
                ...miniIconBtn,
                padding: '3px 8px',
                background: 'rgba(56, 189, 248, 0.20)',
                borderColor: 'rgba(56, 189, 248, 0.55)',
                color: '#e0f2fe',
                fontSize: 12,
                fontWeight: 800,
                gap: 4,
              }}
            >
              <Crosshair size={12} /> Arena
            </button>
            <button onClick={togglePauseCombat} title={activeCombat.paused ? 'Resume' : 'Pause'} style={miniIconBtn}>
              {activeCombat.paused ? <Play size={11} /> : <Pause size={11} />}
            </button>
            <button onClick={() => setMinimized(true)} title="Minimize" style={miniIconBtn}>
              <ChevronDown size={12} />
            </button>
            <button onClick={stopCombat} title="Retreat from Combat" style={{ ...miniIconBtn, color: '#fda4af', borderColor: 'rgba(244, 63, 94, 0.45)' }}>
              <X size={12} />
            </button>
          </div>
        </div>

        <div style={{ padding: '9px 11px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div
              style={{
                width: 42,
                height: 42,
                flexShrink: 0,
                borderRadius: 6,
                background: 'rgba(6, 11, 22, 0.85)',
                border: `1px solid ${enemy.isBoss ? '#f6c445' : 'rgba(244, 91, 105, 0.42)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img src={enemy.asset} alt={enemy.name} style={{ width: 34, height: 34, objectFit: 'contain' }} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="font-display" style={{ fontSize: 14, fontWeight: 800, color: enemy.isBoss ? '#fde047' : '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {enemy.name}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: isRespawning ? '#38bdf8' : '#fda4af', whiteSpace: 'nowrap' }}>
                  {isRespawning ? `Warp ${activeCombat.respawnTimer.toFixed(1)}s` : `${activeCombat.enemyHp}/${activeCombat.enemyMaxHp}`}
                </span>
              </div>

              <div style={{ height: 7, background: 'rgba(5, 9, 18, 0.9)', borderRadius: 4, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', marginTop: 4 }}>
                <div
                  style={{
                    width: `${enemyHpPct}%`,
                    height: '100%',
                    background: isRespawning ? 'linear-gradient(90deg, #0ea5e9, #38bdf8)' : 'linear-gradient(90deg, #be123c, #f43f5e)',
                    transition: 'width 0.1s linear',
                  }}
                />
              </div>
              <div style={{ height: 3.5, background: 'rgba(5, 9, 18, 0.85)', borderRadius: 2, overflow: 'hidden', marginTop: 3 }}>
                <div style={{ width: `${atkPct}%`, height: '100%', background: '#32d2f2' }} />
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, color: playerHpPct < 35 ? '#fb7185' : '#86efac', marginBottom: 2 }}>
                <span>HULL</span>
                <span>{curHpInt.toLocaleString()}/{maxHpInt.toLocaleString()}</span>
              </div>
              <div style={{ height: 5, background: 'rgba(5, 9, 18, 0.9)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${playerHpPct}%`, height: '100%', background: playerHpPct < 35 ? '#ef4444' : '#22c55e' }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, color: '#7dd3fc', marginBottom: 2 }}>
                <span>SHIELD</span>
                <span>{curShdInt.toLocaleString()}/{maxShdInt.toLocaleString()}</span>
              </div>
              <div style={{ height: 5, background: 'rgba(5, 9, 18, 0.9)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${playerShdPct}%`, height: '100%', background: '#38bdf8' }} />
              </div>
            </div>
          </div>

          <div style={{ padding: '7px 9px', borderRadius: 5, background: 'rgba(5, 10, 20, 0.78)', border: '1px solid rgba(56, 189, 248, 0.18)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>
              <span style={{ color: '#cbd5e1' }}>
                Kills: <strong style={{ color: '#ffffff' }}>{activeCombat.sessionKills ?? 0}</strong>
              </span>
              <span style={{ color: '#f6c445' }}>
                +{(activeCombat.sessionCredits ?? 0).toLocaleString()} CR Earned
              </span>
            </div>

            {sessionLootSummary.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {sessionLootSummary.map(([itemId, qty]) => {
                  const it = ITEMS[itemId];
                  return (
                    <span
                      key={itemId}
                      title={it?.name ?? itemId}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: 'rgba(15, 25, 44, 0.88)',
                        border: `1px solid ${(it?.color ?? '#38bdf8')}55`,
                        fontSize: 12,
                        fontWeight: 700,
                        color: it?.color ?? '#e2e8f0',
                      }}
                    >
                      <ItemBakedIcon itemId={itemId} size={16} />+{qty}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: '#cbd5e1' }}>Engaging hostile — loot drops will stream here live...</div>
            )}

            {lastDrop && (
              <div style={{ marginTop: 5, paddingTop: 5, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#e2e8f0', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                <span style={{ color: '#38bdf8', fontWeight: 800, fontSize: 11 }}>LATEST:</span>
                {lastDrop.itemId ? <ItemBakedIcon itemId={lastDrop.itemId} size={16} /> : <NavBakedIcon id="credits" size={16} />}
                <span style={{ color: lastDrop.color, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  +{lastDrop.qty} {lastDrop.label}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== MODE B: LIVE SKILL OPERATION MINI-HUD (ALL 50 SKILLS!) ====================
  if (showSkillHud && activeSkillTask) {
    const skill = SKILL_MAP[activeSkillTask.skillId];
    const action = skill?.actions.find((a) => a.id === activeSkillTask.actionId);
    if (!skill || !action) return null;

    const sp = skills[skill.id];
    const lvl = sp?.level ?? 1;
    const curXp = sp?.xp ?? 0;
    const prevReq = XP_TABLE[lvl] ?? 0;
    const nextReq = XP_TABLE[Math.min(MAX_SKILL_LEVEL, lvl + 1)] ?? prevReq + 1;
    const xpPct = lvl >= MAX_SKILL_LEVEL ? 100 : Math.max(0, Math.min(100, ((curXp - prevReq) / Math.max(1, nextReq - prevReq)) * 100));

    const isPulsing = activeSkillTask.pulseUntil > Date.now();
    const cyclePct = isPulsing ? 100 : Math.max(0, Math.min(100, (activeSkillTask.elapsed / Math.max(0.1, activeSkillTask.duration)) * 100));

    const sessionItemsSummary = Object.entries(activeSkillTask.sessionItems ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const lastDrop = activeSkillTask.lastDrop;

    if (minimized) {
      return (
        <div
          className="combat-mini-hud skill-mini-hud"
          style={{ ...positionStyle, width: 'auto', padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          onClick={() => setMinimized(false)}
        >
          <span className="live-skill-dot" />
          <SkillIcon skillId={skill.id} size={24} />
          <div style={{ lineHeight: 1.15 }}>
            <div className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#ffffff' }}>
              {skill.name} • {cyclePct.toFixed(0)}%
            </div>
            <div style={{ fontSize: 12, color: '#6ee7b7', fontWeight: 700 }}>
              Cycles: {activeSkillTask.sessionCycles ?? 0} • +{(activeSkillTask.sessionXp ?? 0).toLocaleString()} XP
            </div>
          </div>
          <button onClick={(e) => { e.stopPropagation(); setMinimized(false); }} title="Expand Activity HUD" style={miniIconBtn}>
            <ChevronUp size={13} />
          </button>
        </div>
      );
    }

    return (
      <div className="combat-mini-hud skill-mini-hud" style={positionStyle}>
        {/* Top Glowing Live Skill Header */}
        <div
          style={{
            padding: '8px 10px',
            background: `linear-gradient(90deg, ${skill.accent}38 0%, rgba(12, 22, 38, 0.76) 100%)`,
            borderBottom: '1px solid rgba(52, 211, 153, 0.30)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <span className="live-skill-dot" />
            <span className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#6ee7b7', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
              SKILL
            </span>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#f6c445', whiteSpace: 'nowrap' }}>
              • R{lvl}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              onClick={() => selectSkill(skill.id)}
              title={`Open ${skill.name}`}
              style={{
                ...miniIconBtn,
                padding: '3px 8px',
                background: 'rgba(52, 211, 153, 0.22)',
                borderColor: 'rgba(52, 211, 153, 0.55)',
                color: '#d1fae5',
                fontSize: 12,
                fontWeight: 800,
                gap: 4,
              }}
            >
              <ExternalLink size={12} /> Open
            </button>
            <button onClick={() => setMinimized(true)} title="Minimize" style={miniIconBtn}>
              <ChevronDown size={13} />
            </button>
            <button onClick={stopSkillAction} title="Stop Skill Operation" style={{ ...miniIconBtn, color: '#fda4af', borderColor: 'rgba(244, 63, 94, 0.45)' }}>
              <X size={13} />
            </button>
          </div>
        </div>

        {/* Body: Live 100% Cycle Bar, Skill XP Bar, Session Yields & Latest Drop */}
        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div
              style={{
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: 6,
                background: 'rgba(6, 11, 22, 0.85)',
                border: `1px solid ${skill.accent}66`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SkillIcon skillId={skill.id} size={34} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {action.name}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: isPulsing ? '#fde047' : '#6ee7b7', whiteSpace: 'nowrap' }}>
                  {isPulsing ? '100%' : `${cyclePct.toFixed(0)}%`}
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#cbd9ec', marginTop: 1 }}>{skill.name}</div>

              {/* 100% Cycle Progress Bar */}
              <div style={{ height: 7, background: 'rgba(5, 9, 18, 0.9)', borderRadius: 4, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', marginTop: 4 }}>
                <div
                  style={{
                    width: `${cyclePct}%`,
                    height: '100%',
                    background: isPulsing ? '#fde047' : `linear-gradient(90deg, ${skill.accent}, #34d399)`,
                  }}
                />
              </div>

              {/* Skill XP Progress Micro-Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                <div style={{ flex: 1, height: 4, background: 'rgba(5, 9, 18, 0.88)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${xpPct}%`, height: '100%', background: '#38bdf8' }} />
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#7dd3fc' }}>{xpPct.toFixed(0)}% XP</span>
              </div>
            </div>
          </div>

          {/* Session Activity Tally + Yield Loot Chips */}
          <div style={{ padding: '7px 9px', borderRadius: 5, background: 'rgba(5, 10, 20, 0.78)', border: '1px solid rgba(52, 211, 153, 0.20)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>
              <span style={{ color: '#cbd5e1' }}>
                Cycles: <strong style={{ color: '#ffffff' }}>{activeSkillTask.sessionCycles ?? 0}</strong>
              </span>
              <span style={{ color: '#7dd3fc' }}>+{(activeSkillTask.sessionXp ?? 0).toLocaleString()} XP</span>
              <span style={{ color: '#f6c445' }}>+{(activeSkillTask.sessionCredits ?? 0).toLocaleString()} CR</span>
            </div>

            {sessionItemsSummary.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {sessionItemsSummary.map(([itemId, qty]) => {
                  const it = ITEMS[itemId];
                  return (
                    <span
                      key={itemId}
                      title={it?.name ?? itemId}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: 'rgba(15, 25, 44, 0.88)',
                        border: `1px solid ${(it?.color ?? '#34d399')}55`,
                        fontSize: 12,
                        fontWeight: 700,
                        color: it?.color ?? '#e2e8f0',
                      }}
                    >
                      <ItemBakedIcon itemId={itemId} size={16} />+{qty}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: '#cbd5e1' }}>Running operation — yields will stream here live...</div>
            )}

            {lastDrop && (
              <div style={{ marginTop: 5, paddingTop: 5, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#e2e8f0', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                <span style={{ color: '#34d399', fontWeight: 800, fontSize: 11 }}>LATEST:</span>
                {lastDrop.itemId ? <ItemBakedIcon itemId={lastDrop.itemId} size={16} /> : <NavBakedIcon id="credits" size={16} />}
                <span style={{ color: lastDrop.color, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  +{lastDrop.qty} {lastDrop.label}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};

const miniIconBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '3px 5px',
  borderRadius: 4,
  background: 'rgba(12, 20, 36, 0.85)',
  border: '1px solid rgba(148, 178, 214, 0.30)',
  color: '#e2e8f0',
  cursor: 'pointer',
};
