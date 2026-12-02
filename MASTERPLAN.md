# STARWRIGHT — Masterplan

> **Genre Positioning (Steam & Mobile)**: Sci-Fi Ship-Building, Economy & Galactic Strategy RPG with Deep Automation & Offline Progression.  
> **Official Product Title**: **`STARWRIGHT`** *(clean, iconic 1-word title — 100% unique on Steam & free of crypto/trademark collisions; "Horizon Protocol" is retained strictly in-universe as the Campaign / Story Protocol name)*.

---

## Core Design Pillars

1. **Expanding Horizon (Progressive Disclosure)**  
   Start crisp, fast, and intuitive in the first 10 minutes (*Mining → Forging → 3D Ship Upgrade → Tactical Combat*). Unlock deep layers organically across 25 Sectors so newcomers are never overwhelmed while veterans get hundreds of hours of engineering, strategy, and logistics depth.
2. **Zero Isolated Systems (Interlocked Mega-Loop)**  
   Every system fuels the next:
   - **50 Disciplines & Drones** produce raw ores, gases, ice, bio-rations, alloys, and telemetry cores.
   - **Economy, Barter Guilds & Trade Convoys** turn surplus commodities into rare components, blueprints, faction standing, and credits.
   - **Deep 3D Ship Builder** converts materials & blueprints into Flagships, Wingman Escorts, Cargo Freighters, and Surface Rovers.
   - **Tactical Combat** liberates Sectors, unlocks Jump-Gates, defeats Rivals/Bosses, and protects Strongholds & Convoys.
   - **Planetary Landing & Hex-Grid Strongholds** multiply extraction, uncover Black-Box mysteries, and supply Megastructures.
   - **5-Act Storyline & Side Quests** weave every milestone together with a punchy double plot twist.
3. **100% Automation-Friendly & Deterministic**  
   Active tactics (Parry, Boss Subsystem Targeting, Barter Events, Internal Grid Optimization, Stronghold Layout) grant high efficiency rewards, while automated farming, drones, convoys, and offline catch-up ensure smooth progress without forced grind. Zero random lootboxes or gambling mechanics.
4. **Professional In-Universe Copy Only**  
   All player-facing UI, descriptions, Codex entries, About text, and tooltips must read like an authentic commercial Steam sci-fi RPG. **Never** expose internal tooling, engine names, or compliance notes in UI copy (no mentions of Blender, Three.js, WebGL, Melvor, gacha/maysir, or non-musical audio notes).
5. **Global Visual, Audio & Branding Standards**  
   - **Visuals**: Sleek sci-fi aerospace aesthetics; zero faces/eyes on human/living characters (use sealed visors/helmets, ship silhouettes, faction emblems, and radio audio waveforms).
   - **Audio**: Rich, tactile, cinematic non-musical SFX & space/mechanical ambience (thruster sub-bass, hydraulic drydock locks, weapon impacts, shield resonance, radio comms static/chirps, optional English male VO).
   - **Branding & Platform Standards**: English default UI, theme switcher (with light mode option), justified narrative prose, dual splash sequence (Game Splash → F7 Developer from `G:\My Drive\F7 Developer - Content\F7 Brand`), reliable save system & offline progression.

---

## Interconnected System Architecture

