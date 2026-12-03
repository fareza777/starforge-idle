import React, { useState } from 'react';
import { BookOpen, Compass, Sparkles, Rocket, Skull, Clock, CheckCircle2, Lock, Zap, Award } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ITEMS, SKILLS } from '../data/skills';
import { SECTORS } from '../data/combat';
import { HULL_TIERS } from '../data/shipEvolution';
import { PART_BLUEPRINT_MAP, RARITY_META, SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { ASCENSION_PERKS, EXPEDITIONS, UNCHARTED_PLANETS } from '../data/endgameSystems';
import { ItemBakedIcon, NavBakedIcon } from '../components/SkillIcon';
import { EndgameHubView } from './EndgameHubView';

/**
 * GALACTIC 3D CODEX & COLLECTION MUSEUM:
 * Tracks completion % across Items, Bosses (with Boss Mastery Lv 1-5!), Ship Part Blueprints,
 * Uncharted Planets, Hulls, and Global Skill Rank Milestones (R25/50/75/100)!
 */
export const CodexView: React.FC = () => {
  const [section, setSection] = useState<'bosses' | 'blueprints' | 'items' | 'milestones'>('bosses');

  const inventory = useGameStore((s) => s.inventory);
  const enemyKillCounts = useGameStore((s) => s.enemyKillCounts);
  const discoveredBlueprints = useGameStore((s) => s.discoveredBlueprints);
  const unlockedHulls = useGameStore((s) => s.unlockedHulls);
  const exploredPlanets = useGameStore((s) => s.exploredPlanets);
  const skills = useGameStore((s) => s.skills);
  const getSkillMilestoneSummary = useGameStore((s) => s.getSkillMilestoneSummary);

  const allItems = Object.values(ITEMS);
  const bosses = SECTORS.map((s) => s.enemies[s.enemies.length - 1]);
  const bossesDefeated = bosses.filter((b) => (enemyKillCounts[b.id] ?? 0) > 0).length;
  const itemsCollected = allItems.filter((it) => (inventory[it.id] ?? 0) > 0).length;
  const ms = getSkillMilestoneSummary();

  const totalEntries = bosses.length + SHIP_PART_BLUEPRINTS.length + HULL_TIERS.length + UNCHARTED_PLANETS.length;
  const doneEntries = bossesDefeated + discoveredBlueprints.length + unlockedHulls.length + exploredPlanets.length;
  const pct = Math.round((doneEntries / Math.max(1, totalEntries)) * 100);

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div data-tour="codex-header" className="baked-panel-gold" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div className="font-display" style={{ fontSize: 20, fontWeight: 800, color: '#f6c445', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={20} /> GALACTIC 3D CODEX &amp; MUSEUM
          </div>
          <div style={{ fontSize: 13, color: '#d5e2f2', marginTop: 2 }}>
            Bosses: <strong>{bossesDefeated}/25</strong> • Blueprints: <strong>{discoveredBlueprints.length}/56</strong> • Uncharted Worlds: <strong>{exploredPlanets.length}/6</strong> • Hulls: <strong>{unlockedHulls.length}/10</strong>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11.5, color: '#7dd3fc', fontWeight: 800 }}>TOTAL COLLECTION</div>
          <div className="font-display" style={{ fontSize: 24, fontWeight: 800, color: '#6ee7b7' }}>{pct}%</div>
        </div>
      </div>

      {/* Category Switcher */}
      <div data-tour="codex-tabs" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {(
          [
            ['bosses', `25 Sector Bosses (${bossesDefeated}/25)`],
            ['blueprints', `56 Ship Blueprints (${discoveredBlueprints.length}/56)`],
            ['items', `56 Galactic Items (${itemsCollected}/56 in Hold)`],
            ['milestones', `Skill Rank Milestones (+${ms.totalBonusPct}% Global)`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={`baked-btn ${section === id ? 'baked-btn-gold' : 'baked-btn-primary'}`}
            style={{ fontSize: 12.5 }}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'bosses' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 9 }}>
          {bosses.map((b) => {
            const kills = enemyKillCounts[b.id] ?? 0;
            const masteryLv = kills >= 25 ? 5 : kills >= 15 ? 4 : kills >= 8 ? 3 : kills >= 3 ? 2 : kills >= 1 ? 1 : 0;
            return (
              <div key={b.id} className="baked-card" style={{ padding: 11, opacity: kills > 0 ? 1 : 0.62, display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={b.asset} alt={b.name} style={{ width: 56, height: 56, objectFit: 'contain', filter: kills > 0 ? 'none' : 'brightness(0.35)' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 800, color: '#f6c445' }}>
                    <span>SECTOR {String(b.sectorId).padStart(2, '0')}</span>
                    <span>Mastery Lv {masteryLv}/5</span>
                  </div>
                  <div className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: '#ffffff' }}>{b.name}</div>
                  <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                    Kills: <strong style={{ color: '#6ee7b7' }}>{kills}</strong> • ATK Bonus: <strong style={{ color: '#38bdf8' }}>+{(Math.min(25, kills) * 0.4).toFixed(1)}%</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {section === 'blueprints' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 8 }}>
          {SHIP_PART_BLUEPRINTS.map((bp) => {
            const known = discoveredBlueprints.includes(bp.id);
            const rm = RARITY_META[bp.rarity];
            return (
              <div key={bp.id} className="baked-card" style={{ padding: 10, borderColor: known ? rm.border : undefined, opacity: known ? 1 : 0.56, display: 'flex', alignItems: 'center', gap: 9 }}>
                <NavBakedIcon id={`slot_${bp.family}`} size={30} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: rm.color }}>{rm.label} • {bp.family.toUpperCase()}</div>
                  <div className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#ffffff' }}>{known ? bp.name : '??? Undiscovered'}</div>
                  <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>{known ? bp.lore : bp.sourceHint}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {section === 'items' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))', gap: 8 }}>
          {allItems.map((it) => {
            const qty = inventory[it.id] ?? 0;
            return (
              <div key={it.id} className="baked-card" style={{ padding: 10, display: 'flex', alignItems: 'center', gap: 9 }}>
                <ItemBakedIcon itemId={it.id} size={32} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: it.color }}>{it.name}</div>
                  <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                    {it.rarity.toUpperCase()} • {it.sellValue} CR • In Hold: <strong>{qty.toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {section === 'milestones' && (
        <div className="baked-panel" style={{ padding: 14 }}>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: '#6ee7b7', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
            <Award size={18} /> GLOBAL FLEET SKILL RANK MILESTONES (+{ms.totalBonusPct}% GLOBAL SPEED, XP &amp; ATK!)
          </div>
          <div style={{ fontSize: 13, color: '#d5e2f2', marginBottom: 12 }}>
            Every discipline reaching Rank <strong>25</strong>, <strong>50</strong>, <strong>75</strong> (+1.2% each), or <strong>100</strong> (+2.4%) permanently empowers your entire Fleet!
            Currently achieved: <strong>{ms.r25}</strong>× R25 · <strong>{ms.r50}</strong>× R50 · <strong>{ms.r75}</strong>× R75 · <strong>{ms.r100}</strong>× R100.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 7 }}>
            {SKILLS.map((sk) => {
              const lv = skills[sk.id]?.level ?? 1;
              return (
                <div key={sk.id} className="melvor-well" style={{ padding: '7px 9px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>{sk.name}</span>
                  <div style={{ display: 'flex', gap: 4, fontSize: 11, fontWeight: 800 }}>
                    {[25, 50, 75, 100].map((m) => (
                      <span key={m} style={{ padding: '1px 4px', borderRadius: 3, background: lv >= m ? 'rgba(52,211,153,0.28)' : 'rgba(15,23,42,0.8)', color: lv >= m ? '#6ee7b7' : '#64748b' }}>
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * HORIZON PROTOCOL ASCENSION (PRESTIGE TREE) & DEEP-SPACE ARMADA EXPEDITIONS BOARD:
 * Hosted inside the unified Phase 6 Endgame & Ascension Command Center!
 */
const AscensionLegacyBoard: React.FC = () => {
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const ascensionCount = useGameStore((s) => s.ascensionCount);
  const quantumPoints = useGameStore((s) => s.quantumPoints);
  const ascensionPerks = useGameStore((s) => s.ascensionPerks);
  const activeExpeditions = useGameStore((s) => s.activeExpeditions);

  const getPendingQuantumPoints = useGameStore((s) => s.getPendingQuantumPoints);
  const buyAscensionPerk = useGameStore((s) => s.buyAscensionPerk);
  const performAscension = useGameStore((s) => s.performAscension);
  const startExpedition = useGameStore((s) => s.startExpedition);
  const claimExpedition = useGameStore((s) => s.claimExpedition);

  const pendingQp = getPendingQuantumPoints();
  const now = Date.now();

  const fmtTime = (sec: number) => {
    if (sec <= 0) return 'READY!';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto', display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 14 }}>
      {/* LEFT: TIMED DEEP-SPACE ARMADA EXPEDITIONS (DETERMINISTIC FLEET MISSIONS!) */}
      <div className="baked-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="font-display" style={{ fontSize: 18, fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 7 }}>
            <Compass size={18} /> ARMADA EXPEDITION BOARD
          </span>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#6ee7b7' }}>Active Fleets: {activeExpeditions.length}/2</span>
        </div>
        <div style={{ fontSize: 13, color: '#cbd5e1' }}>
          Dispatch reserve escort wings on timed deep-space missions for guaranteed alloys, credits, and rare Ship Part Blueprints!
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {EXPEDITIONS.map((ex) => {
            const unlocked = highestSectorBossCleared >= ex.minSectorCleared;
            const running = activeExpeditions.find((a) => a.defId === ex.id);
            const remSec = running ? Math.max(0, Math.ceil((running.endsAt - now) / 1000)) : 0;
            const readyToClaim = Boolean(running && remSec <= 0);

            return (
              <div key={ex.id} className="baked-card" style={{ padding: 11, opacity: unlocked ? 1 : 0.56, borderColor: readyToClaim ? '#34d399' : undefined }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#ffffff' }}>{ex.name}</span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: ex.accent, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> {fmtTime(ex.durationSec)}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: '#cbd5e1', margin: '3px 0 6px' }}>{ex.subtitle}</div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8, fontSize: 12, fontWeight: 700 }}>
                  <span style={{ color: '#f6c445' }}>+{ex.rewardCredits.toLocaleString()} CR</span>
                  {ex.rewardItems.map((ri) => (
                    <span key={ri.itemId} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: ITEMS[ri.itemId]?.color ?? '#e2e8f0' }}>
                      <ItemBakedIcon itemId={ri.itemId} size={15} /> +{ri.qty} {ITEMS[ri.itemId]?.name}
                    </span>
                  ))}
                  {ex.rewardBlueprintPool && (
                    <span style={{ color: '#c084fc' }}>+ Unlocks 1 Missing Blueprint!</span>
                  )}
                </div>

                {!unlocked ? (
                  <div style={{ fontSize: 12, color: '#fda4af', fontWeight: 700 }}>
                    <Lock size={12} style={{ verticalAlign: 'middle' }} /> Clear Sector {ex.minSectorCleared} Boss to unlock
                  </div>
                ) : readyToClaim && running ? (
                  <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={() => claimExpedition(running.id)}>
                    <CheckCircle2 size={14} /> Claim Expedition Haul!
                  </button>
                ) : running ? (
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: '#7dd3fc', textAlign: 'center', padding: '5px', borderRadius: 5, background: 'rgba(14,165,233,0.16)' }}>
                    Fleet En Route — Returning in {fmtTime(remSec)}
                  </div>
                ) : (
                  <button
                    className="baked-btn baked-btn-primary"
                    style={{ width: '100%' }}
                    disabled={activeExpeditions.length >= 2}
                    onClick={() => startExpedition(ex.id)}
                  >
                    <Rocket size={13} /> Dispatch Armada Wing
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: HORIZON PROTOCOL ASCENSION / PRESTIGE PERK TREE */}
      <div className="baked-panel-gold" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="font-display" style={{ fontSize: 18, fontWeight: 800, color: '#f6c445', display: 'flex', alignItems: 'center', gap: 7 }}>
            <Sparkles size={18} /> HORIZON PROTOCOL ASCENSION
          </span>
          <span style={{ fontSize: 13, fontWeight: 800, color: '#c084fc' }}>Ascensions: {ascensionCount}</span>
        </div>

        <div className="melvor-well" style={{ padding: 11, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div style={{ fontSize: 12, color: '#7dd3fc', fontWeight: 800 }}>QUANTUM TELEMETRY POINTS</div>
            <div className="font-display" style={{ fontSize: 24, fontWeight: 800, color: '#ffffff' }}>{quantumPoints} QP</div>
            <div style={{ fontSize: 12, color: '#cbd5e1' }}>
              Keeps ALL Discovered Blueprints, Epic/Legendary Parts, Achievements &amp; Star Nodes!
            </div>
          </div>
          <button
            className="baked-btn baked-btn-gold"
            disabled={pendingQp <= 0}
            onClick={() => performAscension()}
            style={{ minWidth: 165 }}
          >
            {pendingQp > 0 ? (
              <><Zap size={14} /> Ascend (+{pendingQp} QP)</>
            ) : (
              <><Lock size={13} /> Clear S08 Boss</>
            )}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {ASCENSION_PERKS.map((pk) => {
            const rank = ascensionPerks[pk.id] ?? 0;
            const cost = pk.baseCost + rank * pk.costStep;
            const maxed = rank >= pk.maxRank;
            const canBuy = !maxed && quantumPoints >= cost;
            return (
              <div key={pk.id} className="baked-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 7 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className="font-display" style={{ fontSize: 14, fontWeight: 800, color: pk.accent }}>{pk.name}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#ffffff' }}>{rank}/{pk.maxRank}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#d5e2f2', marginTop: 3 }}>{pk.description}</div>
                </div>
                <button
                  className="baked-btn baked-btn-primary"
                  style={{ width: '100%', padding: '4px 8px', fontSize: 12 }}
                  disabled={!canBuy}
                  onClick={() => buyAscensionPerk(pk.id)}
                >
                  {maxed ? 'MAXED' : `Unlock (${cost} QP)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const AscensionView: React.FC = () => {
  return <EndgameHubView ascensionContent={<AscensionLegacyBoard />} />;
};
