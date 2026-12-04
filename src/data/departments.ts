import { ActiveView, SkillCategory } from '../types/game';

export type DepartmentId =
  | 'dept_mining'
  | 'dept_harvest'
  | 'dept_metallurgy'
  | 'dept_engineering'
  | 'dept_lifesupport'
  | 'dept_gunnery'
  | 'dept_defense'
  | 'dept_astrogation'
  | 'dept_recon'
  | 'dept_commerce';

export interface DepartmentDef {
  id: DepartmentId;
  code: string;
  name: string;
  shortName: string;
  wing: SkillCategory;
  accent: string;
  tagline: string;
  skillIds: [string, string, string, string, string];
}

/**
 * 10 NAVAL SHIPBOARD DEPARTMENTS × 5 SPECIALIZATIONS = ALL 50 DISCIPLINES.
 * Organizes the flagship bridge into 10 focused departments so new commanders
 * are never overwhelmed by a 50-item wall, while unlocking specializations progressively.
 */
export const SHIP_DEPARTMENTS: DepartmentDef[] = [
  {
    id: 'dept_mining',
    code: 'MIN',
    name: 'Deep-Belt Extraction',
    shortName: 'Mining',
    wing: 'extraction',
    accent: '#f59e0b',
    tagline: 'Asteroid belts, planetary cores, derelict salvage & graviton wells.',
    skillIds: [
      'asteroid_mining',
      'wreckage_salvaging',
      'deep_scavenging',
      'core_drilling',
      'graviton_trapping',
    ],
  },
  {
    id: 'dept_harvest',
    code: 'HRV',
    name: 'Atmospheric & Bio-Harvest',
    shortName: 'Harvest',
    wing: 'extraction',
    accent: '#fbbf24',
    tagline: 'Hydroponic flora, cryo-comets, gas giants, coronas & nebulae.',
    skillIds: [
      'exo_botany',
      'ice_harvesting',
      'gas_siphoning',
      'solar_skimming',
      'nebula_condensing',
    ],
  },
  {
    id: 'dept_metallurgy',
    code: 'FND',
    name: 'Metallurgy & Armaments',
    shortName: 'Foundry',
    wing: 'fabrication',
    accent: '#38bdf8',
    tagline: 'Crucible smelting, hull bulkheads, weaponry, ordnance & shields.',
    skillIds: [
      'ore_refining',
      'hull_forging',
      'weaponry_assembly',
      'munitions_synthesis',
      'shield_engineering',
    ],
  },
  {
    id: 'dept_engineering',
    code: 'ENG',
    name: 'Propulsion & Robotics',
    shortName: 'Engineering',
    wing: 'fabrication',
    accent: '#0ea5e9',
    tagline: 'Thrusters, fusion reactors, micro-circuitry, drones & nanotech.',
    skillIds: [
      'thruster_propulsion',
      'reactor_physics',
      'micro_circuitry',
      'robotics_drones',
      'nanotech_assembly',
    ],
  },
  {
    id: 'dept_lifesupport',
    code: 'BIO',
    name: 'Bio-Systems & Survey',
    shortName: 'Bio-Lab',
    wing: 'fabrication',
    accent: '#34d399',
    tagline: 'Medical rations, cryo-chemistry, geology, colonies & precursor relics.',
    skillIds: [
      'bio_ration_synthesis',
      'cryo_chemistry',
      'exo_geology',
      'colony_logistics',
      'xeno_archaeology',
    ],
  },
  {
    id: 'dept_gunnery',
    code: 'GUN',
    name: 'Gunnery & Strike Wings',
    shortName: 'Gunnery',
    wing: 'combat',
    accent: '#f43f5e',
    tagline: 'Kinetic cannons, beam lances, guided ordnance, drones & bounties.',
    skillIds: [
      'kinetic_ballistics',
      'directed_energy',
      'ordnance_missiles',
      'drone_warfare',
      'bounty_hunting',
    ],
  },
  {
    id: 'dept_defense',
    code: 'TAC',
    name: 'Defense & Tactical Bridge',
    shortName: 'Tactical',
    wing: 'combat',
    accent: '#fb7185',
    tagline: 'Hull plating, deflectors, evasive flight, ECM & command doctrine.',
    skillIds: [
      'hull_integrity',
      'deflector_shields',
      'evasive_piloting',
      'electronic_warfare',
      'tactical_command',
    ],
  },
  {
    id: 'dept_astrogation',
    code: 'AST',
    name: 'Astrogation & Quantum Lab',
    shortName: 'Astrogation',
    wing: 'science',
    accent: '#a855f7',
    tagline: 'Star charts, cipher decryption, quantum compute, wormholes & warp.',
    skillIds: [
      'star_cartography',
      'signal_decryption',
      'quantum_computing',
      'wormhole_navigation',
      'warp_mechanics',
    ],
  },
  {
    id: 'dept_recon',
    code: 'OPS',
    name: 'Telemetry, Crew & Readiness',
    shortName: 'Bridge Ops',
    wing: 'operations',
    accent: '#22d3ee',
    tagline: 'Ship maintenance, radar telemetry, deep recon, crew drills & labs.',
    skillIds: [
      'ship_maintenance',
      'telemetry_radar',
      'deep_recon',
      'crew_training',
      'research_lab',
    ],
  },
  {
    id: 'dept_commerce',
    code: 'LOG',
    name: 'Commerce & Citadel Corps',
    shortName: 'Commerce',
    wing: 'operations',
    accent: '#10b981',
    tagline: 'Galactic brokerage, cargo freight, escorts, diplomacy & citadels.',
    skillIds: [
      'trade_brokerage',
      'cargo_logistics',
      'smuggler_interception',
      'fleet_diplomacy',
      'citadel_construction',
    ],
  },
];

