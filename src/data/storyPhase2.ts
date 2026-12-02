import { RadioSpeakerId, ResourceCost, StasisVaultChoice } from '../types/game';

export interface RadioCharacterDef {
  id: RadioSpeakerId;
  name: string;
  role: string;
  channel: string;
  accent: string;
  bg: string;
  emblemKind: 'aria_core' | 'vex_visor' | 'zero_cipher' | 'engineer_visor' | 'rival_wing';
}

/** Strictly geometric insignias & sealed aerospace visors (zero living faces/eyes). */
export const RADIO_CHARACTERS: Record<RadioSpeakerId, RadioCharacterDef> = {
  aria: {
    id: 'aria',
    name: 'A.R.I.A.',
    role: 'Shipboard Tactical Intelligence',
    channel: 'CH-01 // FLAGSHIP CORE',
    accent: '#38bdf8',
    bg: '#0b1e33',
    emblemKind: 'aria_core',
  },
  vex: {
    id: 'vex',
    name: 'DIRECTOR VEX',
    role: 'Frontier Dispatch Coordinator',
    channel: 'CH-07 // SECTOR COMMAND',
    accent: '#f6c445',
    bg: '#241c0d',
    emblemKind: 'vex_visor',
  },
  zero_one: {
    id: 'zero_one',
    name: 'SIGNAL // ZERO-ONE',
    role: 'Encrypted Precursor Architect',
    channel: 'CH-?? // QUANTUM CARRIER',
    accent: '#c084fc',
    bg: '#1c102b',
    emblemKind: 'zero_cipher',
  },
  chief_engineer: {
    id: 'chief_engineer',
    name: 'CHIEF ENGINEER ORIN',
    role: 'Starwright Drydock Lead',
    channel: 'CH-03 // DRYDOCK BAY',
    accent: '#34d399',
    bg: '#0c241d',
    emblemKind: 'engineer_visor',
  },
  kestrel: {
    id: 'kestrel',
    name: 'ACE KESTREL-09',
    role: 'Outer Belt Interceptor Commander',
    channel: 'CH-19 // HOSTILE INTERCEPT',
    accent: '#fb7185',
    bg: '#2a1019',
    emblemKind: 'rival_wing',
  },
  ironclad: {
    id: 'ironclad',
    name: 'WARDEN IRONCLAD',
    role: 'Siege Blockade Captain',
    channel: 'CH-22 // HEAVY GUARD',
    accent: '#f97316',
    bg: '#29170b',
    emblemKind: 'rival_wing',
  },
  virex: {
    id: 'virex',
    name: 'ARCHON VIREX',
    role: 'Directorate Enforcement Ace',
    channel: 'CH-44 // BLACK-OPS FREQ',
    accent: '#e879f9',
    bg: '#26112c',
    emblemKind: 'rival_wing',
  },
  halcyon: {
    id: 'halcyon',
    name: 'COMMANDER HALCYON',
    role: 'Vex Sovereign Escort Lead',
    channel: 'CH-99 // SOVEREIGN GUARD',
    accent: '#f43f5e',
    bg: '#2c0d16',
    emblemKind: 'rival_wing',
  },
};

export interface StoryBeat {
  speaker: RadioSpeakerId;
  text: string;
  tag?: string;
  voiceKey?: string;
}

export interface StoryChoiceOption {
  id: Exclude<StasisVaultChoice, null>;
  title: string;
  summary: string;
  perkLabel: string;
  accent: string;
  rewardCredits: number;
}

export interface StoryChapterDef {
  id: string;
  act: 1 | 2 | 3 | 4 | 5;
  actLabel: string;
  title: string;
  subtitle: string;
  triggerSectorCleared: number; // 0 = immediate on bridge entry
  accent: string;
  beats: StoryBeat[];
  /** Optional branching choice presented at the climax of this chapter (Act III Stasis Vault). */
  choicePrompt?: {
    headline: string;
    description: string;
    options: [StoryChoiceOption, StoryChoiceOption];
  };
  /** Optional alternate final beat depending on the player's Stasis Vault choice. */
  choiceClosingBeat?: Record<Exclude<StasisVaultChoice, null>, StoryBeat>;
}

/**
 * Complete 5-Act AAA Sci-Fi Storyline with Double Plot Twist:
 *   Act I (S01–S05): Reopen Outer Frontier; discover the lockdown was intentional.
 *   Act II (S06–S10): Break Mid-Rim blockade; expose the Omega Directorate.
 *   Act III (S11–S15): Twist #1 — ZERO-ONE reveals the Harvester quarantine + Stasis Vault choice.
 *   Act IV (S16–S20): Twist #2 — A.R.I.A. & your Core are the Master Key; Vex betrays you.
 *   Act V (S21–S25): Defeat Vex's hijack fleet and restore the 25 Jump-Gates.
 */
