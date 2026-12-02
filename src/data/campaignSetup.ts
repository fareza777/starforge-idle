import { FleetEmblemId, ShipModuleFamily, ShipPaintScheme, StartingDoctrineId } from '../types/game';

export interface StartingDoctrineDef {
  id: StartingDoctrineId;
  name: string;
  shipClassLabel: string;
  tagline: string;
  accent: string;
  summary: string;
  bonuses: {
    actionSpeedPct?: number;
    doubleOutputPct?: number;
    attackPct?: number;
    critPct?: number;
    hpPct?: number;
    shieldPct?: number;
    shieldRegenPct?: number;
    xpPct?: number;
    lootPct?: number;
  };
  starterCredits: number;
  starterItems: Record<string, number>;
  /** Visually distinct 3D modular hardpoints mounted live in preview & equipped at campaign start. */
  starterVisualTiers: Partial<Record<ShipModuleFamily, number>>;
  starterBlueprints: string[];
  /** Extra unequipped starter part ready for Onboarding Step 2 (Mount 1 Module in Ship Builder). */
  spareOnboardingBlueprint: string;
  visualLoadoutTags: string[];
  bonusSummary: string[];
}

export const STARTING_DOCTRINES: StartingDoctrineDef[] = [
  {
    id: 'prospector',
    name: 'Industrial Prospector',
    shipClassLabel: 'Mk-I Heavy Mining Rig',
    tagline: 'Rapid extraction & refined alloy fabrication',
    accent: '#34d399',
    summary: 'Outfitted with a forward industrial mining beam and twin pressurized ore canisters to accelerate belt extraction and double-yield refining.',
    bonuses: { actionSpeedPct: 0.12, doubleOutputPct: 0.08 },
    starterCredits: 250,
    starterItems: { ferrite_ore: 25, ferrite_plate: 35, patch_gel: 15 },
    starterVisualTiers: { mining: 2, cargo_pod: 2, reactor: 1 },
    starterBlueprints: ['bp_mining_mk1', 'bp_cargo_pod_mk1', 'bp_reactor_mk1'],
    spareOnboardingBlueprint: 'bp_turret_mk1',
    visualLoadoutTags: ['Forward Mining Rig', 'Twin Cargo Pods', 'Aux Core'],
    bonusSummary: ['+12% Global Action Speed', '+8% Double Output Chance', '+35 Ferrite Plate & +25 Ore'],
  },
  {
    id: 'vanguard',
    name: 'Vanguard Striker',
    shipClassLabel: 'Mk-I Assault Gunship',
    tagline: 'Frontline kinetic & plasma assault doctrine',
    accent: '#f45b69',
    summary: 'Armed with twin rotary wing cannons, a bow plasma lance, and rocket pods for decisive alpha-strike fire against sector wardens.',
    bonuses: { attackPct: 0.15, critPct: 0.04 },
    starterCredits: 550,
    starterItems: { ferrite_plate: 25, railgun_slug_pack: 20, patch_gel: 20 },
    starterVisualTiers: { turret: 2, lance: 2, missile: 1 },
    starterBlueprints: ['bp_turret_mk1', 'bp_lance_mk1', 'bp_missile_mk1'],
    spareOnboardingBlueprint: 'bp_shield_mk1',
    visualLoadoutTags: ['Twin Rail Turrets', 'Axial Plasma Lance', 'Missile Pods'],
    bonusSummary: ['+15% Flagship Attack Power', '+4% Critical Strike Chance', '+550 CR & +20 Railgun Slugs'],
  },
  {
    id: 'aegis',
    name: 'Aegis Escort',
    shipClassLabel: 'Mk-I Armored Bulwark',
    tagline: 'Reinforced bulkheads & harmonic deflectors',
    accent: '#38bdf8',
    summary: 'Encased in reactive flank plating, active deflector emitters, and flak defense turrets built to outlast heavy siege volleys.',
    bonuses: { hpPct: 0.20, shieldPct: 0.20, shieldRegenPct: 0.25 },
    starterCredits: 300,
    starterItems: { ferrite_plate: 30, patch_gel: 30, solar_cell_charge: 20 },
    starterVisualTiers: { armor: 2, shield: 2, point_def: 1 },
    starterBlueprints: ['bp_armor_mk1', 'bp_shield_mk1', 'bp_point_def_mk1'],
    spareOnboardingBlueprint: 'bp_turret_mk1',
    visualLoadoutTags: ['Reactive Flank Armor', 'Deflector Shield Halo', 'Point-Defense'],
    bonusSummary: ['+20% Max Hull HP & Shield', '+25% Shield Regen Rate', '+30 Patch Gel & +20 Solar Cells'],
  },
  {
    id: 'recon',
    name: 'Deep-Space Recon',
    shipClassLabel: 'Mk-I Stealth Pathfinder',
    tagline: 'Telemetry mastery & rare salvage recovery',
    accent: '#f6c445',
    summary: 'Configured with a dorsal quantum radar dish, overdriven thruster nacelles, and thermal cloaking baffles for rapid scouting and salvage.',
    bonuses: { xpPct: 0.15, lootPct: 0.15 },
    starterCredits: 600,
    starterItems: { ferrite_plate: 25, nav_data_core: 4, patch_gel: 20 },
    starterVisualTiers: { radar: 2, engine: 2, cloaking: 1 },
    starterBlueprints: ['bp_radar_mk1', 'bp_engine_mk1', 'bp_cloaking_mk1'],
    spareOnboardingBlueprint: 'bp_shield_mk1',
    visualLoadoutTags: ['Telemetry Radar Dish', 'Afterburner Nacelles', 'Cloaking Baffles'],
    bonusSummary: ['+15% Global Skill XP', '+15% Loot & Credit Yield', '+600 CR & +4 Nav-Data Cores'],
  },
];

