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
  1: { sectorId: 1, label: '+12% Salvage & Loot Yield', shortTag: '+12% Loot', asset: 'assets/baked/starmap/sector_01.webp', lootAdd: 0.12 },
  2: { sectorId: 2, label: '+10% Action & Refining Speed', shortTag: '+10% Speed', asset: 'assets/baked/starmap/sector_02.webp', actionSpeedAdd: 0.10 },
  3: { sectorId: 3, label: '+15% Max Deflector Shield', shortTag: '+15% Shield', asset: 'assets/baked/starmap/sector_03.webp', shieldMult: 0.15 },
  4: { sectorId: 4, label: '+12% Global System XP', shortTag: '+12% XP', asset: 'assets/baked/starmap/sector_04.webp', xpAdd: 0.12 },
  5: { sectorId: 5, label: '+14% Forge & Action Speed', shortTag: '+14% Speed', asset: 'assets/baked/starmap/sector_05.webp', actionSpeedAdd: 0.14 },
  6: { sectorId: 6, label: '+16% Max Flagship Hull HP', shortTag: '+16% Hull', asset: 'assets/baked/starmap/sector_06.webp', hpMult: 0.16 },
  7: { sectorId: 7, label: '+15% Flagship Attack Power', shortTag: '+15% ATK', asset: 'assets/baked/starmap/sector_07.webp', atkMult: 0.15 },
  8: { sectorId: 8, label: '+15% XP & +6% Double Output', shortTag: '+15% XP/2×', asset: 'assets/baked/starmap/sector_08.webp', xpAdd: 0.15, doubleOutputAdd: 0.06 },
  9: { sectorId: 9, label: '+18% Attack & +10% Speed', shortTag: '+18% ATK', asset: 'assets/baked/starmap/sector_09.webp', atkMult: 0.18, actionSpeedAdd: 0.10 },
  10: { sectorId: 10, label: '+22% Rare Loot & Credits', shortTag: '+22% Loot', asset: 'assets/baked/starmap/sector_10.webp', lootAdd: 0.22 },
  11: { sectorId: 11, label: '+20% Attack & +18% XP', shortTag: '+20% ATK/XP', asset: 'assets/baked/starmap/sector_11.webp', atkMult: 0.20, xpAdd: 0.18 },
  12: { sectorId: 12, label: '+22% All XP, Speed & Loot', shortTag: '+22% Apex', asset: 'assets/baked/starmap/sector_12.webp', xpAdd: 0.22, actionSpeedAdd: 0.18, lootAdd: 0.22 },
  13: { sectorId: 13, label: '+24% Refining & Solar Speed', shortTag: '+24% Speed', asset: 'assets/baked/starmap/sector_13.webp', actionSpeedAdd: 0.24 },
  14: { sectorId: 14, label: '+26% Max Shield & Regen', shortTag: '+26% Shield', asset: 'assets/baked/starmap/sector_14.webp', shieldMult: 0.26 },
  15: { sectorId: 15, label: '+25% Loot & +8% 2× Yield', shortTag: '+25% Loot', asset: 'assets/baked/starmap/sector_15.webp', lootAdd: 0.25, doubleOutputAdd: 0.08 },
  16: { sectorId: 16, label: '+28% Max Hull HP & Bio', shortTag: '+28% Hull', asset: 'assets/baked/starmap/sector_16.webp', hpMult: 0.28 },
  17: { sectorId: 17, label: '+26% Flagship Attack Power', shortTag: '+26% ATK', asset: 'assets/baked/starmap/sector_17.webp', atkMult: 0.26 },
  18: { sectorId: 18, label: '+26% Global System XP', shortTag: '+26% XP', asset: 'assets/baked/starmap/sector_18.webp', xpAdd: 0.26 },
  19: { sectorId: 19, label: '+28% Credits & Market Yield', shortTag: '+28% Loot', asset: 'assets/baked/starmap/sector_19.webp', lootAdd: 0.28 },
  20: { sectorId: 20, label: '+30% Attack & +22% Shield', shortTag: '+30% War', asset: 'assets/baked/starmap/sector_20.webp', atkMult: 0.30, shieldMult: 0.22 },
  21: { sectorId: 21, label: '+30% Speed & +10% 2× Yield', shortTag: '+30% Forge', asset: 'assets/baked/starmap/sector_21.webp', actionSpeedAdd: 0.30, doubleOutputAdd: 0.10 },
  22: { sectorId: 22, label: '+32% Rare Crystal & XP', shortTag: '+32% XP', asset: 'assets/baked/starmap/sector_22.webp', xpAdd: 0.32, lootAdd: 0.24 },
  23: { sectorId: 23, label: '+34% Attack & +26% Speed', shortTag: '+34% Pulsar', asset: 'assets/baked/starmap/sector_23.webp', atkMult: 0.34, actionSpeedAdd: 0.26 },
  24: { sectorId: 24, label: '+38% Void Loot & +32% ATK', shortTag: '+38% Void', asset: 'assets/baked/starmap/sector_24.webp', lootAdd: 0.38, atkMult: 0.32 },
  25: { sectorId: 25, label: '+45% All XP, Speed, ATK & Loot', shortTag: '+45% Omega', asset: 'assets/baked/starmap/sector_25.webp', xpAdd: 0.45, actionSpeedAdd: 0.38, atkMult: 0.40, lootAdd: 0.45, doubleOutputAdd: 0.14 },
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
  const maxSec = Math.max(1, Math.min(25, highestUnlockedSector));
  const pool: number[] = [];
  for (let s = 1; s <= maxSec; s++) {
    if (!existingSectorIds.includes(s)) pool.push(s);
  }
  const sectorId = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : 1 + Math.floor(Math.random() * maxSec);

  const roll = Math.random();
  const tierScale = Math.pow(1.36, sectorId - 1);

  if (roll < 0.36) {
    const itemPool =
      sectorId >= 20 ? 'omega_sovereign_alloy' :
      sectorId >= 15 ? 'neutronium_plate' :
      sectorId >= 10 ? 'iridium_bulkhead' :
      sectorId >= 5 ? 'titanium_alloy' :
      sectorId >= 3 ? 'cobalt_steel_bar' : 'ferrite_plate';
    return {
      id: `anom_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      sectorId,
      kind: 'cache',
      title: 'Drifting Supply Vault',
      subtitle: 'Unclaimed freighter cargo pod broadcasting an open salvage ping.',
      asset: 'assets/baked/starmap/anomaly_cache.webp',
      color: '#f6c445',
      rewardCredits: Math.round(45 * tierScale),
      rewardItemId: itemPool,
      rewardItemQty: 2 + Math.floor(sectorId / 4),
      rewardXp: Math.round(35 * tierScale),
      spawnedAt: nowMs,
      expiresAt: nowMs + 110000,
    };
  }
  if (roll < 0.70) {
    const itemPool =
      sectorId >= 21 ? 'singularity_essence' :
      sectorId >= 16 ? 'antimatter_cell' :
      sectorId >= 11 ? 'dark_matter_shard' :
      sectorId >= 6 ? 'aetherium_crystal' :
      sectorId >= 3 ? 'void_quartz' : 'plasma_isotope';
    return {
      id: `anom_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      sectorId,
      kind: 'rift',
      title: 'Quantum Energy Rift',
      subtitle: 'Transient sub-space aperture radiating harvestable exotic particles.',
      asset: 'assets/baked/starmap/anomaly_rift.webp',
      color: '#22d3ee',
      rewardCredits: Math.round(35 * tierScale),
      rewardItemId: itemPool,
      rewardItemQty: 1 + Math.floor(sectorId / 5),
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
    asset: 'assets/baked/starmap/anomaly_signal.webp',
    color: '#34d399',
    rewardCredits: Math.round(55 * tierScale),
    rewardItemId: sectorId >= 16 ? 'precursor_cipher' : sectorId >= 8 ? 'xeno_relic' : 'nav_data_core',
    rewardItemQty: sectorId >= 12 ? 1 : 2,
    rewardXp: Math.round(65 * tierScale),
    spawnedAt: nowMs,
    expiresAt: nowMs + 115000,
  };
}
