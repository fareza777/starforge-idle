import {
  computeStrongholdStats,
  STRONGHOLD_PLANET_MAP,
} from '../../data/phase5Stronghold';
import { ITEMS } from '../../data/skills';
import { PlanetStrongholdState } from '../../types/game';
import { grantSkillXp, pushPopup, SimContext, SimDraft } from './draft';
import type { StepEnv } from './skillStep';

export function createSiegeWave(
  planetId: string,
  waveNumber: number,
  maxShield: number,
  nowMs: number
) {
  const planet = STRONGHOLD_PLANET_MAP[planetId];
  const basePwr = planet?.baseSiegePower ?? 120;
  const waveMult = Math.pow(1.16, Math.max(0, waveNumber - 1));
  const totalRaiders = Math.min(12, 5 + Math.floor(waveNumber * 0.8));
  const raiderMaxHp = Math.round(basePwr * 0.72 * waveMult);
  const raiderDps = Number((basePwr * 0.085 * waveMult).toFixed(1));
  return {
    waveNumber,
    totalRaiders,
    raidersRemaining: totalRaiders,
    raiderHp: raiderMaxHp,
    raiderMaxHp,
    raiderDps,
    strongholdShield: maxShield,
    strongholdMaxShield: maxShield,
    elapsed: 0,
    orbitalStrikeReadyAt: nowMs,
    lastFireAt: nowMs,
  };
}

