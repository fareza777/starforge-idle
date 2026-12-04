import React, { useState } from 'react';
import {
  Rocket,
  ArrowUpCircle,
  Lock,
  Sparkles,
  CheckCircle2,
  Hammer,
  Wrench,
  Layers,
  Palette,
  Trash2,
  Plus,
  Bookmark,
  ExternalLink,
  Zap,
  Users,
  Grid,
  Crosshair,
  Sliders,
} from 'lucide-react';
import { useGameStore, getModuleCost, getPartEnhanceCost } from '../store/useGameStore';
import { HULL_TIERS, moduleVisualTier, SHIP_MODULES } from '../data/shipEvolution';
import { computeDisciplineEffectsCached, getDiscountedHullAlloyCost } from '../data/disciplineEffects';
import { ITEMS } from '../data/skills';
import {
  formatPartStatsShort,
  PART_ENHANCE_STEP,
  ITEM_FARM_SKILL_MAP,
  MODULAR_SYNERGIES,
  PART_BLUEPRINT_MAP,
  RARITY_META,
  SHIP_PAINT_SCHEMES,
  SHIP_PART_BLUEPRINTS,
} from '../data/shipParts';
import { ShipModuleFamily } from '../types/game';
import { Hangar3DViewer } from '../components/Hangar3DViewer';
import { StatDeltaPreview } from '../components/hangar/StatDeltaPreview';
import {
  ArmadaHangarPanel,
  FiringRangePanel,
  InternalReactorGridPanel,
  SubComponentForgePanel,
} from '../components/hangar/Phase4EngineeringTabs';
import { ItemBakedIcon, NavBakedIcon } from '../components/SkillIcon';

type BuilderTab = 'armory' | 'forge' | 'custom_forge' | 'reactor_grid' | 'armada' | 'firing_range' | 'hulls' | 'tuning';

/**
 * OVERHAULED TRUE RPG 3D SPACESHIP BUILDER & FORGE:
 * - Left: Live Interactive 360° 3D Flagship Drydock (shows your EXACT Hull silhouette, Paint Coating, & ALL 14 mounted 3D Parts!)
 *   + 3 Loadout Presets + Live Active Modular Set Synergies!
 * - Right: 4 Deep RPG Tabs:
 *   1. EQUIP & ARMORY: Equip/Unequip/Enhance/Salvage crafted & looted Rarity Ship Parts across 14 Hardpoint Slots!
 *   2. BLUEPRINT FORGE: Craft 56 Rarity 3D Ship Parts from Blueprints (with clickable Smart Jump-to-Farm material links!)
 *   3. HULL CHASSIS & PAINT: Evolve & freely swap among 10 radically distinct 3D Hulls + 6 Unlockable Paint Coatings!
 *   4. CORE TUNING: Permanent 14-Hardpoint Lv 0..30 engineering upgrades!
 */
