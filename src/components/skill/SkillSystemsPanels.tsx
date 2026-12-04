import { FlaskConical, Gem, Lock, Pickaxe, Recycle } from 'lucide-react';
import { SkillActionDef, SkillDef } from '../../types/game';
import {
  masteryPoolCap,
  POOL_CHECKPOINTS,
  RESEARCH_NODES,
  researchCost,
} from '../../data/progression';
import { useGameStore } from '../../store/useGameStore';

/** Discipline-wide Crew Expertise gauge with its four doctrine checkpoints. */
export function MasteryPoolBar({ skill }: { skill: SkillDef }) {
  const pool = useGameStore((s) => s.skills[skill.id]?.masteryPoolXp ?? 0);
  const cap = masteryPoolCap(skill);
  const ratio = Math.min(1, pool / cap);
  return (
    <div className="baked-panel" style={{ padding: '7px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, color: '#d5e2f2', marginBottom: 5 }}>
        <span className="font-display" style={{ color: '#f0be4a', letterSpacing: '0.06em' }}>CREW EXPERTISE</span>
        <span>
          {pool.toLocaleString()} / {cap.toLocaleString()} ({(ratio * 100).toFixed(1)}%)
        </span>
      </div>
      <div style={{ position: 'relative', height: 10, borderRadius: 5, background: 'rgba(15,23,42,0.92)', border: '1px solid rgba(240,190,74,0.3)' }}>
        <div style={{ width: `${ratio * 100}%`, height: '100%', borderRadius: 5, background: 'linear-gradient(90deg,#92400e,#f6c445)' }} />
        {POOL_CHECKPOINTS.map((cp) => (
          <span
            key={cp.pct}
            title={`${Math.round(cp.pct * 100)}%: ${cp.label}`}
            style={{
              position: 'absolute',
              left: `${cp.pct * 100}%`,
              top: -3,
              width: 3,
              height: 16,
              transform: 'translateX(-50%)',
              background: ratio >= cp.pct ? '#fde68a' : '#475569',
              boxShadow: ratio >= cp.pct ? '0 0 6px #f6c445' : undefined,
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6, fontSize: 11.5, fontWeight: 700 }}>
        {POOL_CHECKPOINTS.map((cp) => (
          <span key={cp.pct} style={{ color: ratio >= cp.pct ? '#fde68a' : '#64748b' }}>
            {Math.round(cp.pct * 100)}% · {cp.label}
          </span>
        ))}
        <span style={{ color: '#94a3b8', fontWeight: 600 }}>Spend Crew Expertise on any operation card (↑) to raise its Proficiency.</span>
      </div>
    </div>
  );
}

/** Live deposit gauge for extraction: remaining units, RICH flag and re-scan countdown. */
export function VeinMeter({ action }: { action: SkillActionDef }) {
  const vein = useGameStore((s) => s.veins[action.id]);
  if (!vein) {
    return (
      <div className="melvor-well" style={{ padding: '5px 10px', fontSize: 12.5, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Pickaxe size={13} /> Deposit unscanned
      </div>
    );
  }
  const respawning = vein.hp <= 0;
  const remainingSec = Math.max(0, (vein.respawnUntil - Date.now()) / 1000);
  const color = vein.rich ? '#f6c445' : '#38bdf8';
  return (
    <div className="melvor-well" style={{ padding: '5px 10px', minWidth: 150, fontSize: 12.5, fontWeight: 700 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: respawning ? '#fda4af' : color }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          {vein.rich ? <Gem size={13} /> : <Pickaxe size={13} />}
          {respawning ? 'Re-scanning…' : vein.rich ? 'RICH VEIN 2×' : 'Vein'}
        </span>
        <span>{respawning ? `${remainingSec.toFixed(1)}s` : `${vein.hp}/${vein.max}`}</span>
      </div>
      <div style={{ height: 4, marginTop: 4, borderRadius: 2, background: 'rgba(15,23,42,0.9)', overflow: 'hidden' }}>
        <div style={{ width: `${respawning ? 0 : (vein.hp / vein.max) * 100}%`, height: '100%', background: color, transition: 'width 0.25s' }} />
      </div>
    </div>
  );
}

/** Standard vs Salvage recipe switch for the running operation. */
export function RecipeToggle({ action }: { action: SkillActionDef }) {
  const recipe = useGameStore((s) => s.activeSkillTask?.recipe ?? 0);
  const setActiveRecipe = useGameStore((s) => s.setActiveRecipe);
  if (!action.altInputs) return null;
  const btn = (r: 0 | 1, label: string) => (
    <button
      key={r}
      onClick={() => setActiveRecipe(r)}
      style={{
        padding: '3px 8px',
        fontSize: 11.5,
        fontWeight: 800,
        cursor: 'pointer',
        borderRadius: 3,
        background: recipe === r ? 'rgba(56,189,248,0.28)' : 'rgba(10,18,34,0.85)',
        border: `1px solid ${recipe === r ? '#38bdf8' : 'rgba(148,163,184,0.25)'}`,
        color: '#fff',
      }}
    >
      {label}
    </button>
  );
  return (
    <div className="melvor-well" style={{ padding: '4px 6px', display: 'flex', alignItems: 'center', gap: 4 }} title="Choose which materials this operation consumes">
      <Recycle size={13} color="#7dd3fc" />
      {btn(0, 'Standard')}
      {btn(1, 'Salvage')}
    </div>
  );
}

/** Science discipline research tree, paid with Research Points from science operations. */
export function ResearchPanel() {
  const rp = useGameStore((s) => s.researchPoints);
  const nodes = useGameStore((s) => s.researchNodes);
  const buyResearch = useGameStore((s) => s.buyResearch);
  return (
    <div className="baked-panel" style={{ padding: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: '#c4b5fd', display: 'flex', alignItems: 'center', gap: 6 }}>
          <FlaskConical size={15} /> SCIENCE DIRECTORATE — RESEARCH PROJECTS
        </span>
        <span style={{ fontSize: 13, color: '#e9d5ff', fontWeight: 800 }}>{Math.floor(rp).toLocaleString()} RP</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 7 }}>
        {RESEARCH_NODES.map((n) => {
          const rank = nodes[n.id] ?? 0;
          const maxed = rank >= n.maxRank;
          const locked = Boolean(n.requires && (nodes[n.requires] ?? 0) < 1);
          const cost = researchCost(n, rank);
          const affordable = !maxed && !locked && rp >= cost;
          return (
            <button
              key={n.id}
              onClick={() => buyResearch(n.id)}
              disabled={!affordable}
              style={{
                textAlign: 'left',
                padding: '7px 9px',
                borderRadius: 5,
                cursor: affordable ? 'pointer' : 'default',
                background: rank > 0 ? `${n.accent}1f` : 'rgba(8,14,28,0.88)',
                border: `1px solid ${affordable ? n.accent : rank > 0 ? `${n.accent}88` : 'rgba(148,163,184,0.22)'}`,
                color: '#fff',
                opacity: locked ? 0.55 : 1,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 800 }}>
                <span style={{ color: n.accent }}>{n.name}</span>
                <span style={{ color: '#cbd5e1' }}>
                  {rank}/{n.maxRank}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#cbd5e1', margin: '3px 0' }}>{n.description}</div>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: maxed ? '#6ee7b7' : affordable ? '#fde68a' : '#94a3b8' }}>
                {maxed ? 'COMPLETE' : locked ? (
                  <>
                    <Lock size={10} /> Requires {RESEARCH_NODES.find((x) => x.id === n.requires)?.name}
                  </>
                ) : (
                  `${cost.toLocaleString()} RP`
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
