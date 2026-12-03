import { ActiveView } from '../types/game';

export interface PageTourStep {
  id: string;
  selectors: string[];
  title: string;
  body: string;
  tacticalTip: string;
}

export interface PageTourGuide {
  viewId: ActiveView;
  pageLabel: string;
  accent: string;
  steps: PageTourStep[];
}

/**
 * COMPREHENSIVE PER-PAGE INTERACTIVE SPOTLIGHT GUIDES (10 CORE VIEWS).
 * Triggered automatically the FIRST time a commander opens any page, walking through
 * every critical control and underlying game mechanic on that screen in full detail.
 */
export const PAGE_TOUR_GUIDES: Partial<Record<ActiveView, PageTourGuide>> = {
  skill: {
    viewId: 'skill',
    pageLabel: 'SHIP DECKS & OPERATIONS',
    accent: '#38bdf8',
    steps: [
      {
        id: 'skill_rail',
        selectors: ['[data-tour="skill-deck-rail"]'],
        title: 'Five Ship Compartments (50 Disciplines)',
        body: 'All 50 ship disciplines are organized into five compartments: TAC (Combat), EXT (Extraction), FAB (Fabrication), SCI (Science), and OPS (Operations). New skills unlock progressively via ranks, sector bosses, and hull tiers.',
        tacticalTip: 'Every skill reaching Rank 25, 50, 75, or 100 permanently empowers your entire fleet with global Speed, XP, and Attack milestones.',
      },
      {
        id: 'skill_stage',
        selectors: ['[data-tour="skill-stage"]'],
        title: 'Live Orbital Operations Stage',
        body: 'This viewport tracks your flagship and deployed drones in real time. Your flagship can only occupy one live station at a time — if it deploys into Sector Combat, your fabricated Escort Drones remain here to keep harvesting.',
        tacticalTip: 'Watch the Vein Purity indicator on Extraction skills — rich veins boost cycle yield before refreshing automatically.',
      },
      {
        id: 'skill_telemetry',
        selectors: ['[data-tour="skill-telemetry"]'],
        title: 'Cycle Telemetry & 5x Hyper-Resonance',
        body: 'Tracks exact cycle duration, Discipline Rank XP, Action Speed, and Double Output chance. While running an operation, Resonance charges up to 100% — trigger 5x Pulse for an instant five-cycle harvest burst.',
        tacticalTip: 'Fabrication & Combat skills continue running offline seamlessly when you close the game, syncing full gains when you return.',
      },
      {
        id: 'skill_drones',
        selectors: ['[data-tour="skill-drones"]'],
        title: 'Autonomous Escort Drone Bays',
        body: 'Fabricate Escort Drones inside Robotics & Drone Craft (FAB) to expand up to 3 parallel drone bays. Assign each drone to ANY unlocked skill and action — drones run simultaneously even while your flagship is fighting Sector Bosses!',
        tacticalTip: 'Unlock Bay 2 by defeating Sector 08 Boss and Bay 3 by defeating Sector 16 Boss.',
      },
      {
        id: 'skill_ops',
        selectors: ['[data-tour="skill-operations"]'],
        title: 'Operations Deck & Mastery Pool',
        body: 'Select an operation card to engage it, or spend accumulated Mastery Pool XP to raise individual Action Mastery for faster cycles and higher yield. Keep Mastery Pool above 10%, 25%, 50%, and 95% for passive global bonuses.',
        tacticalTip: 'Missing feedstock for a Fabrication recipe? Click Auto-Chain on the card to harvest prerequisites automatically first.',
      },
    ],
  },

  combat: {
    viewId: 'combat',
    pageLabel: 'TACTICAL COMBAT BRIDGE',
    accent: '#f45b69',
    steps: [
      {
        id: 'combat_telemetry',
        selectors: ['[data-tour="combat-telemetry"]'],
        title: 'Mirrored Combatant Telemetry',
        body: 'Monitor Flagship Hull, Deflector Shield, and Attack Cadence against the locked hostile. Passive Shield Regen is capped at 3.8% Max Shield/sec so you can never facetank late-game bosses purely on passive regen.',
        tacticalTip: 'Always carry upgraded Repair Kits (Patch Gel -> Nano Repair -> Cryo Med -> Sovereign Nanites) before challenging a new Sector Boss.',
      },
      {
        id: 'combat_roster',
        selectors: ['[data-tour="combat-roster"]'],
        title: '25 Galactic Sectors & 5 Boss Gauntlets',
        body: 'Each sector unlocks 6 sequential hostile tiers leading up to a Multi-Phase Sector Boss. Defeating the Sector Boss unlocks the next Jump Gate and drops rare 3D Ship Part Blueprints. Switch to Gauntlet to chain 5 region bosses back-to-back.',
        tacticalTip: 'Repeatedly defeating Sector Bosses builds permanent Boss Mastery ATK bonuses (up to 25 kills per boss).',
      },
      {
        id: 'combat_arena',
        selectors: ['[data-tour="combat-arena"]'],
        title: 'Live Arena & Boss Subsystem Targeting',
        body: 'During Boss duels, target specific subsystems directly above the arena: shattering the Shield Core strips shields and halts Boss shield regeneration & Phase Barriers; breaking the Weapon Array cuts Boss Attack by 25% and slows Siege Strikes; breaking Thrusters adds +14% Crit Chance & +20% Crit Damage.',
        tacticalTip: 'Never leave a Boss Shield Core unbroken past Phase II — it snaps back a +15% Emergency Phase Barrier if intact.',
      },
      {
        id: 'combat_tactics',
        selectors: ['[data-tour="combat-tactics"]'],
        title: 'Adaptive Weakness, Stances & Autopilot',
        body: 'Bosses use an Adaptive Deflector: matching their current Weakness deals +30% damage, while using the wrong Weapon Style suffers -16% deflection! Phase III bosses shift weaknesses mid-fight. Toggle Combat Stances, Photonic Directives, or Tactical Autopilot rules here.',
        tacticalTip: 'New Weapon Styles unlock through progression: Energy via Directed Energy, Ordnance via Sector 02+, and Drone via Escort Drones.',
      },
      {
        id: 'combat_controls',
        selectors: ['[data-tour="combat-controls"]'],
        title: 'Shield Surge Parry, Overdrive & Auto-Repair',
        body: 'Set your Auto-Repair threshold (or press Enter for manual Repair). Fire Overdrive at 100% charge for massive burst damage, and trigger Shield Surge while a Boss is charging its telegraphed 2.95x Siege Strike to execute a Perfect Parry — negating all damage, stunning the boss, and building Parry Chain counter ATK!',
        tacticalTip: 'Press Space anytime to pause or resume combat without losing your active encounter or Parry Chain.',
      },
    ],
  },

  shipyard: {
    viewId: 'shipyard',
    pageLabel: '3D SHIP BUILDER & DRYDOCK',
    accent: '#38bdf8',
    steps: [
      {
        id: 'shipyard_viewport',
        selectors: ['[data-tour="shipyard-viewport"]'],
        title: 'Live Interactive 3D Flagship Drydock',
        body: 'Drag to orbit and inspect your flagship in real-time 3D. Every modular hardpoint you equip, Hull Tier you evolve (T1 through T10), and Armor Paint coating you unlock appears physically on your ship here, in Combat, and across Skill Operations.',
        tacticalTip: 'Click any mounted hardware bay on the right to focus the 3D camera directly onto that physical hardpoint.',
      },
      {
        id: 'shipyard_presets',
        selectors: ['[data-tour="shipyard-presets"]'],
        title: 'Three Instant Loadout Presets',
        body: 'Save up to three complete flagship configurations (Hull, Paint, and all 14 equipped 3D parts). Switch instantly between a pure Boss-Killer combat setup, a high-speed Extraction/Mining rig, and a Loot/XP farming loadout.',
        tacticalTip: 'Save your Combat Preset before experimenting with pure Mining or Double-Yield builds.',
      },
      {
        id: 'shipyard_synergies',
        selectors: ['[data-tour="shipyard-synergies"]'],
        title: 'Modular Set Synergies',
        body: 'Equipping matching pairs of 3D hardpoints activates permanent Modular Set Synergies — granting large multiplicative bonuses to Attack, Critical Strike, Deflector Shield, Action Speed, and Double Output.',
        tacticalTip: 'Hover any synergy badge to see its exact two required hardpoint families and active bonus.',
      },
      {
        id: 'shipyard_tabs',
        selectors: ['[data-tour="shipyard-tabs"]'],
        title: 'Eight Deep Engineering Bays',
        body: 'Switch across Equip (mount & enhance parts up to +10), Blueprints (forge 56 parts from Common to Legendary), Custom Forge (tune sub-components), Reactor Grid (adjacency bonus cells), Armada (deploy retired hulls as wingmen), Firing Range (live DPS test), Hulls (evolve T1->T10), and Core Tuning (permanent bay upgrades).',
        tacticalTip: 'Old unlocked Hulls never go to waste — assign them as Armada Wingmen or Trade Convoys once you evolve to higher tiers!',
      },
    ],
  },

  starmap: {
    viewId: 'starmap',
    pageLabel: 'GALACTIC STAR-MAP',
    accent: '#22d3ee',
    steps: [
      {
        id: 'starmap_regions',
        selectors: ['[data-tour="starmap-regions"]'],
        title: 'Three Galactic Regions & Deep-Void S26+',
        body: 'Navigate across 25 sequential Sectors divided into Outer Frontier (S01–09), Mid-Rim Nebula (S10–17), and Omega Core (S18–25). Once Sector 25 falls, use the Deep-Void S26+ shortcut to breach infinite procedural depths.',
        tacticalTip: 'A golden dot on a region tab alerts you to an active Sector Anomaly ready to scan for instant credits and rare salvage.',
      },
      {
        id: 'starmap_canvas',
        selectors: ['[data-tour="starmap-canvas"]'],
        title: 'Interactive 3D Celestial Chart',
        body: 'Click any unlocked sector planet to inspect its telemetry or station your flagship there. You will also see live Trade Convoys flying between ports, pulsing Sector Anomalies to scan, and hidden Uncharted Mystery Planets holding exclusive Epic & Legendary blueprints.',
        tacticalTip: 'Check each region edges for glowing "???" Uncharted Worlds — they are the premier source of Mk-III & Mk-IV Ship Part Blueprints.',
      },
      {
        id: 'starmap_dossier',
        selectors: ['[data-tour="starmap-dossier"]'],
        title: 'Sector Command Dossier & Station Buffs',
        body: 'Every sector grants a unique Active Station Buff (such as +Action Speed, +Attack, +Loot, or +XP) whenever your flagship is stationed there. Use the bottom action buttons to deploy straight into Sector Combat, Planetary Stronghold landing, or key extraction skills.',
        tacticalTip: 'Relocate your flagship to a Speed or Yield sector before long offline mining sessions, and move to an Attack/Shield sector before Boss fights.',
      },
    ],
  },

  stronghold: {
    viewId: 'stronghold',
    pageLabel: 'PLANETARY STRONGHOLD',
    accent: '#f59e0b',
    steps: [
      {
        id: 'stronghold_worlds',
        selectors: ['[data-tour="stronghold-worlds"]'],
        title: 'Five Landable Biome Worlds',
        body: 'Establish permanent surface colonies across five distinct worlds: Ferrite-IV (S01), Glacia-IX (S03), Helios Mesa (S05), Verdant Plateau (S08), and Aether Reach (S14). Each world extracts its regional ore, refines local alloys, and exports automated revenue.',
        tacticalTip: 'You can land on Ferrite-IV as soon as you clear Sector 01 Boss OR reach Asteroid Mining Rank 10.',
      },
      {
        id: 'stronghold_surface',
        selectors: ['[data-tour="stronghold-hex"]', '[data-tour="stronghold-drop"]'],
        title: 'Orbital Drop & 3D Hex-Grid Surface',
        body: 'Perform an Orbital Drop to deploy your Command Hub onto a 37-hex planetary surface. Click revealed tiles to build infrastructure, or dispatch your Surface Recon Rover into Fog-of-War tiles to uncover Rich Ore Veins (+75% extraction), Geothermal Vents (+80% power), and Ancient Precursor Vaults!',
        tacticalTip: 'Excavating Ancient Precursor Vaults grants Research Points, Precursor Ciphers, Surface Lore, and a permanent +10% colony output boost.',
      },
      {
        id: 'stronghold_kpi',
        selectors: ['[data-tour="stronghold-kpi"]', '[data-tour="stronghold-inspector"]', '[data-tour="stronghold-drop"]'],
        title: 'Power Grid, Auto-Exports & Base Sieges',
        body: 'Keep Power Produced >= Power Consumed for 100% efficiency. Build an Orbital Mass-Driver Elevator to automatically ship raw ores, refined alloys, and export Credits straight to your flagship every 20 seconds (including offline!). Protect the base with Rail Turrets and Shield Pylons against Raider Sieges.',
        tacticalTip: 'Repelling a Raider Siege grants Credits, Salvage Scrap, and a 5-minute +25% Export Overdrive — and you can fire Flagship Orbital Strikes to help defend!',
      },
    ],
  },

  market: {
    viewId: 'market',
    pageLabel: 'GALACTIC MARKET & LOGISTICS',
    accent: '#f6c445',
    steps: [
      {
        id: 'market_bulletin',
        selectors: ['[data-tour="market-bulletin"]'],
        title: 'Live Galactic Trade Bulletin',
        body: 'Rotating economic events surge demand by +34% to +40% for specific commodities every 12 minutes. Sell your mined ores, alloys, or combat salvage during matching bulletins and in Shortage sectors to maximize Credit returns.',
        tacticalTip: 'Market buy spreads prevent artificial buy-craft-sell loops — real profit comes from Extraction, Refining, Salvage, and regional timing.',
      },
      {
        id: 'market_tabs',
        selectors: ['[data-tour="market-tabs"]'],
        title: 'Exchange, Barter Guilds, Contracts & Convoys',
        body: 'Use Regional Exchange to trade across unlocked sectors; Barter Guilds to swap surplus resources directly for alloys, repair kits, and exclusive blueprints (raising Outpost Rank up to -20% cost discount); Bulk Contracts for high Standing; and Automated Trade Convoys to deploy retired Hulls for steady passive income.',
        tacticalTip: 'Unlock your first Automated Trade Convoy slot right after clearing Sector 01 Boss or evolving to Hull Tier 2.',
      },
    ],
  },

  cargo: {
    viewId: 'cargo',
    pageLabel: 'CARGO HOLD & LOGISTICS',
    accent: '#34d399',
    steps: [
      {
        id: 'cargo_header',
        selectors: ['[data-tour="cargo-header"]'],
        title: 'Unified Fleet Cargo & Valuation',
        body: 'Every ore, gas canister, refined alloy, repair ration, relic, and blueprint collected across all 50 skills, drones, strongholds, and battles is stored here. Filter by category or sort by Total Value, Quantity, or Rarity.',
        tacticalTip: 'Every single one of the 56 galactic items connects to Crafting, Barter, Ship Evolution, or Megastructures — avoid liquidating rare alloys prematurely.',
      },
      {
        id: 'cargo_grid',
        selectors: ['[data-tour="cargo-grid"]'],
        title: 'Item Inspector & Automated Surplus Routes',
        body: 'Click any item stack to inspect its direct farming skill (with 1-click jump), sell controlled quantities, or configure Automated Logistics Routes to auto-sell only surplus quantities above your chosen reserve threshold.',
        tacticalTip: 'Set a safe reserve (e.g., 100 units) on common ores via Logistics Routes so your refinery never runs dry while excess converts cleanly into Credits.',
      },
    ],
  },

  missions: {
    viewId: 'missions',
    pageLabel: 'STORY & TACTICAL OPERATIONS',
    accent: '#c084fc',
    steps: [
      {
        id: 'missions_tabs',
        selectors: ['[data-tour="missions-tabs"]'],
        title: 'Six Pillars of Campaign Progression',
        body: 'Track all narrative and milestone tracks in one command hub: 5-Act Story & Multi-Stage Story Ops, Faction Storylines, Black-Box Investigations, live Ace Rival Duels, Engineer Build Trials, and Command Quests.',
        tacticalTip: 'Red badges on the top nav and tabs indicate completed objectives, decodable Black-Boxes, or unlocked Ace Rival duels ready to claim right now.',
      },
    ],
  },

  ascension: {
    viewId: 'ascension',
    pageLabel: 'ENDGAME & ASCENSION HUB',
    accent: '#f59e0b',
    steps: [
      {
        id: 'endgame_identity',
        selectors: ['[data-tour="endgame-identity"]'],
        title: 'Veteran Command Identity & Endgame Currencies',
        body: 'Displays your permanent Veteran Rank Title alongside three core endgame resources: Engineering Mastery Cores (for the Mastery Web), Void Essence (from Deep-Void S26+ sorties), and Quantum Points (from Horizon Ascension, Deep-Void, and Citadel milestones).',
        tacticalTip: 'You start with 2 calibration Mastery Cores — spend them in the Mastery Web immediately for a permanent early-game boost (Respec is 100% free!).',
      },
      {
        id: 'endgame_tabs',
        selectors: ['[data-tour="endgame-tabs"]'],
        title: 'Six Endgame & Infinite Longevity Pillars',
        body: 'Construct 3D Orbital Megastructures (Stage 1–5 + Infinite Overclock), breach procedural Deep-Void S26+ Bosses, defend the Starforge Citadel in Endless Defense (unlocks post-S03 Boss), customize the 12-Node Mastery Web, activate NG+ Challenge Protocols & SW1-... Share Codes, and manage Ascension & Armada Expeditions.',
        tacticalTip: 'Stacking NG+ Challenge Protocols multiplies your Endgame Credits, Void Essence, QP, and Mastery Core payouts up to 2.20x!',
      },
      {
        id: 'endgame_stage',
        selectors: ['[data-tour="endgame-stage-hero"]', '[data-tour="endgame-stage"]'],
        title: 'Megastructures, Keystones & Blueprint Sharing',
        body: 'Each Megastructure completing Stage 5 unlocks Infinite Overclock tiers and grants bonus Mastery Cores. In Protocols & Share, generate a compact SW1-... Blueprint Code to share your full Flagship, Reactor Grid, Mastery Web, and Megastructure build offline.',
        tacticalTip: 'Visit Mastery Web anytime to freely respec between Artillery, Aegis, Industry, and Armada Nexus (2x Armada) keystones for different bosses.',
      },
    ],
  },

  codex: {
    viewId: 'codex',
    pageLabel: 'GALACTIC 3D CODEX & MILESTONES',
    accent: '#38bdf8',
    steps: [
      {
        id: 'codex_header',
        selectors: ['[data-tour="codex-header"]'],
        title: 'Galactic Completion Archive',
        body: 'Tracks total completion across all 25 Sector Bosses (with Boss Mastery Lv 1–5), 56 Ship Part Blueprints, 56 Items, 10 Evolving Hull Tiers, and 6 Uncharted Mystery Worlds.',
        tacticalTip: 'Boss Mastery adds permanent Attack Power for every boss kill (up to 25 kills per boss) — check here to spot low-kill bosses worth revisiting.',
      },
      {
        id: 'codex_tabs',
        selectors: ['[data-tour="codex-tabs"]'],
        title: 'Global Skill Rank Milestones',
        body: 'Switch to the Skill Rank Milestones tab to monitor your Rank 25 / 50 / 75 / 100 progress across all 50 disciplines. Every milestone tier stacks permanent global Action Speed, XP, and Attack Power across your entire account.',
        tacticalTip: 'Leveling cheaper early skills to Rank 25 is one of the fastest ways to stack early permanent global Speed and Attack bonuses.',
      },
    ],
  },
};