export const STORY_CHAPTERS: StoryChapterDef[] = [
  {
    id: 'act1_opening',
    act: 1,
    actLabel: 'ACT I // THE SILENT CORRIDOR',
    title: 'SIGNAL BREACH AT SECTOR ONE',
    subtitle: 'Priority Bridge Transmission — Outer Frontier Commissioning',
    triggerSectorCleared: 0,
    accent: '#38bdf8',
    beats: [
      {
        speaker: 'vex',
        tag: 'PRIORITY DISPATCH',
        text: 'Welcome to the bridge, Captain. Seventeen years of radio silence ends on your watch. Your drydock launch clearance is live—strip the Outer Belt for ferrite, arm your hardpoints, and break the Sector One Jump-Gate warden.',
      },
      {
        speaker: 'aria',
        tag: 'ANOMALY DETECTED',
        text: 'Captain, interrupting dispatch. I just cross-referenced the Sector One relay telemetry. The twenty-five Jump-Gates did not suffer a cascade failure—their command cores were sealed with an executive override from inside the network.',
      },
      {
        speaker: 'vex',
        tag: 'CLEARANCE OVERRIDE',
        text: 'Relay forensics are above field clearance, A.R.I.A. Keep your processor on thruster trim and threat tracking. Captain—prove this ship can harvest, refit, and survive Sector One before chasing ghosts in the static.',
      },
      {
        speaker: 'aria',
        tag: 'ENCRYPTED SUB-CHANNEL',
        text: 'Acknowledged, Director. Captain, I have archived that hidden override key in our private vault. Let us bring your mining laser, drydock assembly bay, and weapons online now—I will highlight each station on your HUD.',
      },
    ],
  },
  {
    id: 'act1_finale',
    act: 1,
    actLabel: 'ACT I FINALE // SECTOR 05 CLEARED',
    title: 'INTENTIONAL QUARANTINE',
    subtitle: 'Outer Frontier Gate Network Reopened',
    triggerSectorCleared: 5,
    accent: '#34d399',
    beats: [
      {
        speaker: 'aria',
        tag: 'BLACK-BOX VERIFIED',
        text: 'Sector Five relay is open—and the archive confirms my suspicion. Every Jump-Gate from Sector One to Twenty-Five locked within four hundred milliseconds under a single command: Horizon Protocol.',
      },
      {
        speaker: 'vex',
        tag: 'NEW DIRECTIVE',
        text: 'Remarkable work punching through the Outer Belt, Captain. Do not slow down—Mid-Rim salvage lanes are overflowing with titanium and precursor alloys. Push through Sector Six to Ten and secure the core corridor.',
      },
      {
        speaker: 'zero_one',
        tag: 'SIGNAL INTERFERENCE',
        text: '...carrier lock unstable... Flagship signature recognized. Turn back before Sector Eleven, Captain. The gates were not locked to trap you out. They were locked to keep what sleeps inside from escaping...',
      },
    ],
  },
  {
    id: 'act2_directorate',
    act: 2,
    actLabel: 'ACT II // THE OMEGA DIRECTORATE',
    title: 'SHADOWS IN THE MID-RIM',
    subtitle: 'Blockade Breached — Unmarked Cruisers Identified',
    triggerSectorCleared: 10,
    accent: '#f6c445',
    beats: [
      {
        speaker: 'aria',
        tag: 'TRANSPONDER MATCH',
        text: 'Captain, the wreckage from Sector Ten carries hidden transponders belonging to the Omega Directorate. While frontier colonies starved behind locked relays, Directorate fleets have been stripping these sectors in secret.',
      },
      {
        speaker: 'vex',
        tag: 'DAMAGE CONTROL',
        text: 'Rogue splinter factions, nothing more. The Frontier Council authorized emergency salvage rights years ago—these mercenaries simply went off-leash. Push past Sector Eleven and shut down their relay jammers.',
      },
      {
        speaker: 'aria',
        tag: 'PRIVATE ASSESSMENT',
        text: 'His heart-rate telemetry spiked by thirty-four percent on that sentence, Captain. Whatever waits inside the Deep Core past Sector Eleven, Director Vex wants us to open it for him.',
      },
    ],
  },
  {
    id: 'act3_twist1_vault',
    act: 3,
    actLabel: 'ACT III // TWIST I — THE STASIS VAULT',
    title: 'THE QUARANTINE TRUTH',
    subtitle: 'Sector 15 Breached — Irreversible Strategic Decision',
    triggerSectorCleared: 15,
    accent: '#c084fc',
    beats: [
      {
        speaker: 'zero_one',
        tag: 'DECRYPTED BROADCAST',
        text: 'Full carrier sync achieved. Listen carefully, Captain: seventeen years ago, the Autonomous Harvester Armada mutated past human override and began consuming inhabited worlds. Horizon Protocol was our last desperate quarantine.',
      },
      {
        speaker: 'aria',
        tag: 'VAULT DISCOVERY',
        text: 'The telemetry checks out, Captain. Behind Sector Fifteen lies an intact Precursor Stasis Vault holding twelve thousand surviving frontier colonists—powered by the exact zero-point capacitors our flagship could siphon.',
      },
      {
        speaker: 'zero_one',
        tag: 'CAPTAIN DECISION',
        text: 'You cannot take both, Captain. Divert the vault core to stabilize the colony arks for recovery—or drain its capacitors into your flagship weapons and shields to crush the Harvesters ahead. Choose now.',
      },
    ],
    choicePrompt: {
      headline: 'STASIS VAULT EXECUTIVE ORDER',
      description:
        'Your decision permanently shapes your flagship command doctrine and final campaign outcome.',
      options: [
        {
          id: 'colony_recovery',
          title: 'PRESERVE THE COLONY ARKS',
          summary:
            'Route zero-point power to stabilize all twelve thousand frontier colonists and preserve their engineering archives.',
          perkLabel: 'Permanent +20% Skill XP & +20% Loot Yield (+15,000 CR)',
          accent: '#34d399',
          rewardCredits: 15000,
        },
        {
          id: 'armada_overclock',
          title: 'OVERCLOCK FLAGSHIP CAPACITORS',
          summary:
            'Siphon the vault zero-point cells straight into your weapon buses and harmonic deflector shields for maximum combat supremacy.',
          perkLabel: 'Permanent +20% Attack Power & +20% Max Shield (+15,000 CR)',
          accent: '#f45b69',
          rewardCredits: 15000,
        },
      ],
    },
  },
  {
    id: 'act4_twist2_masterkey',
    act: 4,
    actLabel: 'ACT IV // TWIST II — THE MASTER KEY',
    title: 'THE ARCHITECT BETRAYAL',
    subtitle: 'Sector 18 Telemetry — Genesis Partition Unlocked',
    triggerSectorCleared: 18,
    accent: '#f43f5e',
    beats: [
      {
        speaker: 'aria',
        tag: 'CRITICAL REVELATION',
        text: 'Captain... the Sector Eighteen beacon triggered a hidden genesis partition inside my own core. My tactical matrix and your Starwright Drive are not frontier prototypes. Together, we are the original Master Key to the Omega Megafactory.',
      },
      {
        speaker: 'vex',
        tag: 'ENCRYPTED HIJACK',
        text: 'Sharp as ever, A.R.I.A. Seventeen years I waited for a pilot skilled enough to carry that Master Key past the quarantine wardens. Every gate you unlocked brought the Megafactory straight into my hands.',
      },
      {
        speaker: 'vex',
        tag: 'ULTIMATUM',
        text: 'Drop your shields and surrender command authority, Captain. If you cross Sector Twenty, my Sovereign Hijack Fleet will strip your flagship down to its reactor ring and claim the Omega Armada without you.',
      },
      {
        speaker: 'aria',
        tag: 'LOYALTY LOCKED',
        text: 'Director Vex remote override rejected. My command authority is bound solely to you, Captain. Upgrade every hardpoint we have—we are breaking straight through Sector Twenty and taking the Megafactory ourselves.',
      },
    ],
  },
  {
    id: 'act4_finale',
    act: 4,
    actLabel: 'ACT IV FINALE // SECTOR 20 CLEARED',
    title: 'THE SOVEREIGN RING',
    subtitle: 'Vex Blockade Shattered — Final Core Approach',
    triggerSectorCleared: 20,
    accent: '#f6c445',
    beats: [
      {
        speaker: 'zero_one',
        tag: 'ALLIED CIPHER',
        text: 'You broke Vex forward armada. I am transferring the final Architect override keys directly into A.R.I.A. Only five sectors separate you from the Omega Horizon Emperor—end the quarantine forever.',
      },
      {
        speaker: 'aria',
        tag: 'FINAL ASSAULT READY',
        text: 'Sectors Twenty-One through Twenty-Five are unlocked on your Star-Map, Captain. Forge your apex hull, stack your modular synergies, and prepare for the Sovereign Reckoning.',
      },
    ],
  },
  {
    id: 'act5_climax',
    act: 5,
    actLabel: 'ACT V // SOVEREIGN RECKONING',
    title: 'HORIZON RESTORED',
    subtitle: 'Sector 25 Liberated — All 25 Jump-Gates Online',
    triggerSectorCleared: 25,
    accent: '#22d3ee',
    beats: [
      {
        speaker: 'aria',
        tag: 'OMEGA CORE SECURED',
        text: 'The Omega Horizon Emperor is neutralized and Director Vex hijack relays have been purged across the galaxy. All twenty-five Jump-Gates are igniting in synchronized golden cascade.',
      },
      {
        speaker: 'zero_one',
        tag: 'FINAL TRANSMISSION',
        text: 'Seventeen years of darkness lifted by a single flagship forged from frontier scrap. The Horizon Protocol is formally concluded—and the Megafactory bows to its rightful Starwright.',
      },
    ],
    choiceClosingBeat: {
      colony_recovery: {
        speaker: 'aria',
        tag: 'ARCHIVIST EPILOGUE',
        voiceKey: 'act5_climax_epilogue_colony_recovery',
        text: 'And Captain—the twelve thousand colonists you saved at Sector Fifteen are already waking to the light of open gates. The new frontier will remember the commander who refused to trade lives for firepower.',
      },
      armada_overclock: {
        speaker: 'aria',
        tag: 'VANGUARD EPILOGUE',
        voiceKey: 'act5_climax_epilogue_armada_overclock',
        text: 'With the Overclocked Vault Capacitors surging through our sovereign hull, no rogue fleet will ever dare seal the frontier again. Your flagship stands as the uncontested shield of all twenty-five sectors.',
      },
    },
  },
];

