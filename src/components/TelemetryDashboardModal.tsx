import React, { useEffect } from 'react';
import { Activity, BarChart3, Check, Cpu, Crosshair, GitBranch, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ENEMY_MAP, getEffectiveWeakness, SECTORS } from '../data/combat';
import { ITEMS } from '../data/skills';
import { AUTOPILOT_RULE_LEVEL, computeArmadaBonuses, computeReactorGridBonuses, isAutopilotRuleUnlocked, simulateFiringRange } from '../data/phase4Systems';
import { HULL_TIERS } from '../data/shipEvolution';
import { computeDisciplineEffectsCached } from '../data/disciplineEffects';

export const TelemetryDashboardModal: React.FC = () => {
  const open = useGameStore((s) => s.showTelemetryModal);
  const setOpen = useGameStore((s) => s.setShowTelemetryModal);
  const telemetry = useGameStore((s) => s.telemetry);
  const ship = useGameStore((s) => s.ship);
  const unlockedHulls = useGameStore((s) => s.unlockedHulls);
  const armada = useGameStore((s) => s.armada);
  const reactorGrid = useGameStore((s) => s.reactorGrid);
  const combatStyle = useGameStore((s) => s.combatStyle);
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const autoChainQueue = useGameStore((s) => s.autoChainQueue);
  const clearAutoChainQueue = useGameStore((s) => s.clearAutoChainQueue);
  const autopilot = useGameStore((s) => s.autopilot);
  const skills = useGameStore((s) => s.skills);
  const toggleAutopilotRule = useGameStore((s) => s.toggleAutopilotRule);
  const inventory = useGameStore((s) => s.inventory);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const getActiveSynergies = useGameStore((s) => s.getActiveSynergies);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open) return null;

  const stats = getShipComputedStats();
  const armadaB = computeArmadaBonuses(armada, unlockedHulls, ship.hullTier);
  const gridB = computeReactorGridBonuses(reactorGrid, ship.hullTier, computeDisciplineEffectsCached(skills).reactorGridMult);
  const synergies = getActiveSynergies();
  const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, ship.hullTier - 1)];

  const now = Date.now();
  const recent = telemetry.filter((e) => now - e.timestamp <= 600000);
  const windowSec = Math.max(15, recent.length > 0 ? (now - recent[0].timestamp) / 1000 : 15);
  const perHr = 3600 / windowSec;
  const xpPerHr = Math.round(recent.reduce((a, b) => a + b.xpGained, 0) * perHr);
  const crPerHr = Math.round(recent.reduce((a, b) => a + b.creditsGained, 0) * perHr);
  const liveDps = (recent.reduce((a, b) => a + b.damageDealt, 0) / windowSec).toFixed(1);

  const targetSecId = Math.min(25, Math.max(1, Math.min(selectedSectorId, highestSectorBossCleared + 1)));
  const sectorBoss = SECTORS.find((s) => s.id === targetSecId)?.enemies.find((e) => e.isBoss) ?? ENEMY_MAP.s1_boss;
  const bossSim = simulateFiringRange({
    enemyName: sectorBoss.name,
    enemyMaxHp: sectorBoss.maxHp,
    enemyMaxShield: sectorBoss.maxShield,
    enemyAttackPower: sectorBoss.attackPower,
    enemyAttackInterval: sectorBoss.attackInterval,
    enemyDefense: sectorBoss.defense,
    enemyWeakness: getEffectiveWeakness(sectorBoss, 0),
    isBoss: true,
    playerAttackPower: stats.attackPower,
    playerAttackInterval: stats.attackInterval,
    playerCritChance: stats.critChance,
    playerMaxHp: stats.maxHp,
    playerMaxShield: stats.maxShield,
    playerShieldRegen: stats.shieldRegenPerSec,
    playerDefense: stats.defense,
    playerStyle: combatStyle,
  });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'rgba(2, 6, 15, 0.78)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={() => setOpen(false)}
    >
      <div
        className="baked-panel"
        style={{
          width: 'min(94vw, 760px)',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="font-display" style={{ fontSize: 18, fontWeight: 900, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} /> COMMAND TELEMETRY, BOSS TTK &amp; AUTOMATION
          </div>
          <button
            className="baked-btn baked-btn-danger"
            aria-label="Close Telemetry Dashboard"
            title="Close (Esc)"
            style={{ padding: '4px 9px', fontSize: 12 }}
            onClick={() => setOpen(false)}
          >
            <X size={14} />
          </button>
        </div>

        {/* Live Session Economy & Combat KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          <div className="melvor-well" style={{ padding: '9px 10px', textAlign: 'center' }}>
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>LIVE XP / HR</div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 900, color: '#38bdf8' }}>{xpPerHr.toLocaleString()}</div>
          </div>
          <div className="melvor-well" style={{ padding: '9px 10px', textAlign: 'center' }}>
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>LIVE CR / HR</div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 900, color: '#f6c445' }}>{crPerHr.toLocaleString()}</div>
          </div>
          <div className="melvor-well" style={{ padding: '9px 10px', textAlign: 'center' }}>
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>PROJECTED DPS</div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 900, color: '#fb7185' }}>{bossSim.playerDps.toLocaleString()}/s</div>
            <div style={{ fontSize: 10, color: '#94a3b8' }}>Live 10m: {liveDps}/s</div>
          </div>
          <div className="melvor-well" style={{ padding: '9px 10px', textAlign: 'center' }}>
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>S{String(targetSecId).padStart(2, '0')} BOSS TTK</div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 900, color: bossSim.verdictColor }}>{bossSim.estimatedTtkSec}s</div>
            <div style={{ fontSize: 10, color: bossSim.verdictColor, fontWeight: 800 }}>{bossSim.verdict}</div>
          </div>
        </div>

        {/* DPS & Engineering Multiplier Breakdown */}
        <div className="melvor-well" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#f6c445', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Crosshair size={14} /> FLAGSHIP POWER &amp; DPS BREAKDOWN ({hullDef.name})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12, color: '#e2e8f0' }}>
            <div>Base Hull ATK: <strong style={{ color: '#38bdf8' }}>{hullDef.bonuses.attackBonus}</strong></div>
            <div>Active Set Synergies: <strong style={{ color: '#f6c445' }}>{synergies.length} Active</strong></div>
            <div>Armada Wingmen ATK: <strong style={{ color: '#34d399' }}>+{armadaB.wingmanAttackFlat} flat / +{(armadaB.attackPct * 100).toFixed(1)}%</strong></div>
            <div>Reactor Grid Boosts: <strong style={{ color: '#22d3ee' }}>+{(gridB.attackPct * 100).toFixed(1)}% ATK • +{(gridB.fireRatePct * 100).toFixed(1)}% RoF</strong></div>
            <div>Total Attack Power: <strong style={{ color: '#fb7185' }}>{stats.attackPower.toLocaleString()}</strong> ({stats.attackInterval}s)</div>
            <div>Crit &amp; Survivability: <strong style={{ color: '#4ade80' }}>{(stats.critChance * 100).toFixed(1)}% Crit • {stats.maxShield.toLocaleString()} SHD</strong></div>
          </div>
          <div style={{ fontSize: 11.5, color: '#cbd5e1', borderTop: '1px solid rgba(56,189,248,0.18)', paddingTop: 6, marginTop: 2 }}>
            <Activity size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} color={bossSim.verdictColor} />
            <strong>Sector {String(targetSecId).padStart(2, '0')} Boss ({sectorBoss.name}):</strong> {bossSim.recommendedTip}
          </div>
        </div>

        {/* Smart Auto-Chain Queue + Autopilot Rules */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="melvor-well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <GitBranch size={13} /> SMART AUTO-CHAIN QUEUE ({autoChainQueue.length})
              </span>
              {autoChainQueue.length > 0 && (
                <button
                  onClick={clearAutoChainQueue}
                  style={{ padding: '2px 7px', fontSize: 10.5, borderRadius: 4, background: 'rgba(244,63,94,0.18)', border: '1px solid rgba(244,63,94,0.4)', color: '#fda4af', cursor: 'pointer', fontWeight: 700 }}
                >
                  Clear
                </button>
              )}
            </div>
            {autoChainQueue.length === 0 ? (
              <div style={{ fontSize: 11.5, color: '#94a3b8', lineHeight: 1.45 }}>
                No active chain. Open any Refining/Crafting skill and click <strong>Auto-Chain</strong> on a recipe missing raw materials to queue <em>Mine → Refine → Craft</em> automatically!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {autoChainQueue.map((st, idx) => {
                  const have = st.itemId ? inventory[st.itemId] ?? 0 : 0;
                  return (
                    <div
                      key={st.id}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 5,
                        background: idx === 0 ? 'rgba(56,189,248,0.16)' : 'rgba(8,14,28,0.72)',
                        border: `1px solid ${idx === 0 ? '#38bdf8' : 'rgba(148,163,184,0.2)'}`,
                        fontSize: 11.5,
                        color: '#e2e8f0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span>{idx + 1}. {st.label}</span>
                      {st.itemId && (
                        <strong style={{ color: '#f6c445' }}>
                          {have}/{st.targetQty} {ITEMS[st.itemId]?.name?.split(' ')[0]}
                        </strong>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="melvor-well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Cpu size={13} /> TACTICAL AUTOPILOT RULES
            </span>
            {(
              [
                ['autoMatchWeakness', 'Auto-Match Boss Weakness', 'Auto-switches weapon style (+25% DMG)'],
                ['autoTargetSubsystem', 'Auto-Cycle Boss Subsystems', 'Shield Core → Weapons → Thrusters'],
                ['autoParryAssist', 'Auto-Parry Assist', 'Triggers Surge parry at 50% Overdrive'],
                ['autoAdvanceQueue', 'Auto-Advance Chain Queue', 'Steps Mine → Refine → Craft on quota'],
              ] as const
            ).map(([key, title, desc]) => {
              const locked = !isAutopilotRuleUnlocked(key, skills);
                const on = !locked && Boolean(autopilot[key]);
              return (
                <button
                  key={key}
                  onClick={() => toggleAutopilotRule(key)}
                    disabled={locked}
                    title={locked ? `Unlocks at Tactical Command Lv ${AUTOPILOT_RULE_LEVEL[key]}` : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '5px 8px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: on ? 'rgba(52,211,153,0.14)' : 'rgba(8,14,28,0.72)',
                    border: `1px solid ${on ? 'rgba(52,211,153,0.48)' : 'rgba(148,163,184,0.2)'}`,
                    color: '#f8fafc',
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 3,
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: on ? '#34d399' : 'rgba(30,41,59,0.9)',
                      color: '#041221',
                    }}
                  >
                    {on && <Check size={10} strokeWidth={3} />}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800 }}>{title}</div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>{locked ? `🔒 Unlocks at Tactical Command Lv ${AUTOPILOT_RULE_LEVEL[key]}` : desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
