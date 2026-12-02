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
npm run bake:blender          # bakes everything, then converts PNG -> WebP and rewrites src references
powershell -File blender/run_bake.ps1 -ShipsOnly   # ships only (~15-20 min on a GTX 1070, Cycles GPU)
npm run compress:assets       # re-run the WebP conversion + reference rewrite on its own
```
Blender writes PNG; the game loads **WebP** (`scripts/compress_assets.py` + `scripts/rewrite_asset_refs.py`).

## Ship pipeline (3D drydock + sprites)
- `ship_detail.py` — tier-scaled greebles (plates, vents, pipes, antennas, window rows), nozzle rings/vanes, per-family module hardware.
- `ship_pipeline.py` — joins each model, applies procedural PBR (panel lines, grime, edge wear, stripes), Cycles-bakes
  base colour + ORM + normal + emissive, exports `public/assets/models/ship/*.glb` (WebP textures) and renders the sprite.
- Material contract for the web viewer: hulls have `HullBody` (paintable) and `HullDetail` (trims/glass/glow);
  modules have `ModPart`. Keep hull orientation, origin and module attach positions unchanged between bakes.

## Asset Categories
1. `public/assets/baked/gui/` — 9-slice panel frames, header bar bezel, sidebar rail frame, primary/danger/gold 3D bevel buttons, progress bar track & 100% cap frame, hex level badge, card frame.
2. `public/assets/baked/ship/` — 10 evolving flagship hull tiers (`hull_t1` .. `hull_t10`) + 14 modular attachment families × 3 tiers rendered in identical orthographic alignment.
3. `public/assets/baked/enemies/` — Distinct 3D enemy ships & multi-part Sector Bosses (`enemy_*.png`, `boss_*.png`) with dramatic rim lighting and emissive cores.
4. `public/assets/baked/props/` — Baked 3D asteroids, ice comets, gas giant cores, derelict salvage wrecks, planetary drills, and star stations for animated skill scenes.