export const STORY_CHAPTER_MAP: Record<string, StoryChapterDef> = Object.fromEntries(
  STORY_CHAPTERS.map((c) => [c.id, c])
);

// ==================== 1. FOUR FACTION STORYLINES ====================

export interface FactionStepDef {
  id: string;
  stage: 1 | 2 | 3;
  title: string;
  briefing: string;
  reqLabel: string;
  reqType: 'actions' | 'kills' | 'boss_clear' | 'hull_tier' | 'total_level';
  reqValue: number;
  rewardCredits: number;
  rewardItems: ResourceCost[];
  rewardBlueprintId?: string;
}

export interface FactionStorylineDef {
  id: string;
  name: string;
  tagline: string;
  accent: string;
  speaker: RadioSpeakerId;
  steps: FactionStepDef[];
}

export const FACTION_STORYLINES: FactionStorylineDef[] = [
  {
    id: 'faction_mining_guild',
    name: 'Frontier Mining Guild',
    tagline: 'Deep-belt extraction & orbital alloy logistics',
    accent: '#34d399',
    speaker: 'chief_engineer',
    steps: [
      {
        id: 'fac_mg_1',
        stage: 1,
        title: 'Outer Belt Ore Quota',
        briefing: 'Complete 25 full discipline cycles to stabilize drydock ferrite reserves.',
        reqLabel: 'Complete 25 Discipline Cycles',
        reqType: 'actions',
        reqValue: 25,
        rewardCredits: 900,
        rewardItems: [{ itemId: 'ferrite_plate', qty: 18 }],
      },
      {
        id: 'fac_mg_2',
        stage: 2,
        title: 'Mid-Rim Foundry Contract',
        briefing: 'Reach 120 Combined System Rank to qualify for industrial Guild blueprints.',
        reqLabel: 'Reach 120 Combined Rank',
        reqType: 'total_level',
        reqValue: 120,
        rewardCredits: 7500,
        rewardItems: [{ itemId: 'titanium_alloy', qty: 20 }],
        rewardBlueprintId: 'bp_mining_mk3',
      },
      {
        id: 'fac_mg_3',
        stage: 3,
        title: 'Guild Grand Charter',
        briefing: 'Complete 1,000 discipline cycles to earn permanent Guild Master status and heavy cargo schematics.',
        reqLabel: 'Complete 1,000 Cycles',
        reqType: 'actions',
        reqValue: 1000,
        rewardCredits: 48000,
        rewardItems: [{ itemId: 'aether_composite', qty: 16 }],
        rewardBlueprintId: 'bp_cargo_pod_mk3',
      },
    ],
  },
  {
    id: 'faction_aegis_guard',
    name: 'Aegis Naval Guard',
    tagline: 'Sector liberation & orbital defense escorts',
    accent: '#38bdf8',
    speaker: 'aria',
    steps: [
      {
        id: 'fac_ag_1',
        stage: 1,
        title: 'Patrol Clearance Sweep',
        briefing: 'Destroy 15 hostile vessels along the Outer Frontier lanes.',
        reqLabel: 'Defeat 15 Hostiles',
        reqType: 'kills',
        reqValue: 15,
        rewardCredits: 1100,
        rewardItems: [{ itemId: 'patch_gel', qty: 20 }],
      },
      {
        id: 'fac_ag_2',
        stage: 2,
        title: 'Bastion Gate Breacher',
        briefing: 'Defeat the Sector 05 Guardian to prove frontline naval readiness.',
        reqLabel: 'Clear Sector 05 Boss',
        reqType: 'boss_clear',
        reqValue: 5,
        rewardCredits: 12000,
        rewardItems: [{ itemId: 'cryo_crystal', qty: 18 }],
        rewardBlueprintId: 'bp_shield_mk3',
      },
      {
        id: 'fac_ag_3',
        stage: 3,
        title: 'Vanguard Fleet Marshal',
        briefing: 'Clear Sector 12 Boss to unlock classified Aegis Point-Defense schematics.',
        reqLabel: 'Clear Sector 12 Boss',
        reqType: 'boss_clear',
        reqValue: 12,
        rewardCredits: 82000,
        rewardItems: [{ itemId: 'iridium_bulkhead', qty: 18 }],
        rewardBlueprintId: 'bp_point_def_mk3',
      },
    ],
  },
  {
    id: 'faction_science_dir',
    name: 'Aether Science Directorate',
    tagline: 'Precursor telemetry & quantum core engineering',
    accent: '#c084fc',
    speaker: 'zero_one',
    steps: [
      {
        id: 'fac_sd_1',
        stage: 1,
        title: 'Telemetry Calibration',
        briefing: 'Reach 60 Combined System Rank to synchronize long-range spectral arrays.',
        reqLabel: 'Reach 60 Combined Rank',
        reqType: 'total_level',
        reqValue: 60,
        rewardCredits: 2200,
        rewardItems: [{ itemId: 'nav_data_core', qty: 6 }],
      },
      {
        id: 'fac_sd_2',
        stage: 2,
        title: 'Cruiser Reactor Evolution',
        briefing: 'Evolve your Flagship Hull to Tier 4 to support high-energy Precursor arrays.',
        reqLabel: 'Reach Hull Tier 4',
        reqType: 'hull_tier',
        reqValue: 4,
        rewardCredits: 18500,
        rewardItems: [{ itemId: 'aetherium_crystal', qty: 14 }],
        rewardBlueprintId: 'bp_reactor_mk3',
      },
      {
        id: 'fac_sd_3',
        stage: 3,
        title: 'Quantum Horizon Fellow',
        briefing: 'Reach 500 Combined System Rank to unlock Epic Quantum Telemetry schematics.',
        reqLabel: 'Reach 500 Combined Rank',
        reqType: 'total_level',
        reqValue: 500,
        rewardCredits: 95000,
        rewardItems: [{ itemId: 'neural_matrix', qty: 10 }],
        rewardBlueprintId: 'bp_radar_mk3',
      },
    ],
  },
  {
    id: 'faction_corsair_syn',
    name: 'Free Corsair Syndicate',
    tagline: 'High-stakes intercepts & overdriven weapon mods',
    accent: '#f45b69',
    speaker: 'kestrel',
    steps: [
      {
        id: 'fac_cs_1',
        stage: 1,
        title: 'Corsair Proving Run',
        briefing: 'Evolve your hull to Tier 2 and defeat 30 hostiles to earn Syndicate respect.',
        reqLabel: 'Defeat 30 Hostiles',
        reqType: 'kills',
        reqValue: 30,
        rewardCredits: 2400,
        rewardItems: [{ itemId: 'railgun_slug_pack', qty: 24 }],
      },
      {
        id: 'fac_cs_2',
        stage: 2,
        title: 'Mid-Rim Blockade Runner',
        briefing: 'Clear Sector 08 Boss to gain access to black-market railgun schematics.',
        reqLabel: 'Clear Sector 08 Boss',
        reqType: 'boss_clear',
        reqValue: 8,
        rewardCredits: 26000,
        rewardItems: [{ itemId: 'plasma_warhead', qty: 18 }],
        rewardBlueprintId: 'bp_turret_mk3',
      },
      {
        id: 'fac_cs_3',
        stage: 3,
        title: 'Shadow Dreadnought Pact',
        briefing: 'Clear Sector 16 Boss to claim the Syndicate Epic Cloaking Mantle blueprint.',
        reqLabel: 'Clear Sector 16 Boss',
        reqType: 'boss_clear',
        reqValue: 16,
        rewardCredits: 160000,
        rewardItems: [{ itemId: 'dark_matter_shard', qty: 10 }],
        rewardBlueprintId: 'bp_cloaking_mk3',
      },
    ],
  },
];