export const DEPARTMENT_MAP: Record<DepartmentId, DepartmentDef> = Object.fromEntries(
  SHIP_DEPARTMENTS.map((d) => [d.id, d])
) as Record<DepartmentId, DepartmentDef>;

export const SKILL_TO_DEPARTMENT_MAP: Record<string, { department: DepartmentDef; specIndex: number }> = (() => {
  const out: Record<string, { department: DepartmentDef; specIndex: number }> = {};
  for (const dept of SHIP_DEPARTMENTS) {
    dept.skillIds.forEach((skillId, idx) => {
      out[skillId] = { department: dept, specIndex: idx + 1 };
    });
  }
  return out;
})();

export interface DeckUnfoldState {
  activeView: ActiveView;
  highestSectorBossCleared: number;
  hullTier: number;
  credits: number;
  ascensionCount: number;
  totalActionsCompleted: number;
  totalEnemiesDefeated: number;
  miningLevel: number;
  strongholdLandedCount: number;
  guidedOnboarding?: {
    miningDone?: boolean;
    combatDone?: boolean;
    marketDone?: boolean;
  };
}

export interface UnlockedBridgeDecks {
  starmap: boolean;
  combat: boolean;
  shipyard: boolean;
  stronghold: boolean;
  cargo: boolean;
  market: boolean;
  missions: boolean;
  codex: boolean;
  ascension: boolean;
}

/**
 * Progressive Unfolding for top-bar bridge decks:
 * Minute 0 starts uncluttered (Combat, Ship Builder, Cargo, Story & Ops),
 * then organically unfolds Market, Star-Map, Codex, Stronghold & Endgame as the campaign progresses.
 */
export function getUnlockedBridgeDecks(st: DeckUnfoldState): UnlockedBridgeDecks {
  const ob = st.guidedOnboarding;
  return {
    combat: true,
    shipyard: true,
    cargo: true,
    missions: true,
    market:
      st.activeView === 'market' ||
      st.highestSectorBossCleared >= 1 ||
      st.miningLevel >= 2 ||
      st.credits >= 150 ||
      Boolean(ob?.miningDone),
    starmap:
      st.activeView === 'starmap' ||
      st.highestSectorBossCleared >= 1 ||
      st.totalEnemiesDefeated >= 1 ||
      st.miningLevel >= 3 ||
      Boolean(ob?.combatDone) ||
      Boolean(ob?.marketDone),
    codex:
      st.activeView === 'codex' ||
      st.highestSectorBossCleared >= 1 ||
      st.totalEnemiesDefeated >= 1 ||
      st.totalActionsCompleted >= 5,
    stronghold:
      st.activeView === 'stronghold' ||
      st.strongholdLandedCount > 0 ||
      st.highestSectorBossCleared >= 1 ||
      st.miningLevel >= 10,
    ascension:
      st.activeView === 'ascension' ||
      st.highestSectorBossCleared >= 3 ||
      st.hullTier >= 3 ||
      st.ascensionCount > 0,
  };
}
