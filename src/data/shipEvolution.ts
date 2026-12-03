import { HullTierDef, ShipModuleDef } from '../types/game';

export const HULL_TIERS: HullTierDef[] = [
  {
    tier: 1,
    name: 'Mk-I Scrap Prospector',
    classTitle: 'Utility Shuttle',
    asset: 'assets/baked/ship/hull_t1.webp',
    creditsCost: 0,
    alloyItemId: 'ferrite_plate',
    alloyCost: 0,
    requiredSectorCleared: 0,
    bonuses: { maxHp: 120, maxShield: 35, attackBonus: 9, actionSpeedPct: 0, lootBonusPct: 0 },
    lore: 'A battered industrial shuttle salvaged from Outer Belt docks. Fragile and underpowered — every upgrade matters.',
  },
  {
    tier: 2,
    name: 'Mk-II Horizon Corvette',
    classTitle: 'Recon Corvette',
    asset: 'assets/baked/ship/hull_t2.webp',
    creditsCost: 4500,
    alloyItemId: 'ferrite_plate',
    alloyCost: 30,
    requiredSectorCleared: 1,
    bonuses: { maxHp: 260, maxShield: 95, attackBonus: 22, actionSpeedPct: 6, lootBonusPct: 8 },
    lore: 'Refitted with gunmetal composite plating, twin stabilizer wings, and clean targeting optics.',
  },
  {
    tier: 3,
    name: 'Mk-III Frontier Frigate',
    classTitle: 'Escort Frigate',
    asset: 'assets/baked/ship/hull_t3.webp',
    creditsCost: 24000,
    alloyItemId: 'cobalt_steel_bar',
    alloyCost: 45,
    requiredSectorCleared: 3,
    bonuses: { maxHp: 580, maxShield: 240, attackBonus: 50, actionSpeedPct: 12, lootBonusPct: 16 },
    lore: 'Delta-wing naval frame wired with cyan plasma conduits and reinforced midship ribs.',
  },
  {
    tier: 4,
    name: 'Mk-IV Aegis Destroyer',
    classTitle: 'Strike Destroyer',
    asset: 'assets/baked/ship/hull_t4.webp',
    creditsCost: 95000,
    alloyItemId: 'titanium_alloy',
    alloyCost: 65,
    requiredSectorCleared: 5,
    bonuses: { maxHp: 1300, maxShield: 580, attackBonus: 112, actionSpeedPct: 18, lootBonusPct: 24 },
    lore: 'Dual armored bow prongs built to smash through frozen rings and heavy pirate patrols.',
  },
  {
    tier: 5,
    name: 'Mk-V Vanguard Cruiser',
    classTitle: 'Command Cruiser',
    asset: 'assets/baked/ship/hull_t5.webp',
    creditsCost: 320000,
    alloyItemId: 'tungsten_plate',
    alloyCost: 85,
    requiredSectorCleared: 8,
    bonuses: { maxHp: 3000, maxShield: 1400, attackBonus: 260, actionSpeedPct: 24, lootBonusPct: 34 },
    lore: 'Houses your first central Starwright Reactor Ring for sustained high-energy volleys.',
  },
  {
    tier: 6,
    name: 'Mk-VI Horizon Battlecruiser',
    classTitle: 'Heavy Battlecruiser',
    asset: 'assets/baked/ship/hull_t6.webp',
    creditsCost: 950000,
    alloyItemId: 'iridium_bulkhead',
    alloyCost: 95,
    requiredSectorCleared: 11,
    bonuses: { maxHp: 6800, maxShield: 3400, attackBonus: 610, actionSpeedPct: 30, lootBonusPct: 48 },
    lore: 'Twin flanked strike sponsons and thermal shielding engineered for coronal warfare.',
  },
  {
    tier: 7,
    name: 'Mk-VII Bastion Carrier',
    classTitle: 'Fleet Carrier',
    asset: 'assets/baked/ship/hull_t7.webp',
    creditsCost: 2800000,
    alloyItemId: 'aether_composite',
    alloyCost: 110,
    requiredSectorCleared: 14,
    bonuses: { maxHp: 15500, maxShield: 8200, attackBonus: 1420, actionSpeedPct: 38, lootBonusPct: 65 },
    lore: 'Commanding gold-trimmed superstructure with twin launch decks and heavy capital armor.',
  },
  {
    tier: 8,
    name: 'Mk-VIII Apex Dreadnought',
    classTitle: 'Capital Dreadnought',
    asset: 'assets/baked/ship/hull_t8.webp',
    creditsCost: 8200000,
    alloyItemId: 'neutronium_plate',
    alloyCost: 120,
    requiredSectorCleared: 17,
    bonuses: { maxHp: 35000, maxShield: 19500, attackBonus: 3300, actionSpeedPct: 46, lootBonusPct: 85 },
    lore: 'Obsidian-titanium fortress hull radiating raw cyan-gold plasma across the battlefield.',
  },
  {
    tier: 9,
    name: 'Mk-IX Celestial Titan',
    classTitle: 'Orbital Titan',
    asset: 'assets/baked/ship/hull_t9.webp',
    creditsCost: 24000000,
    alloyItemId: 'starforge_ingot',
    alloyCost: 140,
    requiredSectorCleared: 20,
    bonuses: { maxHp: 78000, maxShield: 45000, attackBonus: 7600, actionSpeedPct: 54, lootBonusPct: 110 },
    lore: 'Encircled by a stabilized orbital halo ring that bends hostile firepower around the hull.',
  },
  {
    tier: 10,
    name: 'Mk-X Sovereign Ark',
    classTitle: 'Galactic Flagship',
    asset: 'assets/baked/ship/hull_t10.webp',
    creditsCost: 68000000,
    alloyItemId: 'omega_sovereign_alloy',
    alloyCost: 160,
    requiredSectorCleared: 23,
    bonuses: { maxHp: 175000, maxShield: 105000, attackBonus: 17500, actionSpeedPct: 65, lootBonusPct: 150 },
    lore: 'The pinnacle of the Horizon Protocol: an unstoppable obsidian-and-gold Starwright Sovereign built to challenge the Omega Emperor.',
  },
];

