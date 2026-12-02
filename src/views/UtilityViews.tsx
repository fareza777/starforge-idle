import React, { useState } from 'react';
import { Package, ShoppingBag, Trophy, Settings, Volume2, VolumeX, Download, Upload, Save, Trash2, Gift, Award, X, CheckCircle2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ITEMS, SKILLS } from '../data/skills';
import { ACHIEVEMENTS, DAILY_REWARDS } from '../data/questsAndAchievements';
import { ThemeMode } from '../types/game';
import { ItemBakedIcon, SkillIcon } from '../components/SkillIcon';

export const CargoView: React.FC = () => {
  const inventory = useGameStore((s) => s.inventory);
  const sellItem = useGameStore((s) => s.sellItem);
  const entries = Object.entries(inventory).filter(([, q]) => q > 0);

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto' }}>
      <div className="baked-panel" style={{ padding: 14 }}>
        <div className="font-display" style={{ fontSize: 19, fontWeight: 700, color: '#2ec486', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Package size={18} /> FLAGSHIP CARGO HOLD ({entries.length} Resource Stacks)
        </div>
        {entries.length === 0 ? (
          <div style={{ padding: 24, color: '#64748b', textAlign: 'center' }}>Cargo hold is empty. Mine asteroids or defeat hostiles to collect resources!</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
            {entries.map(([id, qty]) => {
              const item = ITEMS[id];
              if (!item) return null;
              return (
                <div key={id} className="baked-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ color: item.color, fontSize: 14.5, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <ItemBakedIcon itemId={id} size={28} />
                        {item.name}
                      </strong>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc' }}>×{qty.toLocaleString()}</span>
                    </div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', textTransform: 'uppercase', marginTop: 3 }}>
                      {item.rarity} • {item.category} • {item.sellValue} CR ea
                    </div>
                    <div style={{ fontSize: 12.5, color: '#b4c6df', marginTop: 4 }}>{item.description}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="baked-btn baked-btn-gold" style={{ flex: 1, padding: '4px 6px', fontSize: 12 }} onClick={() => sellItem(id, 1)}>
                      Sell 1
                    </button>
                    <button className="baked-btn baked-btn-danger" style={{ flex: 1, padding: '4px 6px', fontSize: 12 }} onClick={() => sellItem(id, Math.max(1, Math.floor(qty / 2)))}>
                      Sell 50%
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const MarketView: React.FC = () => {
  const credits = useGameStore((s) => s.credits);
  const buyMarketItem = useGameStore((s) => s.buyMarketItem);
  const stockIds = ['patch_gel', 'nano_repair_kit', 'ferrite_plate', 'titanium_alloy', 'solar_cell_charge', 'nav_data_core', 'drone_chassis', 'micro_processor'];

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto' }}>
      <div className="baked-panel" style={{ padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span className="font-display" style={{ fontSize: 19, fontWeight: 700, color: '#e5b94c', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={18} /> GALACTIC STARPORT EXCHANGE
          </span>
          <span className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#e5b94c' }}>
            Balance: {credits.toLocaleString()} CR
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
          {stockIds.map((id) => {
            const item = ITEMS[id];
            if (!item) return null;
            const price = Math.round(item.sellValue * 3.5);
            return (
              <div key={id} className="baked-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <strong style={{ color: item.color, fontSize: 14.5, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <ItemBakedIcon itemId={id} size={28} />
                    {item.name}
                  </strong>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 4 }}>{item.description}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#e5b94c', fontWeight: 700, fontSize: 13.5 }}>{price.toLocaleString()} CR</span>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button className="baked-btn baked-btn-primary" style={{ padding: '4px 9px', fontSize: 12 }} disabled={credits < price} onClick={() => buyMarketItem(id, 1)}>
                      Buy 1
                    </button>
                    <button className="baked-btn baked-btn-gold" style={{ padding: '4px 9px', fontSize: 12 }} disabled={credits < price * 5} onClick={() => buyMarketItem(id, 5)}>
                      Buy 5
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const AchievementsView: React.FC = () => {
  const unlocked = useGameStore((s) => s.unlockedAchievements);

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto' }}>
      <div className="baked-panel" style={{ padding: 14 }}>
        <div className="font-display" style={{ fontSize: 19, fontWeight: 700, color: '#e5b94c', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Trophy size={18} /> STEAM ACHIEVEMENTS ({unlocked.length} / {ACHIEVEMENTS.length})
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10 }}>
          {ACHIEVEMENTS.map((a) => {
            const done = unlocked.includes(a.id);
            return (
              <div key={a.id} className="baked-card" style={{ padding: 12, opacity: done ? 1 : 0.65 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="font-display" style={{ fontSize: 16.5, fontWeight: 700, color: done ? '#e5b94c' : '#e2e8f0' }}>{a.title}</span>
                  {done && <CheckCircle2 size={16} color="#2ec486" />}
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1', margin: '5px 0 9px' }}>{a.description}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: '#94a3b8' }}>Steam ID: {a.steamId}</span>
                  <span style={{ color: '#e5b94c', fontWeight: 700 }}>+{a.rewardCredits.toLocaleString()} CR</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const theme = useGameStore((s) => s.theme);
  const setTheme = useGameStore((s) => s.setTheme);
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const ambienceEnabled = useGameStore((s) => s.ambienceEnabled);
  const volume = useGameStore((s) => s.volume);
  const setAudioConfig = useGameStore((s) => s.setAudioConfig);
  const saveGame = useGameStore((s) => s.saveGame);
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const resetSave = useGameStore((s) => s.resetSave);
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="baked-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} /> DISPLAY, THEME &amp; AUDIO
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Interface Theme (Default: Deep-Space Dark)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {(
                [
                  ['deep-space', 'Deep-Space Dark'],
                  ['light-command', 'Light Command'],
                  ['tactical-amber', 'Tactical Amber'],
                ] as [ThemeMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTheme(id)}
                  className={`baked-btn ${theme === id ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                  style={{ flex: 1, fontSize: 11 }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 8, background: 'rgba(2,6,23,0.55)', border: '1px solid rgba(148,163,184,0.16)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              {sfxEnabled ? <Volume2 size={15} color="#38bdf8" /> : <VolumeX size={15} color="#64748b" />}
              Sci-Fi SFX &amp; Hull Ambience (Zero Musical Instruments)
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginBottom: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={sfxEnabled} onChange={(e) => setAudioConfig(e.target.checked, ambienceEnabled, volume)} />
              Enable Tactile Sci-Fi SFX (Lasers, Mining, Forge, UI, Rare Drops)
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginBottom: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={ambienceEnabled} onChange={(e) => setAudioConfig(sfxEnabled, e.target.checked, volume)} />
              Enable Subtle Deep-Space Hull Reactor Ambience (Non-Musical)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11 }}>
              <span>Volume: {Math.round(volume * 100)}%</span>
              <input type="range" min={0} max={100} value={Math.round(volume * 100)} onChange={(e) => setAudioConfig(sfxEnabled, ambienceEnabled, Number(e.target.value) / 100)} />
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 8, background: 'rgba(2,6,23,0.55)', border: '1px solid rgba(148,163,184,0.14)', fontSize: 12, color: '#94a3b8' }}>
            <strong style={{ color: '#e5b94c' }}>ABOUT STARFORGE IDLE: HORIZON PROTOCOL</strong>
            <p className="text-justified" style={{ margin: '6px 0 0', lineHeight: 1.55, fontSize: 13.5, color: '#cbd5e1' }}>
              Developed by <strong>F7 Developer</strong> for Steam PC. Features 50 distinct galactic disciplines (600 operations), 25 sequential combat sectors with multi-phase bosses, 10 evolving Blender-3D flagship hulls, 14 interactive 3D modular hardpoints, 30 RPG Main &amp; Side Quests, 40 Steam Achievements, 100% precision progress cycles, and Steam Cloud integration.
            </p>
          </div>
        </div>

        <div className="baked-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#e5b94c' }}>
            STEAM CLOUD &amp; SAVE MANAGEMENT
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="baked-btn baked-btn-primary"
              onClick={() => {
                saveGame();
                setStatusMsg('Saved cleanly to Local Disk + Steam Cloud bridge!');
              }}
            >
              <Save size={13} /> Save Now
            </button>
            <button
              className="baked-btn baked-btn-gold"
              onClick={() => {
                navigator.clipboard?.writeText(exportSave());
                setStatusMsg('Save JSON copied to clipboard!');
              }}
            >
              <Download size={13} /> Copy Export
            </button>
          </div>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste exported Save JSON here to restore..."
            style={{ width: '100%', height: 110, background: 'rgba(2,6,23,0.75)', color: '#cbd5e1', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 6, padding: 8, fontSize: 11 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="baked-btn baked-btn-primary"
              onClick={() => {
                const ok = importSave(importText);
                setStatusMsg(ok ? 'Save imported successfully!' : 'Invalid save format.');
              }}
            >
              <Upload size={13} /> Import Save
            </button>
            <button className="baked-btn baked-btn-danger" onClick={resetSave}>
              <Trash2 size={13} /> Reset Campaign
            </button>
          </div>
          {statusMsg && <div style={{ fontSize: 12, color: '#4ade80', fontWeight: 600 }}>{statusMsg}</div>}
        </div>
      </div>
    </div>
  );
};

export const ModalsOverlay: React.FC = () => {
  const showOnboarding = useGameStore((s) => s.showOnboarding);
  const dismissOnboarding = useGameStore((s) => s.dismissOnboarding);
  const showDailyModal = useGameStore((s) => s.showDailyModal);
  const setShowDailyModal = useGameStore((s) => s.setShowDailyModal);
  const dailyStreak = useGameStore((s) => s.dailyStreak);
  const lastDailyClaimDate = useGameStore((s) => s.lastDailyClaimDate);
  const claimDailyReward = useGameStore((s) => s.claimDailyReward);
  const showMasteryModal = useGameStore((s) => s.showMasteryModal);
  const setShowMasteryModal = useGameStore((s) => s.setShowMasteryModal);
  const skills = useGameStore((s) => s.skills);
  const offlineReport = useGameStore((s) => s.offlineReport);
  const dismissOfflineReport = useGameStore((s) => s.dismissOfflineReport);

  const today = new Date().toISOString().slice(0, 10);
  const canClaimDaily = lastDailyClaimDate !== today;

  return (
    <>
      {showOnboarding && (
        <div style={modalBackdropStyle}>
          <div className="baked-panel-gold" style={{ width: 540, padding: 22 }}>
            <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: '#e5b94c', marginBottom: 8 }}>
              WELCOME ABOARD — COMMANDER BRIEFING
            </div>
            <p className="text-justified" style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, margin: '0 0 12px' }}>
              You begin with a humble <strong>Mk-I Scrap Prospector</strong> shuttle in Sector 01. Train across <strong>50 Galactic Skills</strong>, mine &amp; refine alloys, customize your flagship live in the <strong>Interactive 3D Hangar</strong>, and conquer <strong>12 Sequential Combat Sectors &amp; Bosses</strong> to evolve into the legendary <strong>Mk-X Sovereign Ark</strong>.
            </p>
            <ul style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.65, paddingLeft: 18, margin: '0 0 16px' }}>
              <li>Start <strong>Asteroid Mining</strong> on the left icon rail to gather Ferrite Ore.</li>
              <li>Open <strong>Combat</strong> to defeat Sector 01 hostiles in sequence until the Sector Boss unlocks.</li>
              <li>Open <strong>3D Hangar</strong> to rotate/zoom your Blender 3D ship 360° and mount visible modular upgrades.</li>
              <li>Check <strong>Quests</strong> for Main Story &amp; Side Contracts with RPG bridge briefings.</li>
            </ul>
            <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={dismissOnboarding}>
              Engage Horizon Protocol
            </button>
          </div>
        </div>
      )}

      {showDailyModal && (
        <div style={modalBackdropStyle} onClick={() => setShowDailyModal(false)}>
          <div className="baked-panel-gold" style={{ width: 560, padding: 20 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="font-display" style={{ fontSize: 20, fontWeight: 700, color: '#e5b94c', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Gift size={18} /> DAILY COMMAND SUPPLY (7-DAY STREAK)
              </span>
              <X size={18} style={{ cursor: 'pointer' }} onClick={() => setShowDailyModal(false)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
              {DAILY_REWARDS.map((r, idx) => {
                const isCurrent = idx === dailyStreak % DAILY_REWARDS.length;
                return (
                  <div
                    key={r.day}
                    className="baked-card"
                    style={{
                      padding: 8,
                      borderColor: isCurrent ? '#e5b94c' : undefined,
                      boxShadow: isCurrent ? '0 0 12px rgba(229,185,76,0.35)' : undefined,
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#e5b94c' }}>DAY {r.day}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#f8fafc', marginTop: 3 }}>+{r.credits.toLocaleString()} CR</div>
                    <div style={{ fontSize: 10, color: '#38bdf8' }}>+{r.qty} {ITEMS[r.itemId]?.name.split(' ')[0]}</div>
                  </div>
                );
              })}
            </div>
            <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} disabled={!canClaimDaily} onClick={claimDailyReward}>
              {canClaimDaily ? `Claim Day ${(dailyStreak % 7) + 1} Supply Crate` : 'Already Claimed Today — Return Tomorrow!'}
            </button>
          </div>
        </div>
      )}

      {showMasteryModal && (
        <div style={modalBackdropStyle} onClick={() => setShowMasteryModal(false)}>
          <div className="baked-panel" style={{ width: 640, maxHeight: '80vh', padding: 20, display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="font-display" style={{ fontSize: 20, fontWeight: 700, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={18} /> GALACTIC MASTERY GUILD OVERVIEW (50 SKILLS)
              </span>
              <X size={18} style={{ cursor: 'pointer' }} onClick={() => setShowMasteryModal(false)} />
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {SKILLS.map((sk) => {
                const sp = skills[sk.id];
                return (
                  <div key={sk.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', borderRadius: 5, background: 'rgba(2,6,23,0.6)', fontSize: 11 }}>
                    <span style={{ color: sk.accent, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <SkillIcon skillId={sk.id} size={20} />
                      {sk.name}
                    </span>
                    <span style={{ color: '#cbd5e1' }}>Lv {sp?.level ?? 1}/120 • Pool {(sp?.masteryPoolXp ?? 0).toLocaleString()}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {offlineReport && (
        <div style={modalBackdropStyle}>
          <div className="baked-panel-gold" style={{ width: 480, padding: 22 }}>
            <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: '#e5b94c', marginBottom: 6 }}>
              WHILE YOU WERE AWAY (100% OFFLINE SYNC)
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>
              Away for {Math.floor(offlineReport.secondsAway / 60)}m {offlineReport.secondsAway % 60}s • {offlineReport.activityName}
            </div>
            <div style={{ padding: 12, borderRadius: 8, background: 'rgba(2,6,23,0.65)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
              <div>Cycles Completed: <strong style={{ color: '#38bdf8' }}>{offlineReport.cyclesCompleted.toLocaleString()}</strong></div>
              <div>XP Earned: <strong style={{ color: '#4ade80' }}>+{offlineReport.xpGained.toLocaleString()} XP</strong></div>
              <div>Credits Earned: <strong style={{ color: '#e5b94c' }}>+{offlineReport.creditsGained.toLocaleString()} CR</strong></div>
              {Object.entries(offlineReport.itemsGained).map(([id, q]) => (
                <div key={id}>+{q.toLocaleString()} {ITEMS[id]?.name ?? id}</div>
              ))}
            </div>
            <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={dismissOfflineReport}>
              Collect Offline Progress
            </button>
          </div>
        </div>
      )}
    </>
  );
};

const modalBackdropStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 75,
  background: 'rgba(2, 6, 14, 0.76)',
  backdropFilter: 'blur(4px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
};
