import type { GameState } from '../useGameStore';
import { CombatEventVfx } from '../../types/game';
import { levelFromXp } from '../../data/skills';
import { uid } from './ids';

/** Keys of GameState that one simulation step may rewrite. */
export const DRAFT_KEYS = [
  'credits',
  'inventory',
  'skills',
  'ship',
  'activeSkillTask',
  'activeCombat',
  'enemyKillCounts',
  'highestSectorBossCleared',
  'bounty',
  'stats',
  'lootPopups',
  'stageLootDrops',
  'rareDropBanner',
  'vfxQueue',
  'telemetry',
  'unlockedAchievements',
  'sectorAnomalies',
  'nextAnomalyAt',
  'escortDrones',
  'overdriveCharge',
  'resonanceCharge',
  'discoveredBlueprints',
  'ownedParts',
  'screenShakeUntil',
  'veins',
  'researchPoints',
  'logisticsRoutes',
  'levelUpEvent',
  'economy',
  'combatStyle',
  'autoChainQueue',
  'bossGauntlet',
  'clearedGauntletIds',
  'gauntletCooldowns',
  'stronghold',
  'endgame',
  'quantumPoints',
] as const;

export type DraftKey = (typeof DRAFT_KEYS)[number];
export type SimDraft = Pick<GameState, DraftKey>;

export interface SimContext {
  /** Bulk catch-up: no SFX, no VFX, no popups, no telemetry — game state only. */
  silent: boolean;
  /** Achievement checks are throttled by the caller (they are comparatively expensive). */
  checkAchievements: boolean;
}

export function createDraft(st: GameState): SimDraft {
  const d = {} as Record<DraftKey, unknown>;
  for (const k of DRAFT_KEYS) d[k] = st[k];
  return d as SimDraft;
}

/** Shallow diff: only the keys whose reference changed. */
export function diffDraft(st: GameState, d: SimDraft): Partial<GameState> | null {
  const out: Record<string, unknown> = {};
  let any = false;
  for (const k of DRAFT_KEYS) {
    if (d[k] !== st[k]) {
      out[k] = d[k];
      any = true;
    }
  }
  return any ? (out as Partial<GameState>) : null;
}

export function pushVfx(d: SimDraft, ctx: SimContext, ev: Omit<CombatEventVfx, 'id'>): void {
  if (ctx.silent) return;
  d.vfxQueue = [...d.vfxQueue.slice(-14), { id: uid('vfx'), ...ev }];
}

export function pushPopup(d: SimDraft, ctx: SimContext, text: string, color: string, nowMs: number, keep = 4): void {
  if (ctx.silent) return;
  d.lootPopups = [...d.lootPopups.slice(-keep), { id: uid('pop'), text, color, createdAt: nowMs }];
}

export function addItems(d: SimDraft, delta: Record<string, number>): void {
  const keys = Object.keys(delta);
  if (keys.length === 0) return;
  const inv = { ...d.inventory };
  for (const k of keys) inv[k] = Math.max(0, (inv[k] ?? 0) + delta[k]);
  d.inventory = inv;
}

/**
 * Grants skill XP and reports a level-up (live mode raises the celebration overlay).
 * Returns the new level.
 */
export function grantSkillXp(d: SimDraft, ctx: SimContext, skillId: string, xp: number, nowMs: number): number {
  const prev = d.skills[skillId];
  if (!prev || xp <= 0) return prev?.level ?? 1;
  const nxp = prev.xp + xp;
  const lvl = levelFromXp(nxp);
  d.skills = { ...d.skills, [skillId]: { ...prev, xp: nxp, level: lvl } };
  if (lvl > prev.level && !ctx.silent) {
    d.levelUpEvent = { id: uid('lvl'), skillId, level: lvl, at: nowMs };
  }
  return lvl;
}