export const SHIP_MODULES: ShipModuleDef[] = [
  {
    family: 'turret',
    name: 'Dorsal Railgun Batteries',
    description: 'Visibly mounts twin → quad → triple-barrel railgun turrets onto your flagship wings.',
    maxLevel: 30,
    baseCredits: 280,
    baseAlloyCost: 8,
    alloyItemId: 'ferrite_plate',
    statPerLevelLabel: '+6% Base Attack Power',
  },
  {
    family: 'missile',
    name: 'Wing Missile Pods',
    description: 'Bolts guided torpedo & swarm pods onto your outer wings for explosive bonus salvo damage.',
    maxLevel: 30,
    baseCredits: 380,
    baseAlloyCost: 10,
    alloyItemId: 'ferrite_plate',
    statPerLevelLabel: '+1.5% Crit & +4% Burst',
  },
  {
    family: 'shield',
    name: 'Hex-Deflector Emitters',
    description: 'Projects a visible glowing hexagonal shield ring & emitter nodes around your flagship.',
    maxLevel: 30,
    baseCredits: 320,
    baseAlloyCost: 8,
    alloyItemId: 'ferrite_plate',
    statPerLevelLabel: '+8% Max Shield & Regen',
  },
  {
    family: 'mining',
    name: 'Industrial Mining Laser Rig',
    description: 'Attaches dual forward extractor prongs & glowing laser emitters for rapid resource harvesting.',
    maxLevel: 30,
    baseCredits: 260,
    baseAlloyCost: 6,
    alloyItemId: 'ferrite_plate',
    statPerLevelLabel: '+3% Extraction Speed & Yield',
  },
  {
    family: 'armor',
    name: 'Reactive Flank Armor',
    description: 'Welds heavy reactive titanium armor slabs along the ship flanks to bolster Hull HP & Defense.',
    maxLevel: 30,
    baseCredits: 300,
    baseAlloyCost: 9,
    alloyItemId: 'ferrite_plate',
    statPerLevelLabel: '+7% Max Hull HP & +4 Armor',
  },
  {
    family: 'engine',
    name: 'Warp Afterburner Nacelles',
    description: 'Installs twin glowing afterburner engines at the stern, speeding up ALL 50 skill cycles.',
    maxLevel: 30,
    baseCredits: 480,
    baseAlloyCost: 10,
    alloyItemId: 'titanium_alloy',
    statPerLevelLabel: '+2% Global Action Speed',
  },
  {
    family: 'radar',
    name: 'Quantum Telemetry Spire',
    description: 'Mounts a glowing dorsal sensor dish boosting rare drop chances, XP gain, and accuracy.',
    maxLevel: 30,
    baseCredits: 420,
    baseAlloyCost: 5,
    alloyItemId: 'nav_data_core',
    statPerLevelLabel: '+3% Global XP & Loot',
  },
  {
    family: 'drone',
    name: 'Autonomous Escort Drones',
    description: 'Deploys visible orbiting combat & mining micro-drones flanking your flagship wings.',
    maxLevel: 30,
    baseCredits: 620,
    baseAlloyCost: 4,
    alloyItemId: 'drone_chassis',
    statPerLevelLabel: '+3% Double Output & Drone DPS',
  },
  {
    family: 'lance',
    name: 'Axial Plasma Lance Spine',
    description: 'Mounts a massive dorsal spine-mounted plasma accelerator cannon along your upper fuselage.',
    maxLevel: 30,
    baseCredits: 850,
    baseAlloyCost: 6,
    alloyItemId: 'optic_lens',
    statPerLevelLabel: '+7% Base Attack & Armor Pierce',
  },
  {
    family: 'capacitor',
    name: 'Overdrive Flux Capacitors',
    description: 'Installs twin glowing capacitor drums along the rear flanks to accelerate volley fire rates.',
    maxLevel: 30,
    baseCredits: 720,
    baseAlloyCost: 6,
    alloyItemId: 'fusion_coil',
    statPerLevelLabel: '+1.8% Crit Chance & Faster Fire',
  },
  {
    family: 'cargo_pod',
    name: 'Sub-Space Cargo Pods',
    description: 'Bolts twin magnetic compression freight pods beneath the outer wings for bonus resource yields.',
    maxLevel: 30,
    baseCredits: 540,
    baseAlloyCost: 8,
    alloyItemId: 'cobalt_steel_bar',
    statPerLevelLabel: '+3.5% Loot Bonus & +1.5% 2× Yield',
  },
  {
    family: 'point_def',
    name: 'Twin CIWS Point-Defense Array',
    description: 'Installs forward shoulder rotary intercept turrets that shoot down incoming ordnance.',
    maxLevel: 30,
    baseCredits: 640,
    baseAlloyCost: 7,
    alloyItemId: 'tungsten_plate',
    statPerLevelLabel: '+6 Armor Defense & +5% Hull HP',
  },
  {
    family: 'reactor',
    name: 'Fusion Torus Auxiliary Core',
    description: 'Exposes a glowing dorsal magnetic fusion torus behind the bridge powering all ship systems.',
    maxLevel: 30,
    baseCredits: 1100,
    baseAlloyCost: 5,
    alloyItemId: 'warp_regulator',
    statPerLevelLabel: '+2.5% Global Speed & Shield Regen',
  },
  {
    family: 'cloaking',
    name: 'Phase-ECM Sensor Shroud',
    description: 'Attaches angular stealth baffles & harmonic jammers improving critical windows and telemetry XP.',
    maxLevel: 30,
    baseCredits: 980,
    baseAlloyCost: 5,
    alloyItemId: 'neural_matrix',
    statPerLevelLabel: '+3.5% Global XP & +1.2% Crit',
  },
];

