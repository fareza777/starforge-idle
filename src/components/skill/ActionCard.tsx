import React from 'react';
import { Clock, GitBranch, Lock, Play, Recycle, Square, TrendingUp } from 'lucide-react';
import { ResourceCost, SkillActionDef, SkillDef } from '../../types/game';
import type { ShipComputedStats } from '../../store/sim/shipStats';
import { ITEMS } from '../../data/skills';
import { RARITY_COLORS } from '../../data/rarity';
import { masteryXpForLevel, MASTERY_MAX_LEVEL, poolCostForNextLevel } from '../../data/progression';
import { getActionModifiers } from '../../store/sim/modifiers';
import { useGameStore } from '../../store/useGameStore';
import { ItemBakedIcon, SkillIcon } from '../SkillIcon';

interface ActionCardProps {
  skill: SkillDef;
  action: SkillActionDef;
  rank: number;
  shipStats: ShipComputedStats;
}

const EMPTY_INV: Record<string, number> = {};

function CostChips({ cost, inventory, label }: { cost: ResourceCost[]; inventory: Record<string, number>; label?: string }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
      {label && <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 700 }}>{label}</span>}
      {cost.map((c) => {
        const have = inventory[c.itemId] ?? 0;
        const ok = have >= c.qty;
        return (
          <span
            key={c.itemId}
            title={`${ITEMS[c.itemId]?.name ?? c.itemId}: have ${have.toLocaleString()}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              fontWeight: 700,
              padding: '1px 7px 1px 3px',
              borderRadius: 4,
              background: ok ? 'rgba(16, 185, 129, 0.14)' : 'rgba(225, 29, 72, 0.18)',
              border: `1px solid ${ok ? 'rgba(52,211,153,0.32)' : 'rgba(244,63,94,0.45)'}`,
              color: ok ? '#86efac' : '#fda4af',
            }}
          >
            <ItemBakedIcon itemId={c.itemId} size={16} />
            {c.qty}× {ITEMS[c.itemId]?.name ?? c.itemId}
            <span style={{ color: '#94a3b8', fontWeight: 600 }}>({have.toLocaleString()})</span>
          </span>
        );
      })}
    </div>
  );
}

/** One operation contract: rewards, feedstock (standard + salvage), action mastery & pool spending. */
export const ActionCard = React.memo(function ActionCard({ skill, action, rank, shipStats }: ActionCardProps) {
  // Primitive signature for ONLY the feedstock items this card needs (avoids re-rendering on unrelated loot!)
  const inputSig = useGameStore((s) => {
    if (!action.inputs?.length && !action.altInputs?.length) return '';
    let sig = '';
    if (action.inputs) {
      for (const c of action.inputs) sig += `${c.itemId}:${s.inventory[c.itemId] ?? 0}|`;
    }
    if (action.altInputs) {
      for (const c of action.altInputs) sig += `${c.itemId}:${s.inventory[c.itemId] ?? 0}|`;
    }
    return sig;
  });
  const inventory = inputSig ? useGameStore.getState().inventory : EMPTY_INV;
  const sp = useGameStore((s) => s.skills[skill.id]);
  const researchNodes = useGameStore((s) => s.researchNodes);
  const isRunning = useGameStore((s) => s.activeSkillTask?.actionId === action.id);
  const startSkillAction = useGameStore((s) => s.startSkillAction);
  const stopSkillAction = useGameStore((s) => s.stopSkillAction);
  const startAutoChain = useGameStore((s) => s.startAutoChain);
  const spendMasteryPool = useGameStore((s) => s.spendMasteryPool);
  const ownedDroneCount = useGameStore((s) => s.ownedDroneCount);
  // Primitive bitmask of drone slots assigned to THIS action (NEVER changes on 10Hz elapsed ticks!)
  const assignedSlotMask = useGameStore((s) => {
    let mask = 0;
    for (const dr of s.escortDrones) {
      if (dr.skillId === skill.id && dr.actionId === action.id) mask |= 1 << dr.slotIndex;
    }
    return mask;
  });
  const assignDroneTask = useGameStore((s) => s.assignDroneTask);
  const stopDroneTask = useGameStore((s) => s.stopDroneTask);

  const unlocked = rank >= action.levelReq;
  const mods = getActionModifiers(skill, action, sp, shipStats, researchNodes);
  const outItem = action.outputItemId ? ITEMS[action.outputItemId] : null;
  const rarityColor = outItem ? RARITY_COLORS[outItem.rarity] : skill.accent;
  const primaryOk = !action.inputs || action.inputs.every((c) => (inventory[c.itemId] ?? 0) >= c.qty);
  const altOk = Boolean(action.altInputs && action.altInputs.every((c) => (inventory[c.itemId] ?? 0) >= c.qty));
  const canStart = unlocked && (primaryOk || altOk);

  const mXp = sp?.actionMastery?.[action.id] ?? 0;
  const mLvl = mods.masteryLevel;
  const lvlFloor = masteryXpForLevel(mLvl, action.masteryXp);
  const lvlCeil = masteryXpForLevel(Math.min(MASTERY_MAX_LEVEL, mLvl + 1), action.masteryXp);
  const mRatio = mLvl >= MASTERY_MAX_LEVEL ? 1 : (mXp - lvlFloor) / Math.max(1, lvlCeil - lvlFloor);
  const poolCost = poolCostForNextLevel(mXp, action);
  const canSpend = unlocked && poolCost !== null && (sp?.masteryPoolXp ?? 0) >= poolCost;

  return (
    <div
      className={`baked-card ${isRunning ? 'baked-card-active' : ''}`}
      style={{
        padding: '9px 11px',
        display: 'grid',
        gridTemplateColumns: '64px minmax(0, 1fr) 114px',
        alignItems: 'center',
        gap: 11,
        opacity: unlocked ? 1 : 0.62,
        borderLeft: `3px solid ${rarityColor}`,
      }}
    >
      <div
        className="melvor-well"
        style={{
          width: 62,
          height: 62,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          background: `radial-gradient(circle, ${rarityColor}33 0%, rgba(5, 10, 20, 0.92) 74%)`,
          boxShadow: outItem && outItem.rarity !== 'common' ? `inset 0 0 14px ${rarityColor}55` : undefined,
        }}
      >
        {action.outputItemId ? <ItemBakedIcon itemId={action.outputItemId} size={44} /> : <SkillIcon skillId={skill.id} size={42} />}
        {unlocked && (
          <span
            title={`Operation Proficiency ${mLvl}/99 — +${(mods.masteryLevel * 0.2).toFixed(1)}% speed`}
            style={{
              position: 'absolute',
              bottom: -6,
              left: '50%',
              transform: 'translateX(-50%)',
              fontSize: 10.5,
              fontWeight: 800,
              padding: '0 5px',
              borderRadius: 3,
              background: mLvl >= 99 ? '#f6c445' : '#0b1526',
              color: mLvl >= 99 ? '#1a1200' : '#f0be4a',
              border: '1px solid rgba(240,190,74,0.6)',
              whiteSpace: 'nowrap',
            }}
          >
            P{mLvl}
          </span>
        )}
      </div>

      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <span className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#ffffff', letterSpacing: '0.02em' }}>
            {action.name}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              fontWeight: 700,
              color: unlocked ? '#6ee7b7' : '#fda4af',
              background: 'rgba(6, 12, 24, 0.78)',
              padding: '1px 7px',
              borderRadius: 4,
              border: `1px solid ${unlocked ? 'rgba(52,211,153,0.32)' : 'rgba(244,63,94,0.38)'}`,
            }}
          >
            <Clock size={12} /> {mods.duration.toFixed(2)}s • R{action.levelReq}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 700, flexWrap: 'wrap' }}>
          <span style={{ color: '#7dd3fc' }}>+{Math.round(action.xp * mods.xpMult)} XP</span>
          <span style={{ color: '#f0be4a' }}>+{Math.round(action.creditsReward * mods.creditMult)} CR</span>
          {outItem && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: rarityColor }}>
              <ItemBakedIcon itemId={outItem.id} size={18} />+{action.outputQty} {outItem.name}
            </span>
          )}
          {mods.preserveChance > 0 && (
            <span style={{ color: '#38bdf8', fontSize: 12 }} title="Chance to keep the inputs">
              <Recycle size={11} /> {(mods.preserveChance * 100).toFixed(1)}%
            </span>
          )}
        </div>

        {action.inputs && action.inputs.length > 0 && <CostChips cost={action.inputs} inventory={inventory} />}
        {action.altInputs && <CostChips cost={action.altInputs} inventory={inventory} label="or Salvage:" />}

        {unlocked && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ flex: 1, height: 5, borderRadius: 3, background: 'rgba(15,23,42,0.9)', overflow: 'hidden' }}>
              <div style={{ width: `${Math.round(mRatio * 100)}%`, height: '100%', background: 'linear-gradient(90deg,#b45309,#f6c445)' }} />
            </div>
            {poolCost !== null && (
              <button
                onClick={() => spendMasteryPool(skill.id, action.id)}
                disabled={!canSpend}
                title={`Spend ${poolCost.toLocaleString()} Crew Expertise to raise this operation to Proficiency ${mLvl + 1}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 3,
                  cursor: canSpend ? 'pointer' : 'default',
                  background: canSpend ? 'rgba(246,196,69,0.18)' : 'transparent',
                  border: `1px solid ${canSpend ? '#f6c445' : 'rgba(148,163,184,0.25)'}`,
                  color: canSpend ? '#fde68a' : '#64748b',
                }}
              >
                <TrendingUp size={10} /> {poolCost.toLocaleString()}
              </button>
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {isRunning ? (
          <button className="baked-btn baked-btn-danger" style={{ width: '100%' }} onClick={stopSkillAction}>
            <Square size={11} /> Stop
          </button>
        ) : !unlocked ? (
          <button className="baked-btn baked-btn-primary" style={{ width: '100%' }} disabled>
            <Lock size={11} /> Rank {action.levelReq}
          </button>
        ) : !canStart && action.inputs && action.inputs.length > 0 ? (
          <button
            className="baked-btn baked-btn-gold"
            style={{ width: '100%', padding: '6px 6px', fontSize: 11.5 }}
            title="Smart Auto-Chain: automatically mines & refines missing materials then crafts 10×!"
            onClick={() => startAutoChain(skill.id, action.id, 10)}
          >
            <GitBranch size={11} /> Auto-Chain
          </button>
        ) : (
          <button className="baked-btn baked-btn-primary" style={{ width: '100%' }} disabled={!canStart} onClick={() => startSkillAction(skill.id, action.id)}>
            <Play size={11} /> Engage
          </button>
        )}
        {unlocked && ownedDroneCount > 0 && (
          <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
            {Array.from({ length: ownedDroneCount }, (_, dIdx) => {
              const assignedHere = (assignedSlotMask & (1 << dIdx)) !== 0;
              return (
                <button
                  key={dIdx}
                  onClick={() => (assignedHere ? stopDroneTask(dIdx) : assignDroneTask(dIdx, skill.id, action.id))}
                  title={assignedHere ? `Recall Drone #${dIdx + 1} from ${action.name}` : `Assign Drone #${dIdx + 1} to farm ${action.name}`}
                  style={{
                    flex: 1,
                    padding: '2px 4px',
                    borderRadius: 4,
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: assignedHere ? 'rgba(52, 211, 153, 0.28)' : 'rgba(10, 18, 34, 0.82)',
                    border: `1px solid ${assignedHere ? '#34d399' : 'rgba(56, 189, 248, 0.32)'}`,
                    color: assignedHere ? '#6ee7b7' : '#7dd3fc',
                  }}
                >
                  {assignedHere ? `● D${dIdx + 1}` : `D${dIdx + 1}`}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});