export const DOCTRINE_MAP: Record<StartingDoctrineId, StartingDoctrineDef> = Object.fromEntries(
  STARTING_DOCTRINES.map((d) => [d.id, d])
) as Record<StartingDoctrineId, StartingDoctrineDef>;

export interface FleetEmblemDef {
  id: FleetEmblemId;
  name: string;
  accent: string;
  perkLabel: string;
  bonuses: {
    actionSpeedPct?: number;
    doubleOutputPct?: number;
    attackPct?: number;
    critPct?: number;
    hpPct?: number;
    shieldPct?: number;
    xpPct?: number;
    lootPct?: number;
  };
}

/** Geometric aerospace fleet insignias — each grants a real permanent command bonus. */
export const FLEET_EMBLEMS: FleetEmblemDef[] = [
  {
    id: 'horizon_delta',
    name: 'Horizon Delta',
    accent: '#38bdf8',
    perkLabel: '+8% Action Speed',
    bonuses: { actionSpeedPct: 0.08 },
  },
  {
    id: 'aegis_hex',
    name: 'Aegis Hex',
    accent: '#34d399',
    perkLabel: '+12% Shield & +10% Hull HP',
    bonuses: { shieldPct: 0.12, hpPct: 0.10 },
  },
  {
    id: 'starforge_ring',
    name: 'Starwright Ring',
    accent: '#f6c445',
    perkLabel: '+10% Double Output Yield',
    bonuses: { doubleOutputPct: 0.10 },
  },
  {
    id: 'vector_chevron',
    name: 'Vector Chevron',
    accent: '#fb7185',
    perkLabel: '+10% Attack Power & +2% Crit',
    bonuses: { attackPct: 0.10, critPct: 0.02 },
  },
  {
    id: 'orbital_compass',
    name: 'Orbital Compass',
    accent: '#a78bfa',
    perkLabel: '+12% Global Skill XP',
    bonuses: { xpPct: 0.12 },
  },
  {
    id: 'quantum_prism',
    name: 'Quantum Prism',
    accent: '#22d3ee',
    perkLabel: '+12% Credits & Salvage Loot',
    bonuses: { lootPct: 0.12 },
  },
];

export const EMBLEM_MAP: Record<FleetEmblemId, FleetEmblemDef> = Object.fromEntries(
  FLEET_EMBLEMS.map((e) => [e.id, e])
) as Record<FleetEmblemId, FleetEmblemDef>;

export const STARTER_PAINTS: ShipPaintScheme[] = [
  'default',
  'titanium_navy',
  'crimson_vanguard',
  'emerald_aether',
  'arctic_white',
  'obsidian_gold',
];

export interface CinematicSceneDef {
  id: string;
  voiceKey: string;
  voiceSrc: string;
  durationSec: number;
  tag: string;
  coords: string;
  title: string;
  subtitle: string;
  voiceText: string;
  accent: string;
  artworkSrc: string;
  kenBurns: {
    startScale: number;
    endScale: number;
    startX: number;
    endX: number;
    startY: number;
    endY: number;
  };
}

