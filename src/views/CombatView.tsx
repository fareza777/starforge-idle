import React, { useState } from 'react';
import {
  Swords,
  Shield,
  Lock,
  Skull,
  Pause,
  Play,
  Wrench,
  LogOut,
  Target,
  Zap,
  Crosshair,
  AlertTriangle,
  Sparkles,
  Check,
  Cpu,
  Flame,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { resolveCombatEnemy } from '../store/sim/combatStep';
import { ENEMY_MAP, SECTORS, getEffectiveWeakness } from '../data/combat';
import { ITEMS } from '../data/skills';
import { HULL_TIERS } from '../data/shipEvolution';
import { BakedProgressBar } from '../components/BakedProgressBar';
import { ItemBakedIcon } from '../components/SkillIcon';
import { CombatArenaCanvas } from '../components/CombatArenaCanvas';
import { RadioCharacterEmblem } from '../components/StoryRadioModal';
import { RADIO_CHARACTERS } from '../data/storyPhase2';
import { AUTOPILOT_RULE_LEVEL, BOSS_GAUNTLETS, BOSS_GAUNTLET_MAP, BOSS_SUBSYSTEMS, COMBAT_STYLE_UNLOCK_HINT, isAutopilotRuleUnlocked } from '../data/phase4Systems';
import { BossSubsystemId, CombatStance, CombatStyle } from '../types/game';

const REPAIR_IDS = [
  'emergency_sealant',
  'patch_gel',
  'nano_repair_kit',
  'cryo_med_pack',
  'aether_regen_pack',
  'sovereign_nanites',
  'omega_repair_swarm',
];

const STYLE_META: Record<CombatStyle, { label: string; tip: string }> = {
  kinetic: { label: 'Kinetic', tip: 'Ballistic railguns & armor-piercing slugs' },
  energy: { label: 'Energy', tip: 'Directed plasma & beam lances' },
  ordnance: { label: 'Ordnance', tip: 'Guided missiles & explosive salvos' },
  drone: { label: 'Drone', tip: 'Autonomous escort drone wing' },
};

const STANCE_META: Record<CombatStance, { label: string; tip: string }> = {
  balanced: { label: 'Balanced', tip: 'Standard combat telemetry' },
  overcharge: { label: 'Overcharge', tip: '+22% Attack, faster volleys, higher incoming risk' },
  defensive: { label: 'Defensive', tip: 'Halves Siege Strike damage & reinforces defense' },
  evasive: { label: 'Evasive', tip: 'Improved maneuverability & crit windows' },
};

export const CombatView: React.FC = () => {
  const [rosterTab, setRosterTab] = useState<'sectors' | 'gauntlet'>('sectors');
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);
  const selectSector = useGameStore((s) => s.selectSector);
  const activeCombat = useGameStore((s) => s.activeCombat);
  const bossGauntlet = useGameStore((s) => s.bossGauntlet);
  const clearedGauntletIds = useGameStore((s) => s.clearedGauntletIds);
  const gauntletCooldowns = useGameStore((s) => s.gauntletCooldowns);
  const autopilot = useGameStore((s) => s.autopilot);
  const skills = useGameStore((s) => s.skills);
  const setBossTargetSubsystem = useGameStore((s) => s.setBossTargetSubsystem);
  const startBossGauntlet = useGameStore((s) => s.startBossGauntlet);
  const toggleAutopilotRule = useGameStore((s) => s.toggleAutopilotRule);
  const ship = useGameStore((s) => s.ship);
  const inventory = useGameStore((s) => s.inventory);
  const enemyKillCounts = useGameStore((s) => s.enemyKillCounts);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const combatStyle = useGameStore((s) => s.combatStyle);
  const combatStance = useGameStore((s) => s.combatStance);
  const directives = useGameStore((s) => s.directives);
  const bounty = useGameStore((s) => s.bounty);
  const equippedRepairItemId = useGameStore((s) => s.equippedRepairItemId);
  const autoRepairThresholdPct = useGameStore((s) => s.autoRepairThresholdPct);

  const isEnemyUnlocked = useGameStore((s) => s.isEnemyUnlocked);
  const isCombatStyleUnlocked = useGameStore((s) => s.isCombatStyleUnlocked);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const startCombat = useGameStore((s) => s.startCombat);
  const stopCombat = useGameStore((s) => s.stopCombat);
  const togglePauseCombat = useGameStore((s) => s.togglePauseCombat);
  const setCombatStyle = useGameStore((s) => s.setCombatStyle);
  const setCombatStance = useGameStore((s) => s.setCombatStance);
  const toggleDirective = useGameStore((s) => s.toggleDirective);
  const setEquippedRepairItem = useGameStore((s) => s.setEquippedRepairItem);
  const setAutoRepairThreshold = useGameStore((s) => s.setAutoRepairThreshold);
  const manualRepair = useGameStore((s) => s.manualRepair);
  const overdriveCharge = useGameStore((s) => s.overdriveCharge);
  const triggerCombatOverdrive = useGameStore((s) => s.triggerCombatOverdrive);
  const triggerShieldSurge = useGameStore((s) => s.triggerShieldSurge);
  const rivalVictoryBanner = useGameStore((s) => s.rivalVictoryBanner);
  const dismissRivalVictoryBanner = useGameStore((s) => s.dismissRivalVictoryBanner);
  const setView = useGameStore((s) => s.setView);

  const maxUnlockedSectorId = Math.min(SECTORS.length, highestSectorBossCleared + 1);
  // Only expose unlocked zones + 1 next locked Jump-Gate teaser (prevents spoiling all 25 zones at once)
  const visibleSectors = SECTORS.filter((s) => s.id <= Math.min(SECTORS.length, maxUnlockedSectorId + 1));

  const rawSector = SECTORS.find((s) => s.id === selectedSectorId) ?? SECTORS[0];
  const isSectorUnlocked = rawSector.id <= maxUnlockedSectorId;
  const sector = isSectorUnlocked ? rawSector : SECTORS[Math.max(0, maxUnlockedSectorId - 1)];

  // Progressive enemy discovery inside the active zone: show unlocked enemies + at most 1 next classified teaser
  const unlockedEnemies = sector.enemies.filter((en) => isEnemyUnlocked(en.id));
  const nextLockedEnemy = sector.enemies.find((en) => !isEnemyUnlocked(en.id));

  const shipStats = getShipComputedStats();
  const safeTier = Math.max(1, Math.min(HULL_TIERS.length, Math.round(ship.hullTier || 1)));
  const hullDef = HULL_TIERS[safeTier - 1];
  const activeEnemy = activeCombat ? resolveCombatEnemy(activeCombat.enemyId) : null;
  const now = Date.now();
  const weakness = activeEnemy ? getEffectiveWeakness(activeEnemy, activeCombat?.enemyPhaseIndex ?? 0) : null;
  const parryWindow = Boolean(activeCombat?.bossCharging && activeCombat.respawnTimer <= 0);
  const stunned = Boolean(activeCombat && (activeCombat.enemyStunUntil ?? 0) > now && activeCombat.respawnTimer <= 0);

  const pPulse = Boolean(activeCombat && activeCombat.playerPulseUntil > now);
  const pProg = activeCombat ? activeCombat.playerAttackElapsed / Math.max(0.1, activeCombat.playerAttackInterval) : 0;
  const ePulse = Boolean(activeCombat && activeCombat.enemyPulseUntil > now);
  const eProg = activeCombat ? activeCombat.enemyAttackElapsed / Math.max(0.1, activeCombat.enemyAttackInterval) : 0;

  const repairDef = ITEMS[equippedRepairItemId];
  const repairQty = inventory[equippedRepairItemId] ?? 0;
  const bountyPct = Math.min(1, bounty.currentCount / Math.max(1, bounty.targetCount));
  const activePhaseLabel =
    activeEnemy?.isBoss && activeEnemy.phases && activeCombat
      ? activeEnemy.phases[Math.min(activeEnemy.phases.length - 1, activeCombat.enemyPhaseIndex)]
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 10, gap: 9, overflow: 'hidden' }}>
      {/* ==================== TOP DUAL MIRRORED COMBATANT TELEMETRY CARDS ==================== */}
      <div data-tour="combat-telemetry" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, flexShrink: 0 }}>
        {/* Left: Flagship Telemetry */}
        <div className="baked-panel" style={{ padding: '9px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <div
              className="melvor-well"
              style={{
                width: 40,
                height: 40,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: 'rgba(56, 189, 248, 0.38)',
                background: 'radial-gradient(circle, rgba(56,189,248,0.18), rgba(4,9,18,0.9))',
              }}
            >
              <img src={hullDef.asset} alt={hullDef.name} style={{ width: 34, height: 34, objectFit: 'contain' }} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <span
                    className="font-display"
                    style={{
                      fontSize: 16.5,
                      fontWeight: 800,
                      color: '#f8fafc',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {hullDef.name}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(56,189,248,0.18)',
                      border: '1px solid rgba(56,189,248,0.42)',
                      color: '#7dd3fc',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    Lv {shipStats.combatLevel}
                  </span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', whiteSpace: 'nowrap', flexShrink: 0 }}>
                  <strong style={{ color: '#6ee7b7' }}>{Math.round(ship.currentHp).toLocaleString()}</strong>/{shipStats.maxHp.toLocaleString()} HP
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 5 }}>
                <BakedProgressBar
                  progress={ship.currentHp / Math.max(1, shipStats.maxHp)}
                  color="#22c55e"
                  label={`HULL ${Math.round((ship.currentHp / Math.max(1, shipStats.maxHp)) * 100)}%`}
                  height={19}
                />
                <BakedProgressBar
                  progress={ship.currentShield / Math.max(1, shipStats.maxShield)}
                  color="#38bdf8"
                  label={`SHD ${Math.round(ship.currentShield)}/${shipStats.maxShield}`}
                  height={19}
                />
              </div>
            </div>
          </div>

          <BakedProgressBar
            progress={pProg}
            isCompletePulse={pPulse}
            color="#f6c445"
            label={activeCombat ? (pPulse ? '100% VOLLEY FIRED!' : `${combatStyle.toUpperCase()} VOLLEY (${(pProg * 100).toFixed(0)}%)`) : 'WEAPONS STANDBY'}
            rightLabel={`${shipStats.attackInterval.toFixed(2)}s`}
            height={19}
          />
        </div>

        {/* Right: Hostile Lock-On Telemetry (Symmetrical Height!) */}
        <div
          className={activeEnemy?.isBoss ? 'baked-panel-danger' : 'baked-panel'}
          style={{ padding: '9px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <div
              className="melvor-well"
              style={{
                width: 40,
                height: 40,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: activeEnemy?.isBoss
                  ? 'rgba(246, 196, 69, 0.55)'
                  : activeEnemy
                  ? 'rgba(244, 91, 105, 0.45)'
                  : 'rgba(148, 163, 184, 0.24)',
                background: activeEnemy
                  ? 'radial-gradient(circle, rgba(244,91,105,0.20), rgba(8,10,18,0.92))'
                  : 'rgba(6,12,24,0.78)',
              }}
            >
              {activeEnemy ? (
                <img src={activeEnemy.asset} alt={activeEnemy.name} style={{ width: 34, height: 34, objectFit: 'contain' }} />
              ) : (
                <Crosshair size={18} color="#64748b" />
              )}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, flex: 1 }}>
                  {activeEnemy?.isBoss && <Skull size={14} color="#f6c445" style={{ flexShrink: 0 }} />}
                  <span
                    className="font-display"
                    style={{
                      fontSize: 16.5,
                      fontWeight: 800,
                      color: activeEnemy?.isBoss ? '#fde047' : activeEnemy ? '#fda4af' : '#94a3b8',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {activeEnemy ? `${activeEnemy.name}` : 'No Hostile Locked'}
                  </span>
                  {activeEnemy && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: '1px 6px',
                        borderRadius: 4,
                        background: activeEnemy.isBoss ? 'rgba(246,196,69,0.18)' : 'rgba(244,91,105,0.18)',
                        border: `1px solid ${activeEnemy.isBoss ? 'rgba(246,196,69,0.5)' : 'rgba(244,91,105,0.42)'}`,
                        color: activeEnemy.isBoss ? '#fde047' : '#fda4af',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      Lv {activeEnemy.level}
                    </span>
                  )}
                </div>

                {activePhaseLabel && (
                  <span
                    title={activePhaseLabel}
                    style={{
                      fontSize: 10.5,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: 'rgba(244, 63, 94, 0.28)',
                      border: '1px solid rgba(251, 113, 133, 0.65)',
                      color: '#fef08a',
                      fontWeight: 800,
                      maxWidth: 165,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      flexShrink: 0,
                    }}
                  >
                    {activePhaseLabel}
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 5 }}>
                <BakedProgressBar
                  progress={
                    activeCombat
                      ? activeCombat.respawnTimer > 0
                        ? 1 - activeCombat.respawnTimer / Math.max(0.1, activeCombat.respawnDuration)
                        : activeCombat.enemyHp / Math.max(1, activeCombat.enemyMaxHp)
                      : 0
                  }
                  color={activeCombat && activeCombat.respawnTimer > 0 ? '#32c5d8' : '#f45b69'}
                  label={
                    activeCombat
                      ? activeCombat.respawnTimer > 0
                        ? `WARPING (${activeCombat.respawnTimer.toFixed(1)}s)`
                        : `HP ${Math.round(activeCombat.enemyHp).toLocaleString()}/${activeCombat.enemyMaxHp.toLocaleString()}`
                      : 'SELECT TARGET'
                  }
                  height={19}
                />
                <BakedProgressBar
                  progress={activeCombat && activeCombat.enemyMaxShield > 0 ? activeCombat.enemyShield / activeCombat.enemyMaxShield : 0}
                  color="#c084fc"
                  label={
                    activeCombat
                      ? activeCombat.enemyMaxShield > 0
                        ? `SHD ${Math.round(activeCombat.enemyShield)}/${activeCombat.enemyMaxShield}`
                        : 'NO SHIELD'
                      : '—'
                  }
                  height={19}
                />
              </div>
            </div>
          </div>

          <BakedProgressBar
            progress={eProg}
            isCompletePulse={ePulse}
            color="#f45b69"
            label={
              stunned
                ? 'HOSTILE STUNNED — SYSTEMS OFFLINE'
                : activeCombat
                ? ePulse
                  ? '100% HOSTILE FIRE!'
                  : `INCOMING ATTACK (${(eProg * 100).toFixed(0)}%)`
                : 'NO TARGET LOCKED'
            }
            rightLabel={activeCombat ? `${activeCombat.enemyAttackInterval.toFixed(2)}s` : ''}
            height={19}
          />
        </div>
      </div>

      {/* ==================== MIDDLE: LEFT SECTOR ROSTER + CENTER ARENA + RIGHT TACTICAL CONSOLE ==================== */}
      <div className="combat-mid-grid">
        {/* Left Panel: Unlocked Sectors & Progressive Hostile Roster / Boss Gauntlet */}
        <div data-tour="combat-roster" className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className={`combat-toggle-btn ${rosterTab === 'sectors' ? 'active-cyan' : ''}`}
              style={{ flex: 1, padding: '5px 6px', fontSize: 11.5 }}
              onClick={() => setRosterTab('sectors')}
            >
              Sectors ({maxUnlockedSectorId}/25)
            </button>
            <button
              className={`combat-toggle-btn ${rosterTab === 'gauntlet' ? 'active-gold' : ''}`}
              style={{ flex: 1, padding: '5px 6px', fontSize: 11.5 }}
              onClick={() => setRosterTab('gauntlet')}
            >
              <Flame size={12} /> Gauntlet ({clearedGauntletIds.length}/5)
            </button>
          </div>

          {rosterTab === 'gauntlet' ? (
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 7, paddingRight: 2 }}>
              <div className="melvor-well" style={{ padding: '7px 9px', fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.45 }}>
                Chain <strong>5 Sector Bosses back-to-back</strong> without docking. Carry Parry Chains across waves for Region Commendations &amp; Blueprints!
              </div>
              {BOSS_GAUNTLETS.map((g) => {
                const unlocked = highestSectorBossCleared >= g.minSectorCleared;
                const cleared = clearedGauntletIds.includes(g.id);
                const isRunning = bossGauntlet?.gauntletId === g.id;
                const rearmMin = Math.max(0, Math.ceil(((gauntletCooldowns[g.id] ?? 0) - Date.now()) / 60000));
                return (
                  <div
                    key={g.id}
                    className="melvor-well"
                    style={{
                      padding: '8px 10px',
                      borderColor: isRunning ? g.accent : unlocked ? `${g.accent}55` : 'rgba(148,163,184,0.18)',
                      opacity: unlocked ? 1 : 0.58,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong className="font-display" style={{ fontSize: 13.5, color: g.accent }}>{g.name}</strong>
                      <span style={{ fontSize: 10.5, fontWeight: 800, color: cleared ? '#4ade80' : '#f6c445' }}>
                        {cleared ? 'CLEARED ✓' : `REQ S${String(g.minSectorCleared).padStart(2, '0')} BOSS`}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.38 }}>{g.subtitle}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#94a3b8' }}>
                      <span style={{ color: '#f6c445', fontWeight: 700 }}>
                        +{(cleared ? g.repeatCredits : g.firstClearCredits).toLocaleString()} CR
                      </span>
                      <span>5-Boss Rush</span>
                    </div>
                    <button
                      className={`baked-btn ${unlocked ? 'baked-btn-gold' : ''}`}
                      style={{ width: '100%', padding: '5px 8px', fontSize: 11.5 }}
                      disabled={!unlocked || rearmMin > 0}
                      onClick={() => startBossGauntlet(g.id)}
                    >
                      {isRunning
                        ? `Wave ${(bossGauntlet?.waveIndex ?? 0) + 1}/5 Active`
                        : !unlocked
                        ? `Clear Sector ${g.minSectorCleared} Boss`
                        : rearmMin > 0
                        ? `Re-arming (${Math.floor(rearmMin / 60)}h ${rearmMin % 60}m)`
                        : 'Launch 5-Boss Gauntlet'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
          <>
          <div className="combat-section-label">
            <span>GALACTIC SECTORS ({maxUnlockedSectorId}/25)</span>
            <span style={{ color: '#f6c445', fontWeight: 800 }}>Bosses {highestSectorBossCleared}/25</span>
          </div>

          {/* Unlocked Sectors + At Most 1 Next Locked Jump-Gate Teaser */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5, maxHeight: 112, overflowY: 'auto', paddingRight: 2 }}>
            {visibleSectors.map((s) => {
              const secUnlocked = s.id <= maxUnlockedSectorId;
              const secCleared = s.id <= highestSectorBossCleared;
              const active = s.id === sector.id;
              return (
                <button
                  key={s.id}
                  disabled={!secUnlocked}
                  onClick={() => secUnlocked && selectSector(s.id)}
                  title={secUnlocked ? s.name : `Defeat Sector ${s.id - 1} Boss to unlock`}
                  className={`combat-toggle-btn ${active ? 'active-cyan' : ''}`}
                  style={{
                    padding: '5px 2px',
                    opacity: secUnlocked ? 1 : 0.45,
                    cursor: secUnlocked ? 'pointer' : 'not-allowed',
                    borderColor: active ? '#38bdf8' : secCleared ? 'rgba(52, 211, 153, 0.48)' : undefined,
                    color: active ? '#ffffff' : secCleared ? '#86efac' : secUnlocked ? '#e2e8f0' : '#94a3b8',
                  }}
                >
                  {!secUnlocked && <Lock size={10} />}
                  S{String(s.id).padStart(2, '0')}
                </button>
              );
            })}
          </div>

          {/* Active Sector Briefing Card */}
          <div
            className="melvor-well"
            style={{
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
              borderColor: 'rgba(246, 196, 69, 0.28)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <strong className="font-display" style={{ color: '#f6c445', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {sector.name}
              </strong>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 4,
                  background: 'rgba(56,189,248,0.16)',
                  color: '#7dd3fc',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {unlockedEnemies.length}/{sector.enemies.length} Found
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: '#9fb4d1' }}>{sector.dangerLevel}</div>
          </div>

          {/* Progressive Hostile Roster (Only Unlocked Enemies + 1 Next Classified Target!) */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 2 }}>
            {unlockedEnemies.map((en, enIdx) => {
              const kills = enemyKillCounts[en.id] ?? 0;
              const fighting = activeCombat?.enemyId === en.id;

              return (
                <div
                  key={en.id}
                  data-onboard={enIdx === 0 ? 'combat-first-enemy' : undefined}
                  className={`combat-hostile-card ${fighting ? 'is-fighting' : ''} ${en.isBoss ? 'is-boss' : ''}`}
                >
                  <div
                    className="melvor-well"
                    style={{
                      width: 42,
                      height: 42,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderColor: fighting ? '#f45b69' : en.isBoss ? 'rgba(246,196,69,0.45)' : 'rgba(56,189,248,0.2)',
                    }}
                  >
                    <img src={en.asset} alt={en.name} style={{ width: 34, height: 34, objectFit: 'contain' }} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="font-display"
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: en.isBoss ? '#fde047' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {en.isBoss && <Skull size={13} color="#f6c445" style={{ flexShrink: 0 }} />}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{en.name}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
                      <span>Lv {en.level}</span>
                      <span style={{ color: '#64748b' }}>•</span>
                      <span>{en.maxHp.toLocaleString()} HP</span>
                      {kills > 0 && (
                        <>
                          <span style={{ color: '#64748b' }}>•</span>
                          <span style={{ color: '#6ee7b7', fontWeight: 700 }}>{kills} kills</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    className={`baked-btn ${fighting ? 'baked-btn-danger' : en.isBoss ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                    style={{ padding: '4px 10px', fontSize: 11.5, flexShrink: 0 }}
                    onClick={() => (fighting ? stopCombat() : startCombat(en.id))}
                  >
                    {fighting ? 'Stop' : en.isBoss ? 'Boss' : 'Fight'}
                  </button>
                </div>
              );
            })}

            {nextLockedEnemy && (
              <div
                className="melvor-well"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '8px 10px',
                  borderStyle: 'dashed',
                  borderColor: nextLockedEnemy.isBoss ? 'rgba(246, 196, 69, 0.36)' : 'rgba(148, 163, 184, 0.28)',
                  opacity: 0.78,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 6,
                    background: 'rgba(10, 18, 34, 0.9)',
                    border: '1px solid rgba(148,163,184,0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {nextLockedEnemy.isBoss ? <Skull size={17} color="#f6c445" /> : <Lock size={16} color="#94a3b8" />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="font-display" style={{ fontSize: 13, fontWeight: 800, color: nextLockedEnemy.isBoss ? '#fde047' : '#cbd5e1' }}>
                    {nextLockedEnemy.isBoss ? '??? Sector Boss Signal' : '??? Uncharted Hostile'}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 1 }}>
                    Defeat previous target to reveal
                  </div>
                </div>
              </div>
            )}
          </div>
          </>
          )}
        </div>

        {/* Center: Unboxed Kinetic 60FPS Space Battle Arena + Clamped Tactical Alert Overlays */}
        <div data-tour="combat-arena" className="combat-arena-cell">
          <CombatArenaCanvas />

          {/* Top-Center Non-Overflowing Overlay Stack (Respawn / Siege Strike Parry / Stunned) */}
          <div
            style={{
              position: 'absolute',
              top: 10,
              left: 12,
              right: 12,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              pointerEvents: 'none',
            }}
          >
            {/* Phase 4: Active Boss Gauntlet Wave Banner & Perfect Parry Chain Pill */}
            {(bossGauntlet || (activeCombat && (activeCombat.parryChain ?? 0) > 0)) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {bossGauntlet && (
                  <div
                    className="font-display"
                    style={{
                      padding: '4px 12px',
                      borderRadius: 99,
                      background: 'rgba(18, 12, 32, 0.94)',
                      border: `1.5px solid ${BOSS_GAUNTLET_MAP[bossGauntlet.gauntletId]?.accent ?? '#f6c445'}`,
                      color: '#f8fafc',
                      fontSize: 11.5,
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                    }}
                  >
                    <Flame size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} color="#f6c445" />
                    {BOSS_GAUNTLET_MAP[bossGauntlet.gauntletId]?.name.toUpperCase()} • WAVE {bossGauntlet.waveIndex + 1}/{bossGauntlet.bossIds.length}
                  </div>
                )}
                {activeCombat && (activeCombat.parryChain ?? 0) > 0 && (
                  <div
                    className="font-display"
                    style={{
                      padding: '4px 11px',
                      borderRadius: 99,
                      background: 'rgba(8, 28, 48, 0.94)',
                      border: '1.5px solid #38bdf8',
                      color: '#7dd3fc',
                      fontSize: 11.5,
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                    }}
                  >
                    ✦ PARRY CHAIN ×{activeCombat.parryChain} (+{(activeCombat.parryChain ?? 0) * 12}% COUNTER ATK)
                  </div>
                )}
              </div>
            )}

            {/* Phase 4: Boss Subsystem Targeting Bar (Shield Core / Weapon Array / Thrusters / Hull) */}
            {activeCombat && activeEnemy?.isBoss && activeCombat.subsystems && activeCombat.respawnTimer <= 0 && (
              <div
                style={{
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 8px',
                  borderRadius: 8,
                  background: 'rgba(6, 12, 24, 0.90)',
                  border: '1px solid rgba(56, 189, 248, 0.34)',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.55)',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                }}
              >
                <span className="font-display" style={{ fontSize: 10.5, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.06em', marginRight: 2 }}>
                  TARGET:
                </span>
                {BOSS_SUBSYSTEMS.map((sub) => {
                  const sState = activeCombat.subsystems![sub.id];
                  const pct = sState ? Math.round((sState.hp / Math.max(1, sState.maxHp)) * 100) : 0;
                  const isSel = (activeCombat.targetSubsystem ?? 'shield_core') === sub.id;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => setBossTargetSubsystem(sub.id as BossSubsystemId)}
                      title={sState.destroyed ? sub.effectBroken : sub.effectActive}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 5,
                        cursor: 'pointer',
                        background: sState.destroyed
                          ? 'rgba(244, 63, 94, 0.14)'
                          : isSel
                          ? `${sub.color}28`
                          : 'rgba(12, 22, 38, 0.82)',
                        border: `1px solid ${sState.destroyed ? 'rgba(244,63,94,0.45)' : isSel ? sub.color : 'rgba(148,163,184,0.25)'}`,
                        color: sState.destroyed ? '#fda4af' : isSel ? '#ffffff' : '#cbd5e1',
                        fontSize: 10.5,
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span style={{ color: sState.destroyed ? '#f43f5e' : sub.color }}>{sub.shortName}</span>
                      <span>{sState.destroyed ? 'BROKEN' : `${pct}%`}</span>
                    </button>
                  );
                })}
                <button
                  onClick={() => setBossTargetSubsystem('hull')}
                  style={{
                    padding: '3px 7px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    background: activeCombat.targetSubsystem === 'hull' ? 'rgba(246,196,69,0.22)' : 'rgba(12, 22, 38, 0.82)',
                    border: `1px solid ${activeCombat.targetSubsystem === 'hull' ? '#f6c445' : 'rgba(148,163,184,0.25)'}`,
                    color: activeCombat.targetSubsystem === 'hull' ? '#fde047' : '#cbd5e1',
                    fontSize: 10.5,
                    fontWeight: 800,
                  }}
                >
                  HULL
                </button>
              </div>
            )}

            {/* Live Ace Rival / Sector Boss Mid-Battle Radio Comms Strip */}
            {activeCombat && activeEnemy && (activeEnemy.isRival || activeEnemy.isBoss) && activeCombat.respawnTimer <= 0 && !parryWindow && (
              <div
                style={{
                  maxWidth: '94%',
                  padding: '6px 11px',
                  borderRadius: 8,
                  background: 'rgba(6, 12, 24, 0.86)',
                  border: `1px solid ${activeEnemy.isRival ? '#fb7185' : '#f6c445'}88`,
                  boxShadow: '0 6px 20px rgba(0,0,0,0.6)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                }}
              >
                <RadioCharacterEmblem
                  character={
                    RADIO_CHARACTERS[activeEnemy.rivalSpeaker ?? 'vex'] ?? RADIO_CHARACTERS.kestrel
                  }
                  size={34}
                  speaking
                />
                <div style={{ minWidth: 0 }}>
                  <div className="font-display" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', color: activeEnemy.isRival ? '#fb7185' : '#f6c445' }}>
                    {activeEnemy.isRival
                      ? `ACE RIVAL DUEL • ${activeEnemy.rivalShipName} • ${activeEnemy.rivalAdaptation}`
                      : `SECTOR BOSS TELEMETRY • ${activePhaseLabel ?? activeEnemy.title}`}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 420 }}>
                    {activeEnemy.isRival && activeEnemy.rivalTaunt
                      ? `“${activeEnemy.rivalTaunt}”`
                      : `Weakness: ${weakness?.toUpperCase()} — Match weapon style for +30% damage (mismatch deflected -16%)!`}
                  </div>
                </div>
              </div>
            )}

            {/* Celebratory Ace Rival Victory Radio Debrief Card */}
            {rivalVictoryBanner && !activeCombat && (
              <div
                style={{
                  width: 'min(92%, 440px)',
                  padding: '13px 15px',
                  borderRadius: 10,
                  background: 'rgba(6, 13, 26, 0.96)',
                  border: `1.5px solid ${rivalVictoryBanner.accent}`,
                  boxShadow: `0 16px 40px rgba(0,0,0,0.85), 0 0 26px ${rivalVictoryBanner.accent}44`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9,
                  pointerEvents: 'auto',
                  marginTop: 18,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <RadioCharacterEmblem
                    character={RADIO_CHARACTERS[rivalVictoryBanner.speaker] ?? RADIO_CHARACTERS.kestrel}
                    size={48}
                    speaking
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, color: '#f6c445', letterSpacing: '0.06em' }}>
                      ACE RIVAL DEFEATED — TIER {rivalVictoryBanner.tier}
                    </div>
                    <div style={{ fontSize: 12, color: rivalVictoryBanner.accent, fontWeight: 600 }}>
                      {rivalVictoryBanner.name} ({rivalVictoryBanner.shipName}) • +{rivalVictoryBanner.credits.toLocaleString()} CR
                    </div>
                  </div>
                </div>
                <p className="text-justified" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: '#eef5ff' }}>
                  “{rivalVictoryBanner.debrief}”
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    className="baked-btn baked-btn-primary"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={dismissRivalVictoryBanner}
                  >
                    Stay in Combat
                  </button>
                  <button
                    className="baked-btn baked-btn-gold"
                    style={{ padding: '4px 12px', fontSize: 11.5 }}
                    onClick={() => {
                      dismissRivalVictoryBanner();
                      setView('missions');
                    }}
                  >
                    Return to Story &amp; Ops
                  </button>
                </div>
              </div>
            )}

            {activeCombat && activeCombat.respawnTimer > 0 && (
              <div
                style={{
                  maxWidth: '100%',
                  padding: '5px 14px',
                  borderRadius: 99,
                  background: 'rgba(10, 16, 28, 0.92)',
                  border: '1.5px solid #e0ad42',
                  boxShadow: '0 6px 20px rgba(0,0,0,0.6)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}
              >
                <span className="font-display" style={{ fontSize: 12, fontWeight: 800, color: '#f2c94c', letterSpacing: '0.05em' }}>
                  HOSTILE ELIMINATED
                </span>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#38bdf8' }}>
                  Next Contact {activeCombat.respawnTimer.toFixed(1)}s
                </span>
              </div>
            )}

            {parryWindow && activeCombat && (
              <div
                style={{
                  width: 'min(92%, 340px)',
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: activeCombat.parried ? 'rgba(8, 28, 48, 0.94)' : 'rgba(42, 16, 8, 0.94)',
                  border: `1.5px solid ${activeCombat.parried ? '#38bdf8' : '#f97316'}`,
                  boxShadow: activeCombat.parried ? '0 0 18px rgba(56,189,248,0.45)' : '0 0 18px rgba(249,115,22,0.48)',
                }}
              >
                <div
                  className="font-display"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                    fontSize: 11,
                    fontWeight: 800,
                    color: activeCombat.parried ? '#7dd3fc' : '#fdba74',
                    marginBottom: 4,
                    letterSpacing: '0.04em',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <AlertTriangle size={12} style={{ flexShrink: 0 }} />
                    {activeCombat.parried ? 'PARRY LOCKED — REFLECTING STRIKE' : 'BOSS SIEGE STRIKE — PRESS SURGE!'}
                  </span>
                </div>
                <BakedProgressBar
                  progress={(activeCombat.bossChargeElapsed ?? 0) / Math.max(0.1, activeCombat.bossChargeWindup ?? 2.6)}
                  color={activeCombat.parried ? '#38bdf8' : '#f97316'}
                  label={activeCombat.parried ? 'COUNTER READY' : 'CHARGING IMPACT'}
                  height={16}
                />
              </div>
            )}

            {stunned && (
              <div
                className="font-display"
                style={{
                  padding: '4px 12px',
                  borderRadius: 99,
                  background: 'rgba(8, 28, 48, 0.92)',
                  border: '1.5px solid #38bdf8',
                  color: '#7dd3fc',
                  fontSize: 11.5,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                }}
              >
                ✦ BOSS STUNNED — WEAPONS FREE
              </div>
            )}
          </div>

          {!activeCombat && (
            <div
              style={{
                position: 'absolute',
                bottom: 12,
                left: '50%',
                transform: 'translateX(-50%)',
                maxWidth: 'calc(100% - 24px)',
                padding: '6px 14px',
                borderRadius: 99,
                background: 'rgba(10, 17, 30, 0.90)',
                border: '1px solid rgba(56, 189, 248, 0.42)',
                fontSize: 12,
                fontWeight: 700,
                color: '#dbe7f5',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                pointerEvents: 'none',
              }}
            >
              Select an unlocked target on the left to launch combat
            </div>
          )}
        </div>

        {/* Right Panel: Tactical Loadout, Directives, Bounty Contract & Target Intel */}
        <div data-tour="combat-tactics" className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 9, overflowY: 'auto' }}>
          {/* Weapon Style & Stance */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="combat-section-label">
              <span>WEAPON STYLE</span>
              {weakness && (
                <span style={{ color: combatStyle === weakness ? '#4ade80' : '#fdba74', fontSize: 10.5 }}>
                  {combatStyle === weakness ? 'MATCH +30%' : `WEAK: ${weakness.toUpperCase()}`}
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              {(['kinetic', 'energy', 'ordnance', 'drone'] as CombatStyle[]).map((st) => {
                const styleUnlocked = isCombatStyleUnlocked(st);
                const isActive = combatStyle === st;
                const isWeak = weakness === st;
                return (
                  <button
                    key={st}
                    disabled={!styleUnlocked}
                    onClick={() => styleUnlocked && setCombatStyle(st)}
                    className={`combat-toggle-btn ${isActive ? 'active-cyan' : isWeak && styleUnlocked ? 'weakness-hint' : ''}`}
                    style={{ opacity: styleUnlocked ? 1 : 0.48, cursor: styleUnlocked ? 'pointer' : 'not-allowed' }}
                    title={
                      !styleUnlocked
                        ? `Locked — ${COMBAT_STYLE_UNLOCK_HINT[st]}`
                        : isWeak
                        ? `${STYLE_META[st].tip} — Target is weak to this style (+25% damage)`
                        : STYLE_META[st].tip
                    }
                  >
                    {!styleUnlocked && <Lock size={10} />}
                    <span>{STYLE_META[st].label}</span>
                    {isWeak && styleUnlocked && <span style={{ color: '#fb923c' }}>★</span>}
                  </button>
                );
              })}
            </div>

            <div className="combat-section-label" style={{ marginTop: 2 }}>
              <span>COMBAT STANCE</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              {(['balanced', 'overcharge', 'defensive', 'evasive'] as CombatStance[]).map((stn) => (
                <button
                  key={stn}
                  onClick={() => setCombatStance(stn)}
                  className={`combat-toggle-btn ${combatStance === stn ? 'active-gold' : ''}`}
                  style={{ fontSize: 10.5, padding: '5px 2px' }}
                  title={STANCE_META[stn].tip}
                >
                  {STANCE_META[stn].label}
                </button>
              ))}
            </div>
          </div>

          {/* Tactical Directives */}
          <div className="melvor-well" style={{ padding: '8px 9px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="combat-section-label">
              <span style={{ color: '#f6c445', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Zap size={12} /> DIRECTIVES
              </span>
              <span style={{ color: '#9fb4d1', fontSize: 11, fontWeight: 700 }}>
                {(inventory.solar_cell_charge ?? 0).toLocaleString()} Cells
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {(
                [
                  ['precisionLock', 'Precision Lock', '+18% ATK'],
                  ['aegisHarmonic', 'Aegis Harmonic', '+Shield Regen'],
                  ['salvageOverride', 'Salvage Override', '+25% Loot'],
                ] as const
              ).map(([k, title, effect]) => {
                const on = directives[k];
                return (
                  <button
                    key={k}
                    onClick={() => toggleDirective(k)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '5px 8px',
                      borderRadius: 5,
                      cursor: 'pointer',
                      textAlign: 'left',
                      background: on ? 'rgba(56, 189, 248, 0.16)' : 'rgba(10, 17, 32, 0.72)',
                      border: `1px solid ${on ? 'rgba(56, 189, 248, 0.52)' : 'rgba(148, 163, 184, 0.16)'}`,
                      color: on ? '#ffffff' : '#9fb4d1',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 3,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: on ? '#38bdf8' : 'rgba(30, 41, 59, 0.9)',
                          border: `1px solid ${on ? '#7dd3fc' : 'rgba(148,163,184,0.35)'}`,
                          color: '#041221',
                        }}
                      >
                        {on && <Check size={10} strokeWidth={3} />}
                      </span>
                      {title}
                    </span>
                    <span style={{ fontSize: 10.5, color: on ? '#6ee7b7' : '#64748b' }}>{effect}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Phase 4: Tactical Autopilot Rules */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="combat-section-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Cpu size={12} color="#34d399" /> TACTICAL AUTOPILOT
              </span>
              <span style={{ fontSize: 10, color: '#34d399' }}>ACTIVE AI</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {(
                [
                  ['autoMatchWeakness', 'Auto-Match Weakness', 'Switches Style'],
                  ['autoTargetSubsystem', 'Auto-Cycle Subsystems', 'Boss Focus'],
                  ['autoParryAssist', 'Auto-Parry Assist', '50% Overdrive'],
                ] as const
              ).map(([key, title, tag]) => {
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
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '4px 8px',
                      borderRadius: 5,
                      cursor: 'pointer',
                      textAlign: 'left',
                      background: on ? 'rgba(52, 211, 153, 0.14)' : 'rgba(10, 17, 32, 0.72)',
                      border: `1px solid ${on ? 'rgba(52, 211, 153, 0.48)' : 'rgba(148, 163, 184, 0.16)'}`,
                      color: on ? '#ecfdf5' : '#9fb4d1',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span
                        style={{
                          width: 13,
                          height: 13,
                          borderRadius: 3,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: on ? '#34d399' : 'rgba(30, 41, 59, 0.9)',
                          border: `1px solid ${on ? '#6ee7b7' : 'rgba(148,163,184,0.35)'}`,
                          color: '#041221',
                        }}
                      >
                        {on && <Check size={9} strokeWidth={3} />}
                      </span>
                      {title}
                    </span>
                    <span style={{ fontSize: 10, color: on ? '#6ee7b7' : '#64748b' }}>{locked ? `🔒 Tactical Cmd Lv ${AUTOPILOT_RULE_LEVEL[key]}` : tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bounty Contract */}
          <div
            className="melvor-well"
            style={{
              padding: '8px 9px',
              background: 'linear-gradient(155deg, rgba(246,196,69,0.12), rgba(10,16,28,0.88))',
              borderColor: 'rgba(246,196,69,0.42)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div className="combat-section-label">
              <span style={{ color: '#f6c445', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Target size={13} /> BOUNTY CONTRACT
              </span>
              <span style={{ color: '#6ee7b7', fontSize: 11.5 }}>+{bounty.rewardCredits.toLocaleString()} CR</span>
            </div>
            <div style={{ fontSize: 12, color: '#e2e8f0', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {ENEMY_MAP[bounty.enemyId]?.name ?? 'Hostile Target'}
              </span>
              <strong style={{ color: '#fde047', flexShrink: 0 }}>
                {bounty.currentCount}/{bounty.targetCount}
              </strong>
            </div>
            <div style={{ height: 6, borderRadius: 99, background: 'rgba(6, 10, 20, 0.85)', overflow: 'hidden', border: '1px solid rgba(246,196,69,0.28)' }}>
              <div style={{ width: `${(bountyPct * 100).toFixed(1)}%`, height: '100%', background: 'linear-gradient(90deg, #d97706, #f6c445)' }} />
            </div>
            <button
              className="baked-btn baked-btn-primary"
              style={{ width: '100%', padding: '4px 8px', fontSize: 11.5 }}
              disabled={!isEnemyUnlocked(bounty.enemyId)}
              onClick={() => startCombat(bounty.enemyId)}
            >
              Jump To Bounty Target
            </button>
          </div>

          {/* Target Salvage Intel */}
          {activeEnemy && (
            <div className="melvor-well" style={{ padding: '8px 9px', display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div className="combat-section-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={12} color="#f6c445" /> TARGET DROPS
                </span>
                <span style={{ color: weakness !== activeEnemy.weakness ? '#fb923c' : '#7dd3fc', fontSize: 10.5 }}>
                  {weakness?.toUpperCase()} {weakness !== activeEnemy.weakness ? 'SHIFTED' : ''}
                </span>
              </div>
              {activeEnemy.drops.map((d) => (
                <div
                  key={d.itemId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: ITEMS[d.itemId]?.color ?? '#f8fafc',
                    padding: '2px 0',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <ItemBakedIcon itemId={d.itemId} size={17} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {ITEMS[d.itemId]?.name ?? d.itemId} ({d.minQty}–{d.maxQty})
                    </span>
                  </span>
                  <span style={{ color: '#cbd5e1', flexShrink: 0, marginLeft: 6 }}>{Math.round(d.chance * 100)}%</span>
                </div>
              ))}
            </div>
          )}

          {/* Combat Stats 2x2 Chips */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginTop: 'auto' }}>
            <div className="combat-stat-chip">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Swords size={12} color="#fda4af" /> ATK
              </span>
              <strong>{shipStats.attackPower.toLocaleString()}</strong>
            </div>
            <div className="combat-stat-chip">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Shield size={12} color="#38bdf8" /> DEF
              </span>
              <strong>{shipStats.defense.toLocaleString()}</strong>
            </div>
            <div className="combat-stat-chip">
              <span>CRIT</span>
              <strong style={{ color: '#f6c445' }}>{(shipStats.critChance * 100).toFixed(0)}%</strong>
            </div>
            <div className="combat-stat-chip">
              <span>REGEN</span>
              <strong style={{ color: '#38bdf8' }}>+{shipStats.shieldRegenPerSec}/s</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== BOTTOM COMBAT COMMAND DECK ==================== */}
      <div
        data-tour="combat-controls"
        className="baked-panel"
        style={{
          padding: '7px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button className="baked-btn baked-btn-primary" style={{ padding: '5px 11px', fontSize: 12 }} disabled={repairQty <= 0} onClick={manualRepair}>
            <Wrench size={13} /> Repair +{repairDef?.healAmount ?? 0} ({repairQty}) <span className="keycap">ENTER</span>
          </button>
          <select
            value={equippedRepairItemId}
            onChange={(e) => setEquippedRepairItem(e.target.value)}
            style={{
              background: '#0e192d',
              color: '#ffffff',
              border: '1px solid rgba(56, 189, 248, 0.36)',
              borderRadius: 5,
              padding: '5px 9px',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {REPAIR_IDS.map((id) => (
              <option key={id} value={id}>
                {ITEMS[id]?.name} ({inventory[id] ?? 0})
              </option>
            ))}
          </select>
          <div
            className="melvor-well"
            style={{
              padding: '4px 9px',
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 12,
              fontWeight: 600,
              color: '#d5e2f2',
            }}
          >
            <span>Auto &lt; <strong style={{ color: '#6ee7b7' }}>{autoRepairThresholdPct}%</strong></span>
            <input
              type="range"
              min={15}
              max={85}
              value={autoRepairThresholdPct}
              onChange={(e) => setAutoRepairThreshold(Number(e.target.value))}
              style={{ width: 78, accentColor: '#38bdf8' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="baked-btn baked-btn-gold"
            style={{
              padding: '5px 11px',
              fontSize: 12,
              boxShadow: overdriveCharge >= 100 && activeCombat ? '0 0 16px rgba(246,196,69,0.55)' : undefined,
            }}
            disabled={!activeCombat || activeCombat.respawnTimer > 0 || overdriveCharge < 100}
            onClick={triggerCombatOverdrive}
            title="Fire a devastating 3.6× Overdrive Barrage salvo!"
          >
            <Zap size={13} /> {overdriveCharge >= 100 ? 'OVERDRIVE 3.6×!' : `Overdrive ${Math.floor(overdriveCharge)}%`}
          </button>
          <button
            className={`baked-btn baked-btn-primary ${parryWindow ? 'parry-pulse' : ''}`}
            style={{ padding: '5px 11px', fontSize: 12 }}
            disabled={overdriveCharge < 50}
            onClick={triggerShieldSurge}
            title={parryWindow ? 'PARRY the incoming Siege Strike: negate it and stun the boss!' : 'Spend 50% Overdrive to restore +45% Max Shield immediately!'}
          >
            <Shield size={13} /> {parryWindow ? (activeCombat?.parried ? 'PARRY LOCKED' : 'PARRY NOW!') : 'Surge'}
          </button>
          <button
            className="baked-btn baked-btn-gold"
            style={{ padding: '5px 10px', fontSize: 12 }}
            disabled={!activeCombat}
            onClick={togglePauseCombat}
          >
            {activeCombat?.paused ? <Play size={13} /> : <Pause size={13} />} {activeCombat?.paused ? 'Resume' : 'Pause'} <span className="keycap">SPACE</span>
          </button>
          <button
            className="baked-btn baked-btn-danger"
            style={{ padding: '5px 10px', fontSize: 12 }}
            disabled={!activeCombat}
            onClick={stopCombat}
          >
            <LogOut size={13} /> Retreat
          </button>
        </div>
      </div>
    </div>
  );
};
