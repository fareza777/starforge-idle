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
  ChevronRight,
} from 'lucide-react';
import { ThemeMode } from '../../types/game';
import { useGameStore } from '../../store/useGameStore';
import { UiScalePicker } from '../UiScalePicker';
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

  const usedSlotsCount = slots.filter((s) => s.exists).length;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: '#040812', overflow: 'hidden' }}>
      {/* Live 3D Rotating Flagship Hangar Backdrop */}
      <MainMenu3DBackdrop
        hullTier={previewHull}
        paint={previewPaint}
        visualTiers={(continueSlot ? DOCTRINE_MAP[continueSlot.doctrine] : DOCTRINE_MAP.vanguard)?.starterVisualTiers}
        accentColor={(continueSlot ? DOCTRINE_MAP[continueSlot.doctrine] : DOCTRINE_MAP.vanguard)?.accent}
        offsetX={1.65}
      />

      {/* Cinematic Atmospheric Vignette & Left Editorial Scrim */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(4,8,16,0.94) 0%, rgba(5,10,20,0.74) 38%, rgba(4,8,16,0.10) 76%), radial-gradient(circle at 72% 48%, transparent 32%, rgba(2,5,12,0.52) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Architectural Outer Frame Hairline */}
      <div
        style={{
          position: 'absolute',
          inset: 16,
          border: '1px solid rgba(148, 197, 255, 0.09)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Top-Right Minimal Utility Strip (Audio + Fullscreen) */}
      <div
        style={{
          position: 'absolute',
          top: 28,
          right: 30,
          zIndex: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button
          onClick={() => setAudioConfig(sfxEnabled, !ambienceEnabled, volume)}
          title="Toggle Deep-Space Hull Reactor Ambience"
          style={{
            background: 'rgba(8, 15, 28, 0.72)',
            backdropFilter: 'blur(10px)',
            border: `1px solid ${ambienceEnabled ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.20)'}`,
            borderRadius: 4,
            padding: '6px 10px',
            color: ambienceEnabled ? '#bae6fd' : '#94a3b8',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
          }}
        >
          {ambienceEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          <span>Ambience {ambienceEnabled ? 'On' : 'Off'}</span>
        </button>
        <button
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          style={{
            background: 'rgba(8, 15, 28, 0.72)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(148,163,184,0.20)',
            borderRadius: 4,
            padding: '6px 9px',
            color: '#cbd5e1',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        </button>
      </div>

      {/* Main Editorial Steam Command Column */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '38px 40px 30px',
          width: 'min(94vw, 476px)',
        }}
      >
        {/* Sculptural Title Lockup */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span style={{ width: 24, height: 2, background: '#38bdf8' }} />
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: '0.24em',
                color: '#8ea8c9',
                textTransform: 'uppercase',
              }}
            >
              HORIZON PROTOCOL · EDITION 1.0
            </span>
          </div>

          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: 'clamp(36px, 4.1vw, 44px)',
              fontWeight: 700,
              letterSpacing: '0.13em',
              lineHeight: 1.0,
              whiteSpace: 'nowrap',
              background: 'linear-gradient(180deg, #ffffff 18%, #bfd7f2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            STARWRIGHT
          </h1>

          <div
            className="font-display"
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              letterSpacing: '0.34em',
              color: '#e8b84b',
              marginTop: 9,
              textTransform: 'uppercase',
            }}
          >
            GALACTIC FLAGSHIP COMMAND
          </div>
        </div>

        {/* Navigation Rail */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '20px 0' }}>
          {continueSlot && (
            <button
              className="aaa-menu-primary"
              onClick={() => {
                sfxEngine.playWarpEngage();
                onContinue(continueSlot.slotId);
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <FleetEmblemSvg
                  emblem={continueSlot.emblem}
                  size={34}
                  color={FLEET_EMBLEMS.find((e) => e.id === continueSlot.emblem)?.accent ?? '#e8b84b'}
                />
                <div style={{ textAlign: 'left', minWidth: 0 }}>
                  <div
                    className="font-display"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 14.5,
                      fontWeight: 700,
                      letterSpacing: '0.10em',
                      color: '#ffffff',
                    }}
                  >
                    <Play size={13} fill="#e8b84b" color="#e8b84b" />
                    CONTINUE CAMPAIGN
                    <span style={{ fontSize: 10.5, color: '#e8b84b', letterSpacing: '0.14em' }}>
                      SLOT 0{continueSlot.slotId}
                    </span>
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontSize: 11.5,
                      color: '#b8cde4',
                      marginTop: 2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {continueSlot.shipName} ({continueSlot.registryCode}) · T{continueSlot.hullTier} · S{continueSlot.highestSectorBossCleared}/25
                  </div>
                </div>
              </div>
              <ChevronRight size={16} color="#e8b84b" style={{ flexShrink: 0 }} />
            </button>
          )}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              borderTop: '1px solid rgba(148, 197, 255, 0.14)',
              marginTop: continueSlot ? 6 : 0,
            }}
          >
            <button
              className="aaa-menu-item"
              onClick={() => {
                sfxEngine.playClick();
                onNewCampaign();
              }}
            >
              <span className="aaa-menu-left">
                <PlusCircle size={15} />
                <span>New Campaign</span>
              </span>
              <span className="aaa-menu-meta">COMMISSION FLAGSHIP</span>
            </button>

            <button
              className="aaa-menu-item"
              onClick={() => {
                sfxEngine.playClick();
                refreshSlots();
                setSlotNotice('');
                setPanel('slots');
              }}
            >
              <span className="aaa-menu-left">
                <HardDrive size={15} />
                <span>Save Archive</span>
              </span>
              <span className="aaa-menu-meta tabular-nums">{usedSlotsCount} / 3 SLOTS</span>
            </button>

            <button
              className="aaa-menu-item"
              onClick={() => {
                sfxEngine.playClick();
                setPanel('settings');
              }}
            >
              <span className="aaa-menu-left">
                <Settings size={15} />
                <span>Settings</span>
              </span>
              <span className="aaa-menu-meta">DISPLAY &amp; AUDIO</span>
            </button>

            <button
              className="aaa-menu-item"
              onClick={() => {
                sfxEngine.playClick();
                onReplayIntro();
              }}
            >
              <span className="aaa-menu-left">
                <Film size={15} />
                <span>Opening Briefing</span>
              </span>
              <span className="aaa-menu-meta">CINEMATIC</span>
            </button>

            <button
              className="aaa-menu-item"
              onClick={() => {
                sfxEngine.playClick();
                setPanel('about');
              }}
            >
              <span className="aaa-menu-left">
                <Info size={15} />
                <span>Overview</span>
              </span>
              <span className="aaa-menu-meta">SYSTEMS</span>
            </button>

            <button className="aaa-menu-item aaa-menu-danger" onClick={handleExit}>
              <span className="aaa-menu-left">
                <Power size={15} />
                <span>Exit to Desktop</span>
              </span>
              <span className="aaa-menu-meta">QUIT</span>
            </button>
          </div>
        </div>

        {/* Clean Minimal Build Telemetry Footer */}
        <div
          className="tabular-nums"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 10.5,
            color: '#637a9c',
            letterSpacing: '0.11em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          <span>BUILD 1.0.0</span>
          <span>·</span>
          <span>50 DISCIPLINES</span>
          <span>·</span>
          <span>25 SECTORS</span>
        </div>
      </div>

      {/* Bottom-Right Architectural Flagship Telemetry Plaque */}
      <div
        style={{
          position: 'absolute',
          right: 30,
          bottom: 28,
          zIndex: 2,
          padding: '10px 16px',
          background: 'rgba(6, 12, 24, 0.72)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(148, 197, 255, 0.18)',
          borderRight: '3px solid #38bdf8',
          pointerEvents: 'none',
          textAlign: 'right',
        }}
      >
        <div
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: '#7dd3fc',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          {continueSlot ? `ACTIVE FLAGSHIP // ${continueSlot.registryCode}` : 'DRYDOCK STANDBY // READY'}
        </div>
        <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', marginTop: 2, letterSpacing: '0.04em' }}>
          {continueSlot ? continueSlot.shipName : HULL_TIERS[0].name}
        </div>
        <div style={{ fontSize: 11, color: '#90a6c4', marginTop: 1 }}>
          {HULL_TIERS[Math.max(0, previewHull - 1)]?.name} · {continueSlot ? DOCTRINE_MAP[continueSlot.doctrine]?.name : 'Awaiting Commission'}
        </div>
      </div>

      {/* ==================== MODAL OVERLAYS (SAVE SLOTS / SETTINGS / OVERVIEW / EXIT) ==================== */}
      {panel && (
        <div
          onClick={() => setPanel(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 12,
            background: 'rgba(3, 7, 16, 0.78)',
            backdropFilter: 'blur(8px)',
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
              style={{ width: 'min(94vw, 660px)', maxHeight: '86vh', padding: 20, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="font-display" style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.08em', color: '#e2f1ff', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <HardDrive size={17} color="#38bdf8" /> CAMPAIGN SAVE ARCHIVE
                </div>
                <X size={18} style={{ cursor: 'pointer', color: '#94a3b8' }} onClick={() => setPanel(null)} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {slots.map((s) => {
                  const embAccent = FLEET_EMBLEMS.find((e) => e.id === s.emblem)?.accent ?? '#38bdf8';
                  return (
                    <div key={s.slotId} className="melvor-well" style={{ padding: '11px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                        <FleetEmblemSvg emblem={s.emblem} size={34} color={s.exists ? embAccent : '#475569'} />
                        <div style={{ minWidth: 0 }}>
                          <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, color: s.exists ? '#ffffff' : '#94a3b8' }}>
                            SLOT 0{s.slotId} · {s.exists ? `${s.shipName} (${s.registryCode})` : 'Empty Campaign Slot'}
                          </div>
                          {s.exists ? (
                            <div className="tabular-nums" style={{ fontSize: 11.5, color: '#b4c6df', marginTop: 2 }}>
                              Hull T{s.hullTier} · S{s.highestSectorBossCleared}/25 · {s.credits.toLocaleString()} CR · Rank {s.totalLevel} · {formatSavedTime(s.savedAt)}
                            </div>
                          ) : (
                            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>Available for a new flagship campaign or JSON import.</div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {s.exists ? (
                          <>
                            <button
                              className="baked-btn baked-btn-gold"
                              style={{ padding: '5px 11px', fontSize: 11.5 }}
                              onClick={() => {
                                sfxEngine.playWarpEngage();
                                onContinue(s.slotId);
                              }}
                            >
                              <Play size={12} /> Load
                            </button>
                            <button
                              className="baked-btn baked-btn-primary"
                              style={{ padding: '5px 10px', fontSize: 11.5 }}
                              title="Copy Save JSON"
                              onClick={() => {
                                const raw = readSlotRaw(s.slotId) ?? '';
                                navigator.clipboard?.writeText(raw);
                                setSlotNotice(`Slot ${s.slotId} archive copied to clipboard.`);
                              }}
                            >
                              <Download size={12} /> Export
                            </button>
                            {confirmDelete === s.slotId ? (
                              <button
                                className="baked-btn baked-btn-danger"
                                style={{ padding: '5px 10px', fontSize: 11.5 }}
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
                                style={{ padding: '5px 9px', fontSize: 11.5 }}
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
                            style={{ padding: '5px 11px', fontSize: 11.5 }}
                            onClick={() => {
                              sfxEngine.playClick();
                              onNewCampaign(s.slotId);
                            }}
                          >
                            <PlusCircle size={12} /> Commission
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="melvor-well" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, fontWeight: 700, color: '#7dd3fc', letterSpacing: '0.08em' }}>
                  <span>IMPORT SAVE JSON</span>
                  <select
                    value={importSlot}
                    onChange={(e) => setImportSlot(Number(e.target.value) as SaveSlotId)}
                    style={{ background: '#0b1424', color: '#fff', border: '1px solid rgba(56,189,248,0.32)', borderRadius: 4, padding: '3px 8px', fontSize: 11.5 }}
                  >
                    <option value={1}>Into Slot 1</option>
                    <option value={2}>Into Slot 2</option>
                    <option value={3}>Into Slot 3</option>
                  </select>
                </div>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste exported campaign save JSON here..."
                  style={{ width: '100%', height: 74, background: 'rgba(4,9,18,0.88)', color: '#cbd5e1', border: '1px solid rgba(148,163,184,0.20)', borderRadius: 4, padding: 8, fontSize: 11, fontFamily: 'monospace' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#6ee7b7', fontWeight: 600 }}>{slotNotice}</span>
                  <button
                    className="baked-btn baked-btn-primary"
                    style={{ padding: '5px 12px', fontSize: 11.5 }}
                    onClick={() => {
                      const ok = importSaveToSlot(importSlot, importText);
                      if (ok) {
                        refreshSlots();
                        setSlotNotice(`Imported cleanly into Slot ${importSlot}.`);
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
              style={{ width: 'min(92vw, 520px)', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="font-display" style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.08em', color: '#e2f1ff', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Settings size={17} color="#38bdf8" /> DISPLAY, THEME &amp; AUDIO
                </div>
                <X size={18} style={{ cursor: 'pointer', color: '#94a3b8' }} onClick={() => setPanel(null)} />
              </div>

              <div>
                <div className="combat-section-label" style={{ marginBottom: 7 }}>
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
                      style={{ fontSize: 11.5, padding: '7px 8px' }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <UiScalePicker />

              <div className="melvor-well" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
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
                <div className="tabular-nums" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#cbd5e1' }}>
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
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>Window Display Mode</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                    Current: {isFullscreen ? 'Fullscreen' : 'Windowed'}
                  </div>
                </div>
                <button className="baked-btn baked-btn-primary" style={{ fontSize: 12 }} onClick={toggleFullscreen}>
                  {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  {isFullscreen ? 'Windowed' : 'Fullscreen'}
                </button>
              </div>
            </div>
          )}

          {/* OVERVIEW MODAL */}
          {panel === 'about' && (
            <div
              className="baked-panel-gold"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(92vw, 540px)', padding: 22, display: 'flex', flexDirection: 'column', gap: 13 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div className="font-display" style={{ fontSize: 20, fontWeight: 700, letterSpacing: '0.14em', color: '#ffffff' }}>
                    STARWRIGHT
                  </div>
                  <div style={{ fontSize: 11, color: '#e8b84b', letterSpacing: '0.18em', marginTop: 2 }}>
                    HORIZON PROTOCOL · EDITION 1.0
                  </div>
                </div>
                <X size={18} style={{ cursor: 'pointer', color: '#94a3b8' }} onClick={() => setPanel(null)} />
              </div>

              <p className="text-justified" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: '#dbe7f5' }}>
                Command and evolve a modular deep-space flagship from a frontier Mark-One Prospector into the Sovereign Ark. Master fifty galactic disciplines, engineer fourteen visible modular hardpoints, establish planetary strongholds, construct orbital megastructures, and break through twenty-five frontier sectors into the infinite Deep-Void.
              </p>

              <div className="melvor-well" style={{ padding: '11px 14px', fontSize: 12, color: '#cbd5e1', lineHeight: 1.65 }}>
                • <strong>Modular 3D Drydock</strong> — Ten evolving flagship classes, fourteen visible hardpoints, reactor grid, and armada wingmen.<br />
                • <strong>Galactic Industry &amp; Strongholds</strong> — Fifty disciplines, escort drones, planetary hex-grid colonies, and offline catch-up.<br />
                • <strong>Tactical Boss Warfare &amp; Endgame</strong> — Subsystem targeting, Siege Strike parrying, Orbital Megastructures, Mastery Web, and Deep-Void S26+.
              </div>
            </div>
          )}

          {/* EXIT CONFIRMATION */}
          {panel === 'exit' && (
            <div
              className="baked-panel-danger"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(90vw, 400px)', padding: 20, display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center' }}
            >
              <div className="font-display" style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.08em', color: '#fda4af' }}>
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
