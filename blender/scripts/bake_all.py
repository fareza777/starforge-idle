"""Master Blender bake orchestrator — GUI, ships, enemies, props, icons, portraits and megastructures."""
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from bake_gui import bake_all_gui
from bake_ships import bake_all_ships
from bake_enemies import bake_all_enemies
from bake_props import bake_all_props
from bake_icons import bake_all_icons
from bake_skill_icons import bake_all_skill_icons
import bake_megastructures
import bake_vfx

if __name__ == "__main__":
    bake_all_gui()
    bake_all_ships()  # hull/module sprites + texture-baked GLBs (ship_pipeline)
    bake_all_enemies()  # 8 enemies, 12 bosses, 3 rival ace ships
    bake_all_props()  # 12 skill-action props
    bake_all_icons()  # nav + item icons
    bake_all_skill_icons()  # 50 unique skill icons
    sys.argv = [sys.argv[0]]  # megastructure / VFX CLIs: no filter -> bake all
    bake_megastructures.main()
    bake_vfx.main()  # battle & skill VFX flipbooks (fireballs, smoke, flare, shockwave, debris)
    # Portraits run standalone: blender --background --python bake_portraits.py
    print("=== ALL BLENDER ASSETS BAKED ===")
