"""Master Blender bake orchestrator — runs GUI, Ships, Enemies/Props, 94 Icons, and 34 GLBs cleanly."""
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from bake_gui import bake_all_gui
from bake_ships import bake_all_ships
from bake_enemies_props import bake_all_enemies_and_props
from bake_icons import bake_all_icons

if __name__ == "__main__":
    bake_all_gui()
    bake_all_ships()
    bake_all_enemies_and_props()
    bake_all_icons()
    # Import GLB exporter LAST so its noop_render monkey-patch never suppresses ship PNGs!
    import export_ships_glb
    export_ships_glb.export_all_glb()
    print("=== ALL MELVOR-2 CEL-SHADED BLENDER ASSETS + 94 ICONS + 34 GLBs BAKED ===")
