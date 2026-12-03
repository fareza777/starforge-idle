import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Coins,
  FileSpreadsheet,
  Lock,
  Map,
  Radio,
  Rocket,
  Shield,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ITEMS } from '../data/skills';
import { SECTORS } from '../data/combat';
import { HULL_TIERS } from '../data/shipEvolution';
import { PART_BLUEPRINT_MAP } from '../data/shipParts';
import {
  BARTER_OUTPOST_MAP,
  BARTER_OUTPOSTS,
  BULK_SUPPLY_CONTRACTS,
  computeConvoyEconomics,
  GALACTIC_TRADE_EVENTS,
  getDiscountedBarterCost,
  getMaxConvoySlots,
  getOutpostRank,
  getSectorEconomyProfile,
  getSectorPriceQuote,
  getUnlockedConvoyCommodities,
  TRADE_EVENT_MAP,
} from '../data/economyPhase3';
import { BarterOutpostId, ItemDef } from '../types/game';
import { ItemBakedIcon } from '../components/SkillIcon';
import { BakedProgressBar } from '../components/BakedProgressBar';
import { LogisticsPanel } from '../components/LogisticsPanel';
import { sfxEngine } from '../audio/sfxEngine';

type EconomyTab = 'exchange' | 'barter' | 'contracts' | 'convoys';
type MarketCat = 'all' | 'ration' | 'alloy' | 'raw' | 'tech' | 'munition';

const REGIONAL_MARKET_IDS = [
  'ferrite_ore',
  'bio_algae',
  'helium3_gas',
  'cryo_crystal',
  'salvage_scrap',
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
  'aether_composite',
  'solar_cell_charge',
  'optic_lens',
  'nav_data_core',
  'micro_processor',
  'drone_chassis',
  'railgun_slug_pack',
  'plasma_warhead',
];

const RARITY_COLORS: Record<string, string> = {
  common: '#94a3b8',
  uncommon: '#34d399',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#f6c445',
};

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * PHASE 3 AAA GALACTIC ECONOMY, BARTER OUTPOSTS, BULK CONTRACTS & AUTOMATED TRADE CONVOYS:
 *  - Live Galactic Trade Bulletin (timed economic surge ticker)
 *  - 25-Sector Regional Supply & Demand Exchange (Buy & Sell with arbitrage spread)
 *  - 4 Direct Barter Outposts with Rank 1..5 Standing discounts & Blueprint exchanges
 *  - 8 Deterministic Bulk Supply Contracts raising Standing & unlocking Convoy slots
 *  - Automated Trade Convoys deploying retired Hulls (T1..T10) live on the Star-Map & offline
 */
