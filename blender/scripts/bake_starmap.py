"""
Galactic Star-Map sprites: 25 sectors, 6 uncharted Deep-Void worlds, 3 anomalies.

Cycles (GPU) renders of procedural celestial bodies: banded gas giants with real transparent
ring systems, terrain worlds with clouds, fresnel atmospheres and night-side city lights, stars
with coronae, black holes with lensed accretion discs, stations, wrecks and asteroid belts.
512x512 transparent PNG -> convert with `python scripts/compress_assets.py public/assets/baked/starmap`.

Usage:
    blender --background --python blender/scripts/bake_starmap.py -- [names...] [--out DIR]
names: exact sprite names (sector_04, uncharted_02, anomaly_rift) or prefixes (sector_, anomaly).
No names = bake all 34. Quick previews: set STARMAP_SAMPLES=16.
"""
import os
import sys
import traceback

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import starmap_kit as kit  # noqa: E402
from starmap_deep import BUILDERS as DEEP  # noqa: E402
from starmap_sectors_a import BUILDERS as SECTORS_A  # noqa: E402
from starmap_sectors_b import BUILDERS as SECTORS_B  # noqa: E402

OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", "public", "assets", "baked", "starmap"))
BUILDERS = {**SECTORS_A, **SECTORS_B, **DEEP}

# per-sprite render tweaks: bloom strength / threshold
POST = {
    "sector_05": {"glow": 0.7}, "sector_11": {"glow": 0.7}, "sector_13": {"glow": 0.7},
    "sector_17": {"glow": 0.7}, "sector_20": {"glow": 0.7}, "sector_23": {"glow": 0.7},
}


def _parse(argv):
    args = argv[argv.index("--") + 1:] if "--" in argv else []
    out = OUT_DIR
    names = []
    i = 0
    while i < len(args):
        if args[i] == "--out":
            out = os.path.abspath(args[i + 1])
            i += 2
            continue
        names.append(args[i])
        i += 1
    if not names or "all" in names:
        return list(BUILDERS), out
    picked = [n for n in BUILDERS if any(n == q or n.startswith(q) for q in names)]
    unknown = [q for q in names if not any(n == q or n.startswith(q) for n in BUILDERS)]
    if unknown:
        print(f"[STARMAP] unknown names: {unknown}")
    return picked, out


def main():
    names, out = _parse(sys.argv)
    print(f"=== STAR-MAP BAKE: {len(names)} sprites -> {out} ===")
    failed = []
    for name in names:
        try:
            BUILDERS[name]()
            kit.render(os.path.join(out, f"{name}.png"), **POST.get(name, {}))
        except Exception:  # keep baking the rest, report at the end
            traceback.print_exc()
            failed.append(name)
    print(f"=== STAR-MAP BAKE DONE ({len(names) - len(failed)} ok, failed: {failed}) ===")


if __name__ == "__main__":
    main()
