import { SkillProgress } from '../types/game';

export interface DisciplineSignatureDef {
  skillId: string;
  title: string;
  systemTag: 'COMBAT' | 'EXTRACTION' | 'FABRICATION' | 'SCIENCE' | 'FLEET' | 'STRONGHOLD' | 'OFFLINE';
  summary: string;
  keystoneLv50: string;
  formatLiveBonus: (level: number) => string;
}

export interface DisciplineSynergyDef {
  id: string;
  name: string;
  skillA: string;
  skillB: string;
  reqLevel: number;
  bonusLabel: string;
  accent: string;
}

/**
 * 50 UNIQUE SYSTEMIC EFFECTS — ONE FOR EVERY SHIPBOARD DISCIPLINE.
 * Ensures zero filler skills: every single discipline alters a specific ship, boss,
 * crafting, convoy, stronghold, research, or offline mechanic.
 */
export const DISCIPLINE_SIGNATURES: DisciplineSignatureDef[] = [
  // ==================== 1. DEEP-BELT EXTRACTION (5) ====================
  {
    skillId: 'asteroid_mining',
    title: 'Deep-Seam Boring',
    systemTag: 'EXTRACTION',
    summary: 'Expands deposit capacity before veins need re-scanning across all Extraction disciplines.',
    keystoneLv50: 'Rank 50: +4 bonus vein charges on every asteroid & core deposit.',
    formatLiveBonus: (lv) => `+${Math.floor(lv * 0.18) + (lv >= 50 ? 4 : 0)} Vein Capacity`,
  },
  {
    skillId: 'wreckage_salvaging',
    title: 'Precision Hull Stripping',
    systemTag: 'FABRICATION',
    summary: 'Increases alloy recovery when salvaging ship parts in the 3D Hangar.',
    keystoneLv50: 'Rank 50: +10% extra alloy salvage yield from retired & looted parts.',
    formatLiveBonus: (lv) => `+${(Math.min(20, lv * 0.2) + (lv >= 50 ? 10 : 0)).toFixed(0)}% Salvage Alloy Yield`,
  },
  {
    skillId: 'deep_scavenging',
    title: 'Derelict Signal Triangulation',
    systemTag: 'EXTRACTION',
    summary: 'Improves rare bonus salvage drop rates across all skilling operations.',
    keystoneLv50: 'Rank 50: +12% rare bonus drop discovery across all disciplines.',
    formatLiveBonus: (lv) => `+${(lv * 0.22 + (lv >= 50 ? 12 : 0)).toFixed(1)}% Rare Bonus Drops`,
  },
  {
    skillId: 'core_drilling',
    title: 'Seismic Fracture Yield',
    systemTag: 'EXTRACTION',
    summary: 'Boosts Double Output chance on heavy ore & planetary core extraction cycles.',
    keystoneLv50: 'Rank 50: +6% permanent Double Extraction yield.',
    formatLiveBonus: (lv) => `+${(lv * 0.12 + (lv >= 50 ? 6 : 0)).toFixed(1)}% Extraction 2× Chance`,
  },
  {
    skillId: 'graviton_trapping',
    title: 'Singularity Shear Calibration',
    systemTag: 'COMBAT',
    summary: 'Amplifies flagship weapon damage inside Deep-Void S26+ procedural rifts.',
    keystoneLv50: 'Rank 50: +15% Deep-Void Rift damage.',
    formatLiveBonus: (lv) => `+${(lv * 0.35 + (lv >= 50 ? 15 : 0)).toFixed(1)}% Deep-Void Damage`,
  },

  // ==================== 2. ATMOSPHERIC & BIO-HARVEST (5) ====================
  {
    skillId: 'exo_botany',
    title: 'Bio-Gel Potency',
    systemTag: 'COMBAT',
    summary: 'Enriches organic repair gels so patrol auto-repairs & manual field repairs restore more HP.',
    keystoneLv50: 'Rank 50: +6% extra HP restored by patrol & manual repair kits.',
    formatLiveBonus: (lv) => `+${(lv * 0.12 + (lv >= 50 ? 6 : 0)).toFixed(1)}% Repair Kit Potency`,
  },
  {
    skillId: 'ice_harvesting',
    title: 'Cryo-Deflector Cooling',
    systemTag: 'COMBAT',
    summary: 'Feeds cryogenic coolant into emitter coils to accelerate deflector shield recovery.',
    keystoneLv50: 'Rank 50: +8% Shield Regen speed (within tactical cap).',
    formatLiveBonus: (lv) => `+${(lv * 0.18 + (lv >= 50 ? 8 : 0)).toFixed(1)}% Shield Cooling Regen`,
  },
  {
    skillId: 'gas_siphoning',
    title: 'Pressurized Crucible Feed',
    systemTag: 'FABRICATION',
    summary: 'Injects siphoned plasma gases into foundries to speed up Fabrication cycles.',
    keystoneLv50: 'Rank 50: +8% global Fabrication cycle speed.',
    formatLiveBonus: (lv) => `+${(lv * 0.14 + (lv >= 50 ? 8 : 0)).toFixed(1)}% Fabrication Speed`,
  },
  {
    skillId: 'solar_skimming',
    title: 'Corona Capacitor Charge',
    systemTag: 'COMBAT',
    summary: 'Accelerates Combat Overdrive & Skill Hyper-Resonance burst charge buildup.',
    keystoneLv50: 'Rank 50: +12% Overdrive & Resonance charge rate.',
    formatLiveBonus: (lv) => `+${(lv * 0.25 + (lv >= 50 ? 12 : 0)).toFixed(1)}% Burst Charge Rate`,
  },
  {
    skillId: 'nebula_condensing',
    title: 'Long-Drift Autopilot Buffer',
    systemTag: 'OFFLINE',
    summary: 'Stabilizes automated ship cycles while away, boosting offline autopilot yield.',
    keystoneLv50: 'Rank 50: +6% offline autopilot efficiency (on top of base curve).',
    formatLiveBonus: (lv) => `+${(Math.min(10, lv * 0.10) + (lv >= 50 ? 6 : 0)).toFixed(1)}% Offline Yield`,
  },

  // ==================== 3. METALLURGY & ARMAMENTS (5) ====================
  {
    skillId: 'ore_refining',
    title: 'Zero-Slag Crucible',
    systemTag: 'FABRICATION',
    summary: 'Increases feedstock preservation chance across all Fabrication recipes.',
    keystoneLv50: 'Rank 50: +5% permanent material preservation during crafting.',
    formatLiveBonus: (lv) => `+${(lv * 0.10 + (lv >= 50 ? 5 : 0)).toFixed(1)}% Material Preservation`,
  },
  {
    skillId: 'hull_forging',
    title: 'Reinforced Bulkhead Casting',
    systemTag: 'FABRICATION',
    summary: 'Reduces alloy requirements for Flagship Hull Evolutions.',
    keystoneLv50: 'Rank 50: -8% extra alloy cost on Hull Evolution (up to -18% total).',
    formatLiveBonus: (lv) => `-${Math.min(18, Math.round(lv * 0.10) + (lv >= 50 ? 8 : 0))}% Hull Alloy Cost`,
  },
  {
    skillId: 'weaponry_assembly',
    title: 'Masterwork Ordnance Tuning',
    systemTag: 'FABRICATION',
    summary: 'Deterministically amplifies Attack stats on crafted & equipped Weapon parts.',
    keystoneLv50: 'Rank 50: +6% Masterwork boost on equipped Turret/Lance/Missile parts.',
    formatLiveBonus: (lv) => `+${(lv * 0.10 + (lv >= 50 ? 6 : 0)).toFixed(1)}% Weapon Part Power`,
  },
  {
    skillId: 'munitions_synthesis',
    title: 'Directive Cell Conservation',
    systemTag: 'COMBAT',
    summary: 'Chance for active Combat Directives to fire without consuming Photonic Charge Cells.',
    keystoneLv50: 'Rank 50: +12% extra Photonic Cell conservation in combat.',
    formatLiveBonus: (lv) => `${Math.min(40, Math.round(lv * 0.25) + (lv >= 50 ? 12 : 0))}% Cell Save Chance`,
  },
  {
    skillId: 'shield_engineering',
    title: 'Harmonic Emitter Calibration',
    systemTag: 'FABRICATION',
    summary: 'Deterministically boosts Max Shield on equipped Shield & Point-Defense parts.',
    keystoneLv50: 'Rank 50: +6% Masterwork boost on equipped Shield parts.',
    formatLiveBonus: (lv) => `+${(lv * 0.10 + (lv >= 50 ? 6 : 0)).toFixed(1)}% Shield Part Power`,
  },

  // ==================== 4. PROPULSION & ROBOTICS (5) ====================
  {
    skillId: 'thruster_propulsion',
    title: 'Vector Burn Efficiency',
    systemTag: 'FLEET',
    summary: 'Directly accelerates global operation speed across all 50 shipboard disciplines.',
    keystoneLv50: 'Rank 50: +4% permanent global cycle speed.',
    formatLiveBonus: (lv) => `+${((lv - 1) * 0.3 + (lv >= 50 ? 4 : 0)).toFixed(1)}% Global Speed`,
  },
  {
    skillId: 'reactor_physics',
    title: 'Magnetic Flux Amplification',
    systemTag: 'FABRICATION',
    summary: 'Amplifies bonus output from your Internal Hull Reactor Grid modules.',
    keystoneLv50: 'Rank 50: +12% Reactor Grid stat multiplier.',
    formatLiveBonus: (lv) => `+${(lv * 0.20 + (lv >= 50 ? 12 : 0)).toFixed(1)}% Reactor Grid Output`,
  },
  {
    skillId: 'micro_circuitry',
    title: 'Automated Bus Optimization',
    systemTag: 'SCIENCE',
    summary: 'Speeds up Science & Fabrication automation cycles via custom silicon buses.',
    keystoneLv50: 'Rank 50: +7% Science & Fabrication speed.',
    formatLiveBonus: (lv) => `+${(lv * 0.12 + (lv >= 50 ? 7 : 0)).toFixed(1)}% Tech Cycle Speed`,
  },
  {
    skillId: 'robotics_drones',
    title: 'Autonomous Swarm Firmware',
    systemTag: 'FLEET',
    summary: 'Accelerates all deployed Escort Drones running parallel background operations.',
    keystoneLv50: 'Rank 50: +15% parallel Escort Drone efficiency.',
    formatLiveBonus: (lv) => `+${(lv * 0.30 + (lv >= 50 ? 15 : 0)).toFixed(1)}% Drone Efficiency`,
  },
  {
    skillId: 'nanotech_assembly',
    title: 'Self-Weaving Enhance Lattice',
    systemTag: 'FABRICATION',
    summary: 'Increases the stat bonus gained per Enhance Level (+1..+10) on all equipped parts.',
    keystoneLv50: 'Rank 50: +1.5% extra stat scaling per part Enhance Level.',
    formatLiveBonus: (lv) => `+${(lv * 0.025 + (lv >= 50 ? 1.5 : 0)).toFixed(2)}% / Enhance Lv`,
  },

  // ==================== 5. BIO-SYSTEMS & SURVEY (5) ====================
  {
    skillId: 'bio_ration_synthesis',
    title: 'Micro-Dose Auto-Injector',
    systemTag: 'COMBAT',
    summary: 'Grants a chance during patrol combat for Auto-Repair triggers to spare your Repair Kit stock.',
    keystoneLv50: 'Rank 50: +10% extra Repair Kit conservation during patrol farming.',
    formatLiveBonus: (lv) => `${Math.min(28, Math.round(lv * 0.18) + (lv >= 50 ? 10 : 0))}% Patrol Kit Preserve`,
  },
  {
    skillId: 'cryo_chemistry',
    title: 'Supercooled Core Overclock',
    systemTag: 'FABRICATION',
    summary: 'Enables colder reactor tolerances, boosting Reactor Grid & Megastructure efficiency.',
    keystoneLv50: 'Rank 50: +10% Reactor Grid overclock bonus.',
    formatLiveBonus: (lv) => `+${(lv * 0.18 + (lv >= 50 ? 10 : 0)).toFixed(1)}% Cryo Overclock`,
  },
  {
    skillId: 'exo_geology',
    title: 'Rich-Vein Spectral Tagging',
    systemTag: 'STRONGHOLD',
    summary: 'Raises Rich Vein (2×) discovery chance and boosts Stronghold Extractor output.',
    keystoneLv50: 'Rank 50: +5% Rich Vein chance & +10% Stronghold Ore yield.',
    formatLiveBonus: (lv) => `+${(lv * 0.08 + (lv >= 50 ? 5 : 0)).toFixed(1)}% Rich Vein · +${(lv * 0.25).toFixed(0)}% Colony Ore`,
  },
  {
    skillId: 'colony_logistics',
    title: 'Orbital Mass-Driver Cadence',
    systemTag: 'STRONGHOLD',
    summary: 'Increases Planetary Stronghold surface production & Orbital Elevator export speed.',
    keystoneLv50: 'Rank 50: +15% Orbital Export speed across all landed worlds.',
    formatLiveBonus: (lv) => `+${(lv * 0.30 + (lv >= 50 ? 15 : 0)).toFixed(1)}% Stronghold Output`,
  },
  {
    skillId: 'xeno_archaeology',
    title: 'Precursor Vault Extraction',
    systemTag: 'STRONGHOLD',
    summary: 'Multiplies Research Points & Ciphers excavated from Planetary Ancient Vaults.',
    keystoneLv50: 'Rank 50: +20% Ancient Vault excavation rewards.',
    formatLiveBonus: (lv) => `+${(lv * 0.40 + (lv >= 50 ? 20 : 0)).toFixed(0)}% Vault Loot`,
  },

  // ==================== 6. GUNNERY & STRIKE WINGS (5) ====================
  {
    skillId: 'kinetic_ballistics',
    title: 'Depleted-Tungsten Armor Shred',
    systemTag: 'COMBAT',
    summary: 'Trained in battle with Kinetic style. Bypasses hostile armor for crisp hull damage.',
    keystoneLv50: 'Rank 50: +8% armor penetration when firing Kinetic style.',
    formatLiveBonus: (lv) => `+${(lv * 0.12 + (lv >= 50 ? 8 : 0)).toFixed(1)}% Kinetic Armor Pierce`,
  },
  {
    skillId: 'directed_energy',
    title: 'Shield Overload Harmonics',
    systemTag: 'COMBAT',
    summary: 'Trained in battle with Energy style. Amplifies beam damage against hostile shields.',
    keystoneLv50: 'Rank 50: +10% bonus damage vs hostile deflector shields.',
    formatLiveBonus: (lv) => `+${(lv * 0.15 + (lv >= 50 ? 10 : 0)).toFixed(1)}% Shield Melt`,
  },
  {
    skillId: 'ordnance_missiles',
    title: 'Concussive Warhead Salvo',
    systemTag: 'COMBAT',
    summary: 'Trained in battle with Ordnance style. Raises Critical Damage on missile salvos.',
    keystoneLv50: 'Rank 50: +12% Ordnance critical strike multiplier.',
    formatLiveBonus: (lv) => `+${(lv * 0.16 + (lv >= 50 ? 12 : 0)).toFixed(1)}% Ordnance Crit Power`,
  },
  {
    skillId: 'drone_warfare',
    title: 'Combat Wing Synchronization',
    systemTag: 'COMBAT',
    summary: 'Trained in battle with Drone style. Powers up combat swarms & Escort Drone speed.',
    keystoneLv50: 'Rank 50: +10% Escort Drone efficiency across all bays.',
    formatLiveBonus: (lv) => `+${(Math.min(45, lv * 0.5) + (lv >= 50 ? 10 : 0)).toFixed(1)}% Escort Drone Speed`,
  },
  {
    skillId: 'bounty_hunting',
    title: 'Guild Warrant Escalation',
    systemTag: 'COMBAT',
    summary: 'Trained by completing Bounty Contracts. Increases Bounty credit payouts.',
    keystoneLv50: 'Rank 50: +20% bonus Credits on every completed Bounty Contract.',
    formatLiveBonus: (lv) => `+${(lv * 0.45 + (lv >= 50 ? 20 : 0)).toFixed(0)}% Bounty Payouts`,
  },

  // ==================== 7. DEFENSE & TACTICAL BRIDGE (5) ====================
  {
    skillId: 'hull_integrity',
    title: 'Damage-Control Framing',
    systemTag: 'COMBAT',
    summary: 'Trained automatically in battle. Scales Max Flagship Hull HP & structural Armor.',
    keystoneLv50: 'Rank 50: +8% permanent Max Hull HP.',
    formatLiveBonus: (lv) => `+${((lv - 1) * 14).toLocaleString()} Base HP · +${(lv >= 50 ? 8 : 0)}% Mastery`,
  },
  {
    skillId: 'deflector_shields',
    title: 'Aegis Barrier Lattice',
    systemTag: 'COMBAT',
    summary: 'Trained automatically in battle. Expands Max Deflector Shield capacity.',
    keystoneLv50: 'Rank 50: +8% permanent Max Shield.',
    formatLiveBonus: (lv) => `+${((lv - 1) * 9).toLocaleString()} Base Shield · +${(lv >= 50 ? 8 : 0)}% Mastery`,
  },
  {
    skillId: 'evasive_piloting',
    title: 'Slipstream Graze Maneuver',
    systemTag: 'COMBAT',
    summary: 'Trained in battle. Grazes regular hostile volleys (or boss hits while Parry Buff / Defensive Stance is active) for 50% damage.',
    keystoneLv50: 'Rank 50: +3% extra Graze chance & +2% Critical Hit window.',
    formatLiveBonus: (lv) => `${(Math.min(6, lv * 0.06) + (lv >= 50 ? 3 : 0)).toFixed(1)}% Graze Chance`,
  },
  {
    skillId: 'electronic_warfare',
    title: 'Target-Lock Jamming',
    systemTag: 'COMBAT',
    summary: 'Trained during Boss duels. Jams hostile patrols and amplifies Perfect Parry counter-shockwave damage.',
    keystoneLv50: 'Rank 50: +15% Perfect Parry counter-shockwave damage.',
    formatLiveBonus: (lv) => `-${(Math.min(5, lv * 0.05)).toFixed(1)}% Patrol Fire Rate · +${(lv * 0.25 + (lv >= 50 ? 15 : 0)).toFixed(0)}% Parry Counter`,
  },
  {
    skillId: 'tactical_command',
    title: 'Bridge Autopilot Authority',
    systemTag: 'COMBAT',
    summary: 'Unlocks Tactical Autopilot rules (Lv10 Subsystems, Lv25 Weakness, Lv45 Auto-Parry).',
    keystoneLv50: 'Rank 50: All 3 Autopilot rules online + 15% faster Overdrive buildup.',
    formatLiveBonus: (lv) =>
      lv >= 45
        ? '3/3 Autopilot Rules Unlocked'
        : lv >= 25
        ? '2/3 Autopilot (Auto-Parry Lv45)'
        : lv >= 10
        ? '1/3 Autopilot (Weakness Lv25)'
        : 'Next Unlock: Subsystems at Lv10',
  },

  // ==================== 8. ASTROGATION & QUANTUM LAB (5) ====================
  {
    skillId: 'star_cartography',
    title: 'Sector Anomaly Telemetry',
    systemTag: 'SCIENCE',
    summary: 'Boosts Credit & XP payouts from Star-Map Sector Anomalies and Constellation Nodes.',
    keystoneLv50: 'Rank 50: +20% Star-Map Anomaly Credit & XP yield.',
    formatLiveBonus: (lv) => `+${(lv * 0.35 + (lv >= 50 ? 20 : 0)).toFixed(0)}% Anomaly Yield`,
  },
  {
    skillId: 'signal_decryption',
    title: 'Subsystem Vulnerability Decode',
    systemTag: 'COMBAT',
    summary: 'Reveals structural weak points, boosting damage dealt to Boss Subsystems.',
    keystoneLv50: 'Rank 50: +12% extra damage to Boss Shield Core, Weapons & Thrusters.',
    formatLiveBonus: (lv) => `+${(lv * 0.25 + (lv >= 50 ? 12 : 0)).toFixed(1)}% Boss Subsystem DMG`,
  },
  {
    skillId: 'quantum_computing',
    title: 'Heuristic Proficiency Engine',
    systemTag: 'SCIENCE',
    summary: 'Accelerates Operation Proficiency & Crew Expertise accumulation across all 50 disciplines.',
    keystoneLv50: 'Rank 50: +15% Crew Expertise gain rate.',
    formatLiveBonus: (lv) => `+${(lv * 0.35 + (lv >= 50 ? 15 : 0)).toFixed(1)}% Crew Expertise Gain`,
  },
  {
    skillId: 'wormhole_navigation',
    title: 'Sub-Space Corridor Plotting',
    systemTag: 'FLEET',
    summary: 'Shortens round-trip travel time for Trade Convoys & Deep-Space Expeditions.',
    keystoneLv50: 'Rank 50: -8% extra Convoy & Expedition travel time (max -25%).',
    formatLiveBonus: (lv) => `-${Math.min(25, Math.round(lv * 0.17) + (lv >= 50 ? 8 : 0))}% Convoy/Exp Time`,
  },
  {
    skillId: 'warp_mechanics',
    title: 'Hyper-Drive Cycle Compression',
    systemTag: 'FLEET',
    summary: 'Compresses warp spooling, increasing global action speed & combat turn cadence.',
    keystoneLv50: 'Rank 50: +4% permanent global action speed.',
    formatLiveBonus: (lv) => `+${((lv - 1) * 0.25 + (lv >= 50 ? 4 : 0)).toFixed(1)}% Warp Speed`,
  },

  // ==================== 9. TELEMETRY, CREW & READINESS (5) ====================
  {
    skillId: 'ship_maintenance',
    title: 'Automated Drydock Patching',
    systemTag: 'COMBAT',
    summary: 'Automatically restores a portion of Flagship Hull HP after every victorious battle.',
    keystoneLv50: 'Rank 50: +6% extra post-battle hull recovery (up to 18% per kill).',
    formatLiveBonus: (lv) => `+${Math.min(18, Math.round(3 + lv * 0.09) + (lv >= 50 ? 6 : 0))}% Post-Kill Hull Patch`,
  },
  {
    skillId: 'telemetry_radar',
    title: 'Early-Warning Siege Lock',
    systemTag: 'COMBAT',
    summary: 'Detects Boss Siege Strike wind-ups earlier, giving you a wider manual Parry window.',
    keystoneLv50: 'Rank 50: +0.15s extra Boss Siege Strike warning window.',
    formatLiveBonus: (lv) => `+${(Math.min(0.30, lv * 0.003) + (lv >= 50 ? 0.15 : 0)).toFixed(2)}s Boss Parry Window`,
  },
  {
    skillId: 'deep_recon',
    title: 'Long-Range Planetary Sweep',
    systemTag: 'SCIENCE',
    summary: 'Reduces re-scan cooldown timers on Uncharted Mystery Planets.',
    keystoneLv50: 'Rank 50: -10% extra Uncharted Planet cooldown (up to -28%).',
    formatLiveBonus: (lv) => `-${Math.min(28, Math.round(lv * 0.18) + (lv >= 50 ? 10 : 0))}% Planet Cooldown`,
  },
  {
    skillId: 'crew_training',
    title: 'Cross-Deck Cadre Drills',
    systemTag: 'FLEET',
    summary: 'Boosts global Discipline XP earned across every shipboard department.',
    keystoneLv50: 'Rank 50: +8% permanent global Discipline XP.',
    formatLiveBonus: (lv) => `+${((lv - 1) * 0.5 + (lv >= 50 ? 8 : 0)).toFixed(1)}% Global XP`,
  },
  {
    skillId: 'research_lab',
    title: 'Directorate Grant Multiplier',
    systemTag: 'SCIENCE',
    summary: 'Generates bonus Research Points (RP) on Science cycles and boosts global XP.',
    keystoneLv50: 'Rank 50: +20% bonus RP earned from Science operations.',
    formatLiveBonus: (lv) => `+${(lv * 0.40 + (lv >= 50 ? 20 : 0)).toFixed(0)}% Research Points`,
  },

  // ==================== 10. COMMERCE & CITADEL CORPS (5) ====================
  {
    skillId: 'trade_brokerage',
    title: 'Galactic Clearinghouse Margin',
    systemTag: 'FLEET',
    summary: 'Raises profit margins on Automated Trade Convoys & Logistics auto-sell routes.',
    keystoneLv50: 'Rank 50: +8% extra Trade Convoy & Logistics profit.',
    formatLiveBonus: (lv) => `+${(Math.min(65, lv * 0.7) + (lv >= 50 ? 8 : 0)).toFixed(1)}% Trade Margin`,
  },
  {
    skillId: 'cargo_logistics',
    title: 'Sub-Space Freight Compression',
    systemTag: 'OFFLINE',
    summary: 'Expands Offline Cargo Bay item stack caps and accelerates automated freight routes.',
    keystoneLv50: 'Rank 50: +25% Offline Cargo Bay stack capacity.',
    formatLiveBonus: (lv) => `+${Math.round(lv * 0.8 + (lv >= 50 ? 25 : 0))}% Offline Cargo Cap`,
  },
  {
    skillId: 'smuggler_interception',
    title: 'Contraband Escort Bounty',
    systemTag: 'FLEET',
    summary: 'Grants Trade Convoys a chance to seize bonus Salvage Scrap or refined alloys on docking.',
    keystoneLv50: 'Rank 50: +10% bonus contraband cargo chance per convoy run.',
    formatLiveBonus: (lv) => `${Math.min(35, Math.round(lv * 0.25) + (lv >= 50 ? 10 : 0))}% Bonus Convoy Cargo`,
  },
  {
    skillId: 'fleet_diplomacy',
    title: 'Outpost Guild Charter',
    systemTag: 'FLEET',
    summary: 'Accelerates Outpost Standing gains across all 4 Barter Guilds for faster rank discounts.',
    keystoneLv50: 'Rank 50: +20% Outpost Standing earned from barters, contracts & convoys.',
    formatLiveBonus: (lv) => `+${(lv * 0.50 + (lv >= 50 ? 20 : 0)).toFixed(0)}% Guild Standing`,
  },
  {
    skillId: 'citadel_construction',
    title: 'Orbital Prefab Logistics',
    systemTag: 'STRONGHOLD',
    summary: 'Reduces Credit construction costs for Planetary Stronghold buildings & Megastructures.',
    keystoneLv50: 'Rank 50: -6% extra Stronghold & Megastructure Credit cost (max -18%).',
    formatLiveBonus: (lv) => `-${Math.min(18, Math.round(lv * 0.12) + (lv >= 50 ? 6 : 0))}% Citadel Cost`,
  },
];