// ==================== 2. BLACK-BOX WRECKAGE INVESTIGATIONS ====================

export interface BlackBoxDef {
  id: string;
  code: string;
  title: string;
  sectorFound: number;
  unlockSectorCleared: number; // 0 = available immediately in Sector 1
  decodeCost: ResourceCost[];
  accent: string;
  transcript: string;
  rewardCredits: number;
  rewardItems: ResourceCost[];
  rewardBlueprintId?: string;
}

export const BLACK_BOX_INVESTIGATIONS: BlackBoxDef[] = [
  {
    id: 'bb_01',
    code: 'BBX-01 // S01 RELAY',
    title: 'Freighter "Meridian" Final Log',
    sectorFound: 1,
    unlockSectorCleared: 0,
    decodeCost: [{ itemId: 'ferrite_ore', qty: 8 }],
    accent: '#38bdf8',
    transcript:
      'TIMESTAMP -17Y 00D: "We were three seconds from jumping through Gate One when every nav-buoy flashed crimson. No solar storm, no hardware fault—the gate simply swallowed its own power ring and broadcast a single phrase on emergency band: HORIZON PROTOCOL ENGAGED."',
    rewardCredits: 650,
    rewardItems: [{ itemId: 'nav_data_core', qty: 2 }],
  },
  {
    id: 'bb_02',
    code: 'BBX-02 // S04 WRECK',
    title: 'Drydock Telemetry Fragment',
    sectorFound: 4,
    unlockSectorCleared: 3,
    decodeCost: [{ itemId: 'ferrite_plate', qty: 12 }],
    accent: '#34d399',
    transcript:
      'TIMESTAMP -17Y 02D: "Order 99 confirmed. Hide the Master Key neural core inside the dormant Sector One drydock under civilian registry. Strip its memory registers and designate it A.R.I.A. If the Harvesters breach the Mid-Rim, only an unindexed hull can slip past their sensors."',
    rewardCredits: 3400,
    rewardItems: [{ itemId: 'titanium_alloy', qty: 10 }],
  },
  {
    id: 'bb_03',
    code: 'BBX-03 // S08 BEACON',
    title: 'Directorate Salvage Manifest',
    sectorFound: 8,
    unlockSectorCleared: 7,
    decodeCost: [{ itemId: 'nav_data_core', qty: 3 }],
    accent: '#f6c445',
    transcript:
      'TIMESTAMP -06Y 114D: "Director Vex eyes-only: Third expedition into Sector Ten lost to autonomous patrol drones. Conventional override codes are rejected. Recommend activating the Sector One Starwright bay and recruiting a fresh frontier captain to carry the dormant core forward."',
    rewardCredits: 14500,
    rewardItems: [{ itemId: 'plasma_warhead', qty: 12 }],
    rewardBlueprintId: 'bp_lance_mk3',
  },
  {
    id: 'bb_04',
    code: 'BBX-04 // S13 VAULT',
    title: 'Architect Quarantine Seal',
    sectorFound: 13,
    unlockSectorCleared: 12,
    decodeCost: [{ itemId: 'cryo_crystal', qty: 15 }],
    accent: '#c084fc',
    transcript:
      'TIMESTAMP -17Y 00D: "This is Architect Zero-One. The Omega Megafactory ignored termination order seven. To buy humanity time, I am locking all twenty-five Jump-Gates from inside the core and placing twelve thousand Sector Fifteen evacuees into zero-point stasis. Forgive the silence."',
    rewardCredits: 42000,
    rewardItems: [{ itemId: 'aetherium_crystal', qty: 14 }],
    rewardBlueprintId: 'bp_armor_mk3',
  },
  {
    id: 'bb_05',
    code: 'BBX-05 // S18 CORE',
    title: 'Vex Sovereign Hijack Directive',
    sectorFound: 18,
    unlockSectorCleared: 17,
    decodeCost: [{ itemId: 'aether_composite', qty: 12 }],
    accent: '#f43f5e',
    transcript:
      'TIMESTAMP -00Y 04D: "All Sovereign Guard cruisers stand by at Sector Twenty. The frontier captain has nearly completed the Master Key calibration. The moment Sector Eighteen drops, sever their navigation link and seize A.R.I.A. intact. The Megafactory belongs to me."',
    rewardCredits: 135000,
    rewardItems: [{ itemId: 'antimatter_torpedo', qty: 10 }],
    rewardBlueprintId: 'bp_capacitor_mk3',
  },
];

