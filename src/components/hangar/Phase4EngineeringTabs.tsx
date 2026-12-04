import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Crosshair,
  Flame,
  Grid,
  Hammer,
  Lock,
  Play,
  Shield,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { computeDisciplineEffectsCached } from '../../data/disciplineEffects';
import { HULL_TIERS } from '../../data/shipEvolution';
import { ITEMS } from '../../data/skills';
import { ALL_ENEMIES, getEffectiveWeakness } from '../../data/combat';
import { formatPartStatsShort, ITEM_FARM_SKILL_MAP, RARITY_META } from '../../data/shipParts';
import {
  ARMADA_FORMATIONS,
  computeArmadaBonuses,
  computeReactorGridBonuses,
  isReactorGridCellUnlocked,
  previewSubComponentCraft,
  REACTOR_GRID_COLS,
  REACTOR_GRID_MODULE_MAP,
  REACTOR_GRID_MODULES,
  REACTOR_GRID_ROWS,
  simulateFiringRange,
  SUB_COMPONENTS,
  SubComponentSlot,
} from '../../data/phase4Systems';
import { ArmadaRole, ReactorGridCellKind, SubComponentSelection } from '../../types/game';
import { ItemBakedIcon } from '../SkillIcon';

// ==================== 1. FLEET HANGAR / ARMADA ROSTER ====================

const ROLE_OPTIONS: Array<{ role: ArmadaRole; label: string; color: string }> = [
  { role: 'flagship', label: 'Flagship', color: '#38bdf8' },
  { role: 'wingman_left', label: 'Wing L', color: '#34d399' },
  { role: 'wingman_right', label: 'Wing R', color: '#34d399' },
  { role: 'freighter', label: 'Freighter', color: '#f6c445' },
  { role: 'rover_carrier', label: 'Rover Bay', color: '#c084fc' },
  { role: 'reserve', label: 'Reserve', color: '#94a3b8' },
];