export function moduleVisualTier(level: number): 0 | 1 | 2 | 3 {
  if (level <= 0) return 0;
  if (level < 8) return 1;
  if (level < 18) return 2;
  return 3;
}

/**
 * Scale applied to modular part models/sprites relative to the hull, identical in the 3D drydock,
 * combat arena and skill stage so parts sit exactly where they were baked.
 */
export function moduleSpriteScale(hullTier: number): number {
  return Math.min(1.04, (0.72 + (hullTier - 1) * 0.028) * 0.96);
}

export interface HullSpriteMetric {
  /** Distance from sprite center to forward nose tip, as a fraction of the 1024px frame. */
  nose: number;
  /** Distance from sprite center to rear thruster nozzles, as a fraction of the 1024px frame. */
  stern: number;
  /** Total visible hull length (nose-to-stern), as a fraction of the 1024px frame. */
  spanY: number;
  /** Horizontal engine nozzle offsets from center, as fractions of the 1024px frame. */
  thrusters: number[];
}

/**
 * Exact Blender-baked sprite framing metrics for hull_t1..t10.webp (SHIP_ORTHO = 8.4).
 * Ensures crisp consistent ship sizing, nose beam origins, and nozzle-aligned thruster plumes.
 */
export const HULL_SPRITE_METRICS: Record<number, HullSpriteMetric> = {
  1:  { nose: 0.158, stern: 0.240, spanY: 0.398, thrusters: [-0.137, 0, 0.137] },
  2:  { nose: 0.243, stern: 0.273, spanY: 0.517, thrusters: [-0.063, 0.063] },
  3:  { nose: 0.255, stern: 0.308, spanY: 0.562, thrusters: [-0.078, 0, 0.078] },
  4:  { nose: 0.265, stern: 0.314, spanY: 0.579, thrusters: [-0.118, -0.052, 0.052, 0.118] },
  5:  { nose: 0.237, stern: 0.327, spanY: 0.564, thrusters: [-0.105, 0, 0.105] },
  6:  { nose: 0.302, stern: 0.348, spanY: 0.649, thrusters: [-0.167, -0.073, 0.073, 0.167] },
  7:  { nose: 0.266, stern: 0.355, spanY: 0.621, thrusters: [-0.184, -0.071, 0.071, 0.184] },
  8:  { nose: 0.342, stern: 0.361, spanY: 0.703, thrusters: [-0.177, -0.069, 0.069, 0.177] },
  9:  { nose: 0.363, stern: 0.385, spanY: 0.748, thrusters: [-0.143, -0.059, 0.059, 0.143] },
  10: { nose: 0.383, stern: 0.415, spanY: 0.798, thrusters: [-0.215, -0.126, -0.050, 0.050, 0.126, 0.215] },
};
