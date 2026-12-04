import { Clock, FlaskConical, Swords, TrendingUp } from 'lucide-react';
import { ITEMS, SKILL_MAP } from '../data/skills';
import { useGameStore } from '../store/useGameStore';
import { ItemBakedIcon } from './SkillIcon';

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const backdrop: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 80,
  background: 'rgba(2, 6, 14, 0.8)',
  backdropFilter: 'blur(5px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
};

/** Blocking progress overlay while offline / background time is being re-simulated. */
export function CatchUpOverlay() {
  const catchUp = useGameStore((s) => s.catchUp);
  if (!catchUp) return null;
  const ratio = Math.min(1, catchUp.doneSec / Math.max(1, catchUp.totalSec));
  return (
    <div style={backdrop}>
      <div className="baked-panel" style={{ width: 440, padding: 22, textAlign: 'center' }}>
        <div className="font-display" style={{ fontSize: 19, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.06em' }}>
          {catchUp.reason === 'offline' ? 'SYNCHRONIZING FLEET TELEMETRY' : 'RESUMING BRIDGE SYNC'}
        </div>
        <div style={{ fontSize: 13, color: '#cbd5e1', margin: '8px 0 14px' }}>
          Replaying {formatDuration(catchUp.totalSec)} of operations with full combat, crafting &amp; drone rules…
        </div>
        <div style={{ height: 12, borderRadius: 6, background: 'rgba(15,23,42,0.9)', overflow: 'hidden', border: '1px solid rgba(56,189,248,0.35)' }}>
          <div style={{ width: `${ratio * 100}%`, height: '100%', background: 'linear-gradient(90deg,#0e7490,#38bdf8)', transition: 'width 0.1s' }} />
        </div>
        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 6 }}>{(ratio * 100).toFixed(0)}%</div>
      </div>
    </div>
  );
}

/** "While you were away" summary built from the re-simulation diff. */
export function OfflineReportModal() {
  const report = useGameStore((s) => s.offlineReport);
  const dismiss = useGameStore((s) => s.dismissOfflineReport);
  if (!report) return null;
  const gained = Object.entries(report.itemsGained).sort((a, b) => b[1] - a[1]);
  const consumed = Object.entries(report.itemsConsumed ?? {}).sort((a, b) => b[1] - a[1]);
  return (
    <div style={backdrop}>
      <div className="baked-panel-gold" style={{ width: 540, maxHeight: '86vh', overflowY: 'auto', padding: 22 }}>
        <div className="font-display" style={{ fontSize: 22, fontWeight: 800, color: '#e5b94c', marginBottom: 4 }}>
          WHILE YOU WERE AWAY
        </div>
        <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Clock size={13} /> {formatDuration(report.secondsAway)} • {report.activityName}
          {report.effectiveSec !== undefined && report.effectiveSec < report.secondsAway - 30 && (
            <span style={{ color: '#7dd3fc' }}>
              (Autopilot yield: {formatDuration(report.effectiveSec)})
            </span>
          )}
          {report.cappedAtSec && (
            <span style={{ color: '#fda4af' }}>
              (capped at {formatDuration(report.cappedAtSec)} — evolve Hull or research Telemetry Relay to extend)
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 12 }}>
          {[
            ['Operations', report.cyclesCompleted.toLocaleString(), '#38bdf8'],
            ['XP Earned', `+${report.xpGained.toLocaleString()}`, '#4ade80'],
            ['Credits', `${report.creditsGained >= 0 ? '+' : ''}${report.creditsGained.toLocaleString()} CR`, '#e5b94c'],
            ['Hostiles Destroyed', report.enemiesDefeated.toLocaleString(), '#f87171'],
          ].map(([label, value, color]) => (
            <div key={label} className="melvor-well" style={{ padding: '7px 10px' }}>
              <div style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 700 }}>{label}</div>
              <div style={{ fontSize: 17, fontWeight: 800, color }}>{value}</div>
            </div>
          ))}
        </div>

        {report.cargoCapped && report.cargoStackCap && (
          <div style={{ fontSize: 12.5, color: '#fde68a', marginBottom: 10, padding: '6px 9px', borderRadius: 6, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)' }}>
            Offline Cargo Bay reached capacity ({report.cargoStackCap.toLocaleString()} units/item). Evolve your Flagship Hull or upgrade Sub-Space Cargo Pods to carry larger offline hauls.
          </div>
        )}
        {report.retreated && (
          <div style={{ fontSize: 13, color: '#fda4af', marginBottom: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
            <Swords size={13} /> Hull went critical during the fight — the flagship warped back to drydock. Bring more repair kits or raise auto-repair.
          </div>
        )}
        {(report.researchGained ?? 0) > 0 && (
          <div style={{ fontSize: 13, color: '#c4b5fd', marginBottom: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
            <FlaskConical size={13} /> +{report.researchGained!.toLocaleString()} Research Points
          </div>
        )}
        {report.levelsGained && report.levelsGained.length > 0 && (
          <div style={{ marginBottom: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {report.levelsGained.map((l) => (
              <span key={l.skillId} style={{ fontSize: 12.5, fontWeight: 800, padding: '3px 8px', borderRadius: 4, background: 'rgba(246,196,69,0.15)', border: '1px solid rgba(246,196,69,0.5)', color: '#fde68a' }}>
                <TrendingUp size={11} /> {SKILL_MAP[l.skillId]?.shortName ?? l.skillId} {l.from} → {l.to}
              </span>
            ))}
          </div>
        )}

        {gained.length > 0 && (
          <div className="melvor-well" style={{ padding: 9, marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {gained.map(([id, q]) => (
              <span key={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, fontWeight: 700, color: ITEMS[id]?.color ?? '#fff' }}>
                <ItemBakedIcon itemId={id} size={20} /> +{q.toLocaleString()} {ITEMS[id]?.name ?? id}
              </span>
            ))}
          </div>
        )}
        {consumed.length > 0 && (
          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>
            Consumed: {consumed.map(([id, q]) => `${q.toLocaleString()} ${ITEMS[id]?.name ?? id}`).join(' • ')}
          </div>
        )}
        <button className="baked-btn baked-btn-gold" style={{ width: '100%' }} onClick={dismiss}>
          Collect &amp; Resume
        </button>
      </div>
    </div>
  );
}