export const DISCIPLINE_SIGNATURE_MAP: Record<string, DisciplineSignatureDef> = Object.fromEntries(
  DISCIPLINE_SIGNATURES.map((d) => [d.skillId, d])
);

/** 12 Cross-Discipline Synergies linking Departments into one living ecosystem. */
export const DISCIPLINE_SYNERGIES: DisciplineSynergyDef[] = [
  {
    id: 'syn_hot_crucible',
    name: 'Hot Crucible Link',
    skillA: 'asteroid_mining',
    skillB: 'ore_refining',
    reqLevel: 15,
    bonusLabel: '+6% Double Output on Mining & Refining',
    accent: '#f59e0b',
  },
  {
    id: 'syn_living_sealant',
    name: 'Living Hull Sealant',
    skillA: 'exo_botany',
    skillB: 'bio_ration_synthesis',
    reqLevel: 15,
    bonusLabel: '+18% Repair Kit Healing Potency',
    accent: '#34d399',
  },
  {
    id: 'syn_early_warning',
    name: 'Early-Warning Lock',
    skillA: 'telemetry_radar',
    skillB: 'electronic_warfare',
    reqLevel: 20,
    bonusLabel: '+0.40s Boss Siege Strike Parry Window',
    accent: '#22d3ee',
  },
  {
    id: 'syn_cryo_overclock',
    name: 'Cryo-Overclocked Core',
    skillA: 'cryo_chemistry',
    skillB: 'reactor_physics',
    reqLevel: 20,
    bonusLabel: '+15% Internal Hull Reactor Grid Bonuses',
    accent: '#38bdf8',
  },
  {
    id: 'syn_armed_freight',
    name: 'Armed Freighters',
    skillA: 'trade_brokerage',
    skillB: 'smuggler_interception',
    reqLevel: 20,
    bonusLabel: '+12% Automated Trade Convoy Profit',
    accent: '#f6c445',
  },
  {
    id: 'syn_swarm_sync',
    name: 'Autonomous Swarm Sync',
    skillA: 'drone_warfare',
    skillB: 'robotics_drones',
    reqLevel: 20,
    bonusLabel: '+15% Escort Drone Speed across all bays',
    accent: '#10b981',
  },
  {
    id: 'syn_deep_survey',
    name: 'Deep-Core Spectral Survey',
    skillA: 'exo_geology',
    skillB: 'core_drilling',
    reqLevel: 20,
    bonusLabel: '+6% Rich Vein (2×) Discovery Chance',
    accent: '#fbbf24',
  },
  {
    id: 'syn_slipstream_atlas',
    name: 'Slipstream Atlas',
    skillA: 'star_cartography',
    skillB: 'wormhole_navigation',
    reqLevel: 25,
    bonusLabel: '-10% Convoy & Expedition Travel Time',
    accent: '#a855f7',
  },
  {
    id: 'syn_aegis_bulkhead',
    name: 'Aegis Bulkhead Forge',
    skillA: 'hull_forging',
    skillB: 'shield_engineering',
    reqLevel: 25,
    bonusLabel: '+6% Equipped Shield Part Power',
    accent: '#60a5fa',
  },
  {
    id: 'syn_subspace_hauler',
    name: 'Sub-Space Cargo Compression',
    skillA: 'cargo_logistics',
    skillB: 'nebula_condensing',
    reqLevel: 25,
    bonusLabel: '+30% Offline Cargo Bay Capacity',
    accent: '#34d399',
  },
  {
    id: 'syn_precursor_archive',
    name: 'Precursor Archive Sync',
    skillA: 'xeno_archaeology',
    skillB: 'signal_decryption',
    reqLevel: 30,
    bonusLabel: '+15% Boss Subsystem DMG & Vault Loot',
    accent: '#c084fc',
  },
  {
    id: 'syn_sovereign_logistics',
    name: 'Sovereign Charter Corps',
    skillA: 'fleet_diplomacy',
    skillB: 'citadel_construction',
    reqLevel: 30,
    bonusLabel: '-8% Stronghold & Megastructure Credits',
    accent: '#fb923c',
  },
];

