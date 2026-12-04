import { LogisticsPanel } from '../components/LogisticsPanel';
import { CatchUpOverlay, OfflineReportModal } from '../components/OfflineSync';
import React, { useMemo, useState } from 'react';
import { Package, ShoppingBag, Trophy, Settings, Volume2, VolumeX, Download, Upload, Save, Trash2, Award, X, CheckCircle2, Coins, ArrowUpDown, ExternalLink } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { UiScalePicker } from '../components/UiScalePicker';
import { ITEMS, SKILLS } from '../data/skills';
import { ACHIEVEMENTS, DAILY_REWARDS } from '../data/questsAndAchievements';
import { ITEM_FARM_SKILL_MAP } from '../data/shipParts';
import { ItemDef, ThemeMode } from '../types/game';
import { ItemBakedIcon, NavBakedIcon, SkillIcon } from '../components/SkillIcon';

const RARITY_COLORS: Record<ItemDef['rarity'], string> = {
  common: '#94a3b8',
  uncommon: '#4ade80',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#f6c445',
};

const RARITY_ORDER: Record<ItemDef['rarity'], number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  legendary: 5,
};

type CargoFilter = 'all' | 'raw' | 'crafted' | 'ration' | 'special';

function matchesCargoFilter(item: ItemDef, f: CargoFilter): boolean {
  if (f === 'all') return true;
  if (f === 'raw') return item.category === 'ore' || item.category === 'gas';
  if (f === 'crafted') return item.category === 'component' || item.category === 'munition';
  if (f === 'ration') return item.category === 'ration';
  return item.category === 'artifact' || item.category === 'blueprint';
}

