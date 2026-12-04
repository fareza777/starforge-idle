"""
Bakes the 56 item icons (ores, gases, refined goods, tech, munitions, consumables, relics).

    blender --background --python blender/scripts/bake_item_icons.py -- [item_id ...] [--out DIR]
            [--raw DIR] [--samples N] [--post-only]

No ids = all 56. Each item is modelled by its own builder (item_icons_*.py), rendered in Cycles at
512 px into --raw (default: <tmp>/starforge_item_raw), then post-processed (bloom + rarity halo) and
downsampled to a 256x256 RGBA PNG named <item_id>.png in --out (default public/assets/baked/icons/items).
--post-only re-runs only the post step from existing raw renders.
Afterwards: python scripts/compress_assets.py public/assets/baked/icons/items  (PNG -> WebP).
"""
import os
import sys
import tempfile
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import item_icon_kit as K  # noqa: E402
import item_icons_ores  # noqa: E402
import item_icons_gas  # noqa: E402
import item_icons_refined  # noqa: E402
import item_icons_tech  # noqa: E402
import item_icons_misc  # noqa: E402

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "icons", "items"))
RAW_DIR = os.path.join(tempfile.gettempdir(), "starforge_item_raw")

# id -> (accent hex for rim light / halo, rarity). Accents follow src/data/skills.ts colours,
# except where the data colour is a neutral grey that would not tint anything.
SPECS = {
    'ferrite_ore': ('#e0773a', 'common'),
    'copper_ferrite_ore': ('#fb923c', 'common'),
    'cobalt_ore': ('#60a5fa', 'uncommon'),
    'titanium_ore': ('#38bdf8', 'uncommon'),
    'tungsten_ore': ('#94a3b8', 'uncommon'),
    'iridium_ore': ('#818cf8', 'rare'),
    'platinum_ore': ('#e2e8f0', 'rare'),
    'void_quartz': ('#c084fc', 'rare'),
    'solar_amber_crystal': ('#f59e0b', 'epic'),
    'aetherium_crystal': ('#22d3ee', 'epic'),
    'neutronium_ore': ('#f472b6', 'epic'),
    'starforge_core_ore': ('#fbbf24', 'legendary'),
    'omega_prism_ore': ('#67e8f9', 'legendary'),
    'helium3_gas': ('#60a5fa', 'common'),
    'deuterium_gas': ('#22d3ee', 'uncommon'),
    'xenon_ion_gas': ('#818cf8', 'uncommon'),
    'plasma_isotope': ('#f472b6', 'rare'),
    'nebula_aether_gas': ('#c084fc', 'epic'),
    'cryo_crystal': ('#67e8f9', 'uncommon'),
    'salvage_scrap': ('#f59e0b', 'common'),
    'solar_cell_charge': ('#fde047', 'uncommon'),
    'bio_algae': ('#4ade80', 'common'),
    'antimatter_cell': ('#fb7185', 'epic'),
    'dark_matter_shard': ('#c084fc', 'legendary'),
    'singularity_essence': ('#f472b6', 'legendary'),
    'ferrite_plate': ('#cbd5e1', 'common'),
    'cobalt_steel_bar': ('#60a5fa', 'uncommon'),
    'titanium_alloy': ('#38bdf8', 'uncommon'),
    'tungsten_plate': ('#cbd5e1', 'rare'),
    'platinum_conduit': ('#a5f3fc', 'rare'),
    'iridium_bulkhead': ('#a78bfa', 'rare'),
    'aether_composite': ('#22d3ee', 'epic'),
    'neutronium_plate': ('#f472b6', 'epic'),
    'starforge_ingot': ('#facc15', 'legendary'),
    'omega_sovereign_alloy': ('#fde047', 'legendary'),
    'optic_lens': ('#22d3ee', 'uncommon'),
    'micro_processor': ('#2dd4bf', 'rare'),
    'fusion_coil': ('#f59e0b', 'rare'),
    'warp_regulator': ('#818cf8', 'epic'),
    'neural_matrix': ('#c084fc', 'epic'),
    'railgun_slug_pack': ('#fb923c', 'uncommon'),
    'plasma_warhead': ('#fb7185', 'rare'),
    'antimatter_torpedo': ('#f43f5e', 'epic'),
    'drone_chassis': ('#34d399', 'epic'),
    'emergency_sealant': ('#a3e635', 'common'),
    'patch_gel': ('#4ade80', 'common'),
    'nano_repair_kit': ('#22d3ee', 'uncommon'),
    'cryo_med_pack': ('#38bdf8', 'rare'),
    'aether_regen_pack': ('#2dd4bf', 'epic'),
    'sovereign_nanites': ('#fbbf24', 'epic'),
    'omega_repair_swarm': ('#67e8f9', 'legendary'),
    'nav_data_core': ('#38bdf8', 'uncommon'),
    'precursor_cipher': ('#22d3ee', 'rare'),
    'xeno_relic': ('#f59e0b', 'epic'),
    'boss_blueprint': ('#fde047', 'legendary'),
    'omega_blueprint': ('#67e8f9', 'legendary'),
}

BUILDERS = {}
for _mod in (item_icons_ores, item_icons_gas, item_icons_refined, item_icons_tech, item_icons_misc):
    BUILDERS.update(_mod.BUILDERS)

# per-item framing override (fraction of frame filled by the longest side)
FILL = {}


def _args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opts = {'out': OUT_DIR, 'raw': RAW_DIR, 'samples': 96, 'post_only': False, 'ids': []}
    it = iter(argv)
    for a in it:
        if a == '--out':
            opts['out'] = os.path.abspath(next(it))
        elif a == '--raw':
            opts['raw'] = os.path.abspath(next(it))
        elif a == '--samples':
            opts['samples'] = int(next(it))
        elif a == '--post-only':
            opts['post_only'] = True
        else:
            opts['ids'].append(a)
    return opts


def main():
    opts = _args()
    ids = opts['ids'] or list(SPECS)
    unknown = [i for i in ids if i not in SPECS or i not in BUILDERS]
    if unknown:
        raise SystemExit(f"unknown or unbuilt item ids: {unknown}")
    if not opts['post_only']:
        K.setup(opts['samples'])
    t0 = time.time()
    failed = []
    for iid in ids:
        accent_hex, rarity = SPECS[iid]
        accent = K.hexcol(accent_hex)
        raw = os.path.join(opts['raw'], f"{iid}.png")
        out = os.path.join(opts['out'], f"{iid}.png")
        if opts['post_only']:
            K.postprocess(raw, out, accent, rarity)
            continue
        try:
            K.clear()
            BUILDERS[iid]()
            K.render_item(raw, out, accent, rarity, FILL.get(iid, K.FILL))
        except Exception as exc:  # keep baking the rest; report at the end
            import traceback
            traceback.print_exc()
            failed.append((iid, str(exc)))
    print(f"[ITEMS] done {len(ids) - len(failed)}/{len(ids)} in {time.time() - t0:.0f}s")
    for iid, err in failed:
        print(f"[ITEMS] FAILED {iid}: {err}")


if __name__ == "__main__":
    main()