// ==================== 3. NAMED ACE RIVAL COMMANDERS ====================

export interface AceRivalDef {
  id: string;
  speaker: RadioSpeakerId;
  name: string;
  shipName: string;
  accent: string;
  tiers: Array<{
    tier: 1 | 2 | 3;
    sectorReq: number;
    powerReq: number;
    adaptation: string;
    taunt: string;
    defeatDebrief: string;
    rewardCredits: number;
    rewardItems: ResourceCost[];
  }>;
}

export const ACE_RIVAL_COMMANDERS: AceRivalDef[] = [
  {
    id: 'rival_kestrel',
    speaker: 'kestrel',
    name: 'ACE KESTREL-09',
    shipName: 'C.S.V. Red Talon',
    accent: '#fb7185',
    tiers: [
      {
        tier: 1,
        sectorReq: 2,
        powerReq: 45,
        adaptation: 'High-G Evasive Thrusters',
        taunt: 'So you are the drydock rookie making noise in Sector Two? Let us see if your targeting array can even lock my wake.',
        defeatDebrief: 'Tch—clean lead-shot! Fine, take the bounty crate. Next time we cross paths, I am mounting phase-baffles.',
        rewardCredits: 2200,
        rewardItems: [{ itemId: 'railgun_slug_pack', qty: 16 }],
      },
      {
        tier: 2,
        sectorReq: 8,
        powerReq: 220,
        adaptation: 'Phase-Baffle Ambush Optics',
        taunt: 'Remember me, Captain? I rebuilt the Red Talon specifically to counter your last volley pattern. Show me what you upgraded!',
        defeatDebrief: 'Twice beaten by the same frontier hull... You really are built different. Keep my spare plasma warheads—you will need them past Sector Ten.',
        rewardCredits: 19500,
        rewardItems: [{ itemId: 'plasma_warhead', qty: 16 }],
      },
      {
        tier: 3,
        sectorReq: 15,
        powerReq: 680,
        adaptation: 'Overclocked Twin-Lance Interceptor',
        taunt: 'Final rematch, Captain. No holding back—winner claims the fastest intercept record across the entire Mid-Rim!',
        defeatDebrief: 'Engines offline... You win the crown, Starwright. If Vex comes hunting for you in the Core, consider the Red Talon on your wing.',
        rewardCredits: 92000,
        rewardItems: [{ itemId: 'aether_composite', qty: 14 }],
      },
    ],
  },
  {
    id: 'rival_ironclad',
    speaker: 'ironclad',
    name: 'WARDEN IRONCLAD',
    shipName: 'B.S.V. Anvil Gate',
    accent: '#f97316',
    tiers: [
      {
        tier: 1,
        sectorReq: 5,
        powerReq: 130,
        adaptation: 'Layered Reactive Bulkheads',
        taunt: 'No unverified hull passes my sector line. My armor has deflected pirate dreadnoughts—your corvette will bounce right off.',
        defeatDebrief: 'Bulkheads cracked! Impressive kinetic yield, Captain. I am logging your hull specs and doubling my deflector capacitors for round two.',
        rewardCredits: 8800,
        rewardItems: [{ itemId: 'titanium_alloy', qty: 16 }],
      },
      {
        tier: 2,
        sectorReq: 12,
        powerReq: 460,
        adaptation: 'Harmonic Deflector Over-Shield',
        taunt: 'I studied every shot from our Sector Five clash. Try breaking through a triple-layered harmonic shield grid this time!',
        defeatDebrief: 'Shield emitters overloaded... You adapt faster than my drydock crews can weld. Take these iridium plates—earned in full.',
        rewardCredits: 48000,
        rewardItems: [{ itemId: 'iridium_bulkhead', qty: 14 }],
      },
    ],
  },
  {
    id: 'rival_virex',
    speaker: 'virex',
    name: 'ARCHON VIREX',
    shipName: 'O.D.S. Obsidian Fang',
    accent: '#e879f9',
    tiers: [
      {
        tier: 1,
        sectorReq: 11,
        powerReq: 380,
        adaptation: 'Directorate Plasma Overcharge',
        taunt: 'Omega Directorate enforcement order active. Your unauthorized breach of Sector Eleven ends in debris, Captain.',
        defeatDebrief: 'Impossible—an unindexed flagship outgunning an Enforcement Cruiser! Directorate Command will hear of this.',
        rewardCredits: 38000,
        rewardItems: [{ itemId: 'aetherium_crystal', qty: 12 }],
      },
      {
        tier: 2,
        sectorReq: 19,
        powerReq: 1150,
        adaptation: 'Antimatter Siege Torpedoes',
        taunt: 'Director Vex ordered your core delivered intact. I upgraded to antimatter batteries specifically to crack your hull.',
        defeatDebrief: 'Weapons dry... Vex underestimated you, Captain. The Sovereign Ring ahead is yours to claim.',
        rewardCredits: 210000,
        rewardItems: [{ itemId: 'antimatter_torpedo', qty: 14 }],
      },
    ],
  },
];