export const ArmadaHangarPanel: React.FC<{ onPulse3D: () => void }> = ({ onPulse3D }) => {
  const armada = useGameStore((s) => s.armada);
  const unlockedHulls = useGameStore((s) => s.unlockedHulls);
  const ship = useGameStore((s) => s.ship);
  const setArmadaFormation = useGameStore((s) => s.setArmadaFormation);
  const assignArmadaShipRole = useGameStore((s) => s.assignArmadaShipRole);
  const renameArmadaShip = useGameStore((s) => s.renameArmadaShip);

  const [editingTier, setEditingTier] = useState<number | null>(null);
  const [draftName, setDraftName] = useState('');

  const bonuses = computeArmadaBonuses(armada, unlockedHulls, ship.hullTier);
  const sortedHulls = [...unlockedHulls].sort((a, b) => b - a);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Formation Selector */}
      <div className="baked-panel" style={{ padding: 11 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Users size={16} /> ARMADA FORMATION &amp; LIVE ESCORT WING
          </span>
          <span style={{ fontSize: 11.5, color: '#34d399', fontWeight: 700 }}>
            Wingmen: {(bonuses.wingmanLeftTier ? 1 : 0) + (bonuses.wingmanRightTier ? 1 : 0)}/2 Active • +{bonuses.wingmanAttackFlat} Wing ATK
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 7 }}>
          {ARMADA_FORMATIONS.map((f) => {
            const active = armada.formation === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setArmadaFormation(f.id)}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 7,
                  cursor: 'pointer',
                  background: active ? `${f.accent}22` : 'rgba(8, 15, 29, 0.78)',
                  border: `1.5px solid ${active ? f.accent : 'rgba(148,163,184,0.22)'}`,
                  color: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong className="font-display" style={{ fontSize: 13.5, color: active ? f.accent : '#e2e8f0' }}>{f.name}</strong>
                  {active && <CheckCircle2 size={14} color={f.accent} />}
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1' }}>{f.tagline}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: f.accent }}>{f.summary}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fleet Roster */}
      <div className="baked-panel-gold" style={{ padding: 11 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#f6c445' }}>
            COMMISSIONED FLEET ROSTER ({sortedHulls.length} HULLS UNLOCKED)
          </span>
          <span style={{ fontSize: 11.5, color: '#cbd5e1' }}>
            Assigned Wingmen fly &amp; fire live beside your Flagship in Combat!
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sortedHulls.map((tier) => {
            const hDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, tier - 1)];
            const rec = armada.roster[tier];
            const role: ArmadaRole = tier === ship.hullTier ? 'flagship' : rec?.role ?? 'reserve';
            const displayName = tier === ship.hullTier ? ship.name : rec?.customName ?? hDef.name;
            const isEditing = editingTier === tier;

            return (
              <div
                key={tier}
                className="baked-card"
                style={{
                  padding: '9px 11px',
                  borderColor: role === 'flagship' ? '#38bdf8' : role.startsWith('wingman') ? '#34d399' : 'rgba(148,163,184,0.28)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img src={hDef.asset} alt={hDef.name} style={{ width: 44, height: 44, objectFit: 'contain', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: 5 }}>
                        <input
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          maxLength={28}
                          style={{
                            flex: 1,
                            padding: '3px 7px',
                            borderRadius: 4,
                            background: 'rgba(6, 12, 24, 0.9)',
                            border: '1px solid #38bdf8',
                            color: '#ffffff',
                            fontSize: 12.5,
                          }}
                        />
                        <button
                          className="baked-btn baked-btn-primary"
                          style={{ padding: '2px 8px', fontSize: 11 }}
                          onClick={() => {
                            renameArmadaShip(tier, draftName);
                            setEditingTier(null);
                          }}
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <strong className="font-display" style={{ fontSize: 14, color: '#ffffff' }}>{displayName}</strong>
                        <span style={{ fontSize: 11, color: '#f6c445', fontWeight: 700 }}>
                          T{tier} • {hDef.classTitle}
                        </span>
                        <button
                          onClick={() => {
                            setEditingTier(tier);
                            setDraftName(displayName);
                          }}
                          style={{
                            padding: '1px 6px',
                            fontSize: 10,
                            borderRadius: 4,
                            background: 'rgba(56,189,248,0.14)',
                            border: '1px solid rgba(56,189,248,0.35)',
                            color: '#7dd3fc',
                            cursor: 'pointer',
                          }}
                        >
                          Rename
                        </button>
                      </div>
                    )}
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                      Base Hull ATK {hDef.bonuses.attackBonus} • Wingman Contribution: +{Math.round(hDef.bonuses.attackBonus * 0.18)} ATK &amp; +{4 + tier * 0.5}% Fleet ATK
                    </div>
                  </div>
                </div>

                {/* Role Assignment Strip */}
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {ROLE_OPTIONS.map((opt) => {
                    const isActive = role === opt.role;
                    const disabled = tier === ship.hullTier && opt.role !== 'flagship';
                    return (
                      <button
                        key={opt.role}
                        disabled={disabled}
                        onClick={() => {
                          assignArmadaShipRole(tier, opt.role);
                          if (opt.role === 'flagship') onPulse3D();
                        }}
                        style={{
                          flex: '1 1 72px',
                          padding: '4px 6px',
                          borderRadius: 5,
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: disabled ? 'not-allowed' : 'pointer',
                          opacity: disabled ? 0.45 : 1,
                          background: isActive ? `${opt.color}28` : 'rgba(8, 14, 28, 0.78)',
                          border: `1px solid ${isActive ? opt.color : 'rgba(148,163,184,0.22)'}`,
                          color: isActive ? opt.color : '#cbd5e1',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {sortedHulls.length === 1 && (
            <div className="melvor-well" style={{ padding: '10px 12px', fontSize: 12, color: '#cbd5e1', textAlign: 'center' }}>
              Evolve to <strong>Hull Tier 2 (Mk-II Corvette)</strong> in <em>Hulls &amp; Paint</em> to automatically commission your retired Mk-I Prospector as a live <strong>Wingman Escort</strong> or <strong>Cargo Freighter</strong>!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 2. SUB-COMPONENT PART FORGING (BARREL + CORE + COOLING + FRAME) ====================

export const SubComponentForgePanel: React.FC<{ onPulse3D: () => void; onJumpToFarm: (itemId: string) => void }> = ({
  onPulse3D,
  onJumpToFarm,
}) => {
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const ship = useGameStore((s) => s.ship);
  const unlockedHulls = useGameStore((s) => s.unlockedHulls);
  const forgeCustomPart = useGameStore((s) => s.forgeCustomPart);

  const [sel, setSel] = useState<SubComponentSelection>({
    barrelId: 'bar_rail',
    coreId: 'core_ferrite',
    coolingId: 'cool_fins',
    frameId: 'frm_riveted',
  });
  const [customName, setCustomName] = useState('');

  const maxHull = Math.max(ship.hullTier, ...unlockedHulls);
  const preview = useMemo(() => previewSubComponentCraft(sel, customName), [sel, customName]);
  const rm = RARITY_META[preview.rarity];

  const canAfford =
    preview.valid &&
    maxHull >= preview.reqHullTier &&
    credits >= preview.creditsCost &&
    preview.materials.every((m) => (inventory[m.itemId] ?? 0) >= m.qty);

  const slots: Array<{ key: keyof SubComponentSelection; slot: SubComponentSlot; label: string }> = [
    { key: 'barrelId', slot: 'barrel', label: '1. BARREL / EMITTER' },
    { key: 'coreId', slot: 'core', label: '2. POWER CORE' },
    { key: 'coolingId', slot: 'cooling', label: '3. COOLING RIG' },
    { key: 'frameId', slot: 'frame', label: '4. STRUCTURAL FRAME' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="baked-panel" style={{ padding: 11 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Hammer size={16} /> BESPOKE SUB-COMPONENT FORGE
          </span>
          <span style={{ fontSize: 11.5, color: '#f6c445', fontWeight: 700 }}>
            Barrel + Core + Cooling + Frame → Live 3D Part
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          {slots.map((s) => {
            const opts = SUB_COMPONENTS.filter((c) => c.slot === s.slot);
            return (
              <div key={s.slot} className="melvor-well" style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div className="font-display" style={{ fontSize: 11.5, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.06em' }}>
                  {s.label}
                </div>
                {opts.map((opt) => {
                  const chosen = sel[s.key] === opt.id;
                  const locked = maxHull < opt.minHullTier;
                  return (
                    <button
                      key={opt.id}
                      disabled={locked}
                      onClick={() => setSel((prev) => ({ ...prev, [s.key]: opt.id }))}
                      style={{
                        textAlign: 'left',
                        padding: '6px 8px',
                        borderRadius: 6,
                        cursor: locked ? 'not-allowed' : 'pointer',
                        opacity: locked ? 0.5 : 1,
                        background: chosen ? `${opt.accent}24` : 'rgba(6, 12, 24, 0.78)',
                        border: `1.5px solid ${chosen ? opt.accent : 'rgba(148,163,184,0.20)'}`,
                        color: '#f8fafc',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800 }}>
                        <span style={{ color: chosen ? opt.accent : '#e2e8f0' }}>
                          {locked && <Lock size={10} style={{ display: 'inline', marginRight: 4 }} />}
                          {opt.name}
                        </span>
                        <span style={{ fontSize: 10.5, color: '#f6c445' }}>T{opt.tier}</span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
                        {formatPartStatsShort(opt.stats, 0).join(' • ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Deterministic Assembly Preview */}
      <div className="baked-panel-gold" style={{ padding: 11, borderColor: rm.border }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <div className="part-thumb" style={{ borderColor: rm.border, boxShadow: `inset 0 0 14px ${rm.color}44` }}>
            <img src={`assets/baked/ship/mod_${preview.family}_${preview.visualTier}.webp`} alt={preview.name} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong className="font-display" style={{ fontSize: 15, color: rm.color }}>{preview.name}</strong>
              <span style={{ fontSize: 10.5, fontWeight: 800, padding: '1px 7px', borderRadius: 99, background: rm.bg, border: `1px solid ${rm.border}`, color: rm.color }}>
                {rm.label.toUpperCase()} • {preview.family.toUpperCase()} SLOT
              </span>
            </div>
            <div style={{ fontSize: 12, color: '#e2e8f0', marginTop: 3 }}>
              {formatPartStatsShort(preview.stats, 0).join(' • ')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Optional custom designation (e.g. MK-V Starcleaver)"
            maxLength={34}
            style={{
              flex: '1 1 200px',
              padding: '6px 9px',
              borderRadius: 6,
              background: 'rgba(6, 12, 24, 0.88)',
              border: '1px solid rgba(56,189,248,0.34)',
              color: '#ffffff',
              fontSize: 12,
            }}
          />
          <span style={{ fontSize: 12.5, fontWeight: 800, color: credits >= preview.creditsCost ? '#f6c445' : '#f87171' }}>
            {preview.creditsCost.toLocaleString()} CR
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 9 }}>
          {preview.materials.map((m) => {
            const have = inventory[m.itemId] ?? 0;
            const ok = have >= m.qty;
            return (
              <button
                key={m.itemId}
                onClick={() => !ok && ITEM_FARM_SKILL_MAP[m.itemId] && onJumpToFarm(m.itemId)}
                title={ok ? 'Material ready' : 'Click to jump to farming skill'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 8px',
                  borderRadius: 5,
                  background: ok ? 'rgba(52,211,153,0.12)' : 'rgba(244,63,94,0.14)',
                  border: `1px solid ${ok ? 'rgba(52,211,153,0.4)' : 'rgba(244,63,94,0.45)'}`,
                  color: ok ? '#86efac' : '#fda4af',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: ok ? 'default' : 'pointer',
                }}
              >
                <ItemBakedIcon itemId={m.itemId} size={15} />
                {ITEMS[m.itemId]?.name ?? m.itemId}: {have}/{m.qty}
              </button>
            );
          })}
        </div>

        <button
          className={`baked-btn ${canAfford ? 'baked-btn-gold' : ''}`}
          style={{ width: '100%', padding: '8px 12px', fontSize: 13 }}
          disabled={!canAfford}
          onClick={() => {
            if (forgeCustomPart(sel, customName)) {
              setCustomName('');
              onPulse3D();
            }
          }}
        >
          <Sparkles size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
          {canAfford ? `Forge & Mount ${preview.name} Live in 3D` : maxHull < preview.reqHullTier ? `Requires Hull Tier ${preview.reqHullTier}` : 'Insufficient Credits or Components'}
        </button>
      </div>
    </div>
  );
};

// ==================== 3. INTERNAL HULL REACTOR GRID (5×4 ADJACENCY BLUEPRINT) ====================

export const InternalReactorGridPanel: React.FC = () => {
  const reactorGrid = useGameStore((s) => s.reactorGrid);
  const ship = useGameStore((s) => s.ship);
  const skills = useGameStore((s) => s.skills);
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const installReactorGridCell = useGameStore((s) => s.installReactorGridCell);
  const removeReactorGridCell = useGameStore((s) => s.removeReactorGridCell);

  const [selectedKind, setSelectedKind] = useState<ReactorGridCellKind>('capacitor');
  const gridMult = computeDisciplineEffectsCached(skills).reactorGridMult;
  const computed = useMemo(() => computeReactorGridBonuses(reactorGrid, ship.hullTier, gridMult), [reactorGrid, ship.hullTier, gridMult]);
  const selDef = REACTOR_GRID_MODULE_MAP[selectedKind];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Palette & Live Bonuses */}
      <div className="baked-panel" style={{ padding: 11 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Grid size={16} /> INTERNAL HULL REACTOR GRID (5×4)
          </span>
          <span style={{ fontSize: 11.5, color: '#f6c445', fontWeight: 700 }}>
            {computed.installedCount} Installed • {computed.adjacencyLinks.length} Adjacency Synergies Active
          </span>
        </div>

        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 9 }}>
          {REACTOR_GRID_MODULES.map((m) => {
            const active = selectedKind === m.kind;
            return (
              <button
                key={m.kind}
                onClick={() => setSelectedKind(m.kind)}
                style={{
                  flex: '1 1 110px',
                  padding: '6px 8px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  textAlign: 'left',
                  background: active ? `${m.color}24` : 'rgba(8, 14, 28, 0.8)',
                  border: `1.5px solid ${active ? m.color : 'rgba(148,163,184,0.22)'}`,
                  color: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 800 }}>
                  <span style={{ color: m.color }}>{m.shortTag}</span>
                  <span style={{ color: credits >= m.creditsCost ? '#f6c445' : '#f87171' }}>{m.creditsCost} CR</span>
                </div>
                <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>{m.baseDesc}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Module Recipe */}
        <div className="melvor-well" style={{ padding: '6px 9px', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <div style={{ fontSize: 11.5, color: '#e2e8f0' }}>
            <strong style={{ color: selDef.color }}>{selDef.name}:</strong> {selDef.adjacencyDesc}
          </div>
          <div style={{ display: 'flex', gap: 6, fontSize: 11, fontWeight: 700 }}>
            {selDef.materials.map((mat) => {
              const have = inventory[mat.itemId] ?? 0;
              return (
                <span key={mat.itemId} style={{ color: have >= mat.qty ? '#86efac' : '#fda4af' }}>
                  {ITEMS[mat.itemId]?.name ?? mat.itemId} {have}/{mat.qty}
                </span>
              );
            })}
          </div>
        </div>

        {/* Interactive 5x4 Cross-Section Grid with SVG Synergy Conduits */}
        <div style={{ position: 'relative', padding: 10, borderRadius: 10, background: 'radial-gradient(circle at 50% 50%, rgba(16, 30, 56, 0.88), rgba(5, 10, 20, 0.96))', border: '1px solid rgba(56,189,248,0.28)' }}>
          <svg
            viewBox="0 0 500 320"
            style={{ position: 'absolute', inset: 10, width: 'calc(100% - 20px)', height: 'calc(100% - 20px)', pointerEvents: 'none', zIndex: 1 }}
          >
            {computed.adjacencyLinks.map((lnk, i) => {
              const r1 = Math.floor(lnk.from / REACTOR_GRID_COLS);
              const c1 = lnk.from % REACTOR_GRID_COLS;
              const r2 = Math.floor(lnk.to / REACTOR_GRID_COLS);
              const c2 = lnk.to % REACTOR_GRID_COLS;
              return (
                <line
                  key={i}
                  x1={c1 * 100 + 50}
                  y1={r1 * 80 + 40}
                  x2={c2 * 100 + 50}
                  y2={r2 * 80 + 40}
                  stroke={lnk.color}
                  strokeWidth={5}
                  strokeOpacity={0.75}
                />
              );
            })}
          </svg>

          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${REACTOR_GRID_COLS}, 1fr)`, gap: 8, position: 'relative', zIndex: 2 }}>
            {Array.from({ length: REACTOR_GRID_COLS * REACTOR_GRID_ROWS }, (_, idx) => {
              const unlocked = isReactorGridCellUnlocked(idx, ship.hullTier);
              const installed = reactorGrid.cells[idx];
              const mod = installed ? REACTOR_GRID_MODULE_MAP[installed] : null;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    if (!unlocked) return;
                    if (!installed || installed !== selectedKind) {
                      installReactorGridCell(idx, selectedKind);
                    }
                  }}
                  title={
                    !unlocked
                      ? 'Evolve Hull Tier to open this internal bay'
                      : mod
                      ? `${mod.name} — Click with another module to replace, or click trash to remove`
                      : `Empty Bay #${idx + 1} — Click to install ${selDef.name}`
                  }
                  style={{
                    height: 64,
                    borderRadius: 7,
                    cursor: unlocked ? 'pointer' : 'not-allowed',
                    background: !unlocked
                      ? 'rgba(8, 12, 22, 0.55)'
                      : mod
                      ? `${mod.color}26`
                      : 'rgba(12, 22, 42, 0.78)',
                    border: `1.5px solid ${!unlocked ? 'rgba(100,116,139,0.22)' : mod ? mod.color : 'rgba(56,189,248,0.28)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    padding: 4,
                  }}
                >
                  {!unlocked ? (
                    <>
                      <Lock size={13} color="#64748b" />
                      <span style={{ fontSize: 9.5, color: '#64748b', marginTop: 2 }}>LOCKED</span>
                    </>
                  ) : mod ? (
                    <>
                      <strong className="font-display" style={{ fontSize: 13, color: mod.color }}>{mod.shortTag}</strong>
                      <span style={{ fontSize: 9.5, color: '#e2e8f0' }}>BAY {idx + 1}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeReactorGridCell(idx);
                        }}
                        title="Remove (+50% CR salvage)"
                        style={{
                          position: 'absolute',
                          top: 3,
                          right: 3,
                          width: 17,
                          height: 17,
                          borderRadius: 4,
                          border: 'none',
                          background: 'rgba(15, 23, 42, 0.85)',
                          color: '#fda4af',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 0,
                        }}
                      >
                        <Trash2 size={10} />
                      </button>
                    </>
                  ) : (
                    <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700 }}>+ BAY {idx + 1}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Grid Output Summary */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 9, fontSize: 12, fontWeight: 700, color: '#e2e8f0' }}>
          <span style={{ color: '#fb7185' }}>ATK +{(computed.attackPct * 100).toFixed(1)}%</span>
          <span style={{ color: '#f6c445' }}>Crit +{(computed.critPct * 100).toFixed(1)}%</span>
          <span style={{ color: '#38bdf8' }}>Shield +{(computed.shieldPct * 100).toFixed(1)}%</span>
          <span style={{ color: '#22d3ee' }}>Fire Rate +{(computed.fireRatePct * 100).toFixed(1)}%</span>
          <span style={{ color: '#34d399' }}>Action Spd +{(computed.actionSpeedPct * 100).toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
};

// ==================== 4. LIVE FIRING RANGE / BOSS SIMULATOR ====================

export const FiringRangePanel: React.FC = () => {
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const combatStyle = useGameStore((s) => s.combatStyle);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const startCombat = useGameStore((s) => s.startCombat);

  const stats = getShipComputedStats();
  const maxSec = Math.min(25, highestSectorBossCleared + 1);
  const testTargets = useMemo(
    () => ALL_ENEMIES.filter((e) => !e.isRival && e.sectorId <= maxSec && (e.isBoss || e.orderIndex === 0)),
    [maxSec]
  );

  const [selectedId, setSelectedId] = useState<string>(() => testTargets.find((e) => e.isBoss)?.id ?? testTargets[0]?.id ?? 's1_boss');
  const [volleyTick, setVolleyTick] = useState(0);

  const target = testTargets.find((e) => e.id === selectedId) ?? testTargets[0];
  const sim = useMemo(() => {
    if (!target) return null;
    return simulateFiringRange({
      enemyName: target.name,
      enemyMaxHp: target.maxHp,
      enemyMaxShield: target.maxShield,
      enemyAttackPower: target.attackPower,
      enemyAttackInterval: target.attackInterval,
      enemyDefense: target.defense,
      enemyWeakness: getEffectiveWeakness(target, 0),
      isBoss: target.isBoss,
      playerAttackPower: stats.attackPower,
      playerAttackInterval: stats.attackInterval,
      playerCritChance: stats.critChance,
      playerMaxHp: stats.maxHp,
      playerMaxShield: stats.maxShield,
      playerShieldRegen: stats.shieldRegenPerSec,
      playerDefense: stats.defense,
      playerStyle: combatStyle,
    });
  }, [target, stats, combatStyle]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="baked-panel" style={{ padding: 11 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Crosshair size={16} /> LIVE FIRING RANGE &amp; BOSS TTK SIMULATOR
          </span>
          <span style={{ fontSize: 11.5, color: '#f6c445', fontWeight: 700 }}>
            Style: {combatStyle.toUpperCase()} • {stats.attackPower} ATK / {stats.attackInterval}s
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
          <select
            value={target?.id ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            style={{
              flex: '1 1 220px',
              padding: '7px 10px',
              borderRadius: 6,
              background: 'rgba(8, 15, 29, 0.92)',
              border: '1px solid rgba(56,189,248,0.4)',
              color: '#f8fafc',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            {testTargets.map((e) => (
              <option key={e.id} value={e.id}>
                S{String(e.sectorId).padStart(2, '0')} • {e.isBoss ? '★ BOSS: ' : ''}{e.name} (HP {e.maxHp.toLocaleString()})
              </option>
            ))}
          </select>

          <button
            className="baked-btn baked-btn-primary"
            style={{ padding: '7px 12px', fontSize: 12 }}
            onClick={() => setVolleyTick((n) => n + 1)}
          >
            <Play size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} /> Fire Test Volley
          </button>
        </div>

        {sim && target && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {/* Visual Firing Range Telemetry Strip */}
            <div
              key={volleyTick}
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                background: 'linear-gradient(135deg, rgba(8, 18, 36, 0.92), rgba(14, 24, 44, 0.95))',
                border: `1.5px solid ${sim.verdictColor}66`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.07em' }}>TACTICAL VERDICT</div>
                <div className="font-display" style={{ fontSize: 22, fontWeight: 900, color: sim.verdictColor }}>
                  {sim.verdict}
                </div>
                <div style={{ fontSize: 11.5, color: '#e2e8f0' }}>{sim.recommendedTip}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700 }}>EST. TIME TO KILL</div>
                <div className="font-display" style={{ fontSize: 22, fontWeight: 900, color: '#f6c445' }}>
                  {sim.estimatedTtkSec}s
                </div>
                <div style={{ fontSize: 11, color: sim.survives ? '#4ade80' : '#f87171', fontWeight: 700 }}>
                  {sim.survives ? 'Flagship Survives Without Retreat' : 'High Risk — Bring Repair Gels'}
                </div>
              </div>
            </div>

            {/* 4 Key Telemetry KPIs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
              <div className="melvor-well" style={{ padding: '7px 9px', textAlign: 'center' }}>
                <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>PLAYER DPS</div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#38bdf8' }}>{sim.playerDps.toLocaleString()}</div>
              </div>
              <div className="melvor-well" style={{ padding: '7px 9px', textAlign: 'center' }}>
                <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>ENEMY DPS</div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#fb7185' }}>{sim.enemyDps.toLocaleString()}</div>
              </div>
              <div className="melvor-well" style={{ padding: '7px 9px', textAlign: 'center' }}>
                <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>NET SHIELD/s</div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: sim.netShieldPerSec >= 0 ? '#4ade80' : '#f97316' }}>
                  {sim.netShieldPerSec >= 0 ? `+${sim.netShieldPerSec}` : sim.netShieldPerSec}
                </div>
              </div>
              <div className="melvor-well" style={{ padding: '7px 9px', textAlign: 'center' }}>
                <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>WEAKNESS</div>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#f6c445' }}>
                  {getEffectiveWeakness(target, 0).toUpperCase()}
                </div>
              </div>
            </div>

            <button
              className="baked-btn baked-btn-gold"
              style={{ width: '100%', padding: '7px 12px', fontSize: 12.5 }}
              onClick={() => startCombat(target.id)}
            >
              <Flame size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
              Deploy Flagship &amp; Armada Against {target.name}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
