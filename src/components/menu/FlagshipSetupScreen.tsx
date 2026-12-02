import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Cpu, Palette, RefreshCw, Rocket, Shield, Sparkles } from 'lucide-react';
import { FleetEmblemId, NewCampaignConfig, ShipPaintScheme, StartingDoctrineId } from '../../types/game';
import {
  FLAGSHIP_NAME_PRESETS,
  FLEET_EMBLEMS,
  STARTER_PAINTS,
  STARTING_DOCTRINES,
} from '../../data/campaignSetup';
import { SHIP_PAINT_SCHEMES } from '../../data/shipParts';
import { listSaveSlots, SaveSlotId } from '../../store/saveSlots';
import { sfxEngine } from '../../audio/sfxEngine';
import { MainMenu3DBackdrop } from './MainMenu3DBackdrop';
import { FleetEmblemSvg } from './FleetEmblemSvg';

interface FlagshipSetupScreenProps {
  initialSlotId?: SaveSlotId;
  onBack: () => void;
  onLaunch: (slotId: SaveSlotId, config: NewCampaignConfig) => void;
}

export const FlagshipSetupScreen: React.FC<FlagshipSetupScreenProps> = ({
  initialSlotId,
  onBack,
  onLaunch,
}) => {
  const slots = useMemo(() => listSaveSlots(), []);
  const defaultSlot: SaveSlotId =
    initialSlotId ?? slots.find((s) => !s.exists)?.slotId ?? 1;

  const [slotId, setSlotId] = useState<SaveSlotId>(defaultSlot);
  const [name, setName] = useState(FLAGSHIP_NAME_PRESETS[0].name);
  const [registryCode, setRegistryCode] = useState(FLAGSHIP_NAME_PRESETS[0].registry);
  const [emblem, setEmblem] = useState<FleetEmblemId>('horizon_delta');
  const [doctrine, setDoctrine] = useState<StartingDoctrineId>('prospector');
  const [paint, setPaint] = useState<ShipPaintScheme>('default');
  const [presetIdx, setPresetIdx] = useState(0);
  const [warping, setWarping] = useState(false);

  const selectedSlot = slots.find((s) => s.slotId === slotId);
  const activeEmblemDef = FLEET_EMBLEMS.find((e) => e.id === emblem) ?? FLEET_EMBLEMS[0];
  const activeDoctrineDef = STARTING_DOCTRINES.find((d) => d.id === doctrine) ?? STARTING_DOCTRINES[0];

  const cyclePreset = () => {
    sfxEngine.playClick();
    const next = (presetIdx + 1) % FLAGSHIP_NAME_PRESETS.length;
    setPresetIdx(next);
    setName(FLAGSHIP_NAME_PRESETS[next].name);
    setRegistryCode(FLAGSHIP_NAME_PRESETS[next].registry);
  };

  const handleCommission = () => {
    if (warping) return;
    setWarping(true);
    sfxEngine.playWarpEngage();
    window.setTimeout(() => {
      onLaunch(slotId, {
        name: name.trim() || 'U.S.S. Horizon Spark',
        registryCode: registryCode.trim().toUpperCase() || 'NX-7401',
        emblem,
        doctrine,
        paint,
      });
    }, 560);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 105, background: '#050912', overflow: 'hidden' }}>
      {/* Live 3D Flagship reacting immediately to Doctrine 3D Loadout + Paint Coat */}
      <MainMenu3DBackdrop
        hullTier={1}
        paint={paint}
        visualTiers={activeDoctrineDef.starterVisualTiers}
        accentColor={activeDoctrineDef.accent}
        offsetX={2.0}
      />

      {/* Right-side live flagship tactical spec badge */}
      <div
        className="baked-panel"
        style={{
          position: 'absolute',
          right: 26,
          bottom: 22,
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          maxWidth: 'min(42vw, 390px)',
          pointerEvents: 'none',
          borderColor: `${activeDoctrineDef.accent}66`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <FleetEmblemSvg emblem={emblem} size={40} color={activeEmblemDef.accent} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: activeDoctrineDef.accent, letterSpacing: '0.1em' }}>
              {registryCode || 'NX-7401'} • {activeDoctrineDef.shipClassLabel.toUpperCase()}
            </div>
            <div className="font-display" style={{ fontSize: 18.5, fontWeight: 800, color: '#ffffff' }}>
              {name || 'U.S.S. Horizon Spark'}
            </div>
            <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
              {SHIP_PAINT_SCHEMES.find((p) => p.id === paint)?.name} • Insignia: <strong style={{ color: activeEmblemDef.accent }}>{activeEmblemDef.perkLabel}</strong>
            </div>
          </div>
        </div>

        {/* Mounted 3D Hardpoint Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {activeDoctrineDef.visualLoadoutTags.map((tag) => (
            <span
              key={tag}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 10.5,
                fontWeight: 700,
                background: `${activeDoctrineDef.accent}20`,
                border: `1px solid ${activeDoctrineDef.accent}55`,
                color: '#f1f5f9',
              }}
            >
              <Cpu size={10} color={activeDoctrineDef.accent} /> {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Left Commissioning Console */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          width: 'min(94vw, 575px)',
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          className="baked-panel"
          style={{
            flex: 1,
            minHeight: 0,
            padding: '15px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
            overflowY: 'auto',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8', letterSpacing: '0.14em' }}>
                NEW CAMPAIGN • STARWRIGHT DRYDOCK
              </div>
              <div className="font-display" style={{ fontSize: 22, fontWeight: 800, color: '#ffffff' }}>
                FLAGSHIP COMMISSIONING
              </div>
            </div>
            <button
              className="baked-btn baked-btn-primary"
              style={{ padding: '5px 10px', fontSize: 11.5 }}
              onClick={() => {
                sfxEngine.playClick();
                onBack();
              }}
            >
              <ArrowLeft size={13} /> Back
            </button>
          </div>

          {/* Target Save Slot */}
          <div>
            <div className="combat-section-label" style={{ marginBottom: 5 }}>
              <span>TARGET SAVE SLOT</span>
              {selectedSlot?.exists && (
                <span style={{ color: '#fda4af', fontSize: 10.5 }}>Overwrites {selectedSlot.shipName}</span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {slots.map((s) => {
                const active = s.slotId === slotId;
                return (
                  <button
                    key={s.slotId}
                    onClick={() => {
                      sfxEngine.playClick();
                      setSlotId(s.slotId);
                    }}
                    className={`combat-toggle-btn ${active ? 'active-cyan' : ''}`}
                    style={{ padding: '5px 8px', flexDirection: 'column', gap: 1 }}
                  >
                    <span style={{ fontSize: 11.5, fontWeight: 800 }}>SLOT {s.slotId}</span>
                    <span style={{ fontSize: 10, color: s.exists ? '#f6c445' : '#6ee7b7', textTransform: 'none' }}>
                      {s.exists ? `T${s.hullTier} • S${s.highestSectorBossCleared}` : 'Empty'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Flagship Name & Registry Code */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 124px auto', gap: 8, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#9fb4d1', marginBottom: 4 }}>
                FLAGSHIP NAME
              </label>
              <input
                value={name}
                maxLength={28}
                onChange={(e) => setName(e.target.value)}
                placeholder="U.S.S. Horizon Spark"
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 5,
                  background: 'rgba(6, 12, 24, 0.9)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#9fb4d1', marginBottom: 4 }}>
                REGISTRY CODE
              </label>
              <input
                value={registryCode}
                maxLength={10}
                onChange={(e) => setRegistryCode(e.target.value.toUpperCase())}
                placeholder="NX-7401"
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  borderRadius: 5,
                  background: 'rgba(6, 12, 24, 0.9)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  color: '#7dd3fc',
                  fontSize: 13,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                }}
              />
            </div>
            <button
              className="baked-btn baked-btn-primary"
              style={{ padding: '7px 9px', height: 34 }}
              onClick={cyclePreset}
              title="Cycle Ship Designation Preset"
            >
              <RefreshCw size={13} />
            </button>
          </div>

          {/* Fleet Emblem with Real Gameplay Perks */}
          <div>
            <div className="combat-section-label" style={{ marginBottom: 5 }}>
              <span>FLEET INSIGNIA</span>
              <span style={{ color: activeEmblemDef.accent, fontWeight: 800 }}>
                {activeEmblemDef.name} — {activeEmblemDef.perkLabel}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
              {FLEET_EMBLEMS.map((em) => {
                const active = em.id === emblem;
                return (
                  <button
                    key={em.id}
                    onClick={() => {
                      sfxEngine.playClick();
                      setEmblem(em.id);
                    }}
                    title={`${em.name}: ${em.perkLabel}`}
                    style={{
                      padding: '6px 4px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 3,
                      background: active ? `${em.accent}28` : 'rgba(8, 15, 29, 0.85)',
                      border: `1.5px solid ${active ? em.accent : 'rgba(148, 163, 184, 0.22)'}`,
                    }}
                  >
                    <FleetEmblemSvg emblem={em.id} size={26} color={em.accent} />
                    <span style={{ fontSize: 9.5, fontWeight: 700, color: active ? '#ffffff' : '#94a3b8', lineHeight: 1.1, textAlign: 'center' }}>
                      {em.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Starting Doctrines with Visually Distinct 3D Loadouts */}
          <div>
            <div className="combat-section-label" style={{ marginBottom: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Shield size={12} /> STARTING DOCTRINE &amp; 3D LOADOUT
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              {STARTING_DOCTRINES.map((doc) => {
                const active = doc.id === doctrine;
                return (
                  <button
                    key={doc.id}
                    onClick={() => {
                      sfxEngine.playDrydockLock();
                      setDoctrine(doc.id);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: 7,
                      cursor: 'pointer',
                      background: active
                        ? `linear-gradient(155deg, ${doc.accent}2c, rgba(9, 17, 32, 0.94))`
                        : 'rgba(8, 15, 29, 0.84)',
                      border: `1.5px solid ${active ? doc.accent : 'rgba(148, 163, 184, 0.22)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <span className="font-display" style={{ fontSize: 13, fontWeight: 800, color: active ? '#ffffff' : '#e2e8f0' }}>
                        {doc.name}
                      </span>
                      {active && <Check size={13} color={doc.accent} />}
                    </div>
                    <div style={{ fontSize: 10.5, color: doc.accent, fontWeight: 700 }}>
                      {doc.visualLoadoutTags.join(' • ')}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1.5, marginTop: 2 }}>
                      {doc.bonusSummary.map((line) => (
                        <span key={line} style={{ fontSize: 11, color: '#cbd5e1' }}>
                          • {line}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starter Paint Coat (Live 3D Preview) */}
          <div>
            <div className="combat-section-label" style={{ marginBottom: 5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Palette size={12} /> HULL COATING
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {SHIP_PAINT_SCHEMES.filter((p) => STARTER_PAINTS.includes(p.id)).map((p) => {
                const active = p.id === paint;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      sfxEngine.playClick();
                      setPaint(p.id);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '6px 8px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      textAlign: 'left',
                      background: active ? 'rgba(56, 189, 248, 0.22)' : 'rgba(8, 15, 29, 0.84)',
                      border: `1.5px solid ${active ? p.accentSwatch : 'rgba(148, 163, 184, 0.22)'}`,
                      color: '#ffffff',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: `linear-gradient(135deg, ${p.swatch}, ${p.accentSwatch})`,
                        border: '1px solid #fff',
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Launch Warp CTA */}
          <button
            className="baked-btn baked-btn-gold"
            disabled={warping}
            onClick={handleCommission}
            style={{ width: '100%', padding: '10px 16px', fontSize: 14, marginTop: 'auto' }}
          >
            {warping ? (
              <><Sparkles size={15} /> ENGAGING WARP INSERTION...</>
            ) : (
              <><Rocket size={15} /> COMMISSION FLAGSHIP &amp; ENTER BRIDGE</>
            )}
          </button>
        </div>
      </div>

      {/* Warp flash overlay */}
      {warping && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 20,
            background: 'radial-gradient(circle, rgba(224,242,254,0.92), rgba(56,189,248,0.65), rgba(5,9,18,0.96))',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};
