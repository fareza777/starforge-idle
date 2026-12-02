import React from 'react';
import { Swords, Shield, Lock, Skull, Pause, Play, Wrench, LogOut, Target, Zap } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ENEMY_MAP, SECTORS } from '../data/combat';
import { ITEMS } from '../data/skills';
import { HULL_TIERS } from '../data/shipEvolution';
import { BakedProgressBar } from '../components/BakedProgressBar';
import { ItemBakedIcon } from '../components/SkillIcon';
import { CombatArenaCanvas } from '../components/CombatArenaCanvas';
import { CombatStance, CombatStyle } from '../types/game';

const REPAIR_IDS = ['emergency_sealant', 'patch_gel', 'nano_repair_kit', 'cryo_med_pack', 'aether_regen_pack', 'sovereign_nanites', 'omega_repair_swarm'];

export const CombatView: React.FC = () => {
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);
  const selectSector = useGameStore((s) => s.selectSector);
  const activeCombat = useGameStore((s) => s.activeCombat);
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

  const sector = SECTORS.find((s) => s.id === selectedSectorId) ?? SECTORS[0];
  const shipStats = getShipComputedStats();
  const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, ship.hullTier - 1)];
  const activeEnemy = activeCombat ? ENEMY_MAP[activeCombat.enemyId] : null;
  const now = Date.now();

  const pPulse = Boolean(activeCombat && activeCombat.playerPulseUntil > now);
  const pProg = activeCombat ? activeCombat.playerAttackElapsed / Math.max(0.1, activeCombat.playerAttackInterval) : 0;
  const ePulse = Boolean(activeCombat && activeCombat.enemyPulseUntil > now);
  const eProg = activeCombat ? activeCombat.enemyAttackElapsed / Math.max(0.1, activeCombat.enemyAttackInterval) : 0;

  const repairDef = ITEMS[equippedRepairItemId];
  const repairQty = inventory[equippedRepairItemId] ?? 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 10, gap: 10, overflow: 'hidden' }}>
      {/* TOP DUAL MIRRORED COMBATANT BARS */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="baked-panel" style={{ padding: '8px 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
            <span className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#38bdf8' }}>
              {hullDef.name} <span style={{ color: '#cbd5e1', fontSize: 13 }}>• Combat Lv {shipStats.combatLevel}</span>
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#6ee7b7' }}>
              HP {Math.round(ship.currentHp)}/{shipStats.maxHp} • SHD {Math.round(ship.currentShield)}/{shipStats.maxShield}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 6 }}>
            <BakedProgressBar progress={ship.currentHp / Math.max(1, shipStats.maxHp)} color="#34d399" label={`HULL ${Math.round((ship.currentHp / Math.max(1, shipStats.maxHp)) * 100)}%`} height={20} />
            <BakedProgressBar progress={ship.currentShield / Math.max(1, shipStats.maxShield)} color="#38bdf8" label={`SHIELD ${Math.round((ship.currentShield / Math.max(1, shipStats.maxShield)) * 100)}%`} height={20} />
          </div>
          <BakedProgressBar
            progress={pProg}
            isCompletePulse={pPulse}
            color="#f6c445"
            label={activeCombat ? (pPulse ? '100% VOLLEY FIRED!' : `${combatStyle.toUpperCase()} VOLLEY (${(pProg * 100).toFixed(0)}%)`) : 'WEAPONS STANDBY'}
            rightLabel={`${shipStats.attackInterval.toFixed(2)}s`}
            height={20}
          />
        </div>

        <div className={activeEnemy?.isBoss ? 'baked-panel-danger' : 'baked-panel'} style={{ padding: '8px 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
            <span className="font-display" style={{ fontSize: 18, fontWeight: 700, color: activeEnemy?.isBoss ? '#f6c445' : '#fda4af' }}>
              {activeEnemy ? `${activeEnemy.name} (Lv ${activeEnemy.level})` : 'No Hostile Locked'}
            </span>
            {activeEnemy?.isBoss && activeEnemy.phases && activeCombat && (
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'rgba(244,91,105,0.34)', border: '1px solid #f45b69', color: '#fde047', fontWeight: 700 }}>
                {activeEnemy.phases[activeCombat.enemyPhaseIndex]}
              </span>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 6 }}>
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
                    ? `WARPING IN (${activeCombat.respawnTimer.toFixed(1)}s)`
                    : `HP ${Math.round(activeCombat.enemyHp)} / ${activeCombat.enemyMaxHp}`
                  : 'SELECT TARGET'
              }
              height={20}
            />
            <BakedProgressBar
              progress={activeCombat ? activeCombat.enemyShield / Math.max(1, activeCombat.enemyMaxShield) : 0}
              color="#c084fc"
              label={activeCombat ? `SHD ${Math.round(activeCombat.enemyShield)} / ${activeCombat.enemyMaxShield}` : '—'}
              height={20}
            />
          </div>
          <BakedProgressBar
            progress={eProg}
            isCompletePulse={ePulse}
            color="#f45b69"
            label={activeCombat ? (ePulse ? '100% HOSTILE FIRE!' : `INCOMING ATTACK (${(eProg * 100).toFixed(0)}%)`) : 'NO TARGET'}
            rightLabel={activeCombat ? `${activeCombat.enemyAttackInterval.toFixed(2)}s` : ''}
            height={20}
          />
        </div>
      </div>

      {/* MIDDLE: LEFT SECTORS + CENTER KINETIC SPACE BATTLE ARENA + RIGHT LOADOUT */}
      <div className="combat-mid-grid">
        {/* Left Panel: 25 Sectors + Sequential Enemy Progression */}
        <div className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#38bdf8' }}>
              25 GALACTIC SECTORS
            </span>
            <span style={{ fontSize: 12, color: '#f6c445', fontWeight: 700 }}>Bosses: {highestSectorBossCleared}/25</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4, maxHeight: 132, overflowY: 'auto', paddingRight: 2 }}>
            {SECTORS.map((s) => {
              const secUnlocked = s.id === 1 || highestSectorBossCleared >= s.id - 1;
              const active = s.id === sector.id;
              return (
                <button
                  key={s.id}
                  onClick={() => selectSector(s.id)}
                  style={{
                    padding: '5px 0',
                    borderRadius: 4,
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: active ? 'rgba(56,189,248,0.34)' : secUnlocked ? 'rgba(22,33,54,0.9)' : 'rgba(12,18,30,0.75)',
                    border: `1.5px solid ${active ? '#38bdf8' : secUnlocked ? 'rgba(148,178,214,0.32)' : 'rgba(148,178,214,0.14)'}`,
                    color: active ? '#ffffff' : secUnlocked ? '#e2e8f0' : '#94a3b8',
                  }}
                >
                  S{String(s.id).padStart(2, '0')}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 13, color: '#e2e8f0', padding: '7px 9px', borderRadius: 6, background: 'rgba(8,14,26,0.78)' }}>
            <strong style={{ color: '#f6c445', fontSize: 14.5 }}>{sector.name}</strong>
            <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 2 }}>{sector.dangerLevel}</div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 2 }}>
            {sector.enemies.map((en) => {
              const unlocked = isEnemyUnlocked(en.id);
              const kills = enemyKillCounts[en.id] ?? 0;
              const fighting = activeCombat?.enemyId === en.id;

              return (
                <div
                  key={en.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 9px',
                    borderRadius: 7,
                    background: fighting
                      ? 'rgba(244,91,105,0.26)'
                      : en.isBoss
                      ? 'rgba(246,196,69,0.15)'
                      : 'rgba(20,30,50,0.85)',
                    border: `1.5px solid ${
                      fighting ? '#f45b69' : en.isBoss ? 'rgba(246,196,69,0.55)' : unlocked ? 'rgba(148,178,214,0.26)' : 'rgba(148,178,214,0.12)'
                    }`,
                    opacity: unlocked ? 1 : 0.65,
                  }}
                >
                  <img src={en.asset} alt={en.name} style={{ width: 38, height: 38, objectFit: 'contain' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: en.isBoss ? '#f6c445' : '#ffffff', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {en.isBoss && <Skull size={14} color="#f6c445" />}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{en.name}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                      Lv {en.level} • HP {en.maxHp.toLocaleString()} • Kills: {kills}
                    </div>
                  </div>
                  {unlocked ? (
                    <button
                      className={`baked-btn ${fighting ? 'baked-btn-danger' : en.isBoss ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => (fighting ? stopCombat() : startCombat(en.id))}
                    >
                      {fighting ? 'Stop' : en.isBoss ? 'Boss' : 'Fight'}
                    </button>
                  ) : (
                    <span title="Defeat previous enemy first" style={{ color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 3, fontSize: 11.5, fontWeight: 600 }}>
                      <Lock size={13} /> Locked
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER: UNBOXED FLOATING KINETIC 60FPS SPACE BATTLE ARENA OVER PAINTED NEBULA */}
        <div className="combat-arena-cell" style={{ position: 'relative', overflow: 'hidden', borderRadius: 10 }}>
          <CombatArenaCanvas />
          {/* Sleek Non-Obstructive Top-Edge Respawn / Warp-In Status Pill (never blocks ships!) */}
          {activeCombat && activeCombat.respawnTimer > 0 && (
            <div
              style={{
                position: 'absolute',
                top: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                padding: '6px 16px',
                borderRadius: 99,
                background: 'rgba(17, 21, 29, 0.90)',
                border: '1.5px solid #e0ad42',
                boxShadow: '0 6px 20px rgba(0,0,0,0.6)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
              }}
            >
              <span className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#f2c94c', letterSpacing: '0.06em' }}>
                HOSTILE ELIMINATED
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#32c5d8' }}>
                Next Contact in {activeCombat.respawnTimer.toFixed(1)}s
              </span>
            </div>
          )}
          {!activeCombat && (
            <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', padding: '7px 16px', borderRadius: 99, background: 'rgba(17,21,29,0.88)', border: '1.5px solid rgba(50,197,216,0.45)', fontSize: 13, fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap' }}>
              Select an unlocked target on the left to launch live space combat
            </div>
          )}
        </div>

        {/* Right Panel: Tactical Loadout, Directives, Bounty Contract & Enemy Drops */}
        <div className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto' }}>
          <div>
            <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#38bdf8', marginBottom: 5 }}>
              WEAPON STYLE &amp; STANCE
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginBottom: 6 }}>
              {(['kinetic', 'energy', 'ordnance', 'drone'] as CombatStyle[]).map((st) => (
                <button
                  key={st}
                  onClick={() => setCombatStyle(st)}
                  style={{
                    padding: '6px 2px',
                    borderRadius: 5,
                    fontSize: 12,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    background: combatStyle === st ? 'rgba(56,189,248,0.34)' : 'rgba(20,30,50,0.85)',
                    border: `1.5px solid ${combatStyle === st ? '#38bdf8' : 'rgba(148,178,214,0.26)'}`,
                    color: '#ffffff',
                  }}
                >
                  {st}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              {(['balanced', 'overcharge', 'defensive', 'evasive'] as CombatStance[]).map((stn) => (
                <button
                  key={stn}
                  onClick={() => setCombatStance(stn)}
                  style={{
                    padding: '5px 2px',
                    borderRadius: 5,
                    fontSize: 11.5,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    background: combatStance === stn ? 'rgba(246,196,69,0.28)' : 'rgba(20,30,50,0.85)',
                    border: `1.5px solid ${combatStance === stn ? '#f6c445' : 'rgba(148,178,214,0.22)'}`,
                    color: combatStance === stn ? '#fde047' : '#d4e0ef',
                  }}
                >
                  {stn}
                </button>
              ))}
            </div>
          </div>

          <div style={{ padding: 8, borderRadius: 6, background: 'rgba(8,14,26,0.78)', border: '1px solid rgba(148,178,214,0.22)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
              <span style={{ fontWeight: 700, color: '#f6c445', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Zap size={13} /> DIRECTIVES
              </span>
              <span style={{ color: '#cbd5e1', fontWeight: 600 }}>Cells: {(inventory.solar_cell_charge ?? 0).toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {(
                [
                  ['precisionLock', 'Precision Lock (+18% Attack)'],
                  ['aegisHarmonic', 'Aegis Harmonic (+Shield Regen)'],
                  ['salvageOverride', 'Salvage Override (+25% Loot)'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', color: directives[k] ? '#ffffff' : '#cbd5e1' }}>
                  <input type="checkbox" checked={directives[k]} onChange={() => toggleDirective(k)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div style={{ padding: 8, borderRadius: 6, background: 'rgba(246,196,69,0.12)', border: '1.5px solid rgba(246,196,69,0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#f6c445', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Target size={14} /> BOUNTY CONTRACT
              </span>
              <span style={{ fontSize: 12, color: '#6ee7b7', fontWeight: 800 }}>+{bounty.rewardCredits.toLocaleString()} CR</span>
            </div>
            <div style={{ fontSize: 12.5, color: '#ffffff', marginBottom: 6 }}>
              Eliminate {ENEMY_MAP[bounty.enemyId]?.name}: <strong>{bounty.currentCount}/{bounty.targetCount}</strong>
            </div>
            <button
              className="baked-btn baked-btn-primary"
              style={{ width: '100%', padding: '4px 8px', fontSize: 12 }}
              disabled={!isEnemyUnlocked(bounty.enemyId)}
              onClick={() => startCombat(bounty.enemyId)}
            >
              Jump To Target
            </button>
          </div>

          {activeEnemy && (
            <div style={{ padding: 8, borderRadius: 6, background: 'rgba(8,14,26,0.78)', border: '1px solid rgba(148,178,214,0.2)', fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 700, color: '#ffffff' }}>TARGET DROPS</span>
                <span style={{ color: '#38bdf8', fontWeight: 700 }}>Weak: {activeEnemy.weakness.toUpperCase()}</span>
              </div>
              {activeEnemy.drops.map((d) => (
                <div key={d.itemId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, fontWeight: 600, color: ITEMS[d.itemId]?.color ?? '#f8fafc', marginTop: 3 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ItemBakedIcon itemId={d.itemId} size={18} />
                    {ITEMS[d.itemId]?.name ?? d.itemId} ({d.minQty}–{d.maxQty})
                  </span>
                  <span>{Math.round(d.chance * 100)}%</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, fontSize: 12.5, color: '#d4e0ef', fontWeight: 600 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Swords size={13} color="#fda4af" /> ATK: <strong style={{ color: '#ffffff' }}>{shipStats.attackPower}</strong></span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Shield size={13} color="#38bdf8" /> DEF: <strong style={{ color: '#ffffff' }}>{shipStats.defense}</strong></span>
            <span>Crit: <strong style={{ color: '#f6c445' }}>{(shipStats.critChance * 100).toFixed(0)}%</strong></span>
            <span>Regen: <strong style={{ color: '#38bdf8' }}>+{shipStats.shieldRegenPerSec}/s</strong></span>
          </div>
        </div>
      </div>

      {/* BOTTOM COMBAT ACTION BAR */}
      <div className="baked-panel" style={{ padding: '7px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="baked-btn baked-btn-primary" disabled={repairQty <= 0} onClick={manualRepair}>
            <Wrench size={14} /> Repair +{repairDef?.healAmount ?? 0} ({repairQty}) <span className="keycap">ENTER</span>
          </button>
          <select
            value={equippedRepairItemId}
            onChange={(e) => setEquippedRepairItem(e.target.value)}
            style={{ background: '#131f36', color: '#ffffff', border: '1.5px solid rgba(148,178,214,0.38)', borderRadius: 6, padding: '6px 10px', fontSize: 12.5, fontWeight: 600 }}
          >
            {REPAIR_IDS.map((id) => (
              <option key={id} value={id}>
                {ITEMS[id]?.name} ({inventory[id] ?? 0})
              </option>
            ))}
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: '#e2e8f0' }}>
            <span>Auto-Repair &lt; {autoRepairThresholdPct}%</span>
            <input type="range" min={15} max={85} value={autoRepairThresholdPct} onChange={(e) => setAutoRepairThreshold(Number(e.target.value))} style={{ width: 84 }} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <button
            className="baked-btn baked-btn-gold"
            disabled={!activeCombat || activeCombat.respawnTimer > 0 || overdriveCharge < 100}
            onClick={triggerCombatOverdrive}
            title="Fire a devastating 3.6× Overdrive Barrage salvo!"
            style={{ boxShadow: overdriveCharge >= 100 && activeCombat ? '0 0 16px rgba(246,196,69,0.55)' : undefined }}
          >
            <Zap size={14} /> {overdriveCharge >= 100 ? 'OVERDRIVE 3.6×!' : `Overdrive ${Math.floor(overdriveCharge)}%`}
          </button>
          <button
            className="baked-btn baked-btn-primary"
            disabled={overdriveCharge < 50}
            onClick={triggerShieldSurge}
            title="Spend 50% Overdrive to restore +45% Max Shield immediately!"
          >
            <Shield size={14} /> Surge
          </button>
          <button className="baked-btn baked-btn-gold" disabled={!activeCombat} onClick={togglePauseCombat}>
            {activeCombat?.paused ? <Play size={14} /> : <Pause size={14} />} {activeCombat?.paused ? 'Resume' : 'Pause'} <span className="keycap">SPACE</span>
          </button>
          <button className="baked-btn baked-btn-danger" disabled={!activeCombat} onClick={stopCombat}>
            <LogOut size={14} /> Retreat
          </button>
        </div>
      </div>
    </div>
  );
};
