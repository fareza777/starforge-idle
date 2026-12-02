import React, { useEffect, useState } from 'react';
import {
  Play,
  PlusCircle,
  HardDrive,
  Settings,
  Film,
  Info,
  Power,
  X,
  Download,
  Upload,
  Trash2,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ThemeMode } from '../../types/game';
import { useGameStore } from '../../store/useGameStore';
import {
  deleteSlotRaw,
  getMostRecentSaveSlot,
  listSaveSlots,
  readSlotRaw,
  SaveSlotId,
  SaveSlotSummary,
} from '../../store/saveSlots';
import { HULL_TIERS } from '../../data/shipEvolution';
import { DOCTRINE_MAP, FLEET_EMBLEMS } from '../../data/campaignSetup';
import { sfxEngine } from '../../audio/sfxEngine';
import { MainMenu3DBackdrop } from './MainMenu3DBackdrop';
import { FleetEmblemSvg } from './FleetEmblemSvg';

interface MainMenuScreenProps {
  onContinue: (slotId: SaveSlotId) => void;
  onNewCampaign: (slotId?: SaveSlotId) => void;
  onReplayIntro: () => void;
}

type MenuPanel = null | 'slots' | 'settings' | 'about' | 'exit';

type DesktopBridge = {
  isDesktop?: boolean;
  toggleFullscreen?: () => Promise<boolean>;
  isFullscreen?: () => Promise<boolean>;
  quitApp?: () => Promise<void>;
};

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  onContinue,
  onNewCampaign,
  onReplayIntro,
}) => {
  const theme = useGameStore((s) => s.theme);
  const setTheme = useGameStore((s) => s.setTheme);
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const ambienceEnabled = useGameStore((s) => s.ambienceEnabled);
  const volume = useGameStore((s) => s.volume);
  const setAudioConfig = useGameStore((s) => s.setAudioConfig);
  const importSaveToSlot = useGameStore((s) => s.importSaveToSlot);

  const [slots, setSlots] = useState<SaveSlotSummary[]>(() => listSaveSlots());
  const [panel, setPanel] = useState<MenuPanel>(null);
  const [importSlot, setImportSlot] = useState<SaveSlotId>(1);
  const [importText, setImportText] = useState('');
  const [slotNotice, setSlotNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<SaveSlotId | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const continueSlot = getMostRecentSaveSlot();
  const previewHull = continueSlot?.hullTier ?? 1;
  const previewPaint = continueSlot?.paint ?? 'default';

  const refreshSlots = () => setSlots(listSaveSlots());

  useEffect(() => {
    const desk = (window as unknown as { starforgeDesktop?: DesktopBridge }).starforgeDesktop;
    if (desk?.isFullscreen) {
      desk.isFullscreen().then((v) => setIsFullscreen(Boolean(v))).catch(() => {});
    } else if (typeof document !== 'undefined') {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  }, []);

  const toggleFullscreen = async () => {
    sfxEngine.playClick();
    const desk = (window as unknown as { starforgeDesktop?: DesktopBridge }).starforgeDesktop;
    if (desk?.toggleFullscreen) {
      const next = await desk.toggleFullscreen();
      setIsFullscreen(Boolean(next));
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore browser fullscreen denial
    }
  };

  const handleExit = () => {
    sfxEngine.playClick();
    const desk = (window as unknown as { starforgeDesktop?: DesktopBridge }).starforgeDesktop;
    if (desk?.quitApp) {
      desk.quitApp();
      return;
    }
    setPanel('exit');
  };

  const formatSavedTime = (ts: number) => {
    if (!ts) return 'Never';
    const d = new Date(ts);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: '#050912', overflow: 'hidden' }}>
      {/* Live 3D Flagship & Space Particles */}
      <MainMenu3DBackdrop
        hullTier={previewHull}
        paint={previewPaint}
        visualTiers={(continueSlot ? DOCTRINE_MAP[continueSlot.doctrine] : DOCTRINE_MAP.vanguard)?.starterVisualTiers}
        accentColor={(continueSlot ? DOCTRINE_MAP[continueSlot.doctrine] : DOCTRINE_MAP.vanguard)?.accent}
        offsetX={1.65}
      />

      {/* Left-edge gradient scrim so menu typography stays razor-sharp */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, rgba(4,8,18,0.92) 0%, rgba(4,8,18,0.62) 42%, rgba(4,8,18,0.12) 78%)',
          pointerEvents: 'none',
        }}
      />

      {/* Main Steam Title Command Column */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '28px 34px 22px',
          width: 'min(94vw, 430px)',
        }}
      >
        {/* Game Brand Header */}
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <img src="assets/brand/f7_mark.svg" alt="F7 Developer" style={{ width: 22, height: 22, objectFit: 'contain' }} />
            <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.18em', color: '#f6c445' }}>
              F7 DEVELOPER PRESENTS
            </span>
          </div>
          <div
            className="font-display"
            style={{
              fontSize: 38,
              fontWeight: 800,
              letterSpacing: '0.10em',
              color: '#ffffff',
              lineHeight: 1.05,
              textShadow: '0 4px 24px rgba(56,189,248,0.42)',
            }}
          >
            STARFORGE
          </div>
          <div
            className="font-display"
            style={{
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: '0.32em',
              color: '#38bdf8',
              marginTop: 5,
            }}
          >
            HORIZON PROTOCOL
          </div>
        </div>

        {/* Menu Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '18px 0' }}>
          {continueSlot && (
            <button
              className="baked-btn baked-btn-gold"
              onClick={() => {
                sfxEngine.playWarpEngage();
                onContinue(continueSlot.slotId);
              }}
              style={{
                width: '100%',
                padding: '11px 14px',
                justifyContent: 'space-between',
                textAlign: 'left',
                boxShadow: '0 0 24px rgba(246, 196, 69, 0.35)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <FleetEmblemSvg
                  emblem={continueSlot.emblem}
                  size={30}
                  color={FLEET_EMBLEMS.find((e) => e.id === continueSlot.emblem)?.accent ?? '#38bdf8'}
                />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 800, color: '#ffffff' }}>
                    <Play size={14} /> CONTINUE — SLOT {continueSlot.slotId}
                  </span>
                  <span style={{ display: 'block', fontSize: 11.5, color: '#fef08a', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'none' }}>
                    {continueSlot.shipName} ({continueSlot.registryCode}) • T{continueSlot.hullTier} • {continueSlot.highestSectorBossCleared}/25 Bosses
                  </span>
                </span>
              </span>
            </button>
          )}

          <button
            className={`baked-btn ${continueSlot ? 'baked-btn-primary' : 'baked-btn-gold'}`}
            style={{ width: '100%', padding: '9px 14px', justifyContent: 'flex-start', fontSize: 13.5 }}
            onClick={() => {
              sfxEngine.playClick();
              onNewCampaign();
            }}
          >
            <PlusCircle size={15} /> New Campaign
          </button>

          <button
            className="baked-btn baked-btn-primary"
            style={{ width: '100%', padding: '8px 14px', justifyContent: 'space-between', fontSize: 13 }}
            onClick={() => {
              sfxEngine.playClick();
              refreshSlots();
              setSlotNotice('');
              setPanel('slots');
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <HardDrive size={14} /> Save Slots
            </span>
            <span style={{ fontSize: 11, color: '#7dd3fc' }}>
              {slots.filter((s) => s.exists).length}/3 Used
            </span>
          </button>

          <button
            className="baked-btn baked-btn-primary"
            style={{ width: '100%', padding: '8px 14px', justifyContent: 'flex-start', fontSize: 13 }}
            onClick={() => {
              sfxEngine.playClick();
              setPanel('settings');
            }}
          >
            <Settings size={14} /> Settings
          </button>

          <button
            className="baked-btn baked-btn-primary"
            style={{ width: '100%', padding: '8px 14px', justifyContent: 'flex-start', fontSize: 13 }}
            onClick={() => {
              sfxEngine.playClick();
              onReplayIntro();
            }}
          >
            <Film size={14} /> Replay Intro
          </button>

          <button
            className="baked-btn baked-btn-primary"
            style={{ width: '100%', padding: '8px 14px', justifyContent: 'flex-start', fontSize: 13 }}
            onClick={() => {
              sfxEngine.playClick();
              setPanel('about');
            }}
          >
            <Info size={14} /> About
          </button>

          <button
            className="baked-btn baked-btn-danger"
            style={{ width: '100%', padding: '8px 14px', justifyContent: 'flex-start', fontSize: 13, marginTop: 4 }}
            onClick={handleExit}
          >
            <Power size={14} /> Exit to Desktop
          </button>
        </div>

        {/* Footer telemetry & audio quick toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 11.5, color: '#8ea3c2' }}>
          <span>v1.0.0 • Horizon Protocol Command Build</span>
          <button
            onClick={() => setAudioConfig(sfxEnabled, !ambienceEnabled, volume)}
            title="Toggle Deep-Space Hull Reactor Ambience"
            style={{
              background: 'rgba(10, 18, 34, 0.85)',
              border: `1px solid ${ambienceEnabled ? '#38bdf8' : 'rgba(148,163,184,0.28)'}`,
              borderRadius: 5,
              padding: '4px 8px',
              color: ambienceEnabled ? '#7dd3fc' : '#94a3b8',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            {ambienceEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
            Ambience {ambienceEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Bottom-Right Live Flagship Telemetry Tag */}
      <div
        className="baked-panel"
        style={{
          position: 'absolute',
          right: 26,
          bottom: 22,
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          pointerEvents: 'none',
        }}
      >
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#38bdf8', letterSpacing: '0.1em' }}>
            {continueSlot ? `ACTIVE FLAGSHIP • ${continueSlot.registryCode}` : 'DRYDOCK PREVIEW • READY'}
          </div>
          <div className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#ffffff' }}>
            {continueSlot ? continueSlot.shipName : HULL_TIERS[0].name}
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>
            {HULL_TIERS[Math.max(0, previewHull - 1)]?.name} • {continueSlot ? DOCTRINE_MAP[continueSlot.doctrine]?.name : 'Ready to Commission'}
          </div>
        </div>
      </div>

      {/* ==================== MODAL OVERLAYS (SAVE SLOTS / SETTINGS / ABOUT / EXIT) ==================== */}
      {panel && (
        <div
          onClick={() => setPanel(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 12,
            background: 'rgba(3, 7, 16, 0.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          {/* SAVE SLOTS MODAL */}
          {panel === 'slots' && (
            <div
              className="baked-panel"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(94vw, 660px)', maxHeight: '86vh', padding: 18, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="font-display" style={{ fontSize: 20, fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <HardDrive size={18} /> CAMPAIGN SAVE SLOTS (3 SLOTS + IMPORT / EXPORT)
                </div>
                <X size={18} style={{ cursor: 'pointer' }} onClick={() => setPanel(null)} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {slots.map((s) => {
                  const embAccent = FLEET_EMBLEMS.find((e) => e.id === s.emblem)?.accent ?? '#38bdf8';
                  return (
                    <div key={s.slotId} className="melvor-well" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <FleetEmblemSvg emblem={s.emblem} size={34} color={s.exists ? embAccent : '#475569'} />
                        <div style={{ minWidth: 0 }}>
                          <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: s.exists ? '#ffffff' : '#94a3b8' }}>
                            SLOT {s.slotId}: {s.exists ? `${s.shipName} (${s.registryCode})` : 'Empty Campaign Slot'}
                          </div>
                          {s.exists ? (
                            <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                              Hull T{s.hullTier} • {s.highestSectorBossCleared}/25 Bosses • {s.credits.toLocaleString()} CR • Total Lv {s.totalLevel} • {formatSavedTime(s.savedAt)}
                            </div>
                          ) : (
                            <div style={{ fontSize: 12, color: '#64748b' }}>Available for a new flagship campaign or JSON import.</div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {s.exists ? (
                          <>
                            <button
                              className="baked-btn baked-btn-gold"
                              style={{ padding: '4px 10px', fontSize: 11.5 }}
                              onClick={() => {
                                sfxEngine.playWarpEngage();
                                onContinue(s.slotId);
                              }}
                            >
                              <Play size={12} /> Load
                            </button>
                            <button
                              className="baked-btn baked-btn-primary"
                              style={{ padding: '4px 9px', fontSize: 11.5 }}
                              title="Copy Save JSON"
                              onClick={() => {
                                const raw = readSlotRaw(s.slotId) ?? '';
                                navigator.clipboard?.writeText(raw);
                                setSlotNotice(`Slot ${s.slotId} JSON copied to clipboard!`);
                              }}
                            >
                              <Download size={12} /> Export
                            </button>
                            {confirmDelete === s.slotId ? (
                              <button
                                className="baked-btn baked-btn-danger"
                                style={{ padding: '4px 9px', fontSize: 11.5 }}
                                onClick={() => {
                                  deleteSlotRaw(s.slotId);
                                  setConfirmDelete(null);
                                  refreshSlots();
                                  setSlotNotice(`Slot ${s.slotId} cleared.`);
                                }}
                              >
                                Confirm Delete
                              </button>
                            ) : (
                              <button
                                className="baked-btn baked-btn-danger"
                                style={{ padding: '4px 8px', fontSize: 11.5 }}
                                title="Delete Slot"
                                onClick={() => setConfirmDelete(s.slotId)}
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            className="baked-btn baked-btn-primary"
                            style={{ padding: '4px 11px', fontSize: 11.5 }}
                            onClick={() => {
                              sfxEngine.playClick();
                              onNewCampaign(s.slotId);
                            }}
                          >
                            <PlusCircle size={12} /> New Here
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Import into chosen slot */}
              <div className="melvor-well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 700, color: '#7dd3fc' }}>
                  <span>IMPORT SAVE JSON</span>
                  <select
                    value={importSlot}
                    onChange={(e) => setImportSlot(Number(e.target.value) as SaveSlotId)}
                    style={{ background: '#0e192d', color: '#fff', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 4, padding: '2px 8px', fontSize: 11.5 }}
                  >
                    <option value={1}>Into Slot 1</option>
                    <option value={2}>Into Slot 2</option>
                    <option value={3}>Into Slot 3</option>
                  </select>
                </div>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste exported Starforge save JSON here..."
                  style={{ width: '100%', height: 74, background: 'rgba(4,9,18,0.85)', color: '#cbd5e1', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 5, padding: 8, fontSize: 11 }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#6ee7b7', fontWeight: 600 }}>{slotNotice}</span>
                  <button
                    className="baked-btn baked-btn-primary"
                    style={{ padding: '4px 12px', fontSize: 11.5 }}
                    onClick={() => {
                      const ok = importSaveToSlot(importSlot, importText);
                      if (ok) {
                        refreshSlots();
                        setSlotNotice(`Imported cleanly into Slot ${importSlot}!`);
                        onContinue(importSlot);
                      } else {
                        setSlotNotice('Invalid save JSON format.');
                      }
                    }}
                  >
                    <Upload size={12} /> Import &amp; Launch
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS MODAL */}
          {panel === 'settings' && (
            <div
              className="baked-panel"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(92vw, 520px)', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="font-display" style={{ fontSize: 20, fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Settings size={18} /> DISPLAY, THEME &amp; AUDIO SETTINGS
                </div>
                <X size={18} style={{ cursor: 'pointer' }} onClick={() => setPanel(null)} />
              </div>

              <div>
                <div className="combat-section-label" style={{ marginBottom: 6 }}>
                  <span>INTERFACE THEME</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                  {(
                    [
                      ['light-command', 'Light Command'],
                      ['deep-space', 'Deep-Space Dark'],
                      ['tactical-amber', 'Tactical Amber'],
                    ] as [ThemeMode, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setTheme(id)}
                      className={`baked-btn ${theme === id ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                      style={{ fontSize: 11.5, padding: '6px 8px' }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="melvor-well" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="combat-section-label">
                  <span>TACTICAL AUDIO &amp; HULL AMBIENCE</span>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', color: '#e2e8f0' }}>
                  <input type="checkbox" checked={sfxEnabled} onChange={(e) => setAudioConfig(e.target.checked, ambienceEnabled, volume)} />
                  Enable Combat, Drydock &amp; Bridge Sound Effects
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', color: '#e2e8f0' }}>
                  <input type="checkbox" checked={ambienceEnabled} onChange={(e) => setAudioConfig(sfxEnabled, e.target.checked, volume)} />
                  Enable Deep-Space Reactor Ambience
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#cbd5e1' }}>
                  <span>Master Volume: <strong>{Math.round(volume * 100)}%</strong></span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(volume * 100)}
                    onChange={(e) => setAudioConfig(sfxEnabled, ambienceEnabled, Number(e.target.value) / 100)}
                    style={{ flex: 1, accentColor: '#38bdf8' }}
                  />
                </div>
              </div>

              <div className="melvor-well" style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>Window Display Mode</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                    Current: {isFullscreen ? 'Fullscreen' : 'Windowed'}
                  </div>
                </div>
                <button className="baked-btn baked-btn-primary" style={{ fontSize: 12 }} onClick={toggleFullscreen}>
                  {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  {isFullscreen ? 'Switch to Windowed' : 'Switch to Fullscreen'}
                </button>
              </div>
            </div>
          )}

          {/* ABOUT MODAL */}
          {panel === 'about' && (
            <div
              className="baked-panel-gold"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(92vw, 520px)', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img src="assets/brand/f7_mark.svg" alt="F7 Developer" style={{ width: 32, height: 32, objectFit: 'contain' }} />
                  <div>
                    <div className="font-display" style={{ fontSize: 19, fontWeight: 800, color: '#f6c445' }}>
                      STARFORGE: HORIZON PROTOCOL
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Developed by F7 Developer • v1.0.0</div>
                  </div>
                </div>
                <X size={18} style={{ cursor: 'pointer' }} onClick={() => setPanel(null)} />
              </div>

              <p className="text-justified" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: '#dbe7f5' }}>
                Command and evolve a modular deep-space flagship from a frontier Mark-One Prospector into the Sovereign Ark. Master fifty galactic disciplines, engineer fourteen live modular hardpoints, and break through twenty-five sequential combat sectors and multi-phase orbital guardians as your fleet continues operating even while you are away.
              </p>

              <div className="melvor-well" style={{ padding: '9px 12px', fontSize: 12, color: '#cbd5e1', lineHeight: 1.55 }}>
                • <strong>Modular 3D Drydock</strong> — ten evolving flagship classes, fourteen visible hardpoints, and six armor coatings.<br />
                • <strong>Galactic Industry &amp; Automation</strong> — fifty disciplines, drone fleets, and seamless offline progression.<br />
                • <strong>Twenty-Five Frontier Sectors</strong> — sequential combat escalations, tactical stances, and multi-phase bosses.
              </div>
            </div>
          )}

          {/* EXIT CONFIRMATION (WEB FALLBACK) */}
          {panel === 'exit' && (
            <div
              className="baked-panel-danger"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(90vw, 400px)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'center' }}
            >
              <div className="font-display" style={{ fontSize: 19, fontWeight: 800, color: '#fda4af' }}>
                EXIT TO DESKTOP
              </div>
              <p className="text-justified" style={{ margin: 0, fontSize: 13, color: '#cbd5e1', lineHeight: 1.55 }}>
                Your campaign progress is saved automatically to your local archive slots. You may safely exit the game or return to the title bridge.
              </p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                <button className="baked-btn baked-btn-primary" onClick={() => setPanel(null)}>
                  Stay in Menu
                </button>
                <button
                  className="baked-btn baked-btn-danger"
                  onClick={() => {
                    window.close();
                    setPanel(null);
                  }}
                >
                  Close Window
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
