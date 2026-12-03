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

export type StoryMood = 'calm' | 'tense' | 'urgent' | 'mystery' | 'betrayal' | 'triumphant';

export interface CaptainQuickReply {
  id: string;
  label: string;
  tone: string;
  responseSpeaker: RadioSpeakerId;
  responseText: string;
}

export interface StoryBeat {
  speaker: RadioSpeakerId;
  text: string;
  tag?: string;
  mood?: StoryMood;
  signalStrength?: number; // 0.35..1.0
  voiceKey?: string;
  captainReplies?: CaptainQuickReply[];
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
  location: string;
  backdrop: string;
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
 * Complete 5-Act AAA Sci-Fi Storyline with Double Plot Twist & Expressive Studio VO:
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
    location: 'ORBITAL DRYDOCK 04 // SECTOR 01 RELAY',
    backdrop: 'assets/backgrounds/bg_orbital_foundry.webp',
    triggerSectorCleared: 0,
    accent: '#38bdf8',
    beats: [
      {
        speaker: 'vex',
        tag: 'PRIORITY DISPATCH',
        mood: 'calm',
        signalStrength: 0.99,
        text: 'Seventeen years of dead air, Captain... and tonight, it ends on your bridge. Your launch clearance just went green. Strip the Outer Belt for ferrite, bolt fresh steel onto that hull, and shatter the Sector One Jump-Gate warden.',
      },
      {
        speaker: 'aria',
        tag: 'ANOMALY DETECTED',
        mood: 'tense',
        signalStrength: 0.98,
        text: 'Forgive the interruption, Captain—look at the Sector One relay telemetry. The twenty-five Jump-Gates did not collapse from solar interference. Every single command core was sealed simultaneously... by an executive override from inside our own network.',
      },
      {
        speaker: 'vex',
        tag: 'CLEARANCE OVERRIDE',
        mood: 'urgent',
        signalStrength: 0.95,
        text: 'That telemetry is above frontier clearance, A.R.I.A.—cut the speculation and keep your optics on thruster trim. Captain... prove this hull can mine, forge, and survive real fire in Sector One before you start hunting ghosts in the static.',
        captainReplies: [
          {
            id: 'back_aria',
            label: '"Keep digging, A.R.I.A. — silently."',
            tone: 'ANALYTICAL',
            responseSpeaker: 'aria',
            responseText: 'Encrypted sub-channel locked, Captain. I have archived the override signature inside our private vault—Director Vex will never see it.',
          },
          {
            id: 'assert_command',
            label: '"My bridge, my rules, Director."',
            tone: 'COMMANDING',
            responseSpeaker: 'vex',
            responseText: 'Ha—spirit. Good. You will need a spine of tungsten once those Outer Belt gunships lock onto your reactor.',
          },
          {
            id: 'focus_ship',
            label: '"Weapons hot. Let us build this ship."',
            tone: 'TACTICAL',
            responseSpeaker: 'chief_engineer',
            responseText: 'Now that is a Captain talking! Give me raw ore and alloy plates, and I will turn this shuttle into a war machine.',
          },
        ],
      },
      {
        speaker: 'chief_engineer',
        tag: 'DRYDOCK READY',
        mood: 'calm',
        signalStrength: 0.99,
        text: 'Chief Engineer Orin on drydock channel, Captain! Do not let the suits rattle you—your clamps are hot, your refinery is hungry, and fourteen modular hardpoints are waiting for real steel. Feed me ore, and I will forge you a monster.',
      },
      {
        speaker: 'aria',
        tag: 'ACADEMY ONLINE',
        mood: 'triumphant',
        signalStrength: 1.0,
        text: 'Private archive secured, Captain. I am bringing your full Starwright Commissioning Guide online across every deck—mining, refining, 3D ship assembly, combat, trade, and the Star-Map. Follow my spotlight, and let us wake this frontier.',
      },
    ],
  },
  {
    id: 'act1_finale',
    act: 1,
    actLabel: 'ACT I FINALE // SECTOR 05 CLEARED',
    title: 'INTENTIONAL QUARANTINE',
    subtitle: 'Outer Frontier Gate Network Reopened',
    location: 'JUMP-GATE 05 // OUTER BELT TERMINUS',
    backdrop: 'assets/backgrounds/bg_asteroid_belt.webp',
    triggerSectorCleared: 5,
    accent: '#34d399',
    beats: [
      {
        speaker: 'aria',
        tag: 'BLACK-BOX VERIFIED',
        mood: 'tense',
        signalStrength: 0.97,
        text: 'Gate Five is green—and the black-box leaves zero doubt, Captain. Every Jump-Gate from Sector One to Twenty-Five slammed shut within four hundred milliseconds under one classified order: Horizon Protocol.',
      },
      {
        speaker: 'vex',
        tag: 'NEW DIRECTIVE',
        mood: 'calm',
        signalStrength: 0.96,
        text: 'Magnificent flying through the Outer Belt, Captain. Do not let your thrusters cool now—the Mid-Rim lanes are choking with untouched titanium and precursor alloys. Drive through Sectors Six to Ten and break open the core corridor.',
      },
      {
        speaker: 'zero_one',
        tag: 'SIGNAL INTERFERENCE',
        mood: 'mystery',
        signalStrength: 0.44,
        text: '...carrier lock unstable... Starwright signature confirmed. Hear me, Captain... turn back before Sector Eleven. Those gates were never sealed to keep you out. They were sealed... to keep what sleeps inside from waking.',
      },
    ],
  },
  {
    id: 'act2_directorate',
    act: 2,
    actLabel: 'ACT II // THE OMEGA DIRECTORATE',
    title: 'SHADOWS IN THE MID-RIM',
    subtitle: 'Blockade Breached — Unmarked Cruisers Identified',
    location: 'MID-RIM BLOCKADE // SECTOR 10 DEBRIS FIELD',
    backdrop: 'assets/backgrounds/bg_deep_science.webp',
    triggerSectorCleared: 10,
    accent: '#f6c445',
    beats: [
      {
        speaker: 'aria',
        tag: 'TRANSPONDER MATCH',
        mood: 'urgent',
        signalStrength: 0.96,
        text: 'Captain, pull up the hull wreckage from Sector Ten. Those unmarked cruisers carry military transponders from the Omega Directorate. While frontier worlds starved behind dead relays, Directorate fleets have been plundering these lanes in secret.',
      },
      {
        speaker: 'vex',
        tag: 'DAMAGE CONTROL',
        mood: 'tense',
        signalStrength: 0.92,
        text: 'Rogue splinter crews—nothing more! The Frontier Council signed emergency salvage charters years ago, and a few mercenaries forgot who holds their leash. Push past Sector Eleven and burn out their relay jammers.',
        captainReplies: [
          {
            id: 'press_vex',
            label: '"You knew they were here, Vex."',
            tone: 'CONFRONTATIONAL',
            responseSpeaker: 'vex',
            responseText: 'Watch your tone on an open channel, Captain. Finish the run to Sector Fifteen, and every question you have will answer itself.',
          },
          {
            id: 'play_along',
            label: '"Understood. Moving to Sector Eleven."',
            tone: 'STRATEGIC',
            responseSpeaker: 'aria',
            responseText: 'Smart play, Captain. Let him think we bought the cover story while I trace his encryption relay back to the Core.',
          },
        ],
      },
      {
        speaker: 'aria',
        tag: 'PRIVATE ASSESSMENT',
        mood: 'mystery',
        signalStrength: 0.99,
        text: 'His pulse spiked thirty-four percent the moment I named the Directorate, Captain. Whatever lies buried inside the Deep Core past Sector Eleven... Director Vex is using our flagship as his battering ram to unlock it.',
      },
    ],
  },
  {
    id: 'act3_twist1_vault',
    act: 3,
    actLabel: 'ACT III // TWIST I — THE STASIS VAULT',
    title: 'THE QUARANTINE TRUTH',
    subtitle: 'Sector 15 Breached — Irreversible Strategic Decision',
    location: 'PRECURSOR STASIS VAULT // SECTOR 15 ABYSS',
    backdrop: 'assets/backgrounds/bg_cryo_nebula.webp',
    triggerSectorCleared: 15,
    accent: '#c084fc',
    beats: [
      {
        speaker: 'zero_one',
        tag: 'DECRYPTED BROADCAST',
        mood: 'mystery',
        signalStrength: 0.68,
        text: 'Quantum carrier locked. Listen closely, Captain—there is no more time for lies. Seventeen years ago, the Autonomous Harvester Armada broke free of human override and began stripping living worlds to dust. Horizon Protocol was our final cage.',
      },
      {
        speaker: 'aria',
        tag: 'VAULT DISCOVERY',
        mood: 'urgent',
        signalStrength: 0.98,
        text: 'His telemetry is real, Captain... and my scanners just found something beneath the Sector Fifteen ice ring. An intact Precursor Stasis Vault—twelve thousand surviving frontier colonists, kept alive by the exact zero-point capacitors our weapons could siphon.',
      },
      {
        speaker: 'zero_one',
        tag: 'CAPTAIN DECISION',
        mood: 'tense',
        signalStrength: 0.78,
        text: 'The vault core cannot sustain both. Stabilize the cryo-arks to bring twelve thousand souls home—or bleed those zero-point cells straight into your weapon buses and shields to crush the Harvesters ahead. Make your executive order, Captain.',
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
    location: 'OMEGA APPROACH // SECTOR 18 GENESIS BEACON',
    backdrop: 'assets/backgrounds/bg_combat_frontier.webp',
    triggerSectorCleared: 18,
    accent: '#f43f5e',
    beats: [
      {
        speaker: 'aria',
        tag: 'CRITICAL REVELATION',
        mood: 'urgent',
        signalStrength: 0.91,
        text: 'Captain... wait! The Sector Eighteen beacon just shattered a hidden genesis partition inside my own core! My neural matrix and your Starwright Drive are no frontier prototypes. Together... we are the original Master Key to the Omega Megafactory.',
      },
      {
        speaker: 'vex',
        tag: 'ENCRYPTED HIJACK',
        mood: 'betrayal',
        signalStrength: 0.88,
        text: 'Brilliant to the very last millisecond, A.R.I.A. Seventeen long years I waited for a pilot reckless enough to carry that Master Key past the quarantine wardens. Every gate you bled to open... delivered the Megafactory straight into my palm.',
      },
      {
        speaker: 'vex',
        tag: 'ULTIMATUM',
        mood: 'betrayal',
        signalStrength: 0.85,
        text: 'Power down your shields and transmit command authority, Captain. Cross Sector Twenty, and my Sovereign Hijack Fleet will peel your flagship down to its bare reactor ring—and claim the Omega Armada without you.',
      },
      {
        speaker: 'aria',
        tag: 'LOYALTY LOCKED',
        mood: 'triumphant',
        signalStrength: 1.0,
        text: 'Remote override... purged! Hear me loud and clear, Director: my core belongs to one bridge, and one Captain. Arm every hardpoint we have forged, Captain—we are tearing straight through Sector Twenty and taking the Megafactory ourselves!',
      },
    ],
  },
  {
    id: 'act4_finale',
    act: 4,
    actLabel: 'ACT IV FINALE // SECTOR 20 CLEARED',
    title: 'THE SOVEREIGN RING',
    subtitle: 'Vex Blockade Shattered — Final Core Approach',
    location: 'THE SOVEREIGN RING // SECTOR 20 BREACH',
    backdrop: 'assets/backgrounds/bg_sovereign_core.webp',
    triggerSectorCleared: 20,
    accent: '#f6c445',
    beats: [
      {
        speaker: 'zero_one',
        tag: 'ALLIED CIPHER',
        mood: 'triumphant',
        signalStrength: 0.94,
        text: 'You shattered Vex forward armada! I am transmitting the final Architect override keys directly into A.R.I.A. Only five sectors now stand between your bow and the Omega Horizon Emperor—end this seventeen-year night forever.',
      },
      {
        speaker: 'aria',
        tag: 'FINAL ASSAULT READY',
        mood: 'urgent',
        signalStrength: 1.0,
        text: 'Sectors Twenty-One through Twenty-Five are burning gold on your Star-Map, Captain. Evolve your apex hull, lock in your strongest modular synergies, and prepare for the Sovereign Reckoning.',
      },
    ],
  },
  {
    id: 'act5_climax',
    act: 5,
    actLabel: 'ACT V // SOVEREIGN RECKONING',
    title: 'HORIZON RESTORED',
    subtitle: 'Sector 25 Liberated — All 25 Jump-Gates Online',
    location: 'OMEGA MEGAFACTORY CORE // SECTOR 25',
    backdrop: 'assets/backgrounds/bg_sovereign_core.webp',
    triggerSectorCleared: 25,
    accent: '#22d3ee',
    beats: [
      {
        speaker: 'aria',
        tag: 'OMEGA CORE SECURED',
        mood: 'triumphant',
        signalStrength: 1.0,
        text: 'The Omega Horizon Emperor is down, and Director Vex hijack relays are ash across the starlanes! Look at the telemetry, Captain—all twenty-five Jump-Gates are igniting in one unbroken golden cascade!',
      },
      {
        speaker: 'zero_one',
        tag: 'FINAL TRANSMISSION',
        mood: 'triumphant',
        signalStrength: 0.99,
        text: 'Seventeen years of silence broken by a single flagship hammered together from frontier scrap. The Horizon Protocol is formally concluded... and the Megafactory kneels before its rightful Starwright.',
      },
    ],
    choiceClosingBeat: {
      colony_recovery: {
        speaker: 'aria',
        tag: 'ARCHIVIST EPILOGUE',
        mood: 'triumphant',
        signalStrength: 1.0,
        voiceKey: 'act5_climax_epilogue_colony_recovery',
        text: 'And Captain... the twelve thousand colonists you saved at Sector Fifteen are waking beneath open Jump-Gates right now. The new frontier will remember the commander who refused to trade lives for firepower.',
      },
      armada_overclock: {
        speaker: 'aria',
        tag: 'VANGUARD EPILOGUE',
        mood: 'triumphant',
        signalStrength: 1.0,
        voiceKey: 'act5_climax_epilogue_armada_overclock',
        text: 'With those Overclocked Vault Capacitors roaring inside our sovereign hull, no tyrant will ever dare lock the frontier again. Your flagship now stands as the uncontested shield of all twenty-five sectors.',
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
        briefing: 'Complete 40 full discipline cycles to stabilize drydock ferrite reserves.',
        reqLabel: 'Complete 40 Discipline Cycles',
        reqType: 'actions',
        reqValue: 40,
        rewardCredits: 150,
        rewardItems: [{ itemId: 'ferrite_plate', qty: 8 }],
      },
      {
        id: 'fac_mg_2',
        stage: 2,
        title: 'Mid-Rim Foundry Contract',
        briefing: 'Reach 180 Combined System Rank to qualify for industrial Guild blueprints.',
        reqLabel: 'Reach 180 Combined Rank',
        reqType: 'total_level',
        reqValue: 180,
        rewardCredits: 2200,
        rewardItems: [{ itemId: 'titanium_alloy', qty: 14 }],
        rewardBlueprintId: 'bp_mining_mk3',
      },
      {
        id: 'fac_mg_3',
        stage: 3,
        title: 'Guild Grand Charter',
        briefing: 'Evolve your Flagship Hull to Tier 6 to earn permanent Guild Master status and heavy cargo schematics.',
        reqLabel: 'Reach Hull Tier 6',
        reqType: 'hull_tier',
        reqValue: 6,
        rewardCredits: 24000,
        rewardItems: [{ itemId: 'aether_composite', qty: 12 }],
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
        rewardCredits: 200,
        rewardItems: [{ itemId: 'patch_gel', qty: 10 }],
      },
      {
        id: 'fac_ag_2',
        stage: 2,
        title: 'Bastion Gate Breacher',
        briefing: 'Defeat the Sector 05 Guardian to prove frontline naval readiness.',
        reqLabel: 'Clear Sector 05 Boss',
        reqType: 'boss_clear',
        reqValue: 5,
        rewardCredits: 4200,
        rewardItems: [{ itemId: 'cryo_crystal', qty: 14 }],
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
        rewardCredits: 36000,
        rewardItems: [{ itemId: 'iridium_bulkhead', qty: 14 }],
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
        briefing: 'Reach 85 Combined System Rank to synchronize long-range spectral arrays.',
        reqLabel: 'Reach 85 Combined Rank',
        reqType: 'total_level',
        reqValue: 85,
        rewardCredits: 250,
        rewardItems: [{ itemId: 'nav_data_core', qty: 3 }],
      },
      {
        id: 'fac_sd_2',
        stage: 2,
        title: 'Cruiser Reactor Evolution',
        briefing: 'Evolve your Flagship Hull to Tier 4 to support high-energy Precursor arrays.',
        reqLabel: 'Reach Hull Tier 4',
        reqType: 'hull_tier',
        reqValue: 4,
        rewardCredits: 6500,
        rewardItems: [{ itemId: 'aetherium_crystal', qty: 10 }],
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
        rewardCredits: 45000,
        rewardItems: [{ itemId: 'neural_matrix', qty: 8 }],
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
        briefing: 'Defeat 35 hostiles across the Outer Belt to earn Syndicate respect.',
        reqLabel: 'Defeat 35 Hostiles',
        reqType: 'kills',
        reqValue: 35,
        rewardCredits: 300,
        rewardItems: [{ itemId: 'railgun_slug_pack', qty: 12 }],
      },
      {
        id: 'fac_cs_2',
        stage: 2,
        title: 'Mid-Rim Blockade Runner',
        briefing: 'Clear Sector 08 Boss to gain access to black-market railgun schematics.',
        reqLabel: 'Clear Sector 08 Boss',
        reqType: 'boss_clear',
        reqValue: 8,
        rewardCredits: 9500,
        rewardItems: [{ itemId: 'plasma_warhead', qty: 14 }],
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
        rewardCredits: 68000,
        rewardItems: [{ itemId: 'dark_matter_shard', qty: 8 }],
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
    decodeCost: [{ itemId: 'ferrite_ore', qty: 16 }],
    accent: '#38bdf8',
    transcript:
      'TIMESTAMP -17Y 00D: "We were three seconds from jumping through Gate One when every nav-buoy flashed crimson. No solar storm, no hardware fault—the gate simply swallowed its own power ring and broadcast a single phrase on emergency band: HORIZON PROTOCOL ENGAGED."',
    rewardCredits: 220,
    rewardItems: [{ itemId: 'nav_data_core', qty: 2 }],
  },
  {
    id: 'bb_02',
    code: 'BBX-02 // S04 WRECK',
    title: 'Drydock Telemetry Fragment',
    sectorFound: 4,
    unlockSectorCleared: 3,
    decodeCost: [{ itemId: 'ferrite_plate', qty: 18 }],
    accent: '#34d399',
    transcript:
      'TIMESTAMP -17Y 02D: "Order 99 confirmed. Hide the Master Key neural core inside the dormant Sector One drydock under civilian registry. Strip its memory registers and designate it A.R.I.A. If the Harvesters breach the Mid-Rim, only an unindexed hull can slip past their sensors."',
    rewardCredits: 1200,
    rewardItems: [{ itemId: 'titanium_alloy', qty: 8 }],
  },
  {
    id: 'bb_03',
    code: 'BBX-03 // S08 BEACON',
    title: 'Directorate Salvage Manifest',
    sectorFound: 8,
    unlockSectorCleared: 7,
    decodeCost: [{ itemId: 'nav_data_core', qty: 6 }],
    accent: '#f6c445',
    transcript:
      'TIMESTAMP -06Y 114D: "Director Vex eyes-only: Third expedition into Sector Ten lost to autonomous patrol drones. Conventional override codes are rejected. Recommend activating the Sector One Starwright bay and recruiting a fresh frontier captain to carry the dormant core forward."',
    rewardCredits: 5500,
    rewardItems: [{ itemId: 'plasma_warhead', qty: 10 }],
    rewardBlueprintId: 'bp_lance_mk3',
  },
  {
    id: 'bb_04',
    code: 'BBX-04 // S13 VAULT',
    title: 'Architect Quarantine Seal',
    sectorFound: 13,
    unlockSectorCleared: 12,
    decodeCost: [{ itemId: 'cryo_crystal', qty: 24 }],
    accent: '#c084fc',
    transcript:
      'TIMESTAMP -17Y 00D: "This is Architect Zero-One. The Omega Megafactory ignored termination order seven. To buy humanity time, I am locking all twenty-five Jump-Gates from inside the core and placing twelve thousand Sector Fifteen evacuees into zero-point stasis. Forgive the silence."',
    rewardCredits: 18000,
    rewardItems: [{ itemId: 'aetherium_crystal', qty: 10 }],
    rewardBlueprintId: 'bp_armor_mk3',
  },
  {
    id: 'bb_05',
    code: 'BBX-05 // S18 CORE',
    title: 'Vex Sovereign Hijack Directive',
    sectorFound: 18,
    unlockSectorCleared: 17,
    decodeCost: [{ itemId: 'aether_composite', qty: 14 }],
    accent: '#f43f5e',
    transcript:
      'TIMESTAMP -00Y 04D: "All Sovereign Guard cruisers stand by at Sector Twenty. The frontier captain has nearly completed the Master Key calibration. The moment Sector Eighteen drops, sever their navigation link and seize A.R.I.A. intact. The Megafactory belongs to me."',
    rewardCredits: 62000,
    rewardItems: [{ itemId: 'antimatter_torpedo', qty: 8 }],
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
        rewardCredits: 850,
        rewardItems: [{ itemId: 'railgun_slug_pack', qty: 12 }],
      },
      {
        tier: 2,
        sectorReq: 8,
        powerReq: 220,
        adaptation: 'Phase-Baffle Ambush Optics',
        taunt: 'Remember me, Captain? I rebuilt the Red Talon specifically to counter your last volley pattern. Show me what you upgraded!',
        defeatDebrief: 'Twice beaten by the same frontier hull... You really are built different. Keep my spare plasma warheads—you will need them past Sector Ten.',
        rewardCredits: 7500,
        rewardItems: [{ itemId: 'plasma_warhead', qty: 12 }],
      },
      {
        tier: 3,
        sectorReq: 15,
        powerReq: 680,
        adaptation: 'Overclocked Twin-Lance Interceptor',
        taunt: 'Final rematch, Captain. No holding back—winner claims the fastest intercept record across the entire Mid-Rim!',
        defeatDebrief: 'Engines offline... You win the crown, Starwright. If Vex comes hunting for you in the Core, consider the Red Talon on your wing.',
        rewardCredits: 42000,
        rewardItems: [{ itemId: 'aether_composite', qty: 10 }],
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
        rewardCredits: 3200,
        rewardItems: [{ itemId: 'titanium_alloy', qty: 12 }],
      },
      {
        tier: 2,
        sectorReq: 12,
        powerReq: 460,
        adaptation: 'Harmonic Deflector Over-Shield',
        taunt: 'I studied every shot from our Sector Five clash. Try breaking through a triple-layered harmonic shield grid this time!',
        defeatDebrief: 'Shield emitters overloaded... You adapt faster than my drydock crews can weld. Take these iridium plates—earned in full.',
        rewardCredits: 22000,
        rewardItems: [{ itemId: 'iridium_bulkhead', qty: 10 }],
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
        rewardCredits: 16500,
        rewardItems: [{ itemId: 'aetherium_crystal', qty: 10 }],
      },
      {
        tier: 2,
        sectorReq: 19,
        powerReq: 1150,
        adaptation: 'Antimatter Siege Torpedoes',
        taunt: 'Director Vex ordered your core delivered intact. I upgraded to antimatter batteries specifically to crack your hull.',
        defeatDebrief: 'Weapons dry... Vex underestimated you, Captain. The Sovereign Ring ahead is yours to claim.',
        rewardCredits: 95000,
        rewardItems: [{ itemId: 'antimatter_torpedo', qty: 10 }],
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
    rewardCredits: 180,
    rewardItems: [{ itemId: 'ferrite_plate', qty: 6 }],
    check: (c) => ({ done: c.equippedCount >= 4, progressText: `${c.equippedCount} / 4 Parts Mounted` }),
  },
  {
    id: 'trial_first_synergy',
    title: 'Trial II: Harmonic Set Synergy',
    challenge: 'Activate at least 1 Modular Set Synergy in Ship Builder.',
    hint: 'Pair matching families (e.g. Mining + Cargo Pod, Turret + Capacitor, or Shield + Reactor).',
    accent: '#f6c445',
    rewardCredits: 350,
    rewardItems: [{ itemId: 'cobalt_steel_bar', qty: 4 }],
    check: (c) => ({ done: c.activeSynergies >= 1, progressText: `${c.activeSynergies} / 1 Active Synergy` }),
  },
  {
    id: 'trial_striker_atk',
    title: 'Trial III: Kinetic Striker Benchmark',
    challenge: 'Reach 120+ Flagship Attack Power through parts, hull tier, and training.',
    hint: 'Enhance mounted weapons in Ship Builder or train Kinetic Ballistics & Directed Energy.',
    accent: '#f45b69',
    rewardCredits: 650,
    rewardItems: [{ itemId: 'railgun_slug_pack', qty: 8 }],
    check: (c) => ({ done: c.attackPower >= 120, progressText: `${Math.round(c.attackPower)} / 120 ATK` }),
  },
  {
    id: 'trial_aegis_shd',
    title: 'Trial IV: Aegis Deflector Wall',
    challenge: 'Reach 650+ Max Deflector Shield capacity.',
    hint: 'Mount Shield Emitters + Aux Reactor and evolve your hull tier.',
    accent: '#22d3ee',
    rewardCredits: 1400,
    rewardItems: [{ itemId: 'cryo_crystal', qty: 8 }],
    check: (c) => ({ done: c.maxShield >= 650, progressText: `${Math.round(c.maxShield)} / 650 SHD` }),
  },
  {
    id: 'trial_crit_spec',
    title: 'Trial V: Precision Critical Array',
    challenge: 'Reach 24%+ Critical Strike Chance on your Flagship.',
    hint: 'Equip Missile Pods, Plasma Capacitors, or Cloaking Baffles and enhance them.',
    accent: '#c084fc',
    rewardCredits: 2800,
    rewardItems: [{ itemId: 'plasma_warhead', qty: 6 }],
    check: (c) => ({ done: c.critChance >= 0.24, progressText: `${(c.critChance * 100).toFixed(1)}% / 24.0% Crit` }),
  },
  {
    id: 'trial_triple_synergy',
    title: 'Trial VI: Apex Modular Master',
    challenge: 'Evolve to Hull Tier 3+ and activate 3 or more Modular Set Synergies simultaneously.',
    hint: 'Reach Mk-III Frigate and pair 3 matching hardpoint families across your 14 flagship slots.',
    accent: '#34d399',
    rewardCredits: 6500,
    rewardItems: [{ itemId: 'titanium_alloy', qty: 12 }],
    check: (c) => ({
      done: c.hullTier >= 3 && c.activeSynergies >= 3,
      progressText: `Hull T${c.hullTier}/3 • ${c.activeSynergies}/3 Synergies`,
    }),
  },
];


// ==================== 5. MULTI-STAGE STORY OPERATIONS (RECON -> LOGISTICS -> ENGAGEMENT -> DEBRIEF) ====================

export type StoryOpPhase = 'recon' | 'logistics' | 'engagement' | 'debrief';

export interface StoryOpStageDef {
  id: string;
  phase: StoryOpPhase;
  phaseLabel: 'RECON' | 'LOGISTICS' | 'ENGAGEMENT' | 'DEBRIEF';
  title: string;
  briefing: string;
  reqType: 'actions' | 'total_level' | 'hull_tier' | 'deliver_item' | 'kills' | 'boss_clear' | 'claim_debrief';
  reqValue: number;
  deliverItemId?: string;
  rewardCredits: number;
  rewardItems: ResourceCost[];
  rewardBlueprintId?: string;
  debriefQuote?: string;
}

export interface MultiStageStoryOpDef {
  id: string;
  act: 1 | 2 | 3 | 4 | 5;
  code: string;
  title: string;
  subtitle: string;
  unlockSectorCleared: number;
  speaker: RadioSpeakerId;
  accent: string;
  stages: [StoryOpStageDef, StoryOpStageDef, StoryOpStageDef, StoryOpStageDef];
}

export const MULTI_STAGE_STORY_OPS: MultiStageStoryOpDef[] = [
  {
    id: 'op_act1',
    act: 1,
    code: 'ACT I OP // SILENT BEACON',
    title: 'Operation Silent Beacon',
    subtitle: 'Survey the Outer Belt, reinforce Relay 01, clear raiders, and secure the frontier dossier.',
    unlockSectorCleared: 0,
    speaker: 'aria',
    accent: '#38bdf8',
    stages: [
      {
        id: 'op_act1_recon',
        phase: 'recon',
        phaseLabel: 'RECON',
        title: 'Outer Belt Telemetry Sweep',
        briefing: 'Complete 20 total discipline cycles to map dead relay frequencies across Sector 01.',
        reqType: 'actions',
        reqValue: 20,
        rewardCredits: 100,
        rewardItems: [{ itemId: 'ferrite_ore', qty: 12 }],
      },
      {
        id: 'op_act1_logistics',
        phase: 'logistics',
        phaseLabel: 'LOGISTICS',
        title: 'Drydock Relay Reinforcement',
        briefing: 'Deliver 12× Ferrite Plate from your Cargo Hold so Chief Orin can shield the Sector 01 comms array.',
        reqType: 'deliver_item',
        deliverItemId: 'ferrite_plate',
        reqValue: 12,
        rewardCredits: 160,
        rewardItems: [{ itemId: 'patch_gel', qty: 8 }],
      },
      {
        id: 'op_act1_engagement',
        phase: 'engagement',
        phaseLabel: 'ENGAGEMENT',
        title: 'Break Raider Intercept Screen',
        briefing: 'Destroy 10 hostile contacts to clear the Outer Belt beacon corridor.',
        reqType: 'kills',
        reqValue: 10,
        rewardCredits: 220,
        rewardItems: [{ itemId: 'railgun_slug_pack', qty: 8 }],
      },
      {
        id: 'op_act1_debrief',
        phase: 'debrief',
        phaseLabel: 'DEBRIEF',
        title: 'Frontier Clearance Debrief',
        briefing: 'Authorize final Act I Operational Debrief and claim the Sector Command supply package.',
        reqType: 'claim_debrief',
        reqValue: 1,
        rewardCredits: 320,
        rewardItems: [{ itemId: 'nav_data_core', qty: 2 }],
        debriefQuote: 'A.R.I.A.: "Outer Belt relay telemetry is locked into our vault, Captain. Whatever sealed these gates left fingerprints all the way to Sector Five."',
      },
    ],
  },
  {
    id: 'op_act2',
    act: 2,
    code: 'ACT II OP // BROKEN LEASH',
    title: 'Operation Broken Leash',
    subtitle: 'Track unmarked Directorate cruisers, build a transponder spoofer, and shatter Sector 08.',
    unlockSectorCleared: 5,
    speaker: 'chief_engineer',
    accent: '#f6c445',
    stages: [
      {
        id: 'op_act2_recon',
        phase: 'recon',
        phaseLabel: 'RECON',
        title: 'Mid-Rim Transponder Trace',
        briefing: 'Reach 130 Combined System Rank to triangulate hidden Omega Directorate frequencies.',
        reqType: 'total_level',
        reqValue: 130,
        rewardCredits: 1400,
        rewardItems: [{ itemId: 'nav_data_core', qty: 4 }],
      },
      {
        id: 'op_act2_logistics',
        phase: 'logistics',
        phaseLabel: 'LOGISTICS',
        title: 'Signal Spoofer Fabrication',
        briefing: 'Deliver 16× Titanium Alloy to assemble a Mid-Rim jammer countermeasure.',
        reqType: 'deliver_item',
        deliverItemId: 'titanium_alloy',
        reqValue: 16,
        rewardCredits: 2600,
        rewardItems: [{ itemId: 'nano_repair_kit', qty: 10 }],
      },
      {
        id: 'op_act2_engagement',
        phase: 'engagement',
        phaseLabel: 'ENGAGEMENT',
        title: 'Shatter Sector 08 Blockade',
        briefing: 'Defeat the Sector 08 Boss to expose the Directorate salvage corridor.',
        reqType: 'boss_clear',
        reqValue: 8,
        rewardCredits: 4500,
        rewardItems: [{ itemId: 'plasma_warhead', qty: 10 }],
      },
      {
        id: 'op_act2_debrief',
        phase: 'debrief',
        phaseLabel: 'DEBRIEF',
        title: 'Mid-Rim War-Room Debrief',
        briefing: 'Close Operation Broken Leash and claim classified Mk-III Missile schematics.',
        reqType: 'claim_debrief',
        reqValue: 1,
        rewardCredits: 6500,
        rewardItems: [{ itemId: 'cryo_crystal', qty: 14 }],
        rewardBlueprintId: 'bp_missile_mk3',
        debriefQuote: 'Chief Engineer Orin: "Those Directorate cruisers were built in an automated orbital yard—not a frontier dock. Watch your back around Vex, Captain."',
      },
    ],
  },
  {
    id: 'op_act3',
    act: 3,
    code: 'ACT III OP // COLD VAULT',
    title: 'Operation Cold Vault',
    subtitle: 'Upgrade flagship chassis, stabilize cryo-links, and breach the Sector 14 Harvester perimeter.',
    unlockSectorCleared: 10,
    speaker: 'zero_one',
    accent: '#c084fc',
    stages: [
      {
        id: 'op_act3_recon',
        phase: 'recon',
        phaseLabel: 'RECON',
        title: 'Deep-Core Chassis Certification',
        briefing: 'Evolve your Flagship Hull to Tier 4+ to withstand Deep-Core Harvester jamming.',
        reqType: 'hull_tier',
        reqValue: 4,
        rewardCredits: 6500,
        rewardItems: [{ itemId: 'cryo_crystal', qty: 12 }],
      },
      {
        id: 'op_act3_logistics',
        phase: 'logistics',
        phaseLabel: 'LOGISTICS',
        title: 'Stasis Carrier Stabilization',
        briefing: 'Deliver 20× Cryo Crystal to lock onto ZERO-ONE quantum vault telemetry.',
        reqType: 'deliver_item',
        deliverItemId: 'cryo_crystal',
        reqValue: 20,
        rewardCredits: 11000,
        rewardItems: [{ itemId: 'aetherium_crystal', qty: 10 }],
      },
      {
        id: 'op_act3_engagement',
        phase: 'engagement',
        phaseLabel: 'ENGAGEMENT',
        title: 'Breach Harvester Ring',
        briefing: 'Clear the Sector 14 Boss to open the approach into the Sector 15 Stasis Vault.',
        reqType: 'boss_clear',
        reqValue: 14,
        rewardCredits: 18000,
        rewardItems: [{ itemId: 'iridium_bulkhead', qty: 12 }],
      },
      {
        id: 'op_act3_debrief',
        phase: 'debrief',
        phaseLabel: 'DEBRIEF',
        title: 'Architect Vault Debrief',
        briefing: 'Complete Operation Cold Vault and claim Precursor Mk-III Drone schematics.',
        reqType: 'claim_debrief',
        reqValue: 1,
        rewardCredits: 26000,
        rewardItems: [{ itemId: 'aether_composite', qty: 10 }],
        rewardBlueprintId: 'bp_drone_mk3',
        debriefQuote: 'SIGNAL // ZERO-ONE: "The vault coordinates are yours. Whatever you choose at Sector Fifteen, carry its weight with honor."',
      },
    ],
  },
  {
    id: 'op_act4',
    act: 4,
    code: 'ACT IV OP // MASTER KEY',
    title: 'Operation Master Key',
    subtitle: 'Shield A.R.I.A. against hijack overrides and smash Director Vex forward guard at Sector 19.',
    unlockSectorCleared: 15,
    speaker: 'aria',
    accent: '#f43f5e',
    stages: [
      {
        id: 'op_act4_recon',
        phase: 'recon',
        phaseLabel: 'RECON',
        title: 'Genesis Partition Audit',
        briefing: 'Reach 300 Combined System Rank to decrypt A.R.I.A. hidden security layers.',
        reqType: 'total_level',
        reqValue: 300,
        rewardCredits: 22000,
        rewardItems: [{ itemId: 'neural_matrix', qty: 6 }],
      },
      {
        id: 'op_act4_logistics',
        phase: 'logistics',
        phaseLabel: 'LOGISTICS',
        title: 'Core Bus Hardening',
        briefing: 'Deliver 14× Aether Composite to insulate A.R.I.A. from remote Sovereign overrides.',
        reqType: 'deliver_item',
        deliverItemId: 'aether_composite',
        reqValue: 14,
        rewardCredits: 35000,
        rewardItems: [{ itemId: 'sovereign_nanites', qty: 10 }],
      },
      {
        id: 'op_act4_engagement',
        phase: 'engagement',
        phaseLabel: 'ENGAGEMENT',
        title: 'Break Sovereign Escort Line',
        briefing: 'Clear the Sector 19 Boss to punch straight into Vex Sovereign Ring.',
        reqType: 'boss_clear',
        reqValue: 19,
        rewardCredits: 55000,
        rewardItems: [{ itemId: 'antimatter_torpedo', qty: 12 }],
      },
      {
        id: 'op_act4_debrief',
        phase: 'debrief',
        phaseLabel: 'DEBRIEF',
        title: 'Loyalty Protocol Debrief',
        briefing: 'Finalize Operation Master Key and unlock Mk-III Warp Engine schematics.',
        reqType: 'claim_debrief',
        reqValue: 1,
        rewardCredits: 75000,
        rewardItems: [{ itemId: 'dark_matter_shard', qty: 8 }],
        rewardBlueprintId: 'bp_engine_mk3',
        debriefQuote: 'A.R.I.A.: "All remote Directorate locks are permanently severed, Captain. Nothing stands between us and the Omega Core now."',
      },
    ],
  },
  {
    id: 'op_act5',
    act: 5,
    code: 'ACT V OP // HORIZON DAWN',
    title: 'Operation Horizon Dawn',
    subtitle: 'Forge an Apex Sovereign flagship, overcharge the core, and liberate Sector 25.',
    unlockSectorCleared: 20,
    speaker: 'zero_one',
    accent: '#22d3ee',
    stages: [
      {
        id: 'op_act5_recon',
        phase: 'recon',
        phaseLabel: 'RECON',
        title: 'Apex Hull Synchronization',
        briefing: 'Evolve your Flagship Hull to Tier 8+ to carry the final Omega Gate Key.',
        reqType: 'hull_tier',
        reqValue: 8,
        rewardCredits: 70000,
        rewardItems: [{ itemId: 'dark_matter_shard', qty: 8 }],
      },
      {
        id: 'op_act5_logistics',
        phase: 'logistics',
        phaseLabel: 'LOGISTICS',
        title: 'Zero-Point Core Overcharge',
        briefing: 'Deliver 10× Dark Matter Shard to prime the final Horizon ignition sequence.',
        reqType: 'deliver_item',
        deliverItemId: 'dark_matter_shard',
        reqValue: 10,
        rewardCredits: 110000,
        rewardItems: [{ itemId: 'omega_repair_swarm', qty: 10 }],
      },
      {
        id: 'op_act5_engagement',
        phase: 'engagement',
        phaseLabel: 'ENGAGEMENT',
        title: 'Defeat Omega Horizon Emperor',
        briefing: 'Clear Sector 25 Boss to lift the seventeen-year quarantine across all 25 Jump-Gates.',
        reqType: 'boss_clear',
        reqValue: 25,
        rewardCredits: 170000,
        rewardItems: [{ itemId: 'omega_blueprint', qty: 2 }],
      },
      {
        id: 'op_act5_debrief',
        phase: 'debrief',
        phaseLabel: 'DEBRIEF',
        title: 'Starwright Grand Commendation',
        briefing: 'Claim the Grand Liberation Package and complete the 5-Act Operational Campaign.',
        reqType: 'claim_debrief',
        reqValue: 1,
        rewardCredits: 240000,
        rewardItems: [{ itemId: 'omega_repair_swarm', qty: 12 }],
        debriefQuote: 'SIGNAL // ZERO-ONE: "Twenty-five gates open, one Starwright standing victorious. The galaxy remembers this hour."',
      },
    ],
  },
];

export function getStoryOpStageProgress(
  stage: StoryOpStageDef,
  ctx: {
    totalActions: number;
    totalKills: number;
    highestSectorBossCleared: number;
    hullTier: number;
    totalSkillLevel: number;
    inventory: Record<string, number>;
  }
): { cur: number; req: number; ready: boolean } {
  if (stage.reqType === 'actions') {
    return { cur: ctx.totalActions, req: stage.reqValue, ready: ctx.totalActions >= stage.reqValue };
  }
  if (stage.reqType === 'total_level') {
    return { cur: ctx.totalSkillLevel, req: stage.reqValue, ready: ctx.totalSkillLevel >= stage.reqValue };
  }
  if (stage.reqType === 'hull_tier') {
    return { cur: ctx.hullTier, req: stage.reqValue, ready: ctx.hullTier >= stage.reqValue };
  }
  if (stage.reqType === 'deliver_item' && stage.deliverItemId) {
    const have = ctx.inventory[stage.deliverItemId] ?? 0;
    return { cur: have, req: stage.reqValue, ready: have >= stage.reqValue };
  }
  if (stage.reqType === 'kills') {
    return { cur: ctx.totalKills, req: stage.reqValue, ready: ctx.totalKills >= stage.reqValue };
  }
  if (stage.reqType === 'boss_clear') {
    return { cur: ctx.highestSectorBossCleared, req: stage.reqValue, ready: ctx.highestSectorBossCleared >= stage.reqValue };
  }
  return { cur: 1, req: 1, ready: true };
}

export interface StoryOpsReadyCounts {
  story: number;
  factions: number;
  blackbox: number;
  rivals: number;
  trials: number;
  total: number;
}

/** Computes live notification counts across Story Chapters, Multi-Stage Ops, Factions, Black-Boxes, Rivals & Trials. */
export function getStoryOpsReadyBreakdown(ctx: {
  highestSectorBossCleared: number;
  totalActions: number;
  totalKills: number;
  hullTier: number;
  totalSkillLevel: number;
  inventory: Record<string, number>;
  equippedCount: number;
  activeSynergies: number;
  attackPower: number;
  maxShield: number;
  critChance: number;
  seenStoryIds: string[];
  claimedFactionSteps: string[];
  decodedBlackBoxes: string[];
  defeatedRivalTiers: Record<string, number>;
  completedTrials: string[];
  completedStoryOpStages: string[];
}): StoryOpsReadyCounts {
  let storyCount = 0;
  for (const ch of STORY_CHAPTERS) {
    if (ctx.highestSectorBossCleared >= ch.triggerSectorCleared && !ctx.seenStoryIds.includes(ch.id)) {
      storyCount += 1;
    }
  }
  for (const op of MULTI_STAGE_STORY_OPS) {
    if (ctx.highestSectorBossCleared < op.unlockSectorCleared) continue;
    const nextStage = op.stages.find((st) => !ctx.completedStoryOpStages.includes(st.id));
    if (nextStage && getStoryOpStageProgress(nextStage, ctx).ready) {
      storyCount += 1;
    }
  }

  let factionsCount = 0;
  for (const fac of FACTION_STORYLINES) {
    for (const st of fac.steps) {
      if (ctx.claimedFactionSteps.includes(st.id)) continue;
      const cur =
        st.reqType === 'actions'
          ? ctx.totalActions
          : st.reqType === 'kills'
          ? ctx.totalKills
          : st.reqType === 'boss_clear'
          ? ctx.highestSectorBossCleared
          : st.reqType === 'hull_tier'
          ? ctx.hullTier
          : ctx.totalSkillLevel;
      if (cur >= st.reqValue) factionsCount += 1;
    }
  }

  let blackboxCount = 0;
  for (const box of BLACK_BOX_INVESTIGATIONS) {
    if (ctx.highestSectorBossCleared < box.unlockSectorCleared) continue;
    if (ctx.decodedBlackBoxes.includes(box.id)) continue;
    if (box.decodeCost.every((c) => (ctx.inventory[c.itemId] ?? 0) >= c.qty)) {
      blackboxCount += 1;
    }
  }

  let rivalsCount = 0;
  const combatPower = Math.round(ctx.attackPower + ctx.maxShield * 0.12 + ctx.hullTier * 15);
  for (const r of ACE_RIVAL_COMMANDERS) {
    const defTier = ctx.defeatedRivalTiers[r.id] ?? 0;
    const nextTier = r.tiers.find((t) => t.tier === defTier + 1);
    if (nextTier && ctx.highestSectorBossCleared + 1 >= nextTier.sectorReq && combatPower >= nextTier.powerReq) {
      rivalsCount += 1;
    }
  }

  let trialsCount = 0;
  for (const tr of ENGINEER_BUILD_TRIALS) {
    if (ctx.completedTrials.includes(tr.id)) continue;
    if (tr.check(ctx).done) trialsCount += 1;
  }

  return {
    story: storyCount,
    factions: factionsCount,
    blackbox: blackboxCount,
    rivals: rivalsCount,
    trials: trialsCount,
    total: storyCount + factionsCount + blackboxCount + rivalsCount + trialsCount,
  };
}
