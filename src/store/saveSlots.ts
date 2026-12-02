import { FleetEmblemId, ShipPaintScheme, StartingDoctrineId } from '../types/game';

export type SaveSlotId = 1 | 2 | 3;

export const LEGACY_SAVE_KEY = 'starforge_idle_horizon_v1';
export const ACTIVE_SLOT_KEY = 'starforge_active_slot_v1';
export const SLOT_KEYS: Record<SaveSlotId, string> = {
  1: 'starforge_slot_1_v1',
  2: 'starforge_slot_2_v1',
  3: 'starforge_slot_3_v1',
};

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  exists: boolean;
  shipName: string;
  registryCode: string;
  emblem: FleetEmblemId;
  doctrine: StartingDoctrineId;
  hullTier: number;
  paint: ShipPaintScheme;
  credits: number;
  highestSectorBossCleared: number;
  totalLevel: number;
  savedAt: number;
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Migrates legacy single-slot save into Slot 1 without losing any progress. */
export function ensureSlotMigration(): void {
  const ls = safeStorage();
  if (!ls) return;
  try {
    const legacy = ls.getItem(LEGACY_SAVE_KEY);
    if (legacy && !ls.getItem(SLOT_KEYS[1])) {
      ls.setItem(SLOT_KEYS[1], legacy);
      if (!ls.getItem(ACTIVE_SLOT_KEY)) {
        ls.setItem(ACTIVE_SLOT_KEY, '1');
      }
    }
  } catch {
    // ignore storage quota / private mode
  }
}

export function getActiveSlotId(): SaveSlotId {
  ensureSlotMigration();
  const ls = safeStorage();
  const raw = Number(ls?.getItem(ACTIVE_SLOT_KEY) ?? '1');
  if (raw === 2 || raw === 3) return raw;
  return 1;
}

export function setActiveSlotId(slotId: SaveSlotId): void {
  const ls = safeStorage();
  try {
    ls?.setItem(ACTIVE_SLOT_KEY, String(slotId));
  } catch {
    // ignore
  }
}

export function readSlotRaw(slotId: SaveSlotId): string | null {
  ensureSlotMigration();
  const ls = safeStorage();
  try {
    return ls?.getItem(SLOT_KEYS[slotId]) ?? null;
  } catch {
    return null;
  }
}

export function writeSlotRaw(slotId: SaveSlotId, payload: string): void {
  const ls = safeStorage();
  try {
    ls?.setItem(SLOT_KEYS[slotId], payload);
    if (slotId === 1) {
      // Keep legacy key mirrored for backward compatibility
      ls?.setItem(LEGACY_SAVE_KEY, payload);
    }
  } catch {
    // ignore
  }
}

export function deleteSlotRaw(slotId: SaveSlotId): void {
  const ls = safeStorage();
  try {
    ls?.removeItem(SLOT_KEYS[slotId]);
    if (slotId === 1) {
      ls?.removeItem(LEGACY_SAVE_KEY);
    }
  } catch {
    // ignore
  }
}

export function parseSlotSummary(slotId: SaveSlotId, raw: string | null): SaveSlotSummary {
  if (!raw) {
    return {
      slotId,
      exists: false,
      shipName: 'Empty Slot',
      registryCode: '---',
      emblem: 'horizon_delta',
      doctrine: 'prospector',
      hullTier: 1,
      paint: 'default',
      credits: 0,
      highestSectorBossCleared: 0,
      totalLevel: 0,
      savedAt: 0,
    };
  }
  try {
    const data = JSON.parse(raw);
    const skills = data?.skills ?? {};
    const totalLevel = Object.values(skills).reduce<number>(
      (acc, sp: unknown) => acc + ((sp as { level?: number })?.level ?? 1),
      0
    );
    return {
      slotId,
      exists: true,
      shipName: data?.ship?.name || 'U.S.S. Horizon Spark',
      registryCode: data?.ship?.registryCode || 'NX-7401',
      emblem: data?.ship?.emblem || 'horizon_delta',
      doctrine: data?.ship?.doctrine || 'prospector',
      hullTier: Math.max(1, Math.min(10, Number(data?.ship?.hullTier ?? 1))),
      paint: data?.ship?.paint || 'default',
      credits: Number(data?.credits ?? 0),
      highestSectorBossCleared: Number(data?.highestSectorBossCleared ?? 0),
      totalLevel: Math.max(50, totalLevel),
      savedAt: Number(data?.savedAt ?? Date.now()),
    };
  } catch {
    return {
      slotId,
      exists: false,
      shipName: 'Corrupted Slot',
      registryCode: 'ERR',
      emblem: 'horizon_delta',
      doctrine: 'prospector',
      hullTier: 1,
      paint: 'default',
      credits: 0,
      highestSectorBossCleared: 0,
      totalLevel: 0,
      savedAt: 0,
    };
  }
}

export function listSaveSlots(): SaveSlotSummary[] {
  ensureSlotMigration();
  return ([1, 2, 3] as SaveSlotId[]).map((id) => parseSlotSummary(id, readSlotRaw(id)));
}

export function getMostRecentSaveSlot(): SaveSlotSummary | null {
  const slots = listSaveSlots().filter((s) => s.exists);
  if (slots.length === 0) return null;
  const activeId = getActiveSlotId();
  const active = slots.find((s) => s.slotId === activeId);
  if (active) return active;
  return slots.sort((a, b) => b.savedAt - a.savedAt)[0];
}