```text
                ┌──────────────────────────────────────────┐
                │   5-ACT STORYLINE & FACTION QUESTLINES   │
                │   (A.R.I.A. · Director Vex · ZERO-ONE)   │
                │     Unlocks Eras, Sectors & Plot Twist   │
                └────────────────────┬─────────────────────┘
                                     │ missions, intel & gate access
        ┌────────────────────────────┼────────────────────────────┐
        ▼                            ▼                            ▼
┌───────────────────┐     ┌─────────────────────┐     ┌───────────────────────┐
│ 50 SKILLS & DRONE │────►│  ECONOMY & BARTER   │────►│  ULTRA SHIP BUILDER   │
│ Ore, Gas, Ice,    │     │  • Supply/Demand    │     │  • 10 3D Hulls        │
│ Bio, Alloys, Sci  │     │  • 4 Barter Guilds  │     │  • Sub-Part Forging   │
└─────────▲─────────┘     │  • Trade Convoys    │     │  • Internal Hull Grid │
          │               └──────────▲──────────┘     │  • Wingman Armada     │
          │ mass extraction          │ supply/escort  └───────────┬───────────┘
          │                          │                            │ combat power
┌─────────┴─────────┐                │                ┌───────────▼───────────┐
│PLANETARY STRONGHOLD│◄──────────────┴────────────────│   TACTICAL COMBAT     │
│ (3D Hex-Grid Land)│   liberate & defend sieges      │ • Boss Subsystems     │
│ • Rover Fog-of-War│                                 │ • Parry & Rival Aces  │
│ • Turret/Extractor│                                 │ • Boss Gauntlet       │
└─────────┬─────────┘                                 └───────────┬───────────┘
          │                                                       │
          └──────────────────────────┬────────────────────────────┘
                                     ▼
                    ┌─────────────────────────────────┐
                    │ ORBITAL MEGASTRUCTURES & ENDGAME│
                    │ • Dyson Swarm / Hyper-Relay     │
                    │ • Engineering Web & Ascension   │
                    │ • Blueprint Share Codes         │
                    └─────────────────────────────────┘
```

---

## 6-Phase Execution Roadmap

