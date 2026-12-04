"""Master Blender bake orchestrator — GUI, ships, enemies, props, icons, portraits, megastructures and star-map."""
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
import bake_nav_icons
import bake_stronghold
import bake_starmap
import bake_vfx

if __name__ == "__main__":
    bake_all_gui()
    bake_all_ships()  # hull/module sprites + texture-baked GLBs (ship_pipeline)
    bake_all_enemies()  # 8 enemies, 12 bosses, 3 rival ace ships
    bake_all_props()  # 12 skill-action props
    bake_all_icons()  # 56 item icons (bake_item_icons)
    bake_all_skill_icons()  # 50 unique skill icons
    sys.argv = [sys.argv[0]]  # megastructure / nav / stronghold / star-map / VFX CLIs: no filter -> bake all
    bake_megastructures.main()
    bake_nav_icons.main()  # 24 nav / ship-slot icons + 7 daily supply crates
    bake_stronghold.main()  # 19 stronghold hex tiles, buildings, features and units
    bake_starmap.main()  # 25 sectors, 6 uncharted worlds, 3 anomalies
    bake_vfx.main()  # battle & skill VFX flipbooks (fireballs, smoke, flare, shockwave, debris)
    # Portraits and the splash emblem run standalone: bake_portraits.py, bake_emblem.py
    print("=== ALL BLENDER ASSETS BAKED ===")
