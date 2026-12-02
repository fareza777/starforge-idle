import React, { useState } from 'react';
import { Rocket, ArrowUpCircle, Lock, Sparkles, CheckCircle2 } from 'lucide-react';
import { useGameStore, getModuleCost } from '../store/useGameStore';
import { HULL_TIERS, moduleVisualTier, SHIP_MODULES } from '../data/shipEvolution';
import { ITEMS } from '../data/skills';
import { Hangar3DViewer } from '../components/Hangar3DViewer';
import { NavBakedIcon } from '../components/SkillIcon';

/**
 * Super-Premium Interactive 3D Orbital Hangar & Part Customizer.
 * Features live Three.js 360-degree rotatable & zoomable Blender .glb Flagship viewport
 * alongside Hull Evolution (T1 -> T10) and all 8 visible Modular Attachment Upgrade Bays!
 */
export const ShipyardView: React.FC = () => {
  const ship = useGameStore((s) => s.ship);
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const evolveHull = useGameStore((s) => s.evolveHull);
  const upgradeModule = useGameStore((s) => s.upgradeModule);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);

  const [highlightTrigger, setHighlightTrigger] = useState(0);

  const curHull = HULL_TIERS[Math.min(HULL_TIERS.length - 1, ship.hullTier - 1)];
  const nextHull = ship.hullTier < HULL_TIERS.length ? HULL_TIERS[ship.hullTier] : null;
  const stats = getShipComputedStats();

  const canEvolve = Boolean(
    nextHull &&
      highestSectorBossCleared >= nextHull.requiredSectorCleared &&
      credits >= nextHull.creditsCost &&
      (inventory[nextHull.alloyItemId] ?? 0) >= nextHull.alloyCost
  );

  const handleEvolve = () => {
    if (evolveHull()) {
      setHighlightTrigger((n) => n + 1);
    }
  };

  const handleUpgradeMod = (family: typeof SHIP_MODULES[number]['family']) => {
    if (upgradeModule(family)) {
      setHighlightTrigger((n) => n + 1);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 14, height: '100%', padding: 14, overflow: 'hidden' }}>
      {/* LEFT: SUPER-PREMIUM INTERACTIVE 360° 3D ORBITAL HANGAR VIEWPORT */}
      <div className="baked-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div>
            <div className="font-display" style={{ fontSize: 20, fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Rocket size={18} color="#38bdf8" /> {curHull.name}
            </div>
            <div style={{ fontSize: 13, color: '#e5b94c' }}>
              Hull Tier {curHull.tier}/10 • {curHull.classTitle} • Interactive Blender 3D Drydock
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: 13, color: '#cbd5e1' }}>
            <div>Combat Lv <strong style={{ color: '#38bdf8' }}>{stats.combatLevel}</strong></div>
            <div>ATK <strong>{stats.attackPower}</strong> • HP <strong>{stats.maxHp}</strong> • SHD <strong>{stats.maxShield}</strong></div>
          </div>
        </div>

        {/* Live Interactive Three.js 3D Viewport */}
        <div style={{ flex: 1, minHeight: 0, borderRadius: 8, background: 'radial-gradient(circle at 50% 45%, rgba(17, 29, 48, 0.72), rgba(5, 8, 15, 0.92))', border: '1px solid rgba(56,189,248,0.18)' }}>
          <Hangar3DViewer
            hullTier={ship.hullTier}
            modules={ship.modules}
            highlightTrigger={highlightTrigger}
          />
        </div>

        <div className="text-justified" style={{ marginTop: 8, fontSize: 13, color: '#cbd5e1', lineHeight: 1.5 }}>
          {curHull.lore}
        </div>
      </div>

      {/* RIGHT: HULL EVOLUTION + 14 MODULAR VISIBLE ATTACHMENT CUSTOMIZER */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
        {/* Next Hull Evolution Card */}
        <div className="baked-panel-gold" style={{ padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span className="font-display" style={{ fontSize: 17.5, fontWeight: 700, color: '#e5b94c', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={17} /> FLAGSHIP HULL EVOLUTION
            </span>
            <span style={{ fontSize: 13, color: '#cbd5e1', fontWeight: 700 }}>Tier {ship.hullTier} → {nextHull ? nextHull.tier : 'MAX'}</span>
          </div>

          {nextHull ? (
            <>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <img
                  src={nextHull.asset}
                  alt={nextHull.name}
                  style={{ width: 68, height: 68, objectFit: 'contain', background: 'rgba(2,6,23,0.6)', borderRadius: 8, padding: 4 }}
                />
                <div style={{ flex: 1, fontSize: 13 }}>
                  <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>{nextHull.name}</div>
                  <div style={{ color: '#4ade80', fontWeight: 600 }}>
                    HP {nextHull.bonuses.maxHp.toLocaleString()} • SHD {nextHull.bonuses.maxShield.toLocaleString()} • ATK +{nextHull.bonuses.attackBonus} • Speed +{nextHull.bonuses.actionSpeedPct}%
                  </div>
                  <div style={{ marginTop: 5, display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12.5, fontWeight: 700 }}>
                    <span style={{ color: highestSectorBossCleared >= nextHull.requiredSectorCleared ? '#4ade80' : '#f87171' }}>
                      {highestSectorBossCleared >= nextHull.requiredSectorCleared ? '✓' : '🔒'} Clear Sector {nextHull.requiredSectorCleared} Boss
                    </span>
                    <span style={{ color: credits >= nextHull.creditsCost ? '#e5b94c' : '#f87171' }}>
                      {nextHull.creditsCost.toLocaleString()} CR
                    </span>
                    <span style={{ color: (inventory[nextHull.alloyItemId] ?? 0) >= nextHull.alloyCost ? '#38bdf8' : '#f87171' }}>
                      {inventory[nextHull.alloyItemId] ?? 0}/{nextHull.alloyCost} {ITEMS[nextHull.alloyItemId]?.name}
                    </span>
                  </div>
                </div>
              </div>
              <button
                className="baked-btn baked-btn-gold"
                style={{ width: '100%', marginTop: 10 }}
                disabled={!canEvolve}
                onClick={handleEvolve}
              >
                {canEvolve ? (
                  <>
                    <ArrowUpCircle size={15} /> Evolve Flagship to {nextHull.name}
                  </>
                ) : (
                  <>
                    <Lock size={14} /> Requirements Pending
                  </>
                )}
              </button>
            </>
          ) : (
            <div style={{ color: '#4ade80', fontSize: 14.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={17} /> Maximum Tier 10 Mk-X Sovereign Ark Achieved!
            </div>
          )}
        </div>

        {/* 14 Modular Visible Hardpoints */}
        <div className="baked-panel" style={{ padding: 12 }}>
          <div className="font-display" style={{ fontSize: 16.5, fontWeight: 700, color: '#38bdf8', marginBottom: 9 }}>
            14 MODULAR HARDPOINT CUSTOMIZER (LIVE 3D MESH UPGRADES)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            {SHIP_MODULES.map((mod) => {
              const lvl = ship.modules[mod.family] ?? 0;
              const vTier = moduleVisualTier(lvl);
              const cost = getModuleCost(mod.family, lvl);
              const haveAlloy = inventory[cost.alloyItemId] ?? 0;
              const canBuy = lvl < mod.maxLevel && credits >= cost.credits && haveAlloy >= cost.alloyQty;

              return (
                <div key={mod.family} className="baked-card" style={{ padding: '10px 11px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 7 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <NavBakedIcon id={`slot_${mod.family}`} size={25} />
                        {mod.name}
                      </span>
                      <span style={{ fontSize: 12.5, fontWeight: 800, color: '#38bdf8', whiteSpace: 'nowrap' }}>Lv {lvl}/{mod.maxLevel}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: '#4ade80', marginTop: 3, fontWeight: 600 }}>{mod.statPerLevelLabel}</div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
                      3D Visual Tier: <strong style={{ color: '#e5b94c' }}>{vTier === 0 ? 'Unmounted' : `Mk-${vTier} Mounted`}</strong>
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>
                      <span style={{ color: credits >= cost.credits ? '#e5b94c' : '#f87171' }}>{cost.credits.toLocaleString()} CR</span>
                      <span style={{ color: haveAlloy >= cost.alloyQty ? '#e2e8f0' : '#f87171' }}>
                        {haveAlloy}/{cost.alloyQty} {ITEMS[cost.alloyItemId]?.name.split(' ')[0]}
                      </span>
                    </div>
                    <button
                      className="baked-btn baked-btn-primary"
                      style={{ width: '100%', padding: '5px 8px', fontSize: 12.5 }}
                      disabled={!canBuy}
                      onClick={() => handleUpgradeMod(mod.family)}
                    >
                      {lvl >= mod.maxLevel ? 'MAXED' : lvl === 0 ? 'Mount 3D Part' : `Upgrade → Lv ${lvl + 1}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