/** Advances all landed Planetary Strongholds: Rover Expeditions, Automated Orbital Exports & Base Siege Defense! */
export function stepStrongholds(d: SimDraft, ctx: SimContext, env: StepEnv): void {
  const sh = d.stronghold;
  if (!sh) return;

  let anyChanged = false;
  let nextColonies: Record<string, PlanetStrongholdState> | null = null;
  let nextLore = sh.discoveredSurfaceLore;

  for (const [planetId, col] of Object.entries(sh.colonies)) {
    if (!col.landed) continue;
    const planet = STRONGHOLD_PLANET_MAP[planetId];
    if (!planet) continue;

    const stats = computeStrongholdStats(col, env.nowMs, env.shipStats.actionSpeedMult);
    let updated: PlanetStrongholdState = col;
    let colDirty = false;

    const ensureCopy = () => {
      if (!colDirty) {
        updated = {
          ...col,
          rover: { ...col.rover },
        };
        colDirty = true;
      }
    };

    // 1. Surface Rover Scouting / Vault Excavation
    if (col.rover.mission) {
      ensureCopy();
      const m = { ...col.rover.mission, elapsed: col.rover.mission.elapsed + env.dtSec };
      if (m.elapsed >= m.duration) {
        const targetTile = updated.tiles[m.targetKey];
        updated.rover.hexKey = m.targetKey;
        updated.rover.mission = null;
        if (targetTile) {
          if (m.mode === 'scout' && !targetTile.revealed) {
            updated.tiles = {
              ...updated.tiles,
              [m.targetKey]: { ...targetTile, revealed: true },
            };
            updated.rover.totalTilesRevealed = Object.values(updated.tiles).filter((t) => t.revealed).length;

            // Discovery reward
            const bonusItem = targetTile.feature === 'ore_vein' ? planet.rawOreId : planet.bonusMineralId;
            const bonusQty = targetTile.feature === 'plain' ? 1 : 2;
            d.inventory = { ...d.inventory, [bonusItem]: (d.inventory[bonusItem] ?? 0) + bonusQty };
            const xpSkill = d.skills.exo_geology ? 'exo_geology' : 'asteroid_mining';
            grantSkillXp(d, ctx, xpSkill, Math.round(18 * (1 + planet.sectorId * 0.25)), env.nowMs);

            const featLabel =
              targetTile.feature === 'ore_vein'
                ? 'Rich Mineral Outcrop!'
                : targetTile.feature === 'thermal_vent'
                ? 'Geothermal Vent!'
                : targetTile.feature === 'ancient_vault'
                ? 'ANCIENT PRECURSOR VAULT!'
                : 'Open Plateau';
            pushPopup(
              d,
              ctx,
              `ROVER RECON (${planet.name.split(' ')[0]}): ${featLabel} (+${bonusQty} ${ITEMS[bonusItem]?.name ?? bonusItem})`,
              targetTile.feature === 'ancient_vault' ? '#f6c445' : '#34d399',
              env.nowMs,
              4
            );
          } else if (m.mode === 'excavate' && targetTile.feature === 'ancient_vault' && !targetTile.vaultClaimed) {
            updated.tiles = {
              ...updated.tiles,
              [m.targetKey]: { ...targetTile, vaultClaimed: true },
            };
            updated.rover.vaultsExcavated = (updated.rover.vaultsExcavated ?? 0) + 1;
            const vaultMult = stats.vaultLootMult * (env.disciplineFx?.vaultLootMult ?? 1);
            const rpGain = Math.round(25 * Math.max(1, planet.sectorId * 0.7) * vaultMult);
            const cipherId = planet.sectorId >= 8 ? 'precursor_cipher' : 'nav_data_core';
            const cipherQty = Math.max(1, Math.round(2 * vaultMult));
            d.researchPoints += rpGain;
            d.inventory = { ...d.inventory, [cipherId]: (d.inventory[cipherId] ?? 0) + cipherQty };
            if (!nextLore.includes(planet.surfaceLoreId)) {
              nextLore = [...nextLore, planet.surfaceLoreId];
            }
            pushPopup(
              d,
              ctx,
              `VAULT EXCAVATED: +10% Colony Output, +${rpGain} RP & +${cipherQty} ${ITEMS[cipherId]?.name ?? cipherId}!`,
              '#f6c445',
              env.nowMs,
              5
            );
          }
        }
      } else {
        updated.rover.mission = m;
      }
    }

    // 2. Automated Surface Production & Orbital Mass-Driver Exports
    const isRepairing = col.repairUntil > env.nowMs;
    if (!isRepairing && (stats.rawPerMin > 0 || stats.refinedPerMin > 0)) {
      ensureCopy();
      const shMult = env.disciplineFx?.strongholdOutputMult ?? 1;
      const rawAdd = stats.rawPerMin * shMult * (env.dtSec / 60);
      const refAdd = stats.refinedPerMin * shMult * (env.dtSec / 60);
      const maxRawBuf = stats.hasElevator ? 999 : 30;
      const maxRefBuf = stats.hasElevator ? 999 : 16;
      updated.exportBufferRaw = Math.min(maxRawBuf, updated.exportBufferRaw + rawAdd);
      updated.exportBufferRefined = Math.min(maxRefBuf, updated.exportBufferRefined + refAdd);

      if (stats.hasElevator) {
        updated.exportCycleElapsed += env.dtSec;
        if (updated.exportCycleElapsed >= 20) {
          const cycles = Math.floor(updated.exportCycleElapsed / 20);
          updated.exportCycleElapsed -= cycles * 20;
          const shipRaw = Math.floor(updated.exportBufferRaw);
          const shipRef = Math.floor(updated.exportBufferRefined);
          updated.exportBufferRaw -= shipRaw;
          updated.exportBufferRefined -= shipRef;
          const exportCr = Math.round((stats.exportCreditsPerHr / 3600) * 20 * cycles);

          const inv = { ...d.inventory };
          const itemsGained: Record<string, number> = {};
          if (shipRaw > 0) {
            inv[planet.rawOreId] = (inv[planet.rawOreId] ?? 0) + shipRaw;
            itemsGained[planet.rawOreId] = shipRaw;
          }
          if (shipRef > 0) {
            inv[planet.refinedAlloyId] = (inv[planet.refinedAlloyId] ?? 0) + shipRef;
            itemsGained[planet.refinedAlloyId] = shipRef;
          }
          if (shipRaw > 0 || shipRef > 0) d.inventory = inv;
          if (exportCr > 0) {
            d.credits += exportCr;
            d.stats = { ...d.stats, totalCreditsEarned: d.stats.totalCreditsEarned + exportCr };
            updated.totalExportCredits += exportCr;
          }
          updated.totalItemsExported += shipRaw + shipRef;
          const logXp = Math.max(4, Math.round((shipRaw + shipRef * 2) * 3));
          grantSkillXp(d, ctx, 'colony_logistics', logXp, env.nowMs);

          if (!ctx.silent && (shipRaw > 0 || shipRef > 0 || exportCr > 0)) {
            d.telemetry = [
              ...d.telemetry,
              {
                timestamp: env.nowMs,
                xpGained: logXp,
                creditsGained: exportCr,
                damageDealt: 0,
                itemsGained,
                itemsConsumed: {},
              },
            ];
            const parts: string[] = [];
            if (shipRaw > 0) parts.push(`+${shipRaw} ${ITEMS[planet.rawOreId]?.name ?? planet.rawOreId}`);
            if (shipRef > 0) parts.push(`+${shipRef} ${ITEMS[planet.refinedAlloyId]?.name ?? planet.refinedAlloyId}`);
            if (exportCr > 0) parts.push(`+${exportCr.toLocaleString()} CR`);
            pushPopup(d, ctx, `ORBITAL EXPORT: ${parts.join(', ')}`, '#a78bfa', env.nowMs, 4);
          }
        }
      }
    }

    // 3. Base Siege Defense Waves
    if (col.activeSiege) {
      ensureCopy();
      const s = { ...col.activeSiege, elapsed: col.activeSiege.elapsed + env.dtSec };
      // Stronghold Turrets fire continuously
      const dmg = Math.max(6, stats.defenseDps) * env.dtSec;
      s.raiderHp -= dmg;
      if (s.raiderHp <= 0) {
        s.raidersRemaining = Math.max(0, s.raidersRemaining - 1);
        s.raiderHp = s.raidersRemaining > 0 ? s.raiderMaxHp : 0;
        s.lastFireAt = env.nowMs;
      }

      if (s.raidersRemaining <= 0) {
        // SIEGE REPELLED — VICTORY!
        const bountyCr = Math.round(planet.baseSiegePower * 0.45 * (1 + s.waveNumber * 0.14));
        const scrapQty = Math.min(10, 3 + Math.floor(s.waveNumber * 0.7));
        d.credits += bountyCr;
        d.inventory = { ...d.inventory, salvage_scrap: (d.inventory.salvage_scrap ?? 0) + scrapQty };
        d.stats = { ...d.stats, totalCreditsEarned: d.stats.totalCreditsEarned + bountyCr };
        grantSkillXp(d, ctx, 'tactical_command', Math.round(35 * (1 + s.waveNumber * 0.2)), env.nowMs);
        updated.activeSiege = null;
        updated.siegeWavesCleared += 1;
        updated.siegeThreat = 0;
        updated.overdriveUntil = env.nowMs + 5 * 60 * 1000;
        pushPopup(
          d,
          ctx,
          `SIEGE WAVE #${s.waveNumber} REPELLED! +${bountyCr.toLocaleString()} CR, +${scrapQty} Scrap & +25% Export Overdrive (5m)!`,
          '#34d399',
          env.nowMs,
          5
        );
      } else {
        // Raiders assault planetary shields (with passive Shield Pylon harmonic regen)
        const shieldRegen = stats.maxShield * 0.018 * env.dtSec;
        const incoming = s.raiderDps * env.dtSec;
        s.strongholdShield = Math.min(s.strongholdMaxShield, s.strongholdShield + shieldRegen - incoming);
        if (s.strongholdShield <= 0) {
          // Shields overloaded — brief 30s auto-repair cooldown (zero buildings destroyed!)
          updated.activeSiege = null;
          updated.siegeThreat = 0;
          updated.repairUntil = env.nowMs + 30000;
          pushPopup(
            d,
            ctx,
            `STRONGHOLD SHIELDS OVERLOADED (${planet.name.split(' ')[0]}) — 30s Auto-Repair! Add Shield Pylons & Rail Turrets.`,
            '#f45b69',
            env.nowMs,
            5
          );
        } else {
          updated.activeSiege = s;
        }
      }
    } else if (!isRepairing && stats.buildingCount >= 3 && !ctx.silent) {
      // Gradual Siege Threat buildup (~14m per natural wave)
      ensureCopy();
      updated.siegeThreat = Math.min(100, updated.siegeThreat + env.dtSec * 0.12);
      if (updated.siegeThreat >= 100) {
        const nextWave = updated.siegeWavesCleared + 1;
        updated.activeSiege = createSiegeWave(planetId, nextWave, stats.maxShield, env.nowMs);
        updated.siegeThreat = 100;
        pushPopup(
          d,
          ctx,
          `SIEGE ALERT: ${planet.raiderName} (Wave #${nextWave}) assaulting ${planet.name}!`,
          '#f45b69',
          env.nowMs,
          5
        );
      }
    }

    if (colDirty) {
      if (!nextColonies) nextColonies = { ...sh.colonies };
      nextColonies[planetId] = updated;
      anyChanged = true;
    }
  }

  if (anyChanged || nextLore !== sh.discoveredSurfaceLore) {
    d.stronghold = {
      ...sh,
      colonies: nextColonies ?? sh.colonies,
      discoveredSurfaceLore: nextLore,
    };
  }
}
