---
name: blender-bake
description: >-
  Project-local Blender procedural modeling & baking pipeline for STARFORGE IDLE: Horizon Protocol.
  Generates custom baked 3D sci-fi GUI frames, buttons, progress bar bezels, evolving flagship hulls,
  modular ship attachments, enemies, bosses, asteroids, planets, and skill emblems.
---

# STARFORGE IDLE — Blender Bake Pipeline

All Blender baking scripts live in `blender/scripts/` and output baked game assets into `public/assets/baked/`.

## Running the Bake Pipeline
```powershell
& "<path-to-blender.exe>" --background --python blender/scripts/bake_all.py
```

## Asset Categories
1. `public/assets/baked/gui/` — 9-slice panel frames, header bar bezel, sidebar rail frame, primary/danger/gold 3D bevel buttons, progress bar track & 100% cap frame, hex level badge, card frame.
2. `public/assets/baked/ship/` — 10 evolving flagship hull tiers (`hull_t1.png` .. `hull_t10.png`) + 8 modular attachment families (`turret`, `missile`, `shield`, `mining`, `armor`, `engine`, `radar`, `drone`) rendered in identical orthographic alignment.
3. `public/assets/baked/enemies/` — Distinct 3D enemy ships & multi-part Sector Bosses (`enemy_*.png`, `boss_*.png`) with dramatic rim lighting and emissive cores.
4. `public/assets/baked/props/` — Baked 3D asteroids, ice comets, gas giant cores, derelict salvage wrecks, planetary drills, and star stations for animated skill scenes.
