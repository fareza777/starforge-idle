# STARFORGE IDLE: Horizon Protocol

A Steam-ready Galactic Spaceship Idle RPG built with **Electron + React + TypeScript + Three.js + Zustand** and a custom **Blender 5.3 Procedural 3D Asset & Baking Pipeline**.

## Key Features
- **50 Galactic Ship Systems (Rank 1–100)** organized across **5 Ship Deck Compartments** (*Tactical Bridge*, *Extraction Bay*, *Starforge Foundry*, *Science Deck*, *Fleet Operations*) with progressive unlocking.
- **Cinematic Command Deck & 14 Contextual Operation Animations:** Every skill runs an authentic animated space scene matching its description (Bounty Hunting dogfights against wanted ships, Gunnery calibration range, Autonomous drone squadrons, Orbital Foundry welding, Hyperspace Warp Gate trade convoys, Asteroid slalom, 360° Radar sweeps, etc.).
- **Single Evolving 3D Flagship (10 Hull Tiers + 8 Modular Hardpoints):** Progress from *Mk-I Scrap Prospector* to *Mk-X Sovereign Ark* with live visual mesh upgrades and an interactive **360° 3D Orbital Hangar** (`Three.js` + real Blender-exported `.glb` PBR models).
- **Interactive 12-Sector Galactic Star-Map & Sequential Boss Progression:** 12 star systems with 84 distinct hostiles (6 sequential enemies + 1 multi-phase Sector Boss per sector), warp-in respawn delays, and challenging economy/combat balancing.
- **Unified Live Activity Mini-HUD:** Real-time background combat & skill progress overlay with live loot drop tracking while navigating other decks.
- **Steamworks Bridge & Desktop Build:** Pre-wired IPC bridge for Steam Cloud, Achievements, and Rich Presence, plus offline progression, daily supply, and procedural zero-instrument sci-fi SFX.

## Development & Build
```bash
# Install dependencies
npm install

# Run web preview
npm run dev

# Build production bundle
npm run build

# Run Electron desktop app
npm run electron:dev

# Re-bake all 3D Blender assets & .glb models (requires Blender 5.3)
powershell -ExecutionPolicy Bypass -File ./blender/run_bake.ps1
```
