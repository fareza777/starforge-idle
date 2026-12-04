import React, { useMemo } from 'react';
import { Activity, BarChart3, ChevronDown, ChevronUp, Clock, GitBranch, TrendingUp } from 'lucide-react';
import { useGameStore, XP_TABLE, MAX_SKILL_LEVEL } from '../store/useGameStore';
import { ITEMS, SKILL_MAP } from '../data/skills';
import { resolveCombatEnemy } from '../store/sim/combatStep';
import { TelemetryDashboardModal } from './TelemetryDashboardModal';
import { isDenseHudView } from '../data/uiPrefs';
import { useUiPrefsStore } from '../store/uiPrefsStore';

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.ceil(seconds % 60)}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

export const BottomTelemetryBar: React.FC = () => {
  const activeSkillId = useGameStore((s) => s.activeSkillTask?.skillId ?? null);
  const activeActionId = useGameStore((s) => s.activeSkillTask?.actionId ?? null);
  const activeDuration = useGameStore((s) => s.activeSkillTask?.duration ?? 0);
  const combatEnemyId = useGameStore((s) => s.activeCombat?.enemyId ?? null);
  const combatPaused = useGameStore((s) => Boolean(s.activeCombat?.paused));
  const activeSkillSp = useGameStore((s) => (s.activeSkillTask ? s.skills[s.activeSkillTask.skillId] : undefined));
  const inventory = useGameStore((s) => s.inventory);
  const telemetry = useGameStore((s) => s.telemetry);
  const lootPopups = useGameStore((s) => s.lootPopups);
  const hasRareBanner = useGameStore((s) => Boolean(s.rareDropBanner));
  const autoChainQueue = useGameStore((s) => s.autoChainQueue);
  const setShowTelemetryModal = useGameStore((s) => s.setShowTelemetryModal);
  const activeView = useGameStore((s) => s.activeView);
  const setView = useGameStore((s) => s.setView);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const miniHudOpen = useUiPrefsStore((s) => s.miniHudOpen);
  const setMiniHudOpen = useUiPrefsStore((s) => s.setMiniHudOpen);
  // On dense screens the live activity HUD is docked here instead of floating over the panels.
  // Mirrors ActiveCombatMiniHud: combat HUD away from the arena, otherwise the running skill.
  const combatHudShown = Boolean(combatEnemyId && activeView !== 'combat');
  const skillHudShown = !combatHudShown && Boolean(activeSkillId) && (activeView !== 'skill' || selectedSkillId !== activeSkillId);
  const hudDocked = isDenseHudView(activeView, window.innerWidth) && (combatHudShown || skillHudShown);

  const { xpPerHr, crPerHr, dps, perHourMult, topNetItems } = useMemo(() => {
    const now = Date.now();
    const recent = telemetry.filter((e) => now - e.timestamp <= 600000);
    const windowSec = Math.max(15, recent.length > 0 ? (now - recent[0].timestamp) / 1000 : 15);
    const mult = 3600 / windowSec;

    let totalXp = 0;
    let totalCr = 0;
    let totalDmg = 0;
    const netItems: Record<string, number> = {};
    for (const e of recent) {
      totalXp += e.xpGained;
      totalCr += e.creditsGained;
      totalDmg += e.damageDealt;
      for (const [k, v] of Object.entries(e.itemsGained)) netItems[k] = (netItems[k] ?? 0) + v;
      for (const [k, v] of Object.entries(e.itemsConsumed)) netItems[k] = (netItems[k] ?? 0) - v;
    }
    return {
      xpPerHr: Math.round(totalXp * mult),
      crPerHr: Math.round(totalCr * mult),
      dps: (totalDmg / windowSec).toFixed(1),
      perHourMult: mult,
      topNetItems: Object.entries(netItems)
        .filter(([, v]) => v !== 0)
        .slice(0, 3),
    };
  }, [telemetry]);

  let activeLabel = 'Idle • Pick a Discipline or Combat';
  let etaLabel = '';
  let depletionLabel = '';

  if (combatEnemyId) {
    const en = resolveCombatEnemy(combatEnemyId);
    activeLabel = `Combat · ${en?.name ?? 'Hostile'}${combatPaused ? ' (PAUSED)' : ''}`;
  } else if (activeSkillId && activeActionId) {
    const sk = SKILL_MAP[activeSkillId];
    const act = sk?.actions.find((a) => a.id === activeActionId);
    activeLabel = `${sk?.name ?? ''} · ${act?.name ?? ''}`;
    if (sk && act) {
      const sp = activeSkillSp;
      if (sp && sp.level < MAX_SKILL_LEVEL) {
        const remXp = Math.max(0, (XP_TABLE[sp.level + 1] ?? 0) - sp.xp);
        const xpPerSec = act.xp / Math.max(0.5, activeDuration);
        etaLabel = `${formatEta(remXp / xpPerSec)} to Lv ${sp.level + 1}`;
      }
      if (act.inputs && act.inputs.length > 0) {
        let minCycles = Infinity;
        let limitingName = '';
        for (const inp of act.inputs) {
          const have = inventory[inp.itemId] ?? 0;
          const cyc = Math.floor(have / inp.qty);
          if (cyc < minCycles) {
            minCycles = cyc;
            limitingName = ITEMS[inp.itemId]?.name ?? inp.itemId;
          }
        }
        if (Number.isFinite(minCycles)) {
          depletionLabel = `${formatEta(minCycles * activeDuration)} left (${limitingName})`;
        }
      }
    }
  }

  return (
    <>
      {/* Bottom-Center Non-Blocking Toast Lane (Never overlaps Top Nav, Star-Map Dossier, or Mini-HUD!) */}
      <div
        style={{
          position: 'fixed',
          left: '50%',
          bottom: hasRareBanner ? 172 : activeView === 'combat' ? 152 : activeView === 'stronghold' ? 140 : 54,
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          zIndex: 55,
          pointerEvents: 'none',
          maxWidth: 'min(540px, 86vw)',
          transition: 'bottom 0.2s ease',
        }}
      >
        {lootPopups.map((p) => (
          <div
            key={p.id}
            style={{
              padding: '7px 16px',
              borderRadius: 99,
              background: 'rgba(8, 15, 29, 0.94)',
              backdropFilter: 'blur(12px)',
              border: `1.5px solid ${p.color}`,
              color: '#ffffff',
              fontSize: 13.5,
              fontWeight: 700,
              boxShadow: `0 6px 20px rgba(0,0,0,0.65), 0 0 14px ${p.color}33`,
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: p.color }}>{p.text}</span>
          </div>
        ))}
      </div>

      {/* Crisp Readable Bottom Telemetry Ticker Bar */}
      <footer
        className="bottom-telemetry-bar"
        style={{
          height: 44,
          background: 'linear-gradient(180deg, rgba(8, 15, 29, 0.90) 0%, rgba(5, 9, 20, 0.96) 100%)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderTop: '1px solid rgba(56, 189, 248, 0.26)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          fontSize: 13.5,
          fontWeight: 600,
          color: '#e2e8f0',
          zIndex: 25,
          flexShrink: 0,
          gap: 12,
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, overflow: 'hidden' }}>
          <button
            onClick={() => {
              if (combatEnemyId) setView('combat');
              else if (activeSkillId) selectSkill(activeSkillId);
            }}
            title={combatEnemyId ? 'Click to return to Combat Arena' : activeSkillId ? 'Click to view active Skill' : undefined}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 99,
              cursor: combatEnemyId || activeSkillId ? 'pointer' : 'default',
              background: combatEnemyId
                ? 'rgba(244, 91, 105, 0.24)'
                : activeSkillId
                ? 'rgba(52, 211, 153, 0.22)'
                : 'rgba(56, 189, 248, 0.14)',
              border: `1.5px solid ${combatEnemyId ? '#f45b69' : activeSkillId ? '#34d399' : 'rgba(56, 189, 248, 0.34)'}`,
              color: '#ffffff',
              fontWeight: 700,
              fontFamily: 'inherit',
              fontSize: 'inherit',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: 320,
            }}
          >
            {combatEnemyId ? (
              <span className="live-combat-dot" />
            ) : activeSkillId ? (
              <span className="live-skill-dot" />
            ) : (
              <Activity size={13} style={{ flexShrink: 0 }} />
            )}
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{activeLabel}</span>
          </button>
          {hudDocked && (
            <button
              onClick={() => setMiniHudOpen(!miniHudOpen)}
              title={miniHudOpen ? 'Hide live activity HUD' : 'Show live activity HUD'}
              aria-label={miniHudOpen ? 'Hide live activity HUD' : 'Show live activity HUD'}
              aria-expanded={miniHudOpen}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 9px',
                borderRadius: 99,
                cursor: 'pointer',
                background: miniHudOpen ? 'rgba(56, 189, 248, 0.24)' : 'rgba(56, 189, 248, 0.12)',
                border: '1.5px solid rgba(56, 189, 248, 0.45)',
                color: '#e2f1ff',
                fontFamily: 'inherit',
                fontSize: 12.5,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              HUD {miniHudOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
            </button>
          )}

          {etaLabel && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#38bdf8', whiteSpace: 'nowrap', flexShrink: 0 }}>
              <Clock size={13} /> {etaLabel}
            </span>
          )}
          {depletionLabel && (
            <span className="telemetry-extra-items" style={{ color: '#fbbf24', whiteSpace: 'nowrap' }}>• {depletionLabel}</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap', flexShrink: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#cbd5e1' }}>
            <TrendingUp size={13} color="#38bdf8" />
            <strong style={{ color: '#ffffff' }}>{xpPerHr.toLocaleString()}</strong> XP/hr
          </span>
          <span style={{ color: '#f6c445', fontWeight: 700 }}>+{crPerHr.toLocaleString()} CR/hr</span>
          {combatEnemyId && (
            <span style={{ color: '#fda4af', fontWeight: 700 }}>DPS: {dps}/s</span>
          )}
          {topNetItems.map(([iid, net]) => {
            const rate = Math.round(net * perHourMult);
            const pos = rate > 0;
            return (
              <span key={iid} className="telemetry-extra-items" style={{ color: pos ? '#6ee7b7' : '#fda4af', fontWeight: 700 }}>
                {pos ? '+' : ''}
                {rate.toLocaleString()}/hr {ITEMS[iid]?.name ?? iid}
              </span>
            );
          })}
          {autoChainQueue.length > 0 && (
            <button
              onClick={() => setShowTelemetryModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 8px',
                borderRadius: 99,
                background: 'rgba(56,189,248,0.18)',
                border: '1px solid rgba(56,189,248,0.48)',
                color: '#7dd3fc',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <GitBranch size={12} /> Chain ({autoChainQueue.length})
            </button>
          )}
          <button
            onClick={() => setShowTelemetryModal(true)}
            title="Open Combat & Economy Telemetry Dashboard, Boss TTK & Autopilot Rules"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 9px',
              borderRadius: 6,
              background: 'rgba(56, 189, 248, 0.16)',
              border: '1px solid rgba(56, 189, 248, 0.42)',
              color: '#e0f2fe',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <BarChart3 size={13} color="#38bdf8" /> Telemetry
          </button>
        </div>
      </footer>
      <TelemetryDashboardModal />
    </>
  );
};
