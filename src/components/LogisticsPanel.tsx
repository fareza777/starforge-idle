import { Truck } from 'lucide-react';
import { ITEMS } from '../data/skills';
import { logisticsPremium, logisticsRate } from '../data/progression';
import { useGameStore } from '../store/useGameStore';
import { ItemBakedIcon } from './SkillIcon';

/** Operations discipline: automated freight routes that sell surplus above a reserve at a premium. */
export function LogisticsPanel() {
  useGameStore((s) => s.researchNodes); // re-render when slot research changes
  useGameStore((s) => s.highestSectorBossCleared);
  const slots = useGameStore((s) => s.getLogisticsSlots)();
  const routes = useGameStore((s) => s.logisticsRoutes);
  const inventory = useGameStore((s) => s.inventory);
  const tradeLvl = useGameStore((s) => s.skills.trade_brokerage?.level ?? 1);
  const cargoLvl = useGameStore((s) => s.skills.cargo_logistics?.level ?? 1);
  const setLogisticsRoute = useGameStore((s) => s.setLogisticsRoute);

  const premium = logisticsPremium(tradeLvl);
  const perMin = logisticsRate(cargoLvl) * 60;
  const stocked = Object.entries(inventory)
    .filter(([id, q]) => q > 0 && ITEMS[id])
    .map(([id]) => ITEMS[id])
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="baked-panel" style={{ padding: '9px 12px', flexShrink: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: slots > 0 ? 8 : 0 }}>
        <span className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Truck size={15} /> LOGISTICS ROUTES ({slots} slot{slots === 1 ? '' : 's'})
        </span>
        <span style={{ fontSize: 12.5, color: '#cbd5e1', fontWeight: 700 }}>
          Sells at <strong style={{ color: '#f6c445' }}>{Math.round(premium * 100)}%</strong> value • <strong style={{ color: '#7dd3fc' }}>{perMin.toFixed(1)}</strong> units/min per route • runs offline
        </span>
      </div>
      {slots === 0 ? (
        <div style={{ fontSize: 12.5, color: '#94a3b8' }}>Unlock Trade Brokerage (Ore Refining Lv 4) to open your first freight route.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 8 }}>
          {Array.from({ length: slots }, (_, slot) => {
            const r = routes.find((x) => x.slot === slot);
            const item = r?.itemId ? ITEMS[r.itemId] : null;
            return (
              <div key={slot} className="melvor-well" style={{ padding: '7px 9px', display: 'flex', alignItems: 'center', gap: 8 }}>
                {item ? <ItemBakedIcon itemId={item.id} size={28} /> : <Truck size={22} color="#475569" />}
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <select
                    value={r?.itemId ?? ''}
                    onChange={(e) => setLogisticsRoute(slot, e.target.value || null, r?.reserve ?? 0)}
                    style={{ background: '#0b1526', color: '#fff', border: '1px solid rgba(56,189,248,0.3)', borderRadius: 4, fontSize: 12.5, padding: '3px 4px' }}
                  >
                    <option value="">— Route idle —</option>
                    {stocked.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} ({(inventory[it.id] ?? 0).toLocaleString()})
                      </option>
                    ))}
                  </select>
                  <label style={{ fontSize: 11.5, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
                    Keep in reserve
                    <input
                      type="number"
                      min={0}
                      value={r?.reserve ?? 0}
                      disabled={!item}
                      onChange={(e) => setLogisticsRoute(slot, r?.itemId ?? null, Number(e.target.value))}
                      style={{ width: 80, background: '#0b1526', color: '#fff', border: '1px solid rgba(56,189,248,0.3)', borderRadius: 4, fontSize: 12, padding: '2px 4px' }}
                    />
                  </label>
                </div>
                {r && r.soldTotal > 0 && (
                  <div style={{ textAlign: 'right', fontSize: 11.5, fontWeight: 700, color: '#86efac' }}>
                    {r.soldTotal.toLocaleString()} sold
                    <div style={{ color: '#f6c445' }}>+{r.creditsTotal.toLocaleString()} CR</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