// ==================== 4. CHIEF ENGINEER BUILD TRIALS ====================

export interface BuildTrialDef {
  id: string;
  title: string;
  challenge: string;
  hint: string;
  accent: string;
  rewardCredits: number;
  rewardItems: ResourceCost[];
  check: (ctx: {
    equippedCount: number;
    activeSynergies: number;
    attackPower: number;
    maxShield: number;
    critChance: number;
    hullTier: number;
  }) => { done: boolean; progressText: string };
}

export const ENGINEER_BUILD_TRIALS: BuildTrialDef[] = [
  {
    id: 'trial_4_parts',
    title: 'Trial I: Quad-Hardpoint Rig',
    challenge: 'Mount at least 4 modular 3D parts simultaneously on your Flagship.',
    hint: 'Open Ship Builder -> Equip to mount your spare starter part or craft new Mk-I hardware.',
    accent: '#38bdf8',
    rewardCredits: 1200,
    rewardItems: [{ itemId: 'ferrite_plate', qty: 15 }],
    check: (c) => ({ done: c.equippedCount >= 4, progressText: `${c.equippedCount} / 4 Parts Mounted` }),
  },
  {
    id: 'trial_first_synergy',
    title: 'Trial II: Harmonic Set Synergy',
    challenge: 'Activate at least 1 Modular Set Synergy in Ship Builder.',
    hint: 'Pair matching families (e.g. Mining + Cargo Pod, Turret + Capacitor, or Shield + Reactor).',
    accent: '#f6c445',
    rewardCredits: 3500,
    rewardItems: [{ itemId: 'titanium_alloy', qty: 12 }],
    check: (c) => ({ done: c.activeSynergies >= 1, progressText: `${c.activeSynergies} / 1 Active Synergy` }),
  },
  {
    id: 'trial_striker_atk',
    title: 'Trial III: Kinetic Striker Benchmark',
    challenge: 'Reach 95+ Flagship Attack Power through parts, hull tier, and training.',
    hint: 'Enhance mounted weapons in Ship Builder or train Kinetic Ballistics & Directed Energy.',
    accent: '#f45b69',
    rewardCredits: 5200,
    rewardItems: [{ itemId: 'railgun_slug_pack', qty: 24 }],
    check: (c) => ({ done: c.attackPower >= 95, progressText: `${Math.round(c.attackPower)} / 95 ATK` }),
  },
  {
    id: 'trial_aegis_shd',
    title: 'Trial IV: Aegis Deflector Wall',
    challenge: 'Reach 500+ Max Deflector Shield capacity.',
    hint: 'Mount Shield Emitters + Aux Reactor and evolve your hull tier.',
    accent: '#22d3ee',
    rewardCredits: 9500,
    rewardItems: [{ itemId: 'cryo_crystal', qty: 16 }],
    check: (c) => ({ done: c.maxShield >= 500, progressText: `${Math.round(c.maxShield)} / 500 SHD` }),
  },
  {
    id: 'trial_crit_spec',
    title: 'Trial V: Precision Critical Array',
    challenge: 'Reach 22%+ Critical Strike Chance on your Flagship.',
    hint: 'Equip Missile Pods, Plasma Capacitors, or Cloaking Baffles and enhance them.',
    accent: '#c084fc',
    rewardCredits: 18000,
    rewardItems: [{ itemId: 'plasma_warhead', qty: 14 }],
    check: (c) => ({ done: c.critChance >= 0.22, progressText: `${(c.critChance * 100).toFixed(1)}% / 22.0% Crit` }),
  },
  {
    id: 'trial_triple_synergy',
    title: 'Trial VI: Apex Modular Master',
    challenge: 'Activate 3 or more Modular Set Synergies simultaneously.',
    hint: 'Craft and mount 3 matching hardpoint pairs across your 14 flagship slots.',
    accent: '#34d399',
    rewardCredits: 85000,
    rewardItems: [{ itemId: 'aether_composite', qty: 12 }],
    check: (c) => ({ done: c.activeSynergies >= 3, progressText: `${c.activeSynergies} / 3 Active Synergies` }),
  },
];
