"""
Exports all 10 flagship hull tiers (hull_t1..10.glb) and 14 module families x 3 tiers (mod_<family>_<1|2|3>.glb)
as textured glTF 2.0 PBR models, and re-renders the matching 2D sprites in public/assets/baked/ship/.

The heavy lifting (geometry detail, procedural material -> Cycles texture bake, WebP glTF export,
sprite render) lives in ship_pipeline.py. Optional CLI filter after `--`, e.g.
    blender --background --python export_ships_glb.py -- hull_t3 mod_turret_2 mod
"""
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import ship_pipeline  # noqa: E402

GLB_OUT_DIR = ship_pipeline.GLB_OUT_DIR


def export_all_glb(only=None):
    print("=== EXPORTING 52 TEXTURE-BAKED PBR .GLB SHIP MODELS + SPRITES ===")
    ship_pipeline.export_all(only=only)
    print("=== ALL 52 SHIP MODELS EXPORTED ===")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    export_all_glb(only=argv or None)