export const CINEMATIC_SCENES: CinematicSceneDef[] = [
  {
    id: 'silent_horizon',
    voiceKey: 'intro_scene_01',
    voiceSrc: 'assets/audio/vo/intro_scene_01.mp3',
    durationSec: 16.95,
    tag: 'TRANSMISSION ARCHIVE // 01',
    coords: 'OUTER RIM • RELAY RING 01–25 • STATUS: LOCKED',
    title: 'THE SILENT HORIZON',
    subtitle: 'Seventeen years ago, the twenty-five Jump-Gates binding the Outer Frontier sealed themselves in a single synchronized pulse. Trade corridors went dark, orbital yards fell silent, and every automated distress beacon across the rim ceased transmission.',
    voiceText: 'Seventeen years ago, the twenty-five Jump-Gates binding the Outer Frontier sealed themselves in a single synchronized pulse. Trade corridors went dark, orbital yards fell silent, and every automated distress beacon across the rim ceased transmission.',
    accent: '#f97316',
    artworkSrc: 'assets/cinematic/scene_01_relay_collapse.jpg',
    kenBurns: { startScale: 1.03, endScale: 1.13, startX: -1.2, endX: 1.4, startY: 0.6, endY: -0.8 },
  },
  {
    id: 'starforge_awakens',
    voiceKey: 'intro_scene_02',
    voiceSrc: 'assets/audio/vo/intro_scene_02.mp3',
    durationSec: 18.95,
    tag: 'ORBITAL DRYDOCK // 02',
    coords: 'SECTOR 01 • STARFORGE BAY ALPHA • REACTORS ONLINE',
    title: 'THE STARFORGE AWAKENS',
    subtitle: 'Beneath the orbital shroud of Sector One, one facility survived the blackout: the Starforge Drydock. Tonight, its dormant foundry reactors ignite once more, forging an independent modular flagship engineered to adapt, harvest, and endure beyond the broken relays.',
    voiceText: 'Beneath the orbital shroud of Sector One, one facility survived the blackout: the Starforge Drydock. Tonight, its dormant foundry reactors ignite once more, forging an independent modular flagship engineered to adapt, harvest, and endure beyond the broken relays.',
    accent: '#38bdf8',
    artworkSrc: 'assets/cinematic/scene_02_starforge_drydock.jpg',
    kenBurns: { startScale: 1.12, endScale: 1.03, startX: 1.5, endX: -1.2, startY: -0.6, endY: 0.5 },
  },
  {
    id: 'outer_belt_launch',
    voiceKey: 'intro_scene_03',
    voiceSrc: 'assets/audio/vo/intro_scene_03.mp3',
    durationSec: 16.85,
    tag: 'LAUNCH CORRIDOR // 03',
    coords: 'OUTER ASTEROID BELT • FERRITE & CRYO VEINS DETECTED',
    title: 'INTO THE OUTER BELT',
    subtitle: 'Out in the drifting asteroid fields, unrefined ferrite, cryocrystals, and derelict precursor hull plates await recovery. Every ton mined and forged in your foundry expands your flagship, transforming a lone frontier corvette into a sovereign fleet.',
    voiceText: 'Out in the drifting asteroid fields, unrefined ferrite, cryocrystals, and derelict precursor hull plates await recovery. Every ton mined and forged in your foundry expands your flagship, transforming a lone frontier corvette into a sovereign fleet.',
    accent: '#34d399',
    artworkSrc: 'assets/cinematic/scene_03_asteroid_launch.jpg',
    kenBurns: { startScale: 1.02, endScale: 1.14, startX: -1.6, endX: 1.5, startY: 0.5, endY: -0.6 },
  },
  {
    id: 'horizon_protocol',
    voiceKey: 'intro_scene_04',
    voiceSrc: 'assets/audio/vo/intro_scene_04.mp3',
    durationSec: 18.45,
    tag: 'COMMAND AUTHORIZATION // 04',
    coords: 'HORIZON PROTOCOL ACTIVE • COMMISSIONING READY',
    title: 'HORIZON PROTOCOL ENGAGED',
    subtitle: 'Yet the silence beyond the gates is not empty. Automated wardens guard every locked corridor, hiding the true reason the network was sealed. Take command, Captain. Rekindle the Starforge, break the blockade, and uncover what waits beyond the Horizon Protocol.',
    voiceText: 'Yet the silence beyond the gates is not empty. Automated wardens guard every locked corridor, hiding the true reason the network was sealed. Take command, Captain. Rekindle the Starforge, break the blockade, and uncover what waits beyond the Horizon Protocol.',
    accent: '#f6c445',
    artworkSrc: 'assets/cinematic/scene_04_horizon_protocol.jpg',
    kenBurns: { startScale: 1.04, endScale: 1.15, startX: 0.8, endX: -0.8, startY: 0.4, endY: -0.5 },
  },
];

export const FLAGSHIP_NAME_PRESETS: Array<{ name: string; registry: string }> = [
  { name: 'U.S.S. Horizon Spark', registry: 'NX-7401' },
  { name: 'I.S.V. Iron Meridian', registry: 'SF-1088' },
  { name: 'A.F.S. Vanguard Dawn', registry: 'VN-4022' },
  { name: 'S.S.V. Aegis Bastion', registry: 'AG-9104' },
  { name: 'E.X.V. Astral Compass', registry: 'RC-5519' },
  { name: 'F.S.S. Sovereign Forge', registry: 'MK-0001' },
];
