import { OwnedShipPart } from '../../types/game';
import { computeShipStatsUncached, ShipComputedStats } from '../../store/sim/shipStats';
import { useGameStore } from '../../store/useGameStore';

interface StatRow {
  key: keyof ShipComputedStats;
  label: string;
  pct?: boolean;
}

const ROWS: StatRow[] = [
  { key: 'attackPower', label: 'ATK' },
  { key: 'maxHp', label: 'HP' },
  { key: 'maxShield', label: 'SHD' },
  { key: 'defense', label: 'DEF' },
  { key: 'critChance', label: 'CRIT', pct: true },
  { key: 'actionSpeedMult', label: 'SPD', pct: true },
  { key: 'xpMult', label: 'XP', pct: true },
  { key: 'lootBonusMult', label: 'LOOT', pct: true },
  { key: 'doubleOutputChance', label: '2×', pct: true },
];

/** "What changes if I mount this?" — live stat diff against the current loadout. */
export function StatDeltaPreview({ part }: { part: OwnedShipPart }) {
  useGameStore((s) => s.equippedParts); // re-render when the loadout changes
  useGameStore((s) => s.ownedParts);
  const st = useGameStore.getState();
  const current = st.getShipComputedStats();
  const preview = computeShipStatsUncached({ ...st, equippedParts: { ...st.equippedParts, [part.family]: part.uid } });
  const deltas = ROWS.map((r) => ({ ...r, d: (preview[r.key] as number) - (current[r.key] as number) })).filter((r) => Math.abs(r.d) > 1e-6);
  if (deltas.length === 0) return <div style={{ fontSize: 11.5, color: '#94a3b8' }}>No stat change vs. current mount</div>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
      {deltas.map((r) => {
        const up = r.d > 0;
        const text = r.pct ? `${up ? '+' : ''}${(r.d * 100).toFixed(1)}%` : `${up ? '+' : ''}${Math.round(r.d).toLocaleString()}`;
        return (
          <span
            key={r.key}
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              padding: '1px 6px',
              borderRadius: 3,
              background: up ? 'rgba(16,185,129,0.16)' : 'rgba(225,29,72,0.18)',
              border: `1px solid ${up ? 'rgba(52,211,153,0.45)' : 'rgba(244,63,94,0.45)'}`,
              color: up ? '#86efac' : '#fda4af',
            }}
          >
            {r.label} {text}
          </span>
        );
      })}
    </div>
  );
}