export interface ComputedDisciplineEffects {
  activeSynergyIds: string[];
  // Combat & Boss
  bossWarningBonusSec: number;
  subsystemDmgMult: number;
  bossAttackSlowPct: number;
  evadeGrazeChance: number;
  repairHealMult: number;
  repairPreserveChance: number;
  postBattleHealPct: number;
  overdriveChargeMult: number;
  directiveSaveChance: number;
  bountyRewardMult: number;
  deepVoidDmgMult: number;
  parryCounterBonusPct: number;
  // Extraction & Fabrication
  veinCapBonus: number;
  richVeinBonusChance: number;
  extractionDoubleBonus: number;
  rareBonusDropMult: number;
  fabSpeedBonus: number;
  fabPreserveBonus: number;
  hullAlloyDiscountPct: number;
  salvageAlloyBonusPct: number;
  weaponPartBonusPct: number;
  shieldPartBonusPct: number;
  reactorGridMult: number;
  enhanceScalingAdd: number;
  // Science, Fleet, Stronghold & Offline
  masteryXpBonusPct: number;
  researchPointMult: number;
  anomalyRewardMult: number;
  planetCooldownMult: number;
  voyageTimeMult: number;
  droneSpeedBonus: number;
  convoyProfitBonus: number;
  convoyBonusCargoChance: number;
  standingGainMult: number;
  strongholdOutputMult: number;
  vaultLootMult: number;
  citadelCostMult: number;
  offlineYieldBonusPct: number;
  offlineCargoBonusPct: number;
}

