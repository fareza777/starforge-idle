"""
STARWRIGHT — Phase 5 hex-grid Stronghold sprite bake (v3: Cycles, sculpted terrain, dense
hard-surface buildings). 19 transparent 512x512 sprites -> public/assets/baked/stronghold/.

Usage:
  blender --background --python blender/scripts/bake_stronghold.py -- [name ...]
  (no names = all 19; names are file stems, e.g. hex_cryo bldg_reactor unit_rover)
Then: python scripts/compress_assets.py public/assets/baked/stronghold

Env: STRONGHOLD_SAMPLES (default 96), STRONGHOLD_SS (supersample, default 2),
     STRONGHOLD_OUT (output dir override for previews).
Modules: stronghold_kit (scene/materials/post), stronghold_terrain (5 hexes + fog),
         stronghold_features (ore vein, thermal vent, vault), stronghold_bldg_a / _b (8 buildings),
         stronghold_units (rover, siege raider).
"""
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import stronghold_bldg_a as bldg_a  # noqa: E402
import stronghold_bldg_b as bldg_b  # noqa: E402
import stronghold_features as features  # noqa: E402
import stronghold_terrain as terrain  # noqa: E402
import stronghold_units as units  # noqa: E402

BAKERS = {
    "hex_frontier": lambda: terrain.bake_hex("frontier"),
    "hex_cryo": lambda: terrain.bake_hex("cryo"),
    "hex_solar": lambda: terrain.bake_hex("solar"),
    "hex_emerald": lambda: terrain.bake_hex("emerald"),
    "hex_void": lambda: terrain.bake_hex("void"),
    "feat_fog_cloud": terrain.bake_fog,
    "feat_ore_vein": features.bake_ore_vein,
    "feat_thermal_vent": features.bake_thermal_vent,
    "feat_ancient_vault": features.bake_ancient_vault,
    "bldg_command_hub": bldg_a.bake_command_hub,
    "bldg_extractor": bldg_a.bake_extractor,
    "bldg_reactor": bldg_a.bake_reactor,
    "bldg_refinery": bldg_a.bake_refinery,
    "bldg_shield_pylon": bldg_b.bake_shield_pylon,
    "bldg_railgun_turret": bldg_b.bake_railgun_turret,
    "bldg_orbital_elevator": bldg_b.bake_orbital_elevator,
    "bldg_rover_depot": bldg_b.bake_rover_depot,
    "unit_rover": units.bake_rover,
    "unit_siege_raider": units.bake_siege_raider,
}


def main(names=None):
    names = names or list(BAKERS)
    unknown = [n for n in names if n not in BAKERS]
    if unknown:
        raise SystemExit(f"[STRONGHOLD] unknown asset(s): {unknown}; valid: {sorted(BAKERS)}")
    for n in names:
        BAKERS[n]()
    print(f"[STRONGHOLD] baked {len(names)} sprite(s)")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    main(argv or None)
