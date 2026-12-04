import React, { useMemo, useState } from 'react';
import {
  Compass,
  Crosshair,
  Hammer,
  Lock,
  Package,
  Pickaxe,
  Radar,
  Rocket,
  Shield,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  canScoutTile,
  computeStrongholdStats,
  createInitialPlanetStronghold,
  getStrongholdBuildingCost,
  isPlanetUnlockedForLanding,
  STRONGHOLD_BUILDING_MAP,
  STRONGHOLD_BUILDINGS,
  STRONGHOLD_PLANET_MAP,
  STRONGHOLD_PLANETS,
} from '../data/phase5Stronghold';
import { ITEMS } from '../data/skills';
import { useGameStore } from '../store/useGameStore';
import { computeDisciplineEffectsCached } from '../data/disciplineEffects';
import { StrongholdHexCanvas } from '../components/StrongholdHexCanvas';
import { ItemBakedIcon } from '../components/SkillIcon';

const BUILDABLE_STRUCTURES = STRONGHOLD_BUILDINGS.filter((b) => b.buildable);

export const StrongholdView: React.FC = () => {
  const [selectedHexKey, setSelectedHexKey] = useState<string>('0,0');

  const selectedPlanetId = useGameStore((s) => s.stronghold.selectedPlanetId);
  const colonies = useGameStore((s) => s.stronghold.colonies);
  const discoveredLore = useGameStore((s) => s.stronghold.discoveredSurfaceLore);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const skills = useGameStore((s) => s.skills);
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);

  const selectStrongholdPlanet = useGameStore((s) => s.selectStrongholdPlanet);
  const landOnPlanet = useGameStore((s) => s.landOnPlanet);
  const buildStrongholdStructure = useGameStore((s) => s.buildStrongholdStructure);
  const upgradeStrongholdStructure = useGameStore((s) => s.upgradeStrongholdStructure);
  const demolishStrongholdStructure = useGameStore((s) => s.demolishStrongholdStructure);
  const dispatchRover = useGameStore((s) => s.dispatchRover);
  const autoScoutStronghold = useGameStore((s) => s.autoScoutStronghold);
  const collectStrongholdBuffer = useGameStore((s) => s.collectStrongholdBuffer);
  const triggerStrongholdSiege = useGameStore((s) => s.triggerStrongholdSiege);
  const fireStrongholdOrbitalStrike = useGameStore((s) => s.fireStrongholdOrbitalStrike);
  const setView = useGameStore((s) => s.setView);

  const planet = STRONGHOLD_PLANET_MAP[selectedPlanetId] ?? STRONGHOLD_PLANETS[0];
  const colony = colonies[planet.id] ?? createInitialPlanetStronghold(planet.id);
  const unlocked = isPlanetUnlockedForLanding(planet, highestSectorBossCleared, skills);

  const now = Date.now();
  const stats = useMemo(() => computeStrongholdStats(colony, now, 1.0), [colony, Math.floor(now / 1000)]);
  const selectedTile = colony.tiles[selectedHexKey] ?? colony.tiles['0,0'];

  const canAfford = (crCost: number, mats: Array<{ itemId: string; qty: number }>) =>
    credits >= crCost && mats.every((m) => (inventory[m.itemId] ?? 0) >= m.qty);

  const canLand = unlocked && !colony.landed && canAfford(planet.landingCost.credits, planet.landingCost.materials);
  const activeSiege = colony.activeSiege;
  const isRepairing = colony.repairUntil > now;
  const overdriveLeftSec = Math.max(0, Math.round((colony.overdriveUntil - now) / 1000));
  const orbitalStrikeCooldownSec = activeSiege ? Math.max(0, Math.ceil((activeSiege.orbitalStrikeReadyAt - now) / 1000)) : 0;

  const rawBuffered = Math.floor(colony.exportBufferRaw);
  const refBuffered = Math.floor(colony.exportBufferRefined);

  return (
    <div
      className="stronghold-view-root"
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '8px 10px',
        overflow: 'hidden',
      }}
    >
      {/* ==================== TOP PLANETARY WORLD SELECTOR BAR ==================== */}
      <div
        data-tour="stronghold-worlds"
        className="baked-panel stronghold-world-bar"
        style={{
          padding: '7px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#38bdf8', letterSpacing: '0.07em', marginRight: 4 }}>
            PLANETARY STRONGHOLDS:
          </span>
          {STRONGHOLD_PLANETS.map((p) => {
            const pCol = colonies[p.id];
            const pUnlocked = isPlanetUnlockedForLanding(p, highestSectorBossCleared, skills);
            const active = p.id === planet.id;
            const underSiege = Boolean(pCol?.activeSiege);
            return (
              <button
                key={p.id}
                onClick={() => {
                  selectStrongholdPlanet(p.id);
                  setSelectedHexKey('0,0');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 800,
                  background: active
                    ? `linear-gradient(135deg, ${p.accent}38, rgba(12, 22, 42, 0.92))`
                    : 'rgba(10, 18, 34, 0.84)',
                  border: `1.5px solid ${underSiege ? '#f45b69' : active ? p.accent : 'rgba(56, 189, 248, 0.24)'}`,
                  color: pUnlocked ? '#ffffff' : '#94a3b8',
                  opacity: pUnlocked ? 1 : 0.72,
                }}
              >
                <img src={p.hexTileAsset} alt="" style={{ width: 18, height: 18, objectFit: 'contain' }} />
                <span>S{String(p.sectorId).padStart(2, '0')} · {p.name.split(' ')[0]}</span>
                {underSiege ? (
                  <span className="live-combat-dot" title="Siege Wave Active!" />
                ) : pCol?.landed ? (
                  <span className="live-skill-dot" title="Stronghold Active" />
                ) : !pUnlocked ? (
                  <Lock size={11} color="#94a3b8" />
                ) : null}
              </button>
            );
          })}
        </div>

        <button
          className="baked-btn baked-btn-primary"
          style={{ padding: '4px 10px', fontSize: 11.5 }}
          onClick={() => setView('starmap')}
        >
          <Compass size={12} /> Star-Map
        </button>
      </div>

      {/* ==================== PRE-LANDING ORBITAL DROP BRIEFING OR LIVE 3D HEX STRONGHOLD ==================== */}
      {!colony.landed ? (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14 }}>
          <div
            data-tour="stronghold-drop"
            className="baked-panel stronghold-drop-card"
            style={{
              maxWidth: 660,
              width: '100%',
              padding: 22,
              display: 'grid',
              gridTemplateColumns: '180px minmax(0, 1fr)',
              gap: 20,
              alignItems: 'center',
              borderColor: `${planet.accent}77`,
            }}
          >
            <div style={{ textAlign: 'center', position: 'relative' }}>
              <img
                src={planet.hexTileAsset}
                alt={planet.name}
                style={{ width: 158, height: 158, objectFit: 'contain', filter: `drop-shadow(0 12px 24px ${planet.accent}55)` }}
              />
              <img
                src="assets/baked/stronghold/bldg_command_hub.webp"
                alt="Command Lander"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '36%',
                  transform: 'translate(-50%, -50%)',
                  width: 96,
                  height: 96,
                  objectFit: 'contain',
                }}
              />
              <div style={{ fontSize: 11.5, fontWeight: 800, color: planet.accent, marginTop: 4 }}>
                SECTOR {String(planet.sectorId).padStart(2, '0')} • 37-HEX SURFACE
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div className="font-display" style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', letterSpacing: '0.04em' }}>
                  {planet.name.toUpperCase()}
                </div>
                <p className="text-justified" style={{ margin: '5px 0 0', fontSize: 13, color: '#cbd9ec', lineHeight: 1.5 }}>
                  {planet.subtitle}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12, fontWeight: 700 }}>
                <span className="melvor-well" style={{ padding: '4px 9px', display: 'inline-flex', alignItems: 'center', gap: 5, color: '#e2e8f0' }}>
                  <ItemBakedIcon itemId={planet.rawOreId} size={16} /> Ore: {ITEMS[planet.rawOreId]?.name}
                </span>
                <span className="melvor-well" style={{ padding: '4px 9px', display: 'inline-flex', alignItems: 'center', gap: 5, color: '#6ee7b7' }}>
                  <ItemBakedIcon itemId={planet.refinedAlloyId} size={16} /> Export: {ITEMS[planet.refinedAlloyId]?.name}
                </span>
              </div>

              {!unlocked ? (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 6,
                    background: 'rgba(190, 24, 54, 0.24)',
                    border: '1px solid rgba(244, 63, 94, 0.55)',
                    color: '#ffd6dc',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Lock size={14} /> Orbital Clearance Required: {planet.unlockReq.label}
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8' }}>ORBITAL DROP COST:</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 5,
                          fontSize: 12,
                          fontWeight: 800,
                          background: credits >= planet.landingCost.credits ? 'rgba(16,185,129,0.18)' : 'rgba(225,29,72,0.2)',
                          border: `1px solid ${credits >= planet.landingCost.credits ? '#34d399' : '#f43f5e'}`,
                          color: credits >= planet.landingCost.credits ? '#86efac' : '#fda4af',
                        }}
                      >
                        {planet.landingCost.credits.toLocaleString()} CR
                      </span>
                      {planet.landingCost.materials.map((m) => {
                        const have = inventory[m.itemId] ?? 0;
                        const ok = have >= m.qty;
                        return (
                          <span
                            key={m.itemId}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '3px 8px',
                              borderRadius: 5,
                              fontSize: 12,
                              fontWeight: 700,
                              background: ok ? 'rgba(16,185,129,0.18)' : 'rgba(225,29,72,0.2)',
                              border: `1px solid ${ok ? '#34d399' : '#f43f5e'}`,
                              color: ok ? '#86efac' : '#fda4af',
                            }}
                          >
                            <ItemBakedIcon itemId={m.itemId} size={15} />
                            {m.qty}× {ITEMS[m.itemId]?.name} ({have.toLocaleString()})
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    className="baked-btn baked-btn-gold"
                    disabled={!canLand}
                    onClick={() => landOnPlanet(planet.id)}
                    style={{ padding: '10px 16px', fontSize: 14, fontWeight: 800, marginTop: 4 }}
                  >
                    <Rocket size={15} /> LAUNCH ORBITAL DROP — ESTABLISH STRONGHOLD
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.85fr) minmax(290px, 1fr)',
            gap: 10,
            overflow: 'hidden',
          }}
        >
          {/* ==================== LEFT: PANORAMIC 3D ISOMETRIC HEX MAP + LIVE TELEMETRY & SIEGE ==================== */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
            {/* Compact Colony KPI Strip */}
            <div
              data-tour="stronghold-kpi"
              className="baked-panel stronghold-kpi-bar"
              style={{
                padding: '6px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: stats.powerProduced >= stats.powerConsumed ? '#fde047' : '#fda4af' }}>
                  <Zap size={13} /> Power: {stats.powerProduced}/{stats.powerConsumed} ({Math.round(stats.powerEfficiency * 100)}%)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#cbd5e1' }}>
                  <Pickaxe size={13} color={planet.accent} /> +{stats.rawPerMin.toFixed(1)}/m Ore • +{stats.refinedPerMin.toFixed(1)}/m Alloy
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: stats.hasElevator ? '#c4b5fd' : '#94a3b8' }}>
                  <TrendingUp size={13} /> {stats.hasElevator ? `+${stats.exportCreditsPerHr.toLocaleString()} CR/hr Export` : 'Build Elevator for Auto-Export'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#38bdf8' }}>
                  <Shield size={13} /> {stats.maxShield} SHD • {stats.defenseDps} DPS
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#34d399' }}>
                  <Radar size={13} /> {stats.revealedCount}/{stats.totalTiles} Explored
                </span>
              </div>
              {overdriveLeftSec > 0 && (
                <span style={{ color: '#f6c445', fontWeight: 800 }}>
                  ✦ +25% OVERDRIVE ({Math.floor(overdriveLeftSec / 60)}m {overdriveLeftSec % 60}s)
                </span>
              )}
            </div>

            {/* Interactive 3D Isometric Blender Hex Canvas */}
            <div
              data-tour="stronghold-hex"
              className="baked-panel"
              style={{
                flex: 1,
                minHeight: 260,
                position: 'relative',
                padding: 4,
                overflow: 'hidden',
              }}
            >
              <StrongholdHexCanvas
                planetId={planet.id}
                selectedHexKey={selectedHexKey}
                onSelectHex={setSelectedHexKey}
              />

              {/* Top-Left World Badge */}
              <div
                style={{
                  position: 'absolute',
                  left: 12,
                  top: 10,
                  padding: '5px 10px',
                  borderRadius: 8,
                  background: 'rgba(6, 12, 24, 0.80)',
                  border: `1px solid ${planet.accent}66`,
                  pointerEvents: 'none',
                }}
              >
                <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#ffffff' }}>
                  {planet.name.toUpperCase()}
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                  Click any hex to build, upgrade, or send Recon Rover • Vaults: {colony.rover.vaultsExcavated}/3 (+{colony.rover.vaultsExcavated * 10}% Output)
                </div>
              </div>

              {/* Active Siege Banner Overlay on Top-Right of Hex Canvas */}
              {activeSiege && (
                <div
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 10,
                    padding: '7px 12px',
                    borderRadius: 8,
                    background: 'rgba(28, 8, 16, 0.92)',
                    border: '1.5px solid #f45b69',
                    minWidth: 220,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: '#fda4af' }}>
                    <span>SIEGE WAVE #{activeSiege.waveNumber}</span>
                    <span>{activeSiege.raidersRemaining}/{activeSiege.totalRaiders} Raiders</span>
                  </div>
                  <div style={{ marginTop: 4, height: 6, borderRadius: 3, background: 'rgba(15,23,42,0.9)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.max(0, Math.min(100, (activeSiege.strongholdShield / Math.max(1, activeSiege.strongholdMaxShield)) * 100))}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#bae6fd', marginTop: 3 }}>
                    <span>Shield: {Math.round(activeSiege.strongholdShield)}/{activeSiege.strongholdMaxShield}</span>
                    <span>Raider HP: {Math.round(activeSiege.raiderHp)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Tactical Command Strip (Rover Auto-Scout + Silo Collect + Base Siege Defense) */}
            <div
              className="baked-panel stronghold-action-bar"
              style={{
                padding: '7px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="baked-btn baked-btn-primary"
                  disabled={Boolean(colony.rover.mission) || (stats.revealedCount >= stats.totalTiles && colony.rover.vaultsExcavated >= 3)}
                  onClick={() => autoScoutStronghold(planet.id)}
                  style={{ padding: '5px 11px', fontSize: 12 }}
                >
                  <Radar size={13} />
                  {colony.rover.mission
                    ? `Rover ${colony.rover.mission.mode === 'excavate' ? 'Excavating' : 'Scouting'} (${Math.round((colony.rover.mission.elapsed / Math.max(0.1, colony.rover.mission.duration)) * 100)}%)`
                    : 'Auto-Scout Frontier'}
                </button>

                <button
                  className="baked-btn baked-btn-gold"
                  disabled={rawBuffered <= 0 && refBuffered <= 0}
                  onClick={() => collectStrongholdBuffer(planet.id)}
                  style={{ padding: '5px 11px', fontSize: 12 }}
                >
                  <Package size={13} /> Collect Silo ({rawBuffered} Ore • {refBuffered} Alloy)
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {activeSiege ? (
                  <button
                    className="baked-btn baked-btn-gold"
                    disabled={orbitalStrikeCooldownSec > 0}
                    onClick={() => fireStrongholdOrbitalStrike(planet.id)}
                    style={{ padding: '5px 12px', fontSize: 12, boxShadow: orbitalStrikeCooldownSec === 0 ? '0 0 14px rgba(246,196,69,0.55)' : undefined }}
                  >
                    <Crosshair size={13} />
                    {orbitalStrikeCooldownSec > 0 ? `Orbital Strike (${orbitalStrikeCooldownSec}s)` : 'FIRE ORBITAL BOMBARDMENT!'}
                  </button>
                ) : isRepairing ? (
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#fda4af' }}>
                    Shield Auto-Repair: {Math.ceil((colony.repairUntil - now) / 1000)}s
                  </span>
                ) : (
                  <>
                    <span style={{ fontSize: 11.5, color: '#cbd5e1', fontWeight: 700 }}>
                      Threat: <strong style={{ color: colony.siegeThreat >= 70 ? '#f45b69' : '#f6c445' }}>{Math.floor(colony.siegeThreat)}%</strong> • Waves Cleared: {colony.siegeWavesCleared}
                    </span>
                    <button
                      className="baked-btn baked-btn-danger"
                      onClick={() => triggerStrongholdSiege(planet.id)}
                      style={{ padding: '5px 11px', fontSize: 12 }}
                      title="Summon a Raider Siege Wave right now to test your turrets & earn +25% Export Overdrive!"
                    >
                      <Crosshair size={13} /> Defend Wave #{colony.siegeWavesCleared + 1}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ==================== RIGHT: SELECTED HEX INSPECTOR & 3D ARCHITECTURAL BUILDER ==================== */}
          <div
            data-tour="stronghold-inspector"
            className="baked-panel stronghold-inspector"
            style={{
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              overflowY: 'auto',
              minHeight: 0,
            }}
          >
            {selectedTile && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(56,189,248,0.2)', paddingBottom: 8 }}>
                  <div>
                    <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#ffffff' }}>
                      HEX ({selectedTile.q}, {selectedTile.r}) —{' '}
                      {!selectedTile.revealed
                        ? 'UNCHARTED FOG'
                        : selectedTile.building
                        ? STRONGHOLD_BUILDING_MAP[selectedTile.building.kind].name.toUpperCase()
                        : selectedTile.feature === 'ore_vein'
                        ? 'RICH MINERAL OUTCROP'
                        : selectedTile.feature === 'thermal_vent'
                        ? 'GEOTHERMAL VENT'
                        : selectedTile.feature === 'ancient_vault'
                        ? 'ANCIENT PRECURSOR VAULT'
                        : 'OPEN PLATEAU'}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#9fb4d1', marginTop: 2 }}>
                      {!selectedTile.revealed
                        ? 'Dispatch your Surface Recon Rover to clear Fog of War.'
                        : selectedTile.feature === 'ore_vein'
                        ? 'Bonus: +75% Deep-Core Extractor yield on this tile!'
                        : selectedTile.feature === 'thermal_vent'
                        ? 'Bonus: +80% Fusion Reactor power output on this tile!'
                        : selectedTile.feature === 'ancient_vault'
                        ? selectedTile.vaultClaimed
                          ? 'Excavated! Permanently grants +10% Stronghold Output.'
                          : 'Unclaimed Precursor Vault — send Rover to excavate Lore, RP & +10% Output!'
                        : 'Level ground ready for Stronghold infrastructure.'}
                    </div>
                  </div>
                </div>

                {/* Case 1: Unrevealed Fog-of-War Tile */}
                {!selectedTile.revealed && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', padding: '14px 6px', textAlign: 'center' }}>
                    <img src="assets/baked/stronghold/unit_rover.webp" alt="Recon Rover" style={{ width: 92, height: 92, objectFit: 'contain' }} />
                    {canScoutTile(colony, selectedTile.key) ? (
                      <button
                        className="baked-btn baked-btn-primary"
                        disabled={Boolean(colony.rover.mission)}
                        onClick={() => dispatchRover(planet.id, selectedTile.key)}
                        style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                      >
                        <Radar size={14} /> Dispatch Recon Rover ({stats.roverScanSec}s)
                      </button>
                    ) : (
                      <div style={{ fontSize: 12, color: '#fda4af', fontWeight: 700 }}>
                        Scout an adjacent revealed hex first so your Rover can reach this sector!
                      </div>
                    )}
                  </div>
                )}

                {/* Case 2: Revealed Ancient Precursor Vault */}
                {selectedTile.revealed && selectedTile.feature === 'ancient_vault' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img src="assets/baked/stronghold/feat_ancient_vault.webp" alt="Vault" style={{ width: 76, height: 76, objectFit: 'contain' }} />
                      <div style={{ fontSize: 12.5, color: '#fde68a', fontWeight: 700 }}>
                        {selectedTile.vaultClaimed ? 'VAULT ARCHIVE DECODED (+10% Colony Output)' : 'SEALED PRECURSOR ARCHIVE'}
                      </div>
                    </div>
                    {!selectedTile.vaultClaimed ? (
                      <button
                        className="baked-btn baked-btn-gold"
                        disabled={Boolean(colony.rover.mission)}
                        onClick={() => dispatchRover(planet.id, selectedTile.key)}
                        style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                      >
                        <Sparkles size={14} /> Excavate Ancient Vault ({(stats.roverScanSec * 1.45).toFixed(1)}s)
                      </button>
                    ) : discoveredLore.includes(planet.surfaceLoreId) ? (
                      <div className="melvor-well" style={{ padding: 10 }}>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#f6c445', marginBottom: 4 }}>{planet.surfaceLoreTitle}</div>
                        <p className="text-justified" style={{ margin: 0, fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>
                          {planet.surfaceLoreText}
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Case 3: Existing Stronghold Building (Inspect, Upgrade Lv 1..5, Dismantle) */}
                {selectedTile.revealed && selectedTile.building && (() => {
                  const b = selectedTile.building;
                  const def = STRONGHOLD_BUILDING_MAP[b.kind];
                  const nextLvl = b.level + 1;
                  const isMax = b.level >= def.maxLevel;
                  const upCost = !isMax ? getStrongholdBuildingCost(planet, b.kind, nextLvl, computeDisciplineEffectsCached(skills).citadelCostMult) : null;
                  const okUp = upCost ? canAfford(upCost.credits, upCost.materials) : false;
                  const bonus = stats.tileBonuses[selectedTile.key];

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={def.asset} alt={def.name} style={{ width: 82, height: 82, objectFit: 'contain' }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 800, color: def.accent }}>
                            Level {b.level} / {def.maxLevel} • {def.powerDelta > 0 ? `+${def.powerDelta * b.level} Power` : `${def.powerDelta * b.level} Power`}
                          </div>
                          <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 3 }}>{def.description}</div>
                          <div style={{ fontSize: 11.5, color: '#7dd3fc', marginTop: 4 }}>{def.adjacencyHint}</div>
                        </div>
                      </div>

                      {bonus && bonus.labels.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {bonus.labels.map((lbl, i) => (
                            <span
                              key={i}
                              style={{
                                fontSize: 11,
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: 4,
                                background: 'rgba(52, 211, 153, 0.18)',
                                border: '1px solid rgba(52, 211, 153, 0.48)',
                                color: '#6ee7b7',
                              }}
                            >
                              ✦ {lbl}
                            </span>
                          ))}
                        </div>
                      )}

                      {!isMax && upCost ? (
                        <div className="melvor-well" style={{ padding: 9, display: 'flex', flexDirection: 'column', gap: 7 }}>
                          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f6c445' }}>UPGRADE TO LEVEL {nextLvl}:</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 11.5, fontWeight: 700 }}>
                            <span style={{ color: credits >= upCost.credits ? '#86efac' : '#fda4af' }}>
                              {upCost.credits.toLocaleString()} CR
                            </span>
                            {upCost.materials.map((m) => {
                              const have = inventory[m.itemId] ?? 0;
                              return (
                                <span key={m.itemId} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: have >= m.qty ? '#86efac' : '#fda4af' }}>
                                  • <ItemBakedIcon itemId={m.itemId} size={14} /> {m.qty}× {ITEMS[m.itemId]?.name} ({have})
                                </span>
                              );
                            })}
                          </div>
                          <button
                            className="baked-btn baked-btn-gold"
                            disabled={!okUp}
                            onClick={() => upgradeStrongholdStructure(planet.id, selectedTile.key)}
                            style={{ width: '100%', padding: '7px 10px', fontSize: 12.5 }}
                          >
                            <Hammer size={13} /> Upgrade to Lv {nextLvl}
                          </button>
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#f6c445', textAlign: 'center' }}>★ MAX LEVEL REACHED</div>
                      )}

                      {b.kind !== 'command_hub' && (
                        <button
                          className="baked-btn baked-btn-danger"
                          onClick={() => demolishStrongholdStructure(planet.id, selectedTile.key)}
                          style={{ width: '100%', padding: '6px 10px', fontSize: 12 }}
                        >
                          <Trash2 size={12} /> Dismantle (50% Refund)
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* Case 4: Empty Revealed Buildable Hex — 3D Stronghold Structure Catalog */}
                {selectedTile.revealed && !selectedTile.building && selectedTile.feature !== 'ancient_vault' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.05em' }}>
                      CONSTRUCT STRONGHOLD MODULE:
                    </div>
                    {BUILDABLE_STRUCTURES.map((def) => {
                      const cost = getStrongholdBuildingCost(planet, def.kind, 1, computeDisciplineEffectsCached(skills).citadelCostMult);
                      const ok = canAfford(cost.credits, cost.materials);
                      const recommended = def.preferredFeature && def.preferredFeature === selectedTile.feature;
                      return (
                        <div
                          key={def.kind}
                          className="baked-card"
                          style={{
                            padding: '8px 9px',
                            display: 'grid',
                            gridTemplateColumns: '54px minmax(0, 1fr)',
                            gap: 9,
                            alignItems: 'center',
                            borderLeft: `3px solid ${recommended ? '#f6c445' : def.accent}`,
                            background: recommended ? 'rgba(246, 196, 69, 0.08)' : undefined,
                          }}
                        >
                          <img src={def.asset} alt={def.name} style={{ width: 52, height: 52, objectFit: 'contain' }} />
                          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                              <span className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#ffffff' }}>
                                {def.shortName}
                                {recommended && <span style={{ color: '#f6c445', marginLeft: 5, fontSize: 10.5 }}>★ IDEAL</span>}
                              </span>
                              <span style={{ fontSize: 11, fontWeight: 800, color: def.powerDelta > 0 ? '#fde047' : '#94a3b8' }}>
                                {def.powerDelta > 0 ? `+${def.powerDelta} PWR` : `${def.powerDelta} PWR`}
                              </span>
                            </div>
                            <div style={{ fontSize: 11, color: '#cbd5e1', lineHeight: 1.35 }}>{def.adjacencyHint}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 11, fontWeight: 700, marginTop: 2 }}>
                              <span style={{ color: credits >= cost.credits ? '#86efac' : '#fda4af' }}>
                                {cost.credits.toLocaleString()} CR
                              </span>
                              {cost.materials.map((m) => {
                                const have = inventory[m.itemId] ?? 0;
                                return (
                                  <span key={m.itemId} style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: have >= m.qty ? '#86efac' : '#fda4af' }}>
                                    • <ItemBakedIcon itemId={m.itemId} size={13} /> {m.qty}× ({have})
                                  </span>
                                );
                              })}
                            </div>
                            <button
                              className={`baked-btn ${recommended ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                              disabled={!ok}
                              onClick={() => buildStrongholdStructure(planet.id, selectedTile.key, def.kind)}
                              style={{ marginTop: 4, padding: '4px 8px', fontSize: 11.5, width: '100%' }}
                            >
                              <Hammer size={11} /> Build {def.shortName}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