### Phase 1 — Steam Presentation, Opening Experience, SFX & Foundation Polish *(CURRENT PRIORITY — polish until 100% approved before Phase 2)*
1. **Rebrand to `STARWRIGHT`**: Update game title, splash branding, window title, Main Menu logo, About view, and headers to **`STARWRIGHT`** (clean 1-word product title; keep *"Horizon Protocol"* strictly in-universe as the Campaign / Story Protocol name, and remove "Starforge" and "Idle" from player-facing branding).
2. **Global In-Universe Copy Cleanup**: Audit and remove all meta/developer text across every view, tooltip, Codex, About, and data file (no mentions of Blender, Three.js, Melvor, gacha/maysir, non-musical, etc.).
3. **Battle UI & Enemy Progression Polish**:
   - Progressive enemy reveal (hide future locked sectors' rosters and show only unlocked hostiles + next classified teaser per zone).
   - Eliminate all Boss skill/phase notification overflows with clamped tactical callout banners and clean `BakedProgressBar` ellipsis handling.
   - Polished tactical Battle Deck layout and crisp cards.
4. **Premium Opening Flow**:
   - **Dual Splash Screen** (fast, skippable: Game Emblem → F7 Developer brand asset).
   - **Live 3D Main Menu** (interactive 3D flagship floating in deep space, *Continue* with slot summary, *New Campaign*, 3 *Save Slots* + Import/Export, *Settings*, *Replay Intro*, *About*, *Exit to Desktop*).
   - **Upgraded Cinematic Intro**:
     - Generate **high-end sci-fi artwork scenes** (shattered Jump-Gate network, dormant Starforge drydock, flagship launch into frontier asteroid belt — zero faces/living creatures) with smooth cinematic Ken Burns camera motion & HUD telemetry overlays.
     - **Cohesive, continuous English narrative** (justified subtitles, smooth pacing across scenes).
     - **English Male Voice-Over (VO)** (deep authoritative male voice selection with clean synchronization & skip support).
   - **Distinct Flagship Creation (New Campaign)**:
     - **4 Starting Doctrines with visually distinct 3D starter ship loadouts** (different mounted 3D modules/attachments visible live in the 3D preview — NOT identical ships with only paint swaps):
       - *Industrial Prospector* (Forward Mining Laser Rig + Sub-Space Cargo Pods)
       - *Vanguard Striker* (Dorsal Railgun Turrets + Axial Plasma Lance)
       - *Aegis Escort* (Reactive Flank Armor + Hex-Deflector Emitters)
       - *Deep-Space Recon* (Quantum Telemetry Radar + Warp Afterburner Nacelles + Phase-ECM Baffles)
     - **Fleet Emblem / Insignia with real gameplay bonuses** (geometric/technical insignias granting deterministic starting perks, e.g. +ATK, +Shield, +Yield, +XP/Speed).
     - Flagship Name, Registry Code, and live 3D Starter Paint Coat selector.
   - **Interactive Guided Onboarding (First 3 Minutes)**:
     - Clear, lightweight, skippable step-by-step HUD guide right inside gameplay:
       1. Engage *Asteroid Mining* and harvest initial ore.
       2. Open *Ship Builder* and mount/upgrade a module (seeing live 3D assembly).
       3. Open *Combat* and defeat the first hostile to unlock the next target.
5. **Upgraded Tactile & Cinematic SFX Engine**:
   - Overhaul `sfxEngine.ts` with rich, layered, non-musical sci-fi audio: crisp aerospace UI clicks/locks, deep thruster sub-bass ignition, warp transition whoosh, kinetic/energy/missile weapon punch, metallic shield deflection, drydock hydraulic/welding FX, and radio comm static/chirps.

---

### Phase 2 — 5-Act Storyline, Radio Comms & Serious Side Quests
- **3 Core Radio Characters** (emblem / sealed visor silhouette + animated audio waveform + short 2–3 line transmissions, zero text walls):
  - `A.R.I.A.` (Shipboard Tactical AI)
  - `DIRECTOR VEX` (Frontier Dispatch Coordinator)
  - `SIGNAL // ZERO-ONE` (Encrypted Precursor Architect Transmission)
- **5-Act Narrative Arc with Double Plot Twist**:
  - *Act I (S01–S05)*: Reopen the Outer Frontier gates; discover the lockdown was intentional.
  - *Act II (S06–S10)*: Break the Mid-Rim blockade; uncover the *Omega Directorate*.
  - *Act III (S11–S15)*: **Twist #1** — `ZERO-ONE` reveals the gates were locked to quarantine runaway *Autonomous Harvesters*; major choice over the *Stasis Vault* (Colony Recovery vs Armada Overclock).
  - *Act IV (S16–S20)*: **Twist #2** — `A.R.I.A.` and your *Starforge Core* are the original Master Key, and *Director Vex* used you to unlock the *Omega Megafactory* for himself.
  - *Act V (S21–S25)*: Defeat Vex's hijack fleet and tame *Omega Sovereign Command* with your own custom armada.
- **Multi-Stage Story Operations** (Recon → Logistics → Engagement → Choice/Debrief).
- **4 Serious Side Quest Types**: 4 Faction Storylines, Black-Box Wreckage Investigations, Named Ace Rival Commanders (who remember you & adapt across sectors), and Chief Engineer Build Trials.

---

### Phase 3 — Dynamic Economy, Barter Guilds & Trade Convoys
- **Regional Supply & Demand**: Transparent sector surplus/shortage pricing across all 25 Sectors.
- **4 Direct Barter Outposts**: Commodity-for-commodity & blueprint trading (making non-combat skills like Exo-Botany, Ice, and Gas essential).
- **Bulk Supply Contracts & Faction Standing**: Deterministic progression unlocking better barter ratios, exclusive parts, and convoy slots.
- **Automated Trade Convoys**: Assign retired Hulls (T1–T9) as Cargo Freighters + Wingman Escorts visibly flying trade routes on the Star-Map (including offline progression).
- **Galactic Trade Bulletin**: Transparent timed economic events (e.g. thermal surge raising Cryo demand).
- **Interactive Skill Stage Events (Optional Active Bonus)**: Occasional clickable anomalies/rich crystal clusters/drifting salvage pods gliding across the Skill Stage for instant yield & Resonance boosts while staying 100% idle-friendly.

---

### Phase 4 — Serious Tactical Combat, Armada Roster & Deep Ship Engineering
- **Combat Depth**: Boss Subsystem Targeting (Shield Core / Weapon Array / Thrusters), Perfect Parry Chains, Boss Gauntlet (5-boss region rush), Damage State VFX, Muzzle Flashes, and live Wingman Escorts.
- **Fleet Hangar / Armada Roster**: Dedicated fleet management screen to name ships, assign roles (*Active Flagship*, *Wingman Left/Right*, *Cargo Freighter*, *Rover Carrier*), and configure formations.
- **Sub-Component Part Forging**: Craft custom weapons/systems from *Barrel + Core + Cooling + Frame*.
- **Internal Hull Reactor Grid**: Cross-section interior blueprint grid with *Reactor, Coolant, Capacitors, Ammo Feeders, Shield Relays* and adjacency bonuses — plus a **Live Firing Range / Boss Simulator** right inside Ship Builder.
- **Ultra-Massive QoL & Automation**:
  - **Smart Auto-Chain Queue**: One-click *Mine → Refine → Craft* chaining when crafting components are missing.
  - **Tactical Autopilot Rules** (unlocked via *Tactical Command*): e.g. auto-match weapon style to boss weakness, auto-advance when target material quota is met.
  - **Combat & Economy Telemetry Dashboard**: Real-time XP/hr, CR/hr, DPS breakdown, and Boss Time-to-Kill (TTK) estimator.

---

### Phase 5 — Planetary Landing & 3D Hex-Grid Stronghold Builder
- **Orbital Drop onto Planets & Uncharted Worlds**: Cohesive 3D/isometric PBR sci-fi hex-grid surface (matching the game's art style).
- **Surface Rover Expeditions**: Reveal *Fog of War*, discover rich veins, ancient vaults, and Black-Box lore.
- **Planetary Stronghold Builder**: Construct Extractors, Fusion Reactors, Refineries, Shield Pylons, Railgun Turrets, and Orbital Elevators with adjacency bonuses, automated orbital exports, and **Base Siege Defense** waves.

---

### Phase 6 — Orbital Megastructures, Unlimited Endgame & Steam Community
- **Infinite / Unlimited Endgame Modes** *(thousands of hours of replayability after Act V)*:
  - **Deep-Void Frontier (Procedural Sectors S26+)**: Infinite scaling depths (*Depth 1, 2, 10, 50, 100…*) with escalating modifiers, rare prototypes, and veteran leader milestones.
  - **Endless Orbital Defense**: Infinite survival wave defense for the Starforge Citadel with deterministic milestone rewards.
- **3D Orbital Megastructures**: Multi-stage Dyson Swarm, Orbital Shipyard, and Hyper-Relay Network built on the Star-Map from galaxy-wide surplus (with infinite Overclock tiers).
- **Engineering Mastery Web**: Deep passive tree with gameplay-changing Keystones.
- **Veteran Ship Identity & Ascension Protocols**: Hull registry history, veteran trims, optional NG+ Challenge Protocols (*Pure Barter*, *Glass Cannon*, *Boss Rush*, *Light-Hull Only*).
- **Blueprint Card & Share Codes**: One-click export/import of custom Flagship & Stronghold builds for Steam/Discord sharing.

---

## Cross-Phase Technical & Release Standards

1. **Save Schema & Migration Safety (`v1 → v2 → v3…`)**
   - Every phase upgrade must preserve existing player saves via versioned migrations with automatic fallback defaults — never break or wipe saves across updates.
2. **Automated Balance & Progression Simulation**
   - Maintain vitest progression simulations covering 1h, 10h, 50h, and 200h+ curves to prevent credit inflation, dead resources, or unintended progression walls.
3. **Platform Build Separation (Steam PC vs Android)**
   - **Steam PC (Premium Paid, Zero Ads)**: Steam Cloud multi-slot sync, Steam Rich Presence (e.g. *"Commanding Mk-V Vanguard • Sector 08"*), Steam Achievements tied to Story Acts / Trials / Deep-Void, Low/Med/High graphics quality presets, and full keyboard hotkeys.
   - **Android (F7 Developer Standard)**: Responsive touch layout, Android system-bar safe areas, policy-compliant AdMob integration, and **Remove Ads IAP (\$4.99)** isolated cleanly behind platform build flags so the Steam build remains 100% ad-free.
