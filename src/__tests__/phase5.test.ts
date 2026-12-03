import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeStrongholdStats,
  STRONGHOLD_BUILDINGS,
  STRONGHOLD_PLANETS,
} from '../data/phase5Stronghold';
import { createDraft } from '../store/sim/draft';
import { stepInto } from '../store/sim/simulateStep';
import { useGameStore } from '../store/useGameStore';

const initial = useGameStore.getState();

beforeEach(() => {
  useGameStore.setState(initial, true);
});

describe('Phase 5: Planetary Landing & 3D Hex-Grid Stronghold Builder', () => {
  it('verifies all 19 Blender-baked Phase 5 Stronghold WebP assets exist on disk', () => {
    const pubRoot = path.resolve(__dirname, '..', '..', 'public');
    const required = [
      ...STRONGHOLD_PLANETS.map((p) => p.hexTileAsset),
      ...STRONGHOLD_BUILDINGS.map((b) => b.asset),
      'assets/baked/stronghold/feat_ore_vein.webp',
      'assets/baked/stronghold/feat_thermal_vent.webp',
      'assets/baked/stronghold/feat_ancient_vault.webp',
      'assets/baked/stronghold/feat_fog_cloud.webp',
      'assets/baked/stronghold/unit_rover.webp',
      'assets/baked/stronghold/unit_siege_raider.webp',
    ];
    for (const rel of required) {
      expect(fs.existsSync(path.join(pubRoot, rel)), `Missing baked stronghold asset: ${rel}`).toBe(true);
    }
  });

  it('enforces unlock & landing costs, then establishes a 37-hex colony with 3 Ancient Vaults', () => {
    const pid = 'world_belt_outpost';
    // Fresh Minute 0: locked until S01 Boss cleared or Mining Lv 10
    expect(useGameStore.getState().landOnPlanet(pid)).toBe(false);

    useGameStore.setState({
      highestSectorBossCleared: 1,
      credits: 3000,
      inventory: { ferrite_plate: 30, salvage_scrap: 20 },
    });
    expect(useGameStore.getState().landOnPlanet(pid)).toBe(true);

    const col = useGameStore.getState().stronghold.colonies[pid];
    expect(col.landed).toBe(true);
    expect(Object.keys(col.tiles).length).toBe(37);
    expect(col.tiles['0,0']?.building?.kind).toBe('command_hub');
    const vaults = Object.values(col.tiles).filter((t) => t.feature === 'ancient_vault');
    expect(vaults.length).toBe(3);
  });

  it('computes terrain & hex adjacency synergies and runs automated Orbital Mass-Driver exports within Economy 2.1 limits', () => {
    const pid = 'world_belt_outpost';
    useGameStore.setState({
      highestSectorBossCleared: 1,
      credits: 20000,
      inventory: {
        ferrite_plate: 200,
        salvage_scrap: 120,
        helium3_gas: 60,
        copper_ferrite_ore: 60,
        nav_data_core: 20,
        cryo_crystal: 40,
        railgun_slug_pack: 40,
      },
    });
    expect(useGameStore.getState().landOnPlanet(pid)).toBe(true);

    // Ring 1 guaranteed features: (1,0) = ore_vein, (-1,1) = thermal_vent
    expect(useGameStore.getState().buildStrongholdStructure(pid, '1,0', 'extractor')).toBe(true);
    expect(useGameStore.getState().buildStrongholdStructure(pid, '-1,1', 'reactor')).toBe(true);
    expect(useGameStore.getState().buildStrongholdStructure(pid, '0,1', 'refinery')).toBe(true); // adjacent to (1,0) & (-1,1) & (0,0)!
    expect(useGameStore.getState().buildStrongholdStructure(pid, '1,-1', 'orbital_elevator')).toBe(true); // adjacent to (0,0) & (1,0)
    expect(useGameStore.getState().buildStrongholdStructure(pid, '0,-1', 'railgun_turret')).toBe(true);
    expect(useGameStore.getState().buildStrongholdStructure(pid, '-1,0', 'shield_pylon')).toBe(true);

    const col = useGameStore.getState().stronghold.colonies[pid];
    const stats = computeStrongholdStats(col, Date.now(), 1.0);
    expect(stats.adjacencyLinks.length).toBeGreaterThanOrEqual(4);
    expect(stats.tileBonuses['1,0']?.mult).toBeGreaterThanOrEqual(2.0); // +75% Rich Vein + +30% Refinery
    expect(stats.tileBonuses['-1,1']?.mult).toBeCloseTo(1.8, 1); // +80% Geothermal Vent
    expect(stats.hasElevator).toBe(true);

    // Economy 2.1 guardrail: S01 Outpost total hourly value stays disciplined (<= 3,600 CR/hr for Lv1 base)
    expect(stats.exportCreditsPerHr).toBeLessThanOrEqual(1800);
    expect(stats.totalValuePerHr).toBeLessThanOrEqual(3600);

    // Simulate 45s -> Orbital Mass-Driver completes 2 automatic export cycles into inventory & credits!
    const st = useGameStore.getState();
    const d = createDraft(st);
    const crBefore = d.credits;
    const now = Date.now();
    for (let i = 1; i <= 90; i++) {
      stepInto(st, d, 0.5, now + i * 500, { silent: false, checkAchievements: false });
    }
    expect(d.credits).toBeGreaterThan(crBefore);
    expect(d.stronghold.colonies[pid].totalItemsExported).toBeGreaterThan(0);
  });

  it('dispatches Surface Recon Rover to clear Fog of War and excavate Ancient Precursor Vaults', () => {
    const pid = 'world_belt_outpost';
    useGameStore.setState({
      highestSectorBossCleared: 1,
      credits: 5000,
      inventory: { ferrite_plate: 40, salvage_scrap: 30 },
    });
    expect(useGameStore.getState().landOnPlanet(pid)).toBe(true);

    // Auto-scout a Fog-of-War tile on Ring 2
    expect(useGameStore.getState().autoScoutStronghold(pid)).toBe(true);
    const st = useGameStore.getState();
    const d = createDraft(st);
    const t0 = Date.now();
    for (let i = 1; i <= 20; i++) {
      stepInto(st, d, 0.5, t0 + i * 500, { silent: false, checkAchievements: false });
    }
    expect(d.stronghold.colonies[pid].rover.totalTilesRevealed).toBe(8);
    expect(d.stronghold.colonies[pid].rover.mission).toBeNull();

    // Reveal an Ancient Vault and excavate it -> awards Research Points + Surface Lore + permanent +10% colony bonus!
    const vault = Object.values(d.stronghold.colonies[pid].tiles).find((t) => t.feature === 'ancient_vault')!;
    d.stronghold.colonies[pid].tiles[vault.key] = { ...vault, revealed: true };
    useGameStore.setState({ stronghold: d.stronghold });

    expect(useGameStore.getState().dispatchRover(pid, vault.key)).toBe(true);
    const st2 = useGameStore.getState();
    const d2 = createDraft(st2);
    for (let i = 1; i <= 30; i++) {
      stepInto(st2, d2, 0.5, t0 + 15000 + i * 500, { silent: false, checkAchievements: false });
    }
    expect(d2.stronghold.colonies[pid].rover.vaultsExcavated).toBe(1);
    expect(d2.researchPoints).toBeGreaterThan(0);
    expect(d2.stronghold.discoveredSurfaceLore).toContain('lore_belt_vault');
  });

  it('runs Base Siege Defense waves with Turrets & Orbital Bombardment and awards Overdrive on victory', () => {
    const pid = 'world_belt_outpost';
    useGameStore.setState({
      highestSectorBossCleared: 1,
      credits: 10000,
      inventory: { ferrite_plate: 80, salvage_scrap: 40, railgun_slug_pack: 20, cryo_crystal: 20 },
    });
    expect(useGameStore.getState().landOnPlanet(pid)).toBe(true);
    expect(useGameStore.getState().buildStrongholdStructure(pid, '0,-1', 'railgun_turret')).toBe(true);
    expect(useGameStore.getState().buildStrongholdStructure(pid, '-1,0', 'shield_pylon')).toBe(true);

    expect(useGameStore.getState().triggerStrongholdSiege(pid)).toBe(true);
    expect(useGameStore.getState().stronghold.colonies[pid].activeSiege).not.toBeNull();

    // Fire Orbital Bombardment for immediate heavy burst damage!
    expect(useGameStore.getState().fireStrongholdOrbitalStrike(pid)).toBe(true);

    // Simulate turrets clearing the remaining Siege Raiders
    const st = useGameStore.getState();
    const d = createDraft(st);
    const t0 = Date.now();
    for (let i = 1; i <= 60; i++) {
      stepInto(st, d, 0.5, t0 + i * 500, { silent: false, checkAchievements: false });
      if (!d.stronghold.colonies[pid].activeSiege) break;
    }
    expect(d.stronghold.colonies[pid].activeSiege).toBeNull();
    expect(d.stronghold.colonies[pid].siegeWavesCleared).toBe(1);
    expect(d.stronghold.colonies[pid].overdriveUntil).toBeGreaterThan(t0);
  });
});