export const CargoView: React.FC = () => {
  const inventory = useGameStore((s) => s.inventory);
  const sellItem = useGameStore((s) => s.sellItem);
  const selectSkill = useGameStore((s) => s.selectSkill);

  const [filter, setFilter] = useState<CargoFilter>('all');
  const [sortBy, setSortBy] = useState<'value' | 'qty' | 'rarity'>('value');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allEntries = useMemo(
    () =>
      Object.entries(inventory)
        .filter(([id, q]) => q > 0 && Boolean(ITEMS[id]))
        .map(([id, qty]) => ({ id, qty, item: ITEMS[id] })),
    [inventory]
  );

  const totalUnits = allEntries.reduce((acc, e) => acc + e.qty, 0);
  const totalValue = allEntries.reduce((acc, e) => acc + e.qty * e.item.sellValue, 0);

  const filtered = useMemo(() => {
    const list = allEntries.filter((e) => matchesCargoFilter(e.item, filter));
    list.sort((a, b) => {
      if (sortBy === 'qty') return b.qty - a.qty;
      if (sortBy === 'rarity') return RARITY_ORDER[b.item.rarity] - RARITY_ORDER[a.item.rarity] || b.item.sellValue - a.item.sellValue;
      return b.qty * b.item.sellValue - a.qty * a.item.sellValue;
    });
    return list;
  }, [allEntries, filter, sortBy]);

  const activeEntry = filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div style={{ padding: 12, height: '100%', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}>
      {/* Compact Top Summary & Filter Bar */}
      <div data-tour="cargo-header" className="baked-panel" style={{ padding: '9px 13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 17, fontWeight: 600, color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Package size={17} /> CARGO HOLD
          </span>
          <div style={{ display: 'flex', gap: 12, fontSize: 12.5, color: '#cbd5e1' }}>
            <span>Stacks: <strong style={{ color: '#ffffff' }}>{allEntries.length}</strong></span>
            <span>Units: <strong style={{ color: '#ffffff' }}>{totalUnits.toLocaleString()}</strong></span>
            <span style={{ color: '#f6c445' }}>Est. Value: <strong>{totalValue.toLocaleString()} CR</strong></span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          {(
            [
              ['all', 'All'],
              ['raw', 'Ores & Gas'],
              ['crafted', 'Alloys & Tech'],
              ['ration', 'Repair'],
              ['special', 'Relics & BP'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              style={{
                padding: '4px 9px',
                borderRadius: 4,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: filter === id ? 'rgba(52,211,153,0.22)' : 'rgba(10,18,34,0.82)',
                border: `1px solid ${filter === id ? '#34d399' : 'rgba(56,189,248,0.22)'}`,
                color: filter === id ? '#ffffff' : '#cbd5e1',
              }}
            >
              {lbl}
            </button>
          ))}
          <button
            onClick={() => setSortBy((s) => (s === 'value' ? 'qty' : s === 'qty' ? 'rarity' : 'value'))}
            title="Switch Sort Order"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 9px',
              borderRadius: 4,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              background: 'rgba(14,24,42,0.88)',
              border: '1px solid rgba(246,196,69,0.38)',
              color: '#f6c445',
            }}
          >
            <ArrowUpDown size={12} /> {sortBy === 'value' ? 'Value' : sortBy === 'qty' ? 'Qty' : 'Rarity'}
          </button>
        </div>
      </div>

      {/* Main Split: Compact Visual Tile Grid + Focused Item Action Dock */}
      <div className="cargo-split-grid">
        {/* LEFT: Compact Scannable Item Grid */}
        <div data-tour="cargo-grid" className="baked-panel" style={{ padding: 11, overflowY: 'auto', minHeight: 0 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 36, color: '#94a3b8', textAlign: 'center', fontSize: 13.5 }}>
              No resources in this category yet. Mine asteroids, refine alloys, or defeat sector hostiles!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(134px, 1fr))', gap: 7 }}>
              {filtered.map(({ id, qty, item }) => {
                const isSel = activeEntry?.id === id;
                const rColor = RARITY_COLORS[item.rarity];
                return (
                  <button
                    key={id}
                    onClick={() => setSelectedId(id)}
                    style={{
                      position: 'relative',
                      padding: '8px 8px 7px',
                      borderRadius: 6,
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 5,
                      background: isSel
                        ? 'linear-gradient(160deg, rgba(56,189,248,0.22), rgba(10,18,34,0.92))'
                        : 'rgba(10,18,34,0.78)',
                      borderTop: `1.5px solid ${isSel ? '#38bdf8' : 'rgba(56,189,248,0.16)'}`,
                      borderLeft: `1.5px solid ${isSel ? '#38bdf8' : 'rgba(56,189,248,0.16)'}`,
                      borderRight: `1.5px solid ${isSel ? '#38bdf8' : 'rgba(56,189,248,0.16)'}`,
                      borderBottom: `2.5px solid ${isSel ? '#38bdf8' : rColor}`,
                      transition: 'border-color 0.12s ease, transform 0.12s ease',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: 5,
                        right: 6,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: '#ffffff',
                        background: 'rgba(5,10,20,0.86)',
                        padding: '1px 5px',
                        borderRadius: 4,
                        border: '1px solid rgba(255,255,255,0.10)',
                      }}
                    >
                      ×{qty >= 1000 ? `${(qty / 1000).toFixed(1)}k` : qty}
                    </span>

                    <div style={{ marginTop: 8 }}>
                      <ItemBakedIcon itemId={id} size={38} />
                    </div>

                    <div
                      style={{
                        width: '100%',
                        fontSize: 12.5,
                        fontWeight: 500,
                        color: item.color,
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#f6c445' }}>
                      {item.sellValue.toLocaleString()} CR ea
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Focused Item Inspector & Quick-Sell Panel */}
        <div className="baked-panel-gold" style={{ padding: 13, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, overflowY: 'auto' }}>
          {activeEntry ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                  <div
                    className="melvor-well"
                    style={{
                      width: 64,
                      height: 64,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderColor: RARITY_COLORS[activeEntry.item.rarity],
                    }}
                  >
                    <ItemBakedIcon itemId={activeEntry.id} size={46} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: RARITY_COLORS[activeEntry.item.rarity], letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                      {activeEntry.item.rarity} • {activeEntry.item.category}
                    </div>
                    <div className="font-display" style={{ fontSize: 17, fontWeight: 600, color: activeEntry.item.color, lineHeight: 1.2 }}>
                      {activeEntry.item.name}
                    </div>
                    <div style={{ fontSize: 12.5, color: '#ffffff', marginTop: 2 }}>
                      Owned: <strong>{activeEntry.qty.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.48, padding: '8px 10px', borderRadius: 6, background: 'rgba(6,12,24,0.75)' }}>
                  {activeEntry.item.description}
                </div>

                <div className="melvor-well" style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Unit Sell Price</span>
                    <span style={{ color: '#f6c445', fontWeight: 600 }}>{activeEntry.item.sellValue.toLocaleString()} CR</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Full Stack Value</span>
                    <span style={{ color: '#6ee7b7', fontWeight: 600 }}>{(activeEntry.qty * activeEntry.item.sellValue).toLocaleString()} CR</span>
                  </div>
                  {activeEntry.item.healAmount && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#94a3b8' }}>Hull Restore</span>
                      <span style={{ color: '#4ade80', fontWeight: 600 }}>+{activeEntry.item.healAmount.toLocaleString()} HP</span>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 11.5, color: '#9fb4d1', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Quick Liquidate</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button data-onboard="cargo-first-sell" className="baked-btn baked-btn-gold" style={{ padding: '5px 8px', fontSize: 12 }} onClick={() => sellItem(activeEntry.id, 1)}>
                    Sell 1 (+{activeEntry.item.sellValue.toLocaleString()})
                  </button>
                  <button
                    className="baked-btn baked-btn-gold"
                    style={{ padding: '5px 8px', fontSize: 12 }}
                    onClick={() => sellItem(activeEntry.id, Math.max(1, Math.floor(activeEntry.qty * 0.25)))}
                  >
                    Sell 25%
                  </button>
                  <button
                    className="baked-btn baked-btn-danger"
                    style={{ padding: '5px 8px', fontSize: 12 }}
                    onClick={() => sellItem(activeEntry.id, Math.max(1, Math.floor(activeEntry.qty * 0.5)))}
                  >
                    Sell 50%
                  </button>
                  <button
                    className="baked-btn baked-btn-danger"
                    style={{ padding: '5px 8px', fontSize: 12 }}
                    onClick={() => sellItem(activeEntry.id, activeEntry.qty)}
                  >
                    Sell All
                  </button>
                </div>

                {ITEM_FARM_SKILL_MAP[activeEntry.id] && (
                  <button
                    className="baked-btn baked-btn-primary"
                    style={{ width: '100%', marginTop: 4, padding: '5px 8px', fontSize: 12 }}
                    onClick={() => selectSkill(ITEM_FARM_SKILL_MAP[activeEntry.id])}
                  >
                    <ExternalLink size={12} /> Go Farm More
                  </button>
                )}
              </div>
            </>
          ) : (
            <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
              Select an item from your Cargo Hold to inspect or sell.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MARKET_STOCK_IDS = [
  'emergency_sealant',
  'patch_gel',
  'nano_repair_kit',
  'cryo_med_pack',
  'aether_regen_pack',
  'sovereign_nanites',
  'ferrite_plate',
  'cobalt_steel_bar',
  'titanium_alloy',
  'tungsten_plate',
  'iridium_bulkhead',
  'solar_cell_charge',
  'optic_lens',
  'nav_data_core',
  'micro_processor',
  'drone_chassis',
  'railgun_slug_pack',
  'plasma_warhead',
];

type MarketCat = 'all' | 'ration' | 'alloy' | 'tech' | 'munition';

export const MarketView: React.FC = () => {
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const buyMarketItem = useGameStore((s) => s.buyMarketItem);

  const [cat, setCat] = useState<MarketCat>('all');
  const [buyQty, setBuyQty] = useState<1 | 5 | 25>(1);

  const stock = useMemo(() => {
    return MARKET_STOCK_IDS.map((id) => ITEMS[id])
      .filter((it): it is ItemDef => Boolean(it))
      .filter((it) => {
        if (cat === 'all') return true;
        if (cat === 'ration') return it.category === 'ration';
        if (cat === 'munition') return it.category === 'munition';
        if (cat === 'alloy') return ['ferrite_plate', 'cobalt_steel_bar', 'titanium_alloy', 'tungsten_plate', 'iridium_bulkhead'].includes(it.id);
        return ['solar_cell_charge', 'optic_lens', 'nav_data_core', 'micro_processor', 'drone_chassis'].includes(it.id);
      });
  }, [cat]);

  return (
    <div style={{ padding: 12, height: '100%', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}>
      {/* Compact Exchange Header + Category Tabs + Buy Multiplier */}
      <div className="baked-panel-gold" style={{ padding: '9px 13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 17, fontWeight: 600, color: '#f6c445', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <ShoppingBag size={17} /> STARPORT EXCHANGE
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 14, fontWeight: 600, color: '#ffffff', padding: '3px 10px', borderRadius: 99, background: 'rgba(6,12,24,0.82)', border: '1px solid rgba(246,196,69,0.42)' }}>
            <Coins size={14} color="#f6c445" /> {credits.toLocaleString()} CR
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {(
            [
              ['all', 'All'],
              ['ration', 'Repair Kits'],
              ['alloy', 'Alloys'],
              ['tech', 'Tech & Cores'],
              ['munition', 'Munitions'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setCat(id)}
              style={{
                padding: '4px 9px',
                borderRadius: 4,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: cat === id ? 'rgba(246,196,69,0.22)' : 'rgba(10,18,34,0.82)',
                border: `1px solid ${cat === id ? '#f6c445' : 'rgba(56,189,248,0.22)'}`,
                color: cat === id ? '#ffffff' : '#cbd5e1',
              }}
            >
              {lbl}
            </button>
          ))}

          {/* Buy Batch Selector */}
          <div style={{ display: 'inline-flex', borderRadius: 5, overflow: 'hidden', border: '1px solid rgba(56,189,248,0.35)', marginLeft: 4 }}>
            {([1, 5, 25] as const).map((q) => (
              <button
                key={q}
                onClick={() => setBuyQty(q)}
                style={{
                  padding: '4px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: buyQty === q ? '#0284c7' : 'rgba(10,18,34,0.90)',
                  color: '#ffffff',
                }}
              >
                ×{q}
              </button>
            ))}
          </div>
        </div>
      </div>


      <LogisticsPanel />
      {/* Compact 2-Column Horizontal Supply Rows */}
      <div className="baked-panel" style={{ padding: 11, flex: 1, minHeight: 0, overflowY: 'auto' }}>
        <div className="market-compact-grid">
          {stock.map((item, idx) => {
            const unitPrice = Math.round(item.sellValue * 3.5);
            const totalPrice = unitPrice * buyQty;
            const owned = inventory[item.id] ?? 0;
            const canAfford = credits >= totalPrice;
            const rColor = RARITY_COLORS[item.rarity];

            return (
              <div
                key={item.id}
                className="baked-card"
                style={{
                  padding: '8px 11px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  borderLeft: `3px solid ${rColor}`,
                }}
              >
                <div
                  className="melvor-well"
                  style={{
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ItemBakedIcon itemId={item.id} size={32} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span className="font-display" style={{ fontSize: 14, fontWeight: 600, color: item.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </span>
                    <span style={{ fontSize: 11, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                      Hold: <strong style={{ color: '#e2e8f0' }}>{owned.toLocaleString()}</strong>
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#9fb4d1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
                    {item.healAmount ? `Restores +${item.healAmount.toLocaleString()} Hull HP` : item.description}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: canAfford ? '#f6c445' : '#f87171', whiteSpace: 'nowrap' }}>
                      {totalPrice.toLocaleString()} CR
                    </div>
                    {buyQty > 1 && (
                      <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{unitPrice.toLocaleString()} ea</div>
                    )}
                  </div>
                  <button
                    data-onboard={idx === 0 ? 'market-first-buy' : undefined}
                    className={`baked-btn ${buyQty === 1 ? 'baked-btn-primary' : 'baked-btn-gold'}`}
                    style={{ padding: '5px 11px', fontSize: 12, minWidth: 74 }}
                    disabled={!canAfford}
                    onClick={() => buyMarketItem(item.id, buyQty)}
                  >
                    Buy ×{buyQty}
                  </button>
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
  const claimed = useGameStore((s) => s.claimedAchievements);
  const claimAchievement = useGameStore((s) => s.claimAchievement);
  const claimAllAchievements = useGameStore((s) => s.claimAllAchievements);

  const unclaimedList = ACHIEVEMENTS.filter((a) => unlocked.includes(a.id) && !claimed.includes(a.id));
  const unclaimedTotalCr = unclaimedList.reduce((acc, a) => acc + a.rewardCredits, 0);

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto' }}>
      <div className="baked-panel" style={{ padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
          <div className="font-display" style={{ fontSize: 19, fontWeight: 700, color: '#e5b94c', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={18} /> COMMAND ACHIEVEMENTS ({unlocked.length} / {ACHIEVEMENTS.length})
          </div>
          {unclaimedList.length > 0 && (
            <button
              className="baked-btn baked-btn-gold"
              style={{ padding: '6px 14px', fontSize: 12.5, fontWeight: 800 }}
              onClick={() => claimAllAchievements()}
            >
              Claim All ({unclaimedList.length}) • +{unclaimedTotalCr.toLocaleString()} CR
            </button>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10 }}>
          {ACHIEVEMENTS.map((a) => {
            const done = unlocked.includes(a.id);
            const isClaimed = claimed.includes(a.id);
            const readyToClaim = done && !isClaimed;
            return (
              <div
                key={a.id}
                className="baked-card"
                style={{
                  padding: 12,
                  opacity: done ? 1 : 0.65,
                  borderColor: readyToClaim ? 'rgba(246, 196, 69, 0.72)' : undefined,
                  boxShadow: readyToClaim ? '0 0 16px rgba(246, 196, 69, 0.16)' : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="font-display" style={{ fontSize: 16.5, fontWeight: 700, color: done ? '#e5b94c' : '#e2e8f0' }}>{a.title}</span>
                  {isClaimed ? (
                    <CheckCircle2 size={16} color="#2ec486" />
                  ) : readyToClaim ? (
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fde047', letterSpacing: '0.06em' }}>READY</span>
                  ) : null}
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1', margin: '5px 0 9px' }}>{a.description}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, gap: 8 }}>
                  <span style={{ color: '#94a3b8', textTransform: 'capitalize' }}>{a.category}</span>
                  {readyToClaim ? (
                    <button
                      className="baked-btn baked-btn-gold"
                      style={{ padding: '4px 10px', fontSize: 12, fontWeight: 800 }}
                      onClick={() => claimAchievement(a.id)}
                    >
                      Claim +{a.rewardCredits.toLocaleString()} CR
                    </button>
                  ) : (
                    <span style={{ color: isClaimed ? '#34d399' : '#e5b94c', fontWeight: 700 }}>
                      {isClaimed ? `Claimed (+${a.rewardCredits.toLocaleString()} CR)` : `+${a.rewardCredits.toLocaleString()} CR`}
                    </span>
                  )}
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
  const replayGuidedOnboarding = useGameStore((s) => s.replayGuidedOnboarding);
  const resetAllPageTours = useGameStore((s) => s.resetAllPageTours);
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  return (
    <div style={{ padding: 14, height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="baked-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: 'var(--melvor-cyan)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} /> DISPLAY, THEME &amp; AUDIO
          </div>

          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6, color: 'var(--text-primary)' }}>
              Interface Theme
            </div>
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
                  style={{ flex: 1, fontSize: 11.5 }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <UiScalePicker />

          <div className="melvor-well" style={{ padding: 12, borderRadius: 8 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-primary)' }}>
              {sfxEnabled ? <Volume2 size={15} color="#0ea5e9" /> : <VolumeX size={15} color="#64748b" />}
              Tactical Audio &amp; Hull Ambience
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 6, cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={sfxEnabled} onChange={(e) => setAudioConfig(e.target.checked, ambienceEnabled, volume)} />
              Enable Combat, Drydock &amp; Bridge Sound Effects
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 8, cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={ambienceEnabled} onChange={(e) => setAudioConfig(sfxEnabled, e.target.checked, volume)} />
              Enable Deep-Space Reactor Ambience
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span>Volume: {Math.round(volume * 100)}%</span>
              <input type="range" min={0} max={100} value={Math.round(volume * 100)} onChange={(e) => setAudioConfig(sfxEnabled, ambienceEnabled, Number(e.target.value) / 100)} />
            </div>
          </div>

          <div className="melvor-well" style={{ padding: 12, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: 'var(--melvor-gold)' }}>
                INTERACTIVE PAGE BRIEFINGS (ALL 10 DECKS)
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Reset all per-page spotlight walkthroughs so every deck opens with its full detailed interactive briefing again.
              </div>
            </div>
            <button
              className="baked-btn baked-btn-gold"
              style={{ padding: '6px 12px', fontSize: 11.5, flexShrink: 0 }}
              onClick={() => {
                replayGuidedOnboarding();
                resetAllPageTours();
              }}
            >
              Reset Briefings
            </button>
          </div>

          <div className="melvor-well" style={{ padding: 12, borderRadius: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--melvor-gold)' }}>ABOUT STARWRIGHT</strong>
            <p className="text-justified" style={{ margin: '6px 0 0', lineHeight: 1.55, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Command an independent modular flagship across twenty-five frontier sectors and the infinite Deep-Void. Master fifty galactic disciplines, engineer ten evolving starship classes with fourteen customizable hardpoints, build planetary strongholds and orbital megastructures, and continue fleet operations seamlessly while offline.
            </p>
          </div>
        </div>

        <div className="baked-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#e5b94c' }}>
            SAVE &amp; CLOUD ARCHIVE
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="baked-btn baked-btn-primary"
              onClick={() => {
                saveGame();
                setStatusMsg('Campaign archive saved successfully.');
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
              You begin aboard a <strong>Mk-I Scrap Prospector</strong> in Sector 01. Train across <strong>50 Galactic Disciplines</strong>, mine and refine frontier alloys, customize your flagship live in the <strong>Ship Builder Drydock</strong>, and liberate <strong>25 Sequential Combat Sectors</strong> on the path to the <strong>Mk-X Sovereign Ark</strong>.
            </p>
            <ul style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.65, paddingLeft: 18, margin: '0 0 16px' }}>
              <li>Start <strong>Asteroid Mining</strong> on the left discipline rail to gather Ferrite Ore.</li>
              <li>Open <strong>Combat</strong> to defeat Sector 01 hostiles in sequence until the Sector Guardian unlocks.</li>
              <li>Open <strong>Ship Builder</strong> to inspect your flagship in 360° and mount visible modular upgrades.</li>
              <li>Check <strong>Quests</strong> for Main Story and Faction Contracts with command briefings.</li>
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
                <NavBakedIcon id="daily" size={26} /> DAILY COMMAND SUPPLY (7-DAY STREAK)
              </span>
              <X size={18} style={{ cursor: 'pointer' }} onClick={() => setShowDailyModal(false)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
              {DAILY_REWARDS.map((r, idx) => {
                const isCurrent = idx === dailyStreak % DAILY_REWARDS.length;
                const isClaimed = idx < dailyStreak % DAILY_REWARDS.length;
                return (
                  <div
                    key={r.day}
                    className="baked-card"
                    style={{
                      padding: 8,
                      borderColor: isCurrent ? '#e5b94c' : undefined,
                      boxShadow: isCurrent ? '0 0 12px rgba(229,185,76,0.35)' : undefined,
                      opacity: isClaimed ? 0.55 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#e5b94c' }}>DAY {r.day}</span>
                      {isClaimed && <CheckCircle2 size={12} color="#34d399" />}
                    </div>
                    <img
                      src={`assets/baked/icons/daily/day_${r.day}.webp`}
                      alt={`Day ${r.day} supply crate`}
                      style={{ display: 'block', width: 64, height: 64, margin: '2px auto', objectFit: 'contain', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.7))' }}
                    />
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#f8fafc' }}>+{r.credits.toLocaleString()} CR</div>
                    <div style={{ fontSize: 10, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <ItemBakedIcon itemId={r.itemId} size={14} />+{r.qty} {ITEMS[r.itemId]?.name.split(' ')[0]}
                    </div>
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

      <CatchUpOverlay />
      <OfflineReportModal />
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