export function computeDisciplineEffects(skills: Record<string, Pick<SkillProgress, 'level'>>): ComputedDisciplineEffects {
  const lv = (id: string) => Math.max(1, skills[id]?.level ?? 1);
  const k50 = (id: string) => (lv(id) >= 50 ? 1 : 0);

  const activeSynergyIds: string[] = [];
  for (const syn of DISCIPLINE_SYNERGIES) {
    if (lv(syn.skillA) >= syn.reqLevel && lv(syn.skillB) >= syn.reqLevel) {
      activeSynergyIds.push(syn.id);
    }
  }
  const hasSyn = (id: string) => activeSynergyIds.includes(id);

  return {
    activeSynergyIds,
    // Combat & Boss (tactfully bounded so Boss balance stays tense across S01-S25)
    bossWarningBonusSec: Math.min(0.30, lv('telemetry_radar') * 0.003) + k50('telemetry_radar') * 0.15 + (hasSyn('syn_early_warning') ? 0.15 : 0),
    subsystemDmgMult: 1 + lv('signal_decryption') * 0.0015 + k50('signal_decryption') * 0.06 + (hasSyn('syn_precursor_archive') ? 0.08 : 0),
    bossAttackSlowPct: Math.min(0.05, lv('electronic_warfare') * 0.0005),
    evadeGrazeChance: Math.min(0.06, lv('evasive_piloting') * 0.0006) + k50('evasive_piloting') * 0.03,
    repairHealMult: 1 + lv('exo_botany') * 0.0012 + k50('exo_botany') * 0.06 + (hasSyn('syn_living_sealant') ? 0.08 : 0),
    repairPreserveChance: Math.min(0.28, lv('bio_ration_synthesis') * 0.0018 + k50('bio_ration_synthesis') * 0.10),
    postBattleHealPct: Math.min(0.18, 0.03 + lv('ship_maintenance') * 0.0009 + k50('ship_maintenance') * 0.06),
    overdriveChargeMult: 1 + lv('solar_skimming') * 0.0025 + k50('solar_skimming') * 0.12 + k50('tactical_command') * 0.15,
    directiveSaveChance: Math.min(0.40, lv('munitions_synthesis') * 0.0025 + k50('munitions_synthesis') * 0.12),
    bountyRewardMult: 1 + lv('bounty_hunting') * 0.0045 + k50('bounty_hunting') * 0.20,
    deepVoidDmgMult: 1 + lv('graviton_trapping') * 0.0035 + k50('graviton_trapping') * 0.15,
    parryCounterBonusPct: lv('electronic_warfare') * 0.0025 + k50('electronic_warfare') * 0.15,
    // Extraction & Fabrication
    veinCapBonus: Math.floor(lv('asteroid_mining') * 0.18) + k50('asteroid_mining') * 4,
    richVeinBonusChance: lv('exo_geology') * 0.0008 + k50('exo_geology') * 0.05 + (hasSyn('syn_deep_survey') ? 0.06 : 0),
    extractionDoubleBonus: lv('core_drilling') * 0.0012 + k50('core_drilling') * 0.06 + (hasSyn('syn_hot_crucible') ? 0.06 : 0),
    rareBonusDropMult: 1 + lv('deep_scavenging') * 0.0022 + k50('deep_scavenging') * 0.12,
    fabSpeedBonus: lv('gas_siphoning') * 0.0014 + k50('gas_siphoning') * 0.08 + lv('micro_circuitry') * 0.0012 + k50('micro_circuitry') * 0.07,
    fabPreserveBonus: Math.min(0.22, lv('ore_refining') * 0.001 + k50('ore_refining') * 0.05),
    hullAlloyDiscountPct: Math.min(0.18, lv('hull_forging') * 0.001 + k50('hull_forging') * 0.08),
    salvageAlloyBonusPct: Math.min(0.30, lv('wreckage_salvaging') * 0.002 + k50('wreckage_salvaging') * 0.10),
    weaponPartBonusPct: lv('weaponry_assembly') * 0.001 + k50('weaponry_assembly') * 0.06,
    shieldPartBonusPct: lv('shield_engineering') * 0.001 + k50('shield_engineering') * 0.06 + (hasSyn('syn_aegis_bulkhead') ? 0.06 : 0),
    reactorGridMult: 1 + lv('reactor_physics') * 0.002 + k50('reactor_physics') * 0.12 + lv('cryo_chemistry') * 0.0018 + k50('cryo_chemistry') * 0.10 + (hasSyn('syn_cryo_overclock') ? 0.15 : 0),
    enhanceScalingAdd: lv('nanotech_assembly') * 0.00025 + k50('nanotech_assembly') * 0.015,
    // Science, Fleet, Stronghold & Offline
    masteryXpBonusPct: lv('quantum_computing') * 0.0035 + k50('quantum_computing') * 0.15,
    researchPointMult: 1 + lv('research_lab') * 0.004 + k50('research_lab') * 0.20,
    anomalyRewardMult: 1 + lv('star_cartography') * 0.0035 + k50('star_cartography') * 0.20,
    planetCooldownMult: Math.max(0.72, 1 - lv('deep_recon') * 0.0018 - k50('deep_recon') * 0.10),
    voyageTimeMult: Math.max(0.70, 1 - lv('wormhole_navigation') * 0.0017 - k50('wormhole_navigation') * 0.08 - (hasSyn('syn_slipstream_atlas') ? 0.10 : 0)),
    droneSpeedBonus: lv('robotics_drones') * 0.003 + k50('robotics_drones') * 0.15 + k50('drone_warfare') * 0.10 + (hasSyn('syn_swarm_sync') ? 0.15 : 0),
    convoyProfitBonus: k50('trade_brokerage') * 0.08 + (hasSyn('syn_armed_freight') ? 0.12 : 0),
    convoyBonusCargoChance: Math.min(0.35, lv('smuggler_interception') * 0.0025 + k50('smuggler_interception') * 0.10),
    standingGainMult: 1 + lv('fleet_diplomacy') * 0.005 + k50('fleet_diplomacy') * 0.20,
    strongholdOutputMult: 1 + lv('colony_logistics') * 0.003 + k50('colony_logistics') * 0.15 + lv('exo_geology') * 0.0025,
    vaultLootMult: 1 + lv('xeno_archaeology') * 0.004 + k50('xeno_archaeology') * 0.20 + (hasSyn('syn_precursor_archive') ? 0.15 : 0),
    citadelCostMult: Math.max(0.75, 1 - Math.min(0.18, lv('citadel_construction') * 0.0012 + k50('citadel_construction') * 0.06) - (hasSyn('syn_sovereign_logistics') ? 0.08 : 0)),
    offlineYieldBonusPct: Math.min(0.16, lv('nebula_condensing') * 0.001 + k50('nebula_condensing') * 0.06),
    offlineCargoBonusPct: lv('cargo_logistics') * 0.008 + k50('cargo_logistics') * 0.25 + (hasSyn('syn_subspace_hauler') ? 0.30 : 0),
  };
}

