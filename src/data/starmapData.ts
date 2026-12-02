export interface SectorLocationBonus {
  sectorId: number;
  label: string;
  shortTag: string;
  asset: string;
  hpMult?: number;
  shieldMult?: number;
  atkMult?: number;
  actionSpeedAdd?: number;
  xpAdd?: number;
  lootAdd?: number;
  doubleOutputAdd?: number;
}

export const SECTOR_BONUSES: Record<number, SectorLocationBonus> = {
  1: { sectorId: 1, label: '+12% Salvage & Loot Yield', shortTag: '+12% Loot', asset: 'assets/baked/starmap/sector_01.png', lootAdd: 0.12 },
  2: { sectorId: 2, label: '+10% Action & Refining Speed', shortTag: '+10% Speed', asset: 'assets/baked/starmap/sector_02.png', actionSpeedAdd: 0.10 },
  3: { sectorId: 3, label: '+15% Max Deflector Shield', shortTag: '+15% Shield', asset: 'assets/baked/starmap/sector_03.png', shieldMult: 0.15 },
  4: { sectorId: 4, label: '+12% Global System XP', shortTag: '+12% XP', asset: 'assets/baked/starmap/sector_04.png', xpAdd: 0.12 },
  5: { sectorId: 5, label: '+14% Forge & Action Speed', shortTag: '+14% Speed', asset: 'assets/baked/starmap/sector_05.png', actionSpeedAdd: 0.14 },
  6: { sectorId: 6, label: '+16% Max Flagship Hull HP', shortTag: '+16% Hull', asset: 'assets/baked/starmap/sector_06.png', hpMult: 0.16 },
  7: { sectorId: 7, label: '+15% Flagship Attack Power', shortTag: '+15% ATK', asset: 'assets/baked/starmap/sector_07.png', atkMult: 0.15 },
  8: { sectorId: 8, label: '+15% XP & +6% Double Output', shortTag: '+15% XP/2×', asset: 'assets/baked/starmap/sector_08.png', xpAdd: 0.15, doubleOutputAdd: 0.06 },
  9: { sectorId: 9, label: '+18% Attack & +10% Speed', shortTag: '+18% ATK', asset: 'assets/baked/starmap/sector_09.png', atkMult: 0.18, actionSpeedAdd: 0.10 },
  10: { sectorId: 10, label: '+22% Rare Loot & Credits', shortTag: '+22% Loot', asset: 'assets/baked/starmap/sector_10.png', lootAdd: 0.22 },
  11: { sectorId: 11, label: '+20% Attack & +18% XP', shortTag: '+20% ATK/XP', asset: 'assets/baked/starmap/sector_11.png', atkMult: 0.20, xpAdd: 0.18 },
  12: { sectorId: 12, label: '+25% All XP, Speed & Loot', shortTag: '+25% Sovereign', asset: 'assets/baked/starmap/sector_12.png', xpAdd: 0.25, actionSpeedAdd: 0.20, lootAdd: 0.25 },
};

export interface SectorAnomaly {
  id: string;
  sectorId: number;
  kind: 'cache' | 'rift' | 'signal';
  title: string;
  subtitle: string;
  asset: string;
  color: string;
  rewardCredits: number;
  rewardItemId: string;
  rewardItemQty: number;
  rewardXp: number;
  spawnedAt: number;
  expiresAt: number;
}

export function createRandomAnomaly(highestUnlockedSector: number, nowMs: number, existingSectorIds: number[] = []): SectorAnomaly {
  const maxSec = Math.max(1, Math.min(12, highestUnlockedSector));
  const pool: number[] = [];
  for (let s = 1; s <= maxSec; s++) {
    if (!existingSectorIds.includes(s)) pool.push(s);
  }
  const sectorId = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : 1 + Math.floor(Math.random() * maxSec);

  const roll = Math.random();
  const tierScale = Math.pow(1.45, sectorId - 1);

  if (roll < 0.36) {
    const itemPool = sectorId >= 7 ? 'iridium_bulkhead' : sectorId >= 4 ? 'titanium_alloy' : 'ferrite_plate';
    return {
      id: `anom_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      sectorId,
      kind: 'cache',
      title: 'Drifting Supply Vault',
      subtitle: 'Unclaimed freighter cargo pod broadcasting an open salvage ping.',
      asset: 'assets/baked/starmap/anomaly_cache.png',
      color: '#f6c445',
      rewardCredits: Math.round(45 * tierScale),
      rewardItemId: itemPool,
      rewardItemQty: 2 + Math.floor(sectorId / 3),
      rewardXp: Math.round(35 * tierScale),
      spawnedAt: nowMs,
      expiresAt: nowMs + 110000,
    };
  }
  if (roll < 0.70) {
    const itemPool = sectorId >= 8 ? 'dark_matter_shard' : sectorId >= 5 ? 'aetherium_crystal' : 'plasma_isotope';
    return {
      id: `anom_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      sectorId,
      kind: 'rift',
      title: 'Quantum Energy Rift',
      subtitle: 'Transient sub-space aperture radiating harvestable exotic particles.',
      asset: 'assets/baked/starmap/anomaly_rift.png',
      color: '#22d3ee',
      rewardCredits: Math.round(35 * tierScale),
      rewardItemId: itemPool,
      rewardItemQty: 1 + Math.floor(sectorId / 4),
      rewardXp: Math.round(55 * tierScale),
      spawnedAt: nowMs,
      expiresAt: nowMs + 100000,
    };
  }
  return {
    id: `anom_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    sectorId,
    kind: 'signal',
    title: 'Encrypted Precursor Beacon',
    subtitle: 'Ancient navigation relay transmitting high-value telemetry ciphers.',
    asset: 'assets/baked/starmap/anomaly_signal.png',
    color: '#34d399',
    rewardCredits: Math.round(55 * tierScale),
    rewardItemId: sectorId >= 6 ? 'xeno_relic' : 'nav_data_core',
    rewardItemQty: sectorId >= 6 ? 1 : 2,
    rewardXp: Math.round(65 * tierScale),
    spawnedAt: nowMs,
    expiresAt: nowMs + 115000,
  };
}