export const MarketView: React.FC = () => {
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const unlockedHulls = useGameStore((s) => s.unlockedHulls);
  const discoveredBlueprints = useGameStore((s) => s.discoveredBlueprints);
  const skills = useGameStore((s) => s.skills);
  const economy = useGameStore((s) => s.economy);

  const buyMarketItem = useGameStore((s) => s.buyMarketItem);
  const sellItem = useGameStore((s) => s.sellItem);
  const executeBarterTrade = useGameStore((s) => s.executeBarterTrade);
  const fulfillSupplyContract = useGameStore((s) => s.fulfillSupplyContract);
  const launchTradeConvoy = useGameStore((s) => s.launchTradeConvoy);
  const recallTradeConvoy = useGameStore((s) => s.recallTradeConvoy);
  const setView = useGameStore((s) => s.setView);

  const [tab, setTab] = useState<EconomyTab>('exchange');
  const [portSectorId, setPortSectorId] = useState<number>(selectedSectorId);
  const [cat, setCat] = useState<MarketCat>('all');
  const [batchQty, setBatchQty] = useState<1 | 5 | 25>(1);
  const [selectedOutpostId, setSelectedOutpostId] = useState<BarterOutpostId>('salvage_guild');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Per-slot convoy draft config
  const maxUnlockedSector = Math.min(25, highestSectorBossCleared + 1);
  const [convoyDrafts, setConvoyDrafts] = useState<
    Record<number, { hullTier: number; fromSectorId: number; toSectorId: number; itemId: string; escorted: boolean }>
  >(() => ({
    0: { hullTier: 1, fromSectorId: 1, toSectorId: Math.min(maxUnlockedSector, 2), itemId: 'ferrite_plate', escorted: true },
    1: { hullTier: 1, fromSectorId: 1, toSectorId: Math.min(maxUnlockedSector, 3), itemId: 'bio_algae', escorted: true },
    2: { hullTier: 1, fromSectorId: 1, toSectorId: Math.min(maxUnlockedSector, 4), itemId: 'cryo_crystal', escorted: true },
  }));

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeEvent = TRADE_EVENT_MAP[economy.activeEventId] ?? GALACTIC_TRADE_EVENTS[0];
  const eventRemainingMs = Math.max(0, economy.eventExpiresAt - nowMs);
  const safePortSector = Math.max(1, Math.min(maxUnlockedSector, portSectorId));
  const portProfile = getSectorEconomyProfile(safePortSector);
  const portSectorDef = SECTORS.find((s) => s.id === safePortSector) ?? SECTORS[0];

  const totalOutpostRanks = Object.values(economy.outpostStanding).reduce(
    (sum, xp) => sum + getOutpostRank(xp).rank,
    0
  );
  const maxConvoySlots = getMaxConvoySlots(totalOutpostRanks, highestSectorBossCleared, unlockedHulls.length);
  const unlockedConvoyManifests = getUnlockedConvoyCommodities(highestSectorBossCleared);
  const brokerageLvl = skills.trade_brokerage?.level ?? 1;
  const logisticsLvl = skills.cargo_logistics?.level ?? 1;

  // Live ready counts for sub-tabs
  const readyBarterCount = useMemo(() => {
    let n = 0;
    for (const op of BARTER_OUTPOSTS) {
      const { rank } = getOutpostRank(economy.outpostStanding[op.id] ?? 0);
      for (const tr of op.trades) {
        if (rank < tr.minRank) continue;
        const costs = getDiscountedBarterCost(tr.give, rank);
        if (costs.every((c) => (inventory[c.itemId] ?? 0) >= c.qty)) n += 1;
      }
    }
    return n;
  }, [economy.outpostStanding, inventory]);

  const readyContractsCount = useMemo(() => {
    return BULK_SUPPLY_CONTRACTS.filter((c) =>
      c.deliver.every((d) => (inventory[d.itemId] ?? 0) >= d.qty)
    ).length;
  }, [inventory]);

  const stock = useMemo(() => {
    return REGIONAL_MARKET_IDS.map((id) => ITEMS[id])
      .filter((it): it is ItemDef => Boolean(it))
      .filter((it) => {
        if (cat === 'all') return true;
        if (cat === 'ration') return it.category === 'ration';
        if (cat === 'munition') return it.category === 'munition';
        if (cat === 'raw') return it.category === 'ore' || it.category === 'gas' || it.id === 'salvage_scrap';
        if (cat === 'alloy') {
          return ['ferrite_plate', 'cobalt_steel_bar', 'titanium_alloy', 'tungsten_plate', 'iridium_bulkhead', 'aether_composite'].includes(it.id);
        }
        return ['solar_cell_charge', 'optic_lens', 'nav_data_core', 'micro_processor', 'drone_chassis'].includes(it.id);
      });
  }, [cat]);

  const selectedOutpost = BARTER_OUTPOST_MAP[selectedOutpostId] ?? BARTER_OUTPOSTS[0];
  const outpostXp = economy.outpostStanding[selectedOutpost.id] ?? 0;
  const outpostRankInfo = getOutpostRank(outpostXp);

  const totalConvoyCrPerHr = economy.convoys.reduce((acc, cv) => {
    const calc = computeConvoyEconomics({
      hullTier: cv.hullTier,
      fromSectorId: cv.fromSectorId,
      toSectorId: cv.toSectorId,
      itemId: cv.itemId,
      escorted: cv.escorted,
      activeEventId: economy.activeEventId,
      brokerageLevel: brokerageLvl,
      logisticsLevel: logisticsLvl,
    });
    const hasStock = (inventory[cv.itemId] ?? 0) >= calc.batchUnits;
    return acc + (hasStock ? calc.cargoHaulCrPerHr : calc.charterCrPerHr);
  }, 0);

  return (
    <div style={{ padding: 11, height: '100%', display: 'flex', flexDirection: 'column', gap: 9, overflow: 'hidden' }}>
      {/* ==================== LIVE GALACTIC TRADE BULLETIN BANNER ==================== */}
      <div
        data-tour="market-bulletin"
        className="baked-panel-gold"
        style={{
          padding: '8px 13px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
          <span
            className="font-display"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 9px',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.09em',
              background: `${activeEvent.accent}24`,
              border: `1px solid ${activeEvent.accent}`,
              color: activeEvent.accent,
              whiteSpace: 'nowrap',
            }}
          >
            <Radio size={12} /> BULLETIN: {activeEvent.title.toUpperCase()}
          </span>
          <span style={{ fontSize: 12.5, color: '#eef5ff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {activeEvent.ticker}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: '#7dd3fc' }}>
            <Clock size={12} /> Shift {formatCountdown(eventRemainingMs)}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 13.5,
              fontWeight: 700,
              color: '#ffffff',
              padding: '3px 10px',
              borderRadius: 99,
              background: 'rgba(6,12,24,0.82)',
              border: '1px solid rgba(246,196,69,0.45)',
            }}
          >
            <Coins size={14} color="#f6c445" /> {credits.toLocaleString()} CR
          </span>
        </div>
      </div>

      {/* ==================== 4-MODE GALACTIC ECONOMY NAVIGATION BAR ==================== */}
      <div data-tour="market-tabs" className="baked-panel" style={{ padding: '7px 9px', display: 'flex', flexWrap: 'wrap', gap: 6, flexShrink: 0 }}>
        {(
          [
            {
              id: 'exchange' as const,
              label: 'Exchange',
              badge: `S${String(safePortSector).padStart(2, '0')}`,
              ready: 0,
              icon: ShoppingBag,
              accent: '#f6c445',
            },
            {
              id: 'barter' as const,
              label: 'Barter Guilds',
              badge: `R${totalOutpostRanks}/20`,
              ready: readyBarterCount,
              icon: ArrowRightLeft,
              accent: '#34d399',
            },
            {
              id: 'contracts' as const,
              label: 'Contracts',
              badge: `${Object.values(economy.completedContracts).reduce((a, b) => a + b, 0)} Done`,
              ready: readyContractsCount,
              icon: FileSpreadsheet,
              accent: '#38bdf8',
            },
            {
              id: 'convoys' as const,
              label: 'Convoys',
              badge: `${economy.convoys.length}/${maxConvoySlots}`,
              ready: economy.convoys.length < maxConvoySlots ? maxConvoySlots - economy.convoys.length : 0,
              icon: Truck,
              accent: '#c084fc',
            },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => {
                sfxEngine.playClick();
                setTab(t.id);
              }}
              style={{
                flex: '1 1 165px',
                minWidth: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 6,
                cursor: 'pointer',
                background: active
                  ? `linear-gradient(155deg, ${t.accent}30, rgba(9, 17, 32, 0.94))`
                  : 'rgba(8, 15, 29, 0.84)',
                border: `1.5px solid ${active ? t.accent : t.ready > 0 ? `${t.accent}80` : 'rgba(148, 163, 184, 0.22)'}`,
                color: active ? '#ffffff' : '#cbd5e1',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                <Icon size={14} color={active ? t.accent : '#94a3b8'} /> {t.label}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                {t.ready > 0 && (
                  <span
                    style={{
                      minWidth: 16,
                      height: 16,
                      padding: '0 4px',
                      borderRadius: 99,
                      background: '#059669',
                      color: '#ffffff',
                      fontSize: 10,
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {t.ready}
                  </span>
                )}
                <span style={{ fontSize: 11, fontWeight: 700, color: active ? t.accent : '#94a3b8' }}>{t.badge}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: 25-SECTOR REGIONAL SUPPLY & DEMAND EXCHANGE ==================== */}
      {tab === 'exchange' && (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
          {/* Sector Port Selector + Economy Profile + Batch Controls */}
          <div className="baked-panel" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#7dd3fc' }}>
                PORT:
                <select
                  value={safePortSector}
                  onChange={(e) => setPortSectorId(Number(e.target.value))}
                  style={{
                    background: 'rgba(6, 12, 24, 0.92)',
                    color: '#ffffff',
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    borderRadius: 5,
                    padding: '4px 8px',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {SECTORS.filter((s) => s.id <= maxUnlockedSector).map((s) => (
                    <option key={s.id} value={s.id}>
                      S{String(s.id).padStart(2, '0')} — {s.name.replace(/^Sector \d+:\s*/i, '')}
                    </option>
                  ))}
                </select>
              </label>
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>
                <strong style={{ color: '#f6c445' }}>{portProfile.biomeLabel}</strong> • Surplus:{' '}
                <span style={{ color: '#38bdf8' }}>{portProfile.surplusCats.join(', ').toUpperCase()}</span> • Shortage:{' '}
                <span style={{ color: '#34d399' }}>{portProfile.shortageCats.join(', ').toUpperCase()}</span>
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', 'All'],
                  ['raw', 'Ores & Gas'],
                  ['ration', 'Bio & Kits'],
                  ['alloy', 'Alloys'],
                  ['tech', 'Tech'],
                  ['munition', 'Munitions'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => setCat(id)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontSize: 11.5,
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

              <div style={{ display: 'inline-flex', borderRadius: 5, overflow: 'hidden', border: '1px solid rgba(56,189,248,0.35)', marginLeft: 4 }}>
                {([1, 5, 25] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => setBatchQty(q)}
                    style={{
                      padding: '3px 8px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                      background: batchQty === q ? '#0284c7' : 'rgba(10,18,34,0.90)',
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

          {/* Regional Market Supply & Demand Commodity Grid */}
          <div className="baked-panel" style={{ padding: 10, flex: 1, minHeight: 0, overflowY: 'auto' }}>
            <div className="market-compact-grid">
              {stock.map((item, idx) => {
                const quote = getSectorPriceQuote(safePortSector, item.id, economy.activeEventId);
                const buyTotal = quote.buyPrice * batchQty;
                const owned = inventory[item.id] ?? 0;
                const sellCount = Math.min(owned, batchQty);
                const sellTotal = quote.sellPrice * Math.max(1, sellCount);
                const canAfford = credits >= buyTotal;
                const rColor = RARITY_COLORS[item.rarity] ?? '#94a3b8';
                const sellDeltaPct = Math.round((quote.sellMult - 1) * 100);

                return (
                  <div
                    key={item.id}
                    className="baked-card"
                    style={{
                      padding: '8px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      borderLeft: `3px solid ${quote.eventBoosted ? activeEvent.accent : rColor}`,
                    }}
                  >
                    <div
                      className="melvor-well"
                      style={{ width: 42, height: 42, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <ItemBakedIcon itemId={item.id} size={30} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: item.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.name}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: 99,
                            background: `${quote.tagColor}22`,
                            border: `1px solid ${quote.tagColor}66`,
                            color: quote.tagColor,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {quote.tag} {sellDeltaPct >= 0 ? `+${sellDeltaPct}%` : `${sellDeltaPct}%`}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#9fb4d1', marginTop: 2 }}>
                        Cargo: <strong style={{ color: '#ffffff' }}>{owned.toLocaleString()}</strong> • Sell{' '}
                        <strong style={{ color: '#6ee7b7' }}>{quote.sellPrice.toLocaleString()} CR</strong> • Buy{' '}
                        <strong style={{ color: '#f6c445' }}>{quote.buyPrice.toLocaleString()} CR</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                      <button
                        className="baked-btn baked-btn-gold"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        disabled={owned <= 0}
                        title={`Sell ${Math.max(1, sellCount)}× at ${portSectorDef.name} regional rate`}
                        onClick={() => sellItem(item.id, batchQty, safePortSector)}
                      >
                        Sell {sellCount > 0 ? `×${sellCount}` : ''} (+{sellTotal.toLocaleString()})
                      </button>
                      <button
                        data-onboard={idx === 0 ? 'market-first-buy' : undefined}
                        className="baked-btn baked-btn-primary"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        disabled={!canAfford}
                        title={`Buy ${batchQty}× for ${buyTotal.toLocaleString()} CR`}
                        onClick={() => buyMarketItem(item.id, batchQty, safePortSector)}
                      >
                        Buy ×{batchQty} ({buyTotal.toLocaleString()})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: FOUR DIRECT BARTER OUTPOSTS ==================== */}
      {tab === 'barter' && (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 9, overflow: 'hidden' }}>
          {/* 4 Outpost Selector Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, flexShrink: 0 }}>
            {BARTER_OUTPOSTS.map((op) => {
              const xp = economy.outpostStanding[op.id] ?? 0;
              const info = getOutpostRank(xp);
              const selected = selectedOutpostId === op.id;
              return (
                <button
                  key={op.id}
                  onClick={() => {
                    sfxEngine.playClick();
                    setSelectedOutpostId(op.id);
                  }}
                  className="baked-card"
                  style={{
                    textAlign: 'left',
                    padding: '9px 11px',
                    cursor: 'pointer',
                    borderColor: selected ? op.accent : 'rgba(148, 163, 184, 0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: op.accent, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {op.name}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#f6c445', flexShrink: 0 }}>R{info.rank}/5</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#cbd5e1' }}>{op.specialty}</div>
                  <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                    {op.sectorAnchor} • Discount: <strong style={{ color: '#6ee7b7' }}>-{info.discountPct}%</strong>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Outpost Standing Header + 5 Direct Barter Trade Cards */}
          <div className="baked-panel" style={{ padding: 12, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div className="font-display" style={{ fontSize: 17, fontWeight: 700, color: selectedOutpost.accent }}>
                  {selectedOutpost.name} — STANDING RANK {outpostRankInfo.rank} / 5
                </div>
                <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>{selectedOutpost.tagline}</div>
              </div>
              <div style={{ minWidth: 210 }}>
                <BakedProgressBar
                  progress={outpostRankInfo.nextXp ? Math.min(1, outpostXp / outpostRankInfo.nextXp) : 1}
                  color={selectedOutpost.accent}
                  label={
                    outpostRankInfo.nextXp
                      ? `Standing ${outpostXp} / ${outpostRankInfo.nextXp} (-${outpostRankInfo.discountPct}% Cost)`
                      : `MAX STANDING RANK 5 (-20% Barter Cost)`
                  }
                  height={19}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 9 }}>
              {selectedOutpost.trades.map((tr) => {
                const locked = outpostRankInfo.rank < tr.minRank;
                const reqCosts = getDiscountedBarterCost(tr.give, outpostRankInfo.rank);
                const canAfford = !locked && reqCosts.every((c) => (inventory[c.itemId] ?? 0) >= c.qty);
                const bp = tr.receiveBlueprintId ? PART_BLUEPRINT_MAP[tr.receiveBlueprintId] : null;
                const bpOwned = Boolean(tr.receiveBlueprintId && discoveredBlueprints.includes(tr.receiveBlueprintId));

                return (
                  <div
                    key={tr.id}
                    className="melvor-well"
                    style={{
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      borderColor: canAfford ? selectedOutpost.accent : 'rgba(148,163,184,0.22)',
                      opacity: locked ? 0.6 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
                        {tr.title}
                      </span>
                      {locked ? (
                        <span style={{ fontSize: 11, color: '#fda4af', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Lock size={11} /> Req Rank {tr.minRank}
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: '#6ee7b7', fontWeight: 700 }}>+{tr.standingGain} Standing</span>
                      )}
                    </div>

                    {/* Visual Commodity-for-Commodity Swap Row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {reqCosts.map((c) => {
                          const have = inventory[c.itemId] ?? 0;
                          const ok = have >= c.qty;
                          return (
                            <span
                              key={c.itemId}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '3px 7px',
                                borderRadius: 5,
                                background: 'rgba(6,12,24,0.75)',
                                border: `1px solid ${ok ? 'rgba(52,211,153,0.45)' : 'rgba(244,63,94,0.45)'}`,
                                fontSize: 11.5,
                                color: ok ? '#e2e8f0' : '#fda4af',
                              }}
                            >
                              <ItemBakedIcon itemId={c.itemId} size={18} />
                              {c.qty}× {ITEMS[c.itemId]?.name ?? c.itemId} ({have})
                            </span>
                          );
                        })}
                      </div>

                      <ArrowRight size={15} color={selectedOutpost.accent} />

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {tr.receiveItems.map((r) => (
                          <span
                            key={r.itemId}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '3px 7px',
                              borderRadius: 5,
                              background: 'rgba(16,185,129,0.16)',
                              border: '1px solid rgba(52,211,153,0.45)',
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: '#86efac',
                            }}
                          >
                            <ItemBakedIcon itemId={r.itemId} size={18} />
                            +{r.qty} {ITEMS[r.itemId]?.name ?? r.itemId}
                          </span>
                        ))}
                        {bp && (
                          <span
                            style={{
                              padding: '3px 7px',
                              borderRadius: 5,
                              background: 'rgba(192,132,252,0.18)',
                              border: '1px solid #c084fc',
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: '#e9d5ff',
                            }}
                          >
                            ✦ {bpOwned ? `BP Owned (${bp.name})` : `Unlock BP: ${bp.name}`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 'auto' }}>
                      <span style={{ fontSize: 11.5, color: '#9fb4d1' }}>{tr.note}</span>
                      <button
                        className={`baked-btn ${canAfford ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                        style={{ padding: '5px 12px', fontSize: 11.5, flexShrink: 0 }}
                        disabled={!canAfford}
                        onClick={() => executeBarterTrade(tr.id)}
                      >
                        <ArrowRightLeft size={12} /> Barter
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: BULK SUPPLY CONTRACTS ==================== */}
      {tab === 'contracts' && (
        <div className="baked-panel" style={{ padding: 12, flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div className="font-display" style={{ fontSize: 16.5, fontWeight: 700, color: '#38bdf8' }}>
                GALACTIC BULK SUPPLY CONTRACTS (REPEATING GUILD ORDERS)
              </div>
              <div style={{ fontSize: 12, color: '#9fb4d1' }}>
                Deliver bulk commodities to raise Outpost Standing Ranks, unlock Barter Blueprints, and expand Trade Convoy capacity ({totalOutpostRanks} Total Standing Ranks).
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {BULK_SUPPLY_CONTRACTS.map((con) => {
              const outpost = BARTER_OUTPOST_MAP[con.outpostId];
              const canFulfill = con.deliver.every((d) => (inventory[d.itemId] ?? 0) >= d.qty);
              const doneTimes = economy.completedContracts[con.id] ?? 0;

              return (
                <div
                  key={con.id}
                  className="melvor-well"
                  style={{
                    padding: '11px 13px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    borderColor: canFulfill ? '#34d399' : `${outpost.accent}44`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: outpost.accent, letterSpacing: '0.07em' }}>
                        {outpost.name.toUpperCase()} • TIER {con.tier}
                      </div>
                      <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#ffffff' }}>
                        {con.title}
                      </div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>Delivered ×{doneTimes}</span>
                  </div>

                  <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>{con.description}</div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {con.deliver.map((req) => {
                      const have = inventory[req.itemId] ?? 0;
                      return (
                        <BakedProgressBar
                          key={req.itemId}
                          progress={Math.min(1, have / Math.max(1, req.qty))}
                          color={have >= req.qty ? '#34d399' : outpost.accent}
                          label={`${ITEMS[req.itemId]?.name ?? req.itemId}: ${have.toLocaleString()} / ${req.qty}`}
                          height={17}
                        />
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#7dd3fc' }}>
                      <span style={{ color: '#f6c445' }}>+{con.rewardCredits.toLocaleString()} CR</span>
                      <span style={{ color: '#6ee7b7', marginLeft: 7 }}>+{con.rewardStanding} Standing</span>
                      {con.rewardItems.map((rw) => (
                        <span key={rw.itemId} style={{ marginLeft: 7 }}>
                          +{rw.qty} {ITEMS[rw.itemId]?.name ?? rw.itemId}
                        </span>
                      ))}
                    </div>
                    <button
                      className={`baked-btn ${canFulfill ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                      style={{ padding: '5px 12px', fontSize: 11.5 }}
                      disabled={!canFulfill}
                      onClick={() => fulfillSupplyContract(con.id)}
                    >
                      <CheckCircle2 size={12} /> Deliver Bulk Order
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: AUTOMATED TRADE CONVOYS (RETIRED HULL FREIGHTERS!) ==================== */}
      {tab === 'convoys' && (
        <div className="baked-panel" style={{ padding: 12, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div className="font-display" style={{ fontSize: 16.5, fontWeight: 700, color: '#c084fc', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Truck size={17} /> AUTOMATED TRADE CONVOY DISPATCH ({economy.convoys.length} / {maxConvoySlots} SLOTS ACTIVE)
              </div>
              <div style={{ fontSize: 12, color: '#9fb4d1', marginTop: 2 }}>
                Deploy retired Flagship Hulls (T1–T10) as autonomous Cargo Freighters flying live sector-to-sector arbitrage routes on the Star-Map &amp; offline!
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#f6c445', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <TrendingUp size={13} /> +{totalConvoyCrPerHr.toLocaleString()} CR/hr Active Fleet
              </span>
              <button
                className="baked-btn baked-btn-primary"
                style={{ padding: '5px 11px', fontSize: 11.5 }}
                onClick={() => setView('starmap')}
              >
                <Map size={12} /> Watch Live on Star-Map
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
            {[0, 1, 2].map((slotIdx) => {
              const slotUnlocked = slotIdx < maxConvoySlots;
              const activeConvoy = economy.convoys.find((c) => c.slotIndex === slotIdx);
              const draft = convoyDrafts[slotIdx] ?? {
                hullTier: unlockedHulls[0] ?? 1,
                fromSectorId: 1,
                toSectorId: Math.min(maxUnlockedSector, 2),
                itemId: 'ferrite_plate',
                escorted: true,
              };

              if (!slotUnlocked) {
                const reqText =
                  slotIdx === 0
                    ? 'Clear Sector 01 Boss OR Evolve to Hull Tier 2 (puts your retired Mk-I Hull to work!)'
                    : slotIdx === 1
                    ? 'Reach Total Outpost Standing Rank 7 OR Clear Sector 05 Boss'
                    : 'Reach Total Outpost Standing Rank 12 OR Clear Sector 11 Boss';
                return (
                  <div
                    key={slotIdx}
                    className="melvor-well"
                    style={{ padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, textAlign: 'center', opacity: 0.72 }}
                  >
                    <Lock size={24} color="#94a3b8" />
                    <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, color: '#cbd5e1' }}>
                      CONVOY SLOT #{slotIdx + 1} LOCKED
                    </div>
                    <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.45 }}>{reqText}</div>
                  </div>
                );
              }

              if (activeConvoy) {
                const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, activeConvoy.hullTier - 1)];
                const econ = computeConvoyEconomics({
                  hullTier: activeConvoy.hullTier,
                  fromSectorId: activeConvoy.fromSectorId,
                  toSectorId: activeConvoy.toSectorId,
                  itemId: activeConvoy.itemId,
                  escorted: activeConvoy.escorted,
                  activeEventId: economy.activeEventId,
                  brokerageLevel: brokerageLvl,
                  logisticsLevel: logisticsLvl,
                });
                const stockHave = inventory[activeConvoy.itemId] ?? 0;
                const haulingCargo = stockHave >= econ.batchUnits;
                const outbound = activeConvoy.progress < 0.5;
                return (
                  <div
                    key={slotIdx}
                    className="baked-card baked-card-active"
                    style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: '#6ee7b7', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span className="live-skill-dot" /> CONVOY #{slotIdx + 1} {haulingCargo ? 'HAULING' : 'CHARTER'}
                      </span>
                      {activeConvoy.escorted && (
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Shield size={11} /> Escorted +18%
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <img src={hullDef.asset} alt={hullDef.name} style={{ width: 46, height: 46, objectFit: 'contain' }} />
                      <div style={{ minWidth: 0 }}>
                        <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
                          {hullDef.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#7dd3fc' }}>
                          S{String(activeConvoy.fromSectorId).padStart(2, '0')} ↔ S{String(activeConvoy.toSectorId).padStart(2, '0')} •{' '}
                          {ITEMS[activeConvoy.itemId]?.name ?? activeConvoy.itemId} ({stockHave} in hold)
                        </div>
                      </div>
                    </div>

                    <BakedProgressBar
                      progress={activeConvoy.progress}
                      color={haulingCargo ? (econ.eventBoosted ? '#f6c445' : '#34d399') : '#38bdf8'}
                      label={
                        outbound
                          ? `Outbound to S${String(activeConvoy.toSectorId).padStart(2, '0')} (${Math.round(activeConvoy.progress * 100)}%)`
                          : `Returning to S${String(activeConvoy.fromSectorId).padStart(2, '0')} (${Math.round(activeConvoy.progress * 100)}%)`
                      }
                      height={19}
                    />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11.5 }}>
                      <div className="melvor-well" style={{ padding: '5px 8px' }}>
                        <div style={{ color: '#94a3b8', fontSize: 10.5 }}>
                          {haulingCargo ? `HAUL (${econ.batchUnits}u / ${econ.durationSec}s)` : `CHARTER (${econ.durationSec}s)`}
                        </div>
                        <strong style={{ color: '#f6c445' }}>
                          +{(haulingCargo ? econ.cargoHaulCredits : econ.charterCredits).toLocaleString()} CR
                        </strong>
                      </div>
                      <div className="melvor-well" style={{ padding: '5px 8px' }}>
                        <div style={{ color: '#94a3b8', fontSize: 10.5 }}>LIVE RATE</div>
                        <strong style={{ color: '#6ee7b7' }}>
                          +{(haulingCargo ? econ.cargoHaulCrPerHr : econ.charterCrPerHr).toLocaleString()}/hr
                        </strong>
                      </div>
                    </div>

                    <div style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Runs: <strong>{activeConvoy.runsCompleted}</strong></span>
                      <span>Earned: <strong style={{ color: '#f6c445' }}>{activeConvoy.totalCreditsEarned.toLocaleString()} CR</strong></span>
                    </div>

                    <button
                      className="baked-btn baked-btn-danger"
                      style={{ width: '100%', padding: '5px 10px', fontSize: 11.5, marginTop: 'auto' }}
                      onClick={() => recallTradeConvoy(slotIdx)}
                    >
                      Recall &amp; Reassign Route
                    </button>
                  </div>
                );
              }

              // Idle Convoy Slot Configurator
              const safeDraftItem = unlockedConvoyManifests.some((m) => m.itemId === draft.itemId)
                ? draft.itemId
                : unlockedConvoyManifests[0]?.itemId ?? 'ferrite_plate';
              const preview = computeConvoyEconomics({
                hullTier: draft.hullTier,
                fromSectorId: draft.fromSectorId,
                toSectorId: draft.toSectorId,
                itemId: safeDraftItem,
                escorted: draft.escorted,
                activeEventId: economy.activeEventId,
                brokerageLevel: brokerageLvl,
                logisticsLevel: logisticsLvl,
              });

              const updateDraft = (patch: Partial<typeof draft>) =>
                setConvoyDrafts((prev) => ({ ...prev, [slotIdx]: { ...draft, ...patch } }));

              return (
                <div key={slotIdx} className="melvor-well" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: '#c084fc', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Rocket size={14} /> CONFIGURE CONVOY #{slotIdx + 1}
                  </div>

                  <label style={{ fontSize: 11.5, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    Assigned Freighter Hull:
                    <select
                      value={draft.hullTier}
                      onChange={(e) => updateDraft({ hullTier: Number(e.target.value) })}
                      style={{ background: 'rgba(6,12,24,0.9)', color: '#fff', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 4, padding: '4px 6px', fontSize: 12 }}
                    >
                      {unlockedHulls.map((tier) => {
                        const hDef = HULL_TIERS[tier - 1];
                        return (
                          <option key={tier} value={tier}>
                            T{tier} — {hDef?.name ?? `Hull T${tier}`}
                          </option>
                        );
                      })}
                    </select>
                  </label>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <label style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 2 }}>
                      Origin Port:
                      <select
                        value={draft.fromSectorId}
                        onChange={(e) => updateDraft({ fromSectorId: Number(e.target.value) })}
                        style={{ background: 'rgba(6,12,24,0.9)', color: '#fff', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 4, padding: '4px 6px', fontSize: 11.5 }}
                      >
                        {SECTORS.filter((s) => s.id <= maxUnlockedSector).map((s) => (
                          <option key={s.id} value={s.id}>
                            S{String(s.id).padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 2 }}>
                      Destination Port:
                      <select
                        value={draft.toSectorId}
                        onChange={(e) => updateDraft({ toSectorId: Number(e.target.value) })}
                        style={{ background: 'rgba(6,12,24,0.9)', color: '#fff', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 4, padding: '4px 6px', fontSize: 11.5 }}
                      >
                        {SECTORS.filter((s) => s.id <= maxUnlockedSector).map((s) => (
                          <option key={s.id} value={s.id}>
                            S{String(s.id).padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label style={{ fontSize: 11.5, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    Cargo Manifest (pulls from Cargo Hold):
                    <select
                      value={safeDraftItem}
                      onChange={(e) => updateDraft({ itemId: e.target.value })}
                      style={{ background: 'rgba(6,12,24,0.9)', color: '#fff', border: '1px solid rgba(56,189,248,0.35)', borderRadius: 4, padding: '4px 6px', fontSize: 12 }}
                    >
                      {unlockedConvoyManifests.map((m) => (
                        <option key={m.itemId} value={m.itemId}>
                          {ITEMS[m.itemId]?.name ?? m.itemId} (Hold: {(inventory[m.itemId] ?? 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, color: '#7dd3fc', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={draft.escorted}
                      onChange={(e) => updateDraft({ escorted: e.target.checked })}
                    />
                    Assign Wingman Escort (+18% Profit, +15% Speed)
                  </label>

                  <div style={{ padding: '7px 9px', borderRadius: 5, background: 'rgba(6,12,24,0.72)', border: '1px solid rgba(246,196,69,0.28)', fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#94a3b8' }}>Cargo Haul ({preview.batchUnits}u):</span>
                      <strong style={{ color: '#f6c445' }}>
                        +{preview.cargoHaulCredits.toLocaleString()} CR / {preview.durationSec}s
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ color: '#94a3b8' }}>Empty Charter Fallback:</span>
                      <strong style={{ color: '#7dd3fc' }}>+{preview.charterCrPerHr.toLocaleString()} CR/hr</strong>
                    </div>
                    {preview.eventBoosted && (
                      <div style={{ color: activeEvent.accent, fontSize: 10.5, fontWeight: 700, marginTop: 3 }}>
                        <Sparkles size={10} /> Bulletin Surge Bonus Active!
                      </div>
                    )}
                  </div>

                  <button
                    className="baked-btn baked-btn-gold"
                    style={{ width: '100%', padding: '6px 10px', fontSize: 12, marginTop: 'auto' }}
                    onClick={() => launchTradeConvoy(slotIdx, { ...draft, itemId: safeDraftItem })}
                  >
                    <Truck size={13} /> Launch Automated Convoy
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