export const ShipyardView: React.FC = () => {
  const [tab, setTab] = useState<BuilderTab>('armory');
  const [slotFilter, setSlotFilter] = useState<'all' | ShipModuleFamily>('all');
  const [highlightTrigger, setHighlightTrigger] = useState(0);
  const [focusFamily, setFocusFamily] = useState<ShipModuleFamily | null>(null);
  const [hoverPartUid, setHoverPartUid] = useState<string | null>(null);

  const ship = useGameStore((s) => s.ship);
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const unlockedHulls = useGameStore((s) => s.unlockedHulls);
  const discoveredBlueprints = useGameStore((s) => s.discoveredBlueprints);
  const ownedParts = useGameStore((s) => s.ownedParts);
  const equippedParts = useGameStore((s) => s.equippedParts);
  const skills = useGameStore((s) => s.skills);
  const loadoutPresets = useGameStore((s) => s.loadoutPresets);

  const evolveHull = useGameStore((s) => s.evolveHull);
  const selectHull = useGameStore((s) => s.selectHull);
  const setShipPaint = useGameStore((s) => s.setShipPaint);
  const upgradeModule = useGameStore((s) => s.upgradeModule);
  const craftShipPart = useGameStore((s) => s.craftShipPart);
  const equipShipPart = useGameStore((s) => s.equipShipPart);
  const unequipShipPart = useGameStore((s) => s.unequipShipPart);
  const enhanceShipPart = useGameStore((s) => s.enhanceShipPart);
  const salvageShipPart = useGameStore((s) => s.salvageShipPart);
  const saveLoadoutPreset = useGameStore((s) => s.saveLoadoutPreset);
  const applyLoadoutPreset = useGameStore((s) => s.applyLoadoutPreset);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const getActiveSynergies = useGameStore((s) => s.getActiveSynergies);
  const getEffectiveModuleVisualTiers = useGameStore((s) => s.getEffectiveModuleVisualTiers);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const setView = useGameStore((s) => s.setView);

  const curHull = HULL_TIERS[Math.min(HULL_TIERS.length - 1, ship.hullTier - 1)];
  const maxUnlockedTier = Math.max(ship.hullTier, ...unlockedHulls);
  const nextHull = maxUnlockedTier < HULL_TIERS.length ? HULL_TIERS[maxUnlockedTier] : null;
  const disciplineFx = computeDisciplineEffectsCached(skills);
  const nextHullAlloyNeed = nextHull ? getDiscountedHullAlloyCost(nextHull.alloyCost, disciplineFx) : 0;
  const enhanceStep = PART_ENHANCE_STEP + disciplineFx.enhanceScalingAdd;
  const stats = getShipComputedStats();
  const activeSynergies = getActiveSynergies();
  const visualTiers = getEffectiveModuleVisualTiers();

  const pulse3D = () => setHighlightTrigger((n) => n + 1);

  const jumpToFarm = (itemId: string) => {
    const skId = ITEM_FARM_SKILL_MAP[itemId];
    if (skId) selectSkill(skId);
  };

  const canEvolve = Boolean(
    nextHull &&
      highestSectorBossCleared >= nextHull.requiredSectorCleared &&
      credits >= nextHull.creditsCost &&
      (inventory[nextHull.alloyItemId] ?? 0) >= nextHullAlloyNeed &&
      (!nextHull.blueprintItemId || (inventory[nextHull.blueprintItemId] ?? 0) >= (nextHull.blueprintCost ?? 0))
  );

  const filteredArmoryParts = ownedParts
    .filter((p) => slotFilter === 'all' || p.family === slotFilter)
    .sort((a, b) => {
      const aEq = equippedParts[a.family] === a.uid ? 1 : 0;
      const bEq = equippedParts[b.family] === b.uid ? 1 : 0;
      return aEq - bEq; // Unequipped / newly looted parts appear first for instant 1-click Equip 3D
    });
  const filteredBlueprints = SHIP_PART_BLUEPRINTS.filter((b) => slotFilter === 'all' || b.family === slotFilter);

  return (
    <div className="shipyard-builder-grid">
      {/* ==================== LEFT: LIVE 3D SHIP BUILDER VIEWPORT + PRESETS + SYNERGIES ==================== */}
      <div className="baked-panel" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div className="font-display" style={{ fontSize: 19, fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Rocket size={18} color="#38bdf8" /> {curHull.name}
            </div>
            <div style={{ fontSize: 12.5, color: '#f6c445', fontWeight: 700 }}>
              Hull T{curHull.tier}/10 • {curHull.classTitle} • {SHIP_PAINT_SCHEMES.find((p) => p.id === ship.paint)?.name}
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: 12.5, color: '#e2e8f0', flexShrink: 0 }}>
            <div>Combat Lv <strong style={{ color: '#38bdf8' }}>{stats.combatLevel}</strong> • Crit <strong style={{ color: '#f6c445' }}>{(stats.critChance * 100).toFixed(0)}%</strong></div>
            <div>ATK <strong style={{ color: '#fb7185' }}>{stats.attackPower.toLocaleString()}</strong> • HP <strong style={{ color: '#4ade80' }}>{stats.maxHp.toLocaleString()}</strong> • SHD <strong style={{ color: '#38bdf8' }}>{stats.maxShield.toLocaleString()}</strong></div>
          </div>
        </div>

        {/* Live Interactive Three.js 3D Flagship Drydock */}
        <div data-tour="shipyard-viewport" style={{ flex: 1, minHeight: 220, borderRadius: 6, background: 'radial-gradient(circle at 50% 45%, rgba(17, 32, 54, 0.78), rgba(5, 8, 15, 0.94))', border: '1px solid rgba(148,197,255,0.20)' }}>
          <Hangar3DViewer
            hullTier={ship.hullTier}
            visualTiers={visualTiers}
            paint={ship.paint}
            highlightTrigger={highlightTrigger}
            focusFamily={focusFamily}
          />
        </div>

        {/* 3 Loadout Presets Bar */}
        <div data-tour="shipyard-presets" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
          {loadoutPresets.map((pr, idx) => (
            <div key={pr.id} className="melvor-well" style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 800, color: '#ffffff' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Bookmark size={12} color="#38bdf8" /> {pr.name}</span>
                <span style={{ fontSize: 11, color: '#f6c445' }}>T{pr.hullTier}</span>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="baked-btn baked-btn-primary"
                  style={{ flex: 1, padding: '3px 6px', fontSize: 11.5 }}
                  onClick={() => { applyLoadoutPreset(idx); pulse3D(); }}
                >
                  Load
                </button>
                <button
                  className="baked-btn baked-btn-gold"
                  style={{ padding: '3px 7px', fontSize: 11.5 }}
                  onClick={() => saveLoadoutPreset(idx)}
                  title="Save current Hull, Paint & Equipped Parts to this Preset"
                >
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Active Modular Set Synergies Strip */}
        <div data-tour="shipyard-synergies" className="melvor-well" style={{ padding: '7px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#7dd3fc', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Zap size={13} color="#f6c445" /> MODULAR SET SYNERGIES ({activeSynergies.length}/{MODULAR_SYNERGIES.length} ACTIVE)
            </span>
            <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Equip matching pairs to activate!</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {MODULAR_SYNERGIES.map((syn) => {
              const on = activeSynergies.some((a) => a.id === syn.id);
              return (
                <span
                  key={syn.id}
                  title={`Requires ${syn.requiredFamilies[0]} + ${syn.requiredFamilies[1]} equipped: ${syn.bonusLabel}`}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 4,
                    background: on ? `${syn.accent}28` : 'rgba(10, 18, 34, 0.72)',
                    border: `1px solid ${on ? syn.accent : 'rgba(148,163,184,0.22)'}`,
                    color: on ? '#ffffff' : '#94a3b8',
                    opacity: on ? 1 : 0.7,
                  }}
                >
                  {on ? '✦ ' : '○ '}{syn.name}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* ==================== RIGHT: 4-TAB RPG SHIP BUILDER, FORGE, HULLS & TUNING ==================== */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9, minHeight: 0, overflow: 'hidden' }}>
        {/* Builder Mode Tabs (Responsive Wrap for all 8 Deep Ship Engineering Bays) */}
        <div data-tour="shipyard-tabs" style={{ display: 'flex', flexWrap: 'wrap', gap: 5, flexShrink: 0 }}>
          {(
            [
              ['armory', `Equip (${Object.keys(equippedParts).length}/14)`, Layers],
              ['forge', `Blueprints (${discoveredBlueprints.length}/56)`, Hammer],
              ['custom_forge', 'Custom Forge', Sliders],
              ['reactor_grid', 'Reactor Grid', Grid],
              ['armada', `Armada (${unlockedHulls.length})`, Users],
              ['firing_range', 'Firing Range', Crosshair],
              ['hulls', `Hulls (${unlockedHulls.length}/10)`, Palette],
              ['tuning', 'Core Tuning', Wrench],
            ] as const
          ).map(([id, lbl, IconComp]) => (
            <button
              key={id}
              data-onboard={
                id === 'armory'
                  ? 'shipyard-armory-tab'
                  : id === 'forge'
                  ? 'shipyard-forge-tab'
                  : id === 'tuning'
                  ? 'shipyard-tuning-tab'
                  : undefined
              }
              onClick={() => setTab(id)}
              style={{
                flex: '1 1 118px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                padding: '7px 6px',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                clipPath: 'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)',
                background: tab === id ? 'linear-gradient(145deg, rgba(56,189,248,0.34), rgba(14,28,54,0.92))' : 'rgba(10, 18, 34, 0.84)',
                border: `1.5px solid ${tab === id ? '#38bdf8' : 'rgba(56,189,248,0.22)'}`,
                color: tab === id ? '#ffffff' : '#cbd5e1',
              }}
            >
              <IconComp size={13} color={tab === id ? '#38bdf8' : '#94a3b8'} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{lbl}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Tab Workspace */}
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
          {/* ---------- TAB 1: EQUIP & ARMORY (RPG GEAR PAPERDOLL!) ---------- */}
          {tab === 'armory' && (
            <>
              <div className="baked-panel" style={{ padding: 11 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#38bdf8' }}>
                    FLAGSHIP 14-SLOT HARDPOINT LOADOUT
                  </span>
                  <span style={{ fontSize: 12, color: '#f6c445', fontWeight: 700 }}>
                    Mounted parts appear LIVE in 3D, Combat &amp; Skills!
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                  {SHIP_MODULES.map((mod) => {
                    const eqUid = equippedParts[mod.family];
                    const eqPart = eqUid ? ownedParts.find((p) => p.uid === eqUid) : null;
                    const bp = eqPart ? PART_BLUEPRINT_MAP[eqPart.blueprintId] : null;
                    const rm = eqPart ? RARITY_META[eqPart.rarity] : null;
                    return (
                      <div
                        key={mod.family}
                        onClick={() => setSlotFilter(slotFilter === mod.family ? 'all' : mod.family)}
                        onMouseEnter={() => setFocusFamily(eqPart ? mod.family : null)}
                        onMouseLeave={() => setFocusFamily(null)}
                        style={{
                          padding: '7px 9px',
                          borderRadius: 6,
                          cursor: 'pointer',
                          background: eqPart ? rm!.bg : 'rgba(8, 14, 28, 0.72)',
                          border: `1.5px solid ${slotFilter === mod.family ? '#ffffff' : eqPart ? rm!.border : 'rgba(56,189,248,0.18)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <NavBakedIcon id={`slot_${mod.family}`} size={28} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 800, color: eqPart ? rm!.color : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {eqPart
                                ? `${eqPart.customName ?? bp?.name ?? 'Custom Part'}${eqPart.enhanceLevel > 0 ? ` +${eqPart.enhanceLevel}` : ''}`
                                : `Empty ${mod.name.split(' ')[0]} Slot`}
                            </span>
                          </div>
                          <div style={{ fontSize: 11.5, color: eqPart ? '#e2e8f0' : '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {eqPart && (eqPart.customStats ?? bp?.stats)
                              ? formatPartStatsShort((eqPart.customStats ?? bp!.stats), eqPart.enhanceLevel, enhanceStep).join(' • ')
                              : 'Craft or loot a part to mount'}
                          </div>
                        </div>
                        {eqPart && (
                          <button
                            onClick={(e) => { e.stopPropagation(); unequipShipPart(mod.family); pulse3D(); }}
                            title="Unmount Part"
                            style={{ padding: '2px 6px', fontSize: 11, fontWeight: 800, borderRadius: 4, background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(244,63,94,0.45)', color: '#fda4af', cursor: 'pointer' }}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="baked-panel-gold" style={{ padding: 11 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#f6c445' }}>
                    SHIP PART ARMORY ({filteredArmoryParts.length} OWNED)
                  </span>
                  {slotFilter !== 'all' && (
                    <button className="baked-btn baked-btn-primary" style={{ padding: '2px 9px', fontSize: 11.5 }} onClick={() => setSlotFilter('all')}>
                      Show All Slots
                    </button>
                  )}
                </div>

                {filteredArmoryParts.length === 0 ? (
                  <div style={{ padding: 16, textAlign: 'center', fontSize: 13, color: '#cbd5e1' }}>
                    No parts in this slot yet. Switch to <strong>Craft Parts</strong> or explore <strong>Uncharted Planets</strong> on the Star-Map!
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {filteredArmoryParts.map((part) => {
                      const bp = PART_BLUEPRINT_MAP[part.blueprintId];
                      const pName = part.customName ?? bp?.name;
                      const pStats = part.customStats ?? bp?.stats;
                      const pVisTier = part.customVisualTier ?? bp?.visualTier ?? 1;
                      if (!pName || !pStats) return null;
                      const rm = RARITY_META[part.rarity];
                      const isEquipped = equippedParts[part.family] === part.uid;
                      const enhCost = getPartEnhanceCost(part);
                      const haveAlloy = inventory[enhCost.alloyItemId] ?? 0;
                      const canEnh = part.enhanceLevel < 10 && credits >= enhCost.credits && haveAlloy >= enhCost.alloyQty;

                      return (
                        <div
                          key={part.uid}
                          className="baked-card"
                          onMouseEnter={() => {
                            setHoverPartUid(part.uid);
                            if (isEquipped) setFocusFamily(part.family);
                          }}
                          onMouseLeave={() => {
                            setHoverPartUid(null);
                            setFocusFamily(null);
                          }}
                          style={{ padding: '9px 10px', borderColor: rm.border, display: 'flex', flexDirection: 'column', gap: 6 }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="part-thumb" style={{ borderColor: rm.border, boxShadow: `inset 0 0 14px ${rm.color}44` }}>
                              <img src={`assets/baked/ship/mod_${part.family}_${pVisTier}.webp`} alt={pName} />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                                <span style={{ fontSize: 10.5, fontWeight: 800, color: rm.color, letterSpacing: '0.06em' }}>
                                  {rm.label} • MK-{pVisTier}{part.subComponents ? ' • CUSTOM' : ''}
                                </span>
                                {isEquipped && <span style={{ fontSize: 10.5, fontWeight: 800, color: '#4ade80' }}>MOUNTED</span>}
                              </div>
                              <div className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#ffffff' }}>
                                {pName} {part.enhanceLevel > 0 && <span style={{ color: '#f6c445' }}>+{part.enhanceLevel}</span>}
                              </div>
                            </div>
                          </div>

                          <div style={{ fontSize: 12, color: '#6ee7b7', fontWeight: 700 }}>
                            {formatPartStatsShort(pStats, part.enhanceLevel, enhanceStep).join(' • ')}
                          </div>
                          {!isEquipped && hoverPartUid === part.uid && <StatDeltaPreview part={part} />}

                          <div style={{ display: 'flex', gap: 5 }}>
                            {!isEquipped ? (
                              <button
                                data-onboard="shipyard-equip-action"
                                className="baked-btn baked-btn-primary"
                                style={{ flex: 1, padding: '4px 8px', fontSize: 12 }}
                                onClick={() => { equipShipPart(part.uid); pulse3D(); }}
                              >
                                Equip 3D
                              </button>
                            ) : (
                              <button
                                data-onboard="shipyard-enhance-action"
                                className="baked-btn baked-btn-gold"
                                style={{ flex: 1, padding: '4px 8px', fontSize: 12 }}
                                disabled={!canEnh}
                                onClick={() => { enhanceShipPart(part.uid); pulse3D(); }}
                              >
                                <Plus size={12} /> {part.enhanceLevel >= 10 ? 'MAX +10' : `Enhance (${enhCost.credits.toLocaleString()} CR)`}
                              </button>
                            )}
                            {!isEquipped && (
                              <>
                                <button
                                  className="baked-btn baked-btn-gold"
                                  style={{ padding: '4px 8px', fontSize: 12 }}
                                  disabled={!canEnh}
                                  title={`Enhance +1 (${enhCost.credits.toLocaleString()} CR, ${enhCost.alloyQty} ${ITEMS[enhCost.alloyItemId]?.name})`}
                                  onClick={() => enhanceShipPart(part.uid)}
                                >
                                  +1
                                </button>
                                <button
                                  className="baked-btn baked-btn-danger"
                                  style={{ padding: '4px 7px', fontSize: 12 }}
                                  title="Salvage Part into Credits & Alloys"
                                  onClick={() => salvageShipPart(part.uid)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ---------- PHASE 4 DEEP SHIP ENGINEERING TABS ---------- */}
          {tab === 'custom_forge' && (
            <SubComponentForgePanel onPulse3D={pulse3D} onJumpToFarm={jumpToFarm} />
          )}
          {tab === 'reactor_grid' && <InternalReactorGridPanel />}
          {tab === 'armada' && <ArmadaHangarPanel onPulse3D={pulse3D} />}
          {tab === 'firing_range' && <FiringRangePanel />}

          {/* ---------- TAB 2: BLUEPRINT FORGE (CRAFT 56 RARITY 3D SHIP PARTS!) ---------- */}
          {tab === 'forge' && (
            <div className="baked-panel" style={{ padding: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#38bdf8' }}>
                  SHIPYARD PART FOUNDRY ({discoveredBlueprints.length}/{SHIP_PART_BLUEPRINTS.length} BLUEPRINTS)
                </span>
                <select
                  value={slotFilter}
                  onChange={(e) => setSlotFilter(e.target.value as 'all' | ShipModuleFamily)}
                  style={{ background: '#0e192d', color: '#ffffff', border: '1px solid rgba(56,189,248,0.38)', borderRadius: 5, padding: '4px 9px', fontSize: 12.5, fontWeight: 700 }}
                >
                  <option value="all">All 14 Hardpoints</option>
                  {SHIP_MODULES.map((m) => (
                    <option key={m.family} value={m.family}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {filteredBlueprints.map((bp) => {
                  const known = discoveredBlueprints.includes(bp.id);
                  const rm = RARITY_META[bp.rarity];
                  const canAfford =
                    known &&
                    credits >= bp.craftCredits &&
                    bp.craftInputs.every((c) => (inventory[c.itemId] ?? 0) >= c.qty);

                  return (
                    <div
                      key={bp.id}
                      className="baked-card"
                      style={{
                        padding: '9px 10px',
                        opacity: known ? 1 : 0.72,
                        borderColor: known ? rm.border : 'rgba(100,116,139,0.28)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <NavBakedIcon id={`slot_${bp.family}`} size={28} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: rm.color }}>
                              {rm.label} • 3D MODEL MK-{bp.visualTier}
                            </div>
                            <div className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#ffffff' }}>
                              {known ? bp.name : '??? Undiscovered Blueprint'}
                            </div>
                          </div>
                        </div>

                        <div style={{ fontSize: 12, color: '#6ee7b7', fontWeight: 700, marginTop: 4 }}>
                          {formatPartStatsShort(bp.stats).join(' • ')}
                        </div>

                        {known ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 5, fontSize: 12, fontWeight: 700 }}>
                            <span style={{ color: credits >= bp.craftCredits ? '#f6c445' : '#f87171' }}>
                              {bp.craftCredits.toLocaleString()} CR
                            </span>
                            {bp.craftInputs.map((c) => {
                              const have = inventory[c.itemId] ?? 0;
                              const ok = have >= c.qty;
                              return (
                                <button
                                  key={c.itemId}
                                  onClick={() => !ok && jumpToFarm(c.itemId)}
                                  title={ok ? ITEMS[c.itemId]?.name : `Click to jump straight to farming ${ITEMS[c.itemId]?.name}!`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '1px 6px',
                                    borderRadius: 4,
                                    cursor: ok ? 'default' : 'pointer',
                                    background: ok ? 'rgba(16,185,129,0.16)' : 'rgba(225,29,72,0.20)',
                                    border: `1px solid ${ok ? 'rgba(52,211,153,0.38)' : 'rgba(244,63,94,0.48)'}`,
                                    color: ok ? '#86efac' : '#fda4af',
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                  }}
                                >
                                  <ItemBakedIcon itemId={c.itemId} size={14} />
                                  {have}/{c.qty} {ITEMS[c.itemId]?.name}
                                  {!ok && <ExternalLink size={10} />}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div style={{ fontSize: 11.5, color: '#f6c445', marginTop: 5 }}>
                            🔒 {bp.sourceHint}
                          </div>
                        )}
                      </div>

                      {known ? (
                        <button
                          className="baked-btn baked-btn-gold"
                          style={{ width: '100%', padding: '4px 8px', fontSize: 12 }}
                          disabled={!canAfford}
                          onClick={() => { if (craftShipPart(bp.id)) pulse3D(); }}
                        >
                          <Hammer size={12} /> Craft 3D Part
                        </button>
                      ) : (
                        <button
                          className="baked-btn baked-btn-primary"
                          style={{ width: '100%', padding: '4px 8px', fontSize: 12 }}
                          onClick={() => setView('starmap')}
                        >
                          Explore Star-Map to Find
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ---------- TAB 3: HULL CHASSIS (10 DISTINCT SHIPS) & 6 PAINT COATINGS ---------- */}
          {tab === 'hulls' && (
            <>
              <div className="baked-panel-gold" style={{ padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="font-display" style={{ fontSize: 16.5, fontWeight: 800, color: '#f6c445', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={16} /> NEXT FLAGSHIP CHASSIS EVOLUTION
                  </span>
                  <span style={{ fontSize: 12.5, color: '#e2e8f0', fontWeight: 700 }}>Unlocked: {unlockedHulls.length}/10</span>
                </div>

                {nextHull ? (
                  <>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <img src={nextHull.asset} alt={nextHull.name} style={{ width: 72, height: 72, objectFit: 'contain', background: 'rgba(2,6,23,0.65)', borderRadius: 8, padding: 4 }} />
                      <div style={{ flex: 1, fontSize: 13 }}>
                        <div className="font-display" style={{ fontSize: 17.5, fontWeight: 800, color: '#ffffff' }}>{nextHull.name}</div>
                        <div style={{ color: '#4ade80', fontWeight: 600 }}>
                          HP {nextHull.bonuses.maxHp.toLocaleString()} • SHD {nextHull.bonuses.maxShield.toLocaleString()} • ATK +{nextHull.bonuses.attackBonus.toLocaleString()} • Speed +{nextHull.bonuses.actionSpeedPct}%
                        </div>
                        <div style={{ marginTop: 5, display: 'flex', flexWrap: 'wrap', gap: 9, fontSize: 12.5, fontWeight: 700 }}>
                          <span style={{ color: highestSectorBossCleared >= nextHull.requiredSectorCleared ? '#4ade80' : '#f87171' }}>
                            {highestSectorBossCleared >= nextHull.requiredSectorCleared ? '✓' : '🔒'} Clear Sector {nextHull.requiredSectorCleared} Boss
                          </span>
                          <span style={{ color: credits >= nextHull.creditsCost ? '#f6c445' : '#f87171' }}>
                            {nextHull.creditsCost.toLocaleString()} CR
                          </span>
                          <button
                            onClick={() => jumpToFarm(nextHull.alloyItemId)}
                            title="Click to jump to farming this alloy!"
                            style={{
                              background: 'rgba(14,24,42,0.8)',
                              border: '1px solid rgba(56,189,248,0.4)',
                              borderRadius: 4,
                              padding: '1px 7px',
                              cursor: 'pointer',
                              fontSize: 12,
                              fontWeight: 700,
                              color: (inventory[nextHull.alloyItemId] ?? 0) >= nextHullAlloyNeed ? '#38bdf8' : '#fda4af',
                            }}
                          >
                            {inventory[nextHull.alloyItemId] ?? 0}/{nextHullAlloyNeed} {ITEMS[nextHull.alloyItemId]?.name} ↗
                          </button>
                          {nextHull.blueprintItemId && (nextHull.blueprintCost ?? 0) > 0 && (
                            <button
                              onClick={() => jumpToFarm(nextHull.blueprintItemId!)}
                              title="Earned from Sector Bosses or Bounty Hunting — click to farm!"
                              style={{
                                background: 'rgba(15, 23, 42, 0.72)',
                                border: '1px solid rgba(253, 224, 71, 0.42)',
                                borderRadius: 4,
                                padding: '1px 7px',
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: 700,
                                color: (inventory[nextHull.blueprintItemId] ?? 0) >= (nextHull.blueprintCost ?? 0) ? '#fde047' : '#fda4af',
                              }}
                            >
                              {inventory[nextHull.blueprintItemId] ?? 0}/{nextHull.blueprintCost} {ITEMS[nextHull.blueprintItemId]?.name} ↗
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <button className="baked-btn baked-btn-gold" style={{ width: '100%', marginTop: 10 }} disabled={!canEvolve} onClick={() => { if (evolveHull()) pulse3D(); }}>
                      {canEvolve ? <><ArrowUpCircle size={15} /> Build &amp; Commission {nextHull.name}</> : <><Lock size={14} /> Requirements Pending</>}
                    </button>
                  </>
                ) : (
                  <div style={{ color: '#4ade80', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={17} /> All 10 Iconic Flagship Hulls Commissioned!
                  </div>
                )}
              </div>

              {/* Hull Fleet Selector (Swap freely among any unlocked distinct ship silhouette!) */}
              <div className="baked-panel" style={{ padding: 11 }}>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#38bdf8', marginBottom: 8 }}>
                  FLEET HULL CHASSIS GALLERY (10 UNIQUE 3D SILHOUETTES)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 7 }}>
                  {HULL_TIERS.map((h) => {
                    const owned = unlockedHulls.includes(h.tier) || h.tier <= maxUnlockedTier;
                    const active = ship.hullTier === h.tier;
                    return (
                      <button
                        key={h.tier}
                        disabled={!owned}
                        onClick={() => { selectHull(h.tier); pulse3D(); }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 9,
                          padding: '7px 9px',
                          borderRadius: 6,
                          textAlign: 'left',
                          cursor: owned ? 'pointer' : 'not-allowed',
                          background: active ? 'rgba(56,189,248,0.22)' : 'rgba(10,18,34,0.78)',
                          border: `1.5px solid ${active ? '#38bdf8' : owned ? 'rgba(148,178,214,0.28)' : 'rgba(100,116,139,0.16)'}`,
                          opacity: owned ? 1 : 0.48,
                        }}
                      >
                        <img src={h.asset} alt={h.name} style={{ width: 46, height: 46, objectFit: 'contain' }} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: active ? '#67e8f9' : '#ffffff' }}>
                            T{h.tier} • {h.name.replace(/^Mk-[IVX]+\s+/, '')}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                            {owned ? (active ? 'ACTIVE FLAGSHIP' : `${h.classTitle} • Click to Deploy`) : `Clear Sector ${h.requiredSectorCleared} Boss`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6 Unlockable 3D Paint Coatings */}
              <div className="baked-panel" style={{ padding: 11 }}>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#c084fc', marginBottom: 8 }}>
                  FLAGSHIP HULL PAINT COATINGS (LIVE 3D &amp; BATTLE TINT)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                  {SHIP_PAINT_SCHEMES.map((p) => {
                    const unlocked = highestSectorBossCleared >= p.minBossCleared;
                    const active = ship.paint === p.id;
                    return (
                      <button
                        key={p.id}
                        disabled={!unlocked}
                        onClick={() => { setShipPaint(p.id); pulse3D(); }}
                        style={{
                          padding: '8px 9px',
                          borderRadius: 6,
                          textAlign: 'left',
                          cursor: unlocked ? 'pointer' : 'not-allowed',
                          background: active ? 'rgba(192,132,252,0.22)' : 'rgba(10,18,34,0.78)',
                          border: `1.5px solid ${active ? p.accentSwatch : 'rgba(148,178,214,0.24)'}`,
                          opacity: unlocked ? 1 : 0.50,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                          <span style={{ width: 16, height: 16, borderRadius: '50%', background: `linear-gradient(135deg, ${p.swatch}, ${p.accentSwatch})`, border: '1px solid #fff', flexShrink: 0 }} />
                          <span className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#ffffff' }}>{p.name}</span>
                        </div>
                        <div style={{ fontSize: 11, color: unlocked ? '#cbd5e1' : '#fda4af' }}>
                          {unlocked ? (active ? '✓ Equipped' : p.subtitle) : `🔒 ${p.unlockReqLabel}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* ---------- TAB 4: CORE HARDPOINT TUNING (14 PERMANENT UPGRADES LV 0..30) ---------- */}
          {tab === 'tuning' && (
            <div className="baked-panel" style={{ padding: 11 }}>
              <div className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#38bdf8', marginBottom: 8 }}>
                14 PERMANENT HARDPOINT CALIBRATIONS (STACKS WITH EQUIPPED PARTS!)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {SHIP_MODULES.map((mod) => {
                  const lvl = ship.modules[mod.family] ?? 0;
                  const vTier = moduleVisualTier(lvl);
                  const cost = getModuleCost(mod.family, lvl);
                  const haveAlloy = inventory[cost.alloyItemId] ?? 0;
                  const canBuy = lvl < mod.maxLevel && credits >= cost.credits && haveAlloy >= cost.alloyQty;

                  return (
                    <div key={mod.family} className="baked-card" style={{ padding: '9px 10px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: '#f8fafc', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <NavBakedIcon id={`slot_${mod.family}`} size={24} />
                            {mod.name}
                          </span>
                          <span style={{ fontSize: 12, fontWeight: 800, color: '#38bdf8' }}>Lv {lvl}/{mod.maxLevel}</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#4ade80', marginTop: 2, fontWeight: 600 }}>{mod.statPerLevelLabel}</div>
                        <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 2 }}>
                          Chassis Tier: <strong style={{ color: '#e5b94c' }}>{vTier === 0 ? 'Base' : `Mk-${vTier}`}</strong>
                        </div>
                      </div>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                          <span style={{ color: credits >= cost.credits ? '#e5b94c' : '#f87171' }}>{cost.credits.toLocaleString()} CR</span>
                          <button
                            onClick={() => haveAlloy < cost.alloyQty && jumpToFarm(cost.alloyItemId)}
                            style={{ background: 'none', border: 'none', padding: 0, cursor: haveAlloy < cost.alloyQty ? 'pointer' : 'default', color: haveAlloy >= cost.alloyQty ? '#e2e8f0' : '#fda4af', fontSize: 12, fontWeight: 700 }}
                          >
                            {haveAlloy}/{cost.alloyQty} {ITEMS[cost.alloyItemId]?.name.split(' ')[0]} {haveAlloy < cost.alloyQty ? '↗' : ''}
                          </button>
                        </div>
                        <button className="baked-btn baked-btn-primary" style={{ width: '100%', padding: '4px 8px', fontSize: 12 }} disabled={!canBuy} onClick={() => { if (upgradeModule(mod.family)) pulse3D(); }}>
                          {lvl >= mod.maxLevel ? 'MAXED' : `Calibrate → Lv ${lvl + 1}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