let cachedSkillsRef: Record<string, Pick<SkillProgress, 'level'>> | null = null;
let cachedLevels: Record<string, number> | null = null;
let cachedEffects: ComputedDisciplineEffects | null = null;

/** Fast memoized discipline effect evaluator — only recomputes when any discipline's level actually changes. */
export function computeDisciplineEffectsCached(skills: Record<string, Pick<SkillProgress, 'level'>>): ComputedDisciplineEffects {
  if (skills === cachedSkillsRef && cachedEffects) return cachedEffects;
  if (cachedLevels && cachedEffects) {
    let changed = false;
    for (const k in skills) {
      if ((skills[k]?.level ?? 1) !== cachedLevels[k]) {
        changed = true;
        break;
      }
    }
    if (!changed) {
      cachedSkillsRef = skills;
      return cachedEffects;
    }
  }
  const nextLevels: Record<string, number> = {};
  for (const k in skills) nextLevels[k] = skills[k]?.level ?? 1;
  cachedSkillsRef = skills;
  cachedLevels = nextLevels;
  cachedEffects = computeDisciplineEffects(skills);
  return cachedEffects;
}

export function getSynergiesForSkill(skillId: string): DisciplineSynergyDef[] {
  return DISCIPLINE_SYNERGIES.filter((s) => s.skillA === skillId || s.skillB === skillId);
}

/** Alloy actually consumed by a Hull Evolution after the Hull Forging discount (never below 1 when the base cost is positive). */
export function getDiscountedHullAlloyCost(baseCost: number, fx: Pick<ComputedDisciplineEffects, 'hullAlloyDiscountPct'>): number {
  if (baseCost <= 0) return 0;
  return Math.max(1, Math.ceil(baseCost * (1 - fx.hullAlloyDiscountPct)));
}
