import React, { useState } from 'react';
import { Crosshair, Lock, Navigation, Pickaxe, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react';
import { SECTORS } from '../data/combat';
import { useGameStore } from '../store/useGameStore';
import { HULL_TIERS } from '../data/shipEvolution';

// Hand-crafted 12-Sector Galactic Constellation Coordinates (% in SVG viewBox 1000 x 560)
const SECTOR_COORDS: Record<number, { x: number; y: number }> = {
  1: { x: 95, y: 390 },
  2: { x: 185, y: 245 },
  3: { x: 265, y: 395 },
  4: { x: 345, y: 155 },
  5: { x: 435, y: 320 },
  6: { x: 515, y: 135 },
  7: { x: 585, y: 385 },
  8: { x: 665, y: 225 },
  9: { x: 745, y: 375 },
  10: { x: 805, y: 145 },
  11: { x: 875, y: 295 },
  12: { x: 925, y: 115 },
};

/**
 * SIGNATURE INTERACTIVE 12-SECTOR GALACTIC STAR-MAP:
 * Original sci-fi centerpiece letting commanders chart jump-lanes, warp their flagship
 * across 12 star systems, inspect enemy & Sector Boss rosters, and jump straight into
 * Sector Combat or Extraction Ops!
 */
export const StarMapView: React.FC = () => {
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const enemyKillCounts = useGameStore((s) => s.enemyKillCounts);
  const ship = useGameStore((s) => s.ship);
  const isEnemyUnlocked = useGameStore((s) => s.isEnemyUnlocked);
  const selectSector = useGameStore((s) => s.selectSector);
  const startCombat = useGameStore((s) => s.startCombat);
  const setView = useGameStore((s) => s.setView);
  const selectSkill = useGameStore((s) => s.selectSkill);

  const isSectorUnlocked = (sectorId: number) => sectorId === 1 || sectorId <= highestSectorBossCleared + 1;

  const [inspectedId, setInspectedId] = useState<number>(selectedSectorId);
  const [warpFlash, setWarpFlash] = useState<string | null>(null);

  const inspectedSector = SECTORS.find((s) => s.id === inspectedId) ?? SECTORS[0];
  const unlocked = isSectorUnlocked(inspectedSector.id);
  const bossCleared = inspectedSector.id <= highestSectorBossCleared;
  const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, ship.hullTier - 1)];

  const handleWarpToSector = (sectorId: number) => {
    if (!isSectorUnlocked(sectorId)) return;
    selectSector(sectorId);
    setInspectedId(sectorId);
    const sec = SECTORS.find((s) => s.id === sectorId);
    setWarpFlash(`WARP JUMP COMPLETE → SECTOR ${String(sectorId).padStart(2, '0')} (${sec?.name ?? ''})`);
    window.setTimeout(() => setWarpFlash(null), 2200);
  };

  const handleDeployCombat = () => {
    if (!unlocked) return;
    selectSector(inspectedSector.id);
    // Find highest unlocked enemy in this sector
    const unlockedEnemies = inspectedSector.enemies.filter((e) => isEnemyUnlocked(e.id));
    const target = unlockedEnemies[unlockedEnemies.length - 1] ?? inspectedSector.enemies[0];
    if (target) startCombat(target.id);
    else setView('combat');
  };

  return (
    <div className="starmap-grid">
      {/* ==================== LEFT: INTERACTIVE 12-SECTOR STAR CHART ==================== */}
      <div className="baked-panel" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: '#ffffff', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Navigation size={16} color="#22d3ee" /> HORIZON PROTOCOL • GALACTIC STAR-MAP
            </div>
            <div style={{ fontSize: 11.5, color: '#9fb4d1' }}>
              Click any star system to inspect threats, boss clearances, and initiate FTL Warp Jumps.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                background: 'rgba(14, 165, 233, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.40)',
                fontSize: 11,
                fontWeight: 800,
                color: '#7dd3fc',
              }}
            >
              Flagship at S{String(selectedSectorId).padStart(2, '0')}
            </span>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                background: 'rgba(240, 190, 74, 0.16)',
                border: '1px solid rgba(240, 190, 74, 0.42)',
                fontSize: 11,
                fontWeight: 800,
                color: '#fde047',
              }}
            >
              Sectors Unlocked: {Math.min(12, highestSectorBossCleared + 1)}/12
            </span>
          </div>
        </div>

        {/* Interactive SVG Constellation Canvas */}
        <div
          style={{
            position: 'relative',
            flex: 1,
            minHeight: 280,
            borderRadius: 6,
            background:
              'radial-gradient(ellipse at 25% 75%, rgba(14, 165, 233, 0.18), transparent 48%), radial-gradient(ellipse at 78% 25%, rgba(168, 85, 247, 0.18), transparent 52%), rgba(4, 8, 18, 0.72)',
            border: '1px solid rgba(56, 189, 248, 0.24)',
            overflow: 'hidden',
          }}
        >
          {warpFlash && (
            <div
              className="font-display"
              style={{
                position: 'absolute',
                top: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
                padding: '5px 16px',
                background: 'rgba(6, 20, 38, 0.94)',
                border: '1.5px solid #22d3ee',
                color: '#67e8f9',
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: '0.07em',
                boxShadow: '0 0 20px rgba(34, 211, 238, 0.45)',
              }}
            >
              {warpFlash}
            </div>
          )}

          <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: '100%', display: 'block' }}>
            {/* Subtle Galactic Coordinate Grid */}
            {[140, 280, 420].map((gy) => (
              <line key={`hy_${gy}`} x1="0" y1={gy} x2="1000" y2={gy} stroke="rgba(56, 189, 248, 0.06)" strokeWidth="1" />
            ))}
            {[200, 400, 600, 800].map((gx) => (
              <line key={`vx_${gx}`} x1={gx} y1="0" x2={gx} y2="560" stroke="rgba(56, 189, 248, 0.06)" strokeWidth="1" />
            ))}

            {/* Jump-Lane Connections S01 -> S12 */}
            {SECTORS.slice(0, -1).map((sec) => {
              const p1 = SECTOR_COORDS[sec.id];
              const p2 = SECTOR_COORDS[sec.id + 1];
              const laneOpen = isSectorUnlocked(sec.id + 1);
              return (
                <g key={`lane_${sec.id}`}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={laneOpen ? 'rgba(56, 210, 248, 0.58)' : 'rgba(100, 116, 139, 0.25)'}
                    strokeWidth={laneOpen ? 2.6 : 1.6}
                    strokeDasharray={laneOpen ? undefined : '6 6'}
                  />
                </g>
              );
            })}

            {/* 12 Interactive Star System Nodes */}
            {SECTORS.map((sec) => {
              const pt = SECTOR_COORDS[sec.id];
              const secUnlocked = isSectorUnlocked(sec.id);
              const secCleared = sec.id <= highestSectorBossCleared;
              const isSelected = inspectedId === sec.id;
              const isFlagshipHere = selectedSectorId === sec.id;
              const nodeColor = secCleared ? '#34d399' : secUnlocked ? '#38bdf8' : '#475569';

              return (
                <g
                  key={sec.id}
                  onClick={() => setInspectedId(sec.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Selection / Flagship Halo */}
                  {isSelected && (
                    <circle cx={pt.x} cy={pt.y} r={38} fill="none" stroke="#f0be4a" strokeWidth="2.8" strokeDasharray="8 5" />
                  )}
                  {isFlagshipHere && (
                    <circle cx={pt.x} cy={pt.y} r={28} fill="rgba(56, 189, 248, 0.20)" stroke="#22d3ee" strokeWidth="2.4" />
                  )}

                  {/* Star Core Glow */}
                  <circle cx={pt.x} cy={pt.y} r={secUnlocked ? 20 : 14} fill={nodeColor} opacity={secUnlocked ? 0.28 : 0.16} />
                  <circle cx={pt.x} cy={pt.y} r={secUnlocked ? 12 : 9} fill={nodeColor} stroke="#060c18" strokeWidth="2.5" />

                  {/* Sector Code Label */}
                  <text
                    x={pt.x}
                    y={pt.y - 22}
                    textAnchor="middle"
                    fill={isSelected ? '#fde047' : secUnlocked ? '#ffffff' : '#94a3b8'}
                    fontSize="16"
                    fontWeight="800"
                    fontFamily="Exo 2, sans-serif"
                  >
                    S{String(sec.id).padStart(2, '0')}
                  </text>
                  <text
                    x={pt.x}
                    y={pt.y + 32}
                    textAnchor="middle"
                    fill={secUnlocked ? '#e2e8f0' : '#64748b'}
                    fontSize="13.5"
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {sec.name.replace(/^Sector\s+\d+:\s*/i, '').split(' ')[0]}
                  </text>

                  {/* Live Flagship Marker */}
                  {isFlagshipHere && (
                    <g transform={`translate(${pt.x + 22}, ${pt.y - 28})`}>
                      <rect x="-4" y="-12" width="70" height="20" rx="4" fill="rgba(7, 19, 36, 0.94)" stroke="#22d3ee" strokeWidth="1.6" />
                      <text x="31" y="2" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="800" fontFamily="Exo 2, sans-serif">
                        FLAGSHIP
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bottom Legend Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#9fb4d1', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 14 }}>
            <span><strong style={{ color: '#34d399' }}>●</strong> Sector Boss Cleared</span>
            <span><strong style={{ color: '#38bdf8' }}>●</strong> Active Frontier</span>
            <span><strong style={{ color: '#64748b' }}>●</strong> Locked Jump-Gate</span>
          </div>
          <span>Active Flagship: <strong style={{ color: '#f0be4a' }}>{hullDef.name}</strong></span>
        </div>
      </div>

      {/* ==================== RIGHT: SECTOR COMMAND DOSSIER ==================== */}
      <div className="baked-panel-gold" style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                padding: '2px 7px',
                borderRadius: 3,
                background: bossCleared ? 'rgba(16, 185, 129, 0.24)' : unlocked ? 'rgba(56, 189, 248, 0.20)' : 'rgba(100, 116, 139, 0.22)',
                border: `1px solid ${bossCleared ? '#34d399' : unlocked ? '#38bdf8' : '#64748b'}`,
                color: bossCleared ? '#6ee7b7' : unlocked ? '#7dd3fc' : '#94a3b8',
              }}
            >
              SECTOR {String(inspectedSector.id).padStart(2, '0')} • {bossCleared ? 'CLEARED' : unlocked ? 'UNLOCKED' : 'LOCKED'}
            </span>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#fda4af' }}>
              {inspectedSector.dangerLevel}
            </span>
          </div>

          <div className="font-display" style={{ fontSize: 20, fontWeight: 800, color: '#ffffff' }}>
            {inspectedSector.name}
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
            {inspectedSector.subtitle}
          </div>
        </div>

        {/* Hull Blueprint Milestone Badge */}
        {inspectedSector.unlockHullBlueprint && (
          <div
            style={{
              padding: '7px 9px',
              borderRadius: 5,
              background: 'rgba(240, 190, 74, 0.14)',
              border: '1px solid rgba(240, 190, 74, 0.40)',
              fontSize: 11.5,
              color: '#fde047',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={14} /> Boss Clear Unlocks Flagship Hull Tier {inspectedSector.unlockHullBlueprint}
          </div>
        )}

        {/* Warp & Tactical Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {unlocked ? (
            <>
              {selectedSectorId !== inspectedSector.id && (
                <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={() => handleWarpToSector(inspectedSector.id)}>
                  <Navigation size={13} /> Warp Flagship to Sector {String(inspectedSector.id).padStart(2, '0')}
                </button>
              )}
              <button className="baked-btn baked-btn-danger" style={{ width: '100%' }} onClick={handleDeployCombat}>
                <Crosshair size={13} /> Engage Sector Combat
              </button>
              <button
                className="baked-btn baked-btn-primary"
                style={{ width: '100%' }}
                onClick={() => {
                  selectSector(inspectedSector.id);
                  selectSkill('asteroid_mining');
                }}
              >
                <Pickaxe size={13} /> Deploy Extraction Bay
              </button>
            </>
          ) : (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 5,
                background: 'rgba(225, 29, 72, 0.18)',
                border: '1px solid rgba(244, 63, 94, 0.45)',
                color: '#fda4af',
                fontSize: 12,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Lock size={15} /> Defeat Sector {inspectedSector.id - 1} Boss to unlock this Jump-Gate!
            </div>
          )}
        </div>

        {/* Sector Threat Roster (6 Hostiles + Sector Boss) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div className="font-display" style={{ fontSize: 12, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: 5 }}>
            <ShieldAlert size={13} /> HOSTILE ROSTER ({inspectedSector.enemies.length})
          </div>

          {inspectedSector.enemies.map((en) => {
            const enUnlocked = isEnemyUnlocked(en.id);
            const kills = enemyKillCounts[en.id] ?? 0;
            return (
              <div
                key={en.id}
                onClick={() => enUnlocked && startCombat(en.id)}
                className="melvor-well"
                style={{
                  padding: '6px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: enUnlocked ? 'pointer' : 'default',
                  opacity: enUnlocked ? 1 : 0.48,
                  borderColor: en.isBoss ? 'rgba(240, 190, 74, 0.45)' : undefined,
                }}
              >
                <img src={en.asset} alt={en.name} style={{ width: 28, height: 28, objectFit: 'contain' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: en.isBoss ? '#fde047' : '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {en.isBoss ? '★ ' : ''}{en.name}
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>
                    Lv {en.level} • HP {en.maxHp.toLocaleString()}
                  </div>
                </div>
                {kills > 0 ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#6ee7b7' }}>
                    <CheckCircle2 size={12} /> {kills}
                  </span>
                ) : enUnlocked ? (
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#38bdf8' }}>READY</span>
                ) : (
                  <Lock size={12} color="#64748b" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
