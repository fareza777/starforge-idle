"""
bake_nav_icons.py - Cycles bake of the header nav icons, ship-slot icons and daily crates.

Usage (from the repo root):
  blender --background --python blender/scripts/bake_nav_icons.py -- [names/groups ...] [--out DIR]

  groups : nav (10 header icons), slots (14 slot_* icons), crates (day_1..day_7), all (default)
  names  : any single icon id, e.g. credits daily slot_engine day_7
  --out  : write PNGs to DIR instead of public/assets/baked/icons/{nav,daily}

Writes 256x256 RGBA PNGs; convert with
  python scripts/compress_assets.py public/assets/baked/icons/nav public/assets/baked/icons/daily
"""
import os
import sys
import tempfile
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import icon_kit as K  # noqa: E402
import nav_kit as N  # noqa: E402
import nav_models_a  # noqa: E402
import nav_models_b  # noqa: E402
import daily_crates  # noqa: E402

ICON_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..', 'public', 'assets', 'baked', 'icons'))
TMP_DIR = os.path.join(tempfile.gettempdir(), 'sf_nav_icons')

GROUPS = {
    'nav': list(nav_models_a.BUILDERS),
    'slots': list(nav_models_b.BUILDERS),
    'crates': list(daily_crates.BUILDERS),
}


def _parse(argv):
    out_dir, names = None, []
    it = iter(argv)
    for a in it:
        if a == '--out':
            out_dir = next(it)
        elif a == 'all':
            names += GROUPS['nav'] + GROUPS['slots'] + GROUPS['crates']
        elif a in GROUPS:
            names += GROUPS[a]
        else:
            names.append(a)
    return names or GROUPS['nav'] + GROUPS['slots'] + GROUPS['crates'], out_dir


def bake_one(name, out_dir):
    K.clear_icon()
    if name in nav_models_a.BUILDERS or name in nav_models_b.BUILDERS:
        fn, accent = nav_models_a.BUILDERS.get(name) or nav_models_b.BUILDERS[name]
        fn(N.Mats(accent))
        dst = os.path.join(out_dir or os.path.join(ICON_DIR, 'nav'), f'{name}.png')
        N.render(dst, accent, TMP_DIR)
    elif name in daily_crates.BUILDERS:
        fn, accent = daily_crates.BUILDERS[name]
        fn(N.Mats(accent))
        dst = os.path.join(out_dir or os.path.join(ICON_DIR, 'daily'), f'{name}.png')
        N.render(dst, accent, TMP_DIR, fill=daily_crates.FILLS[name], glow_alpha=0.6,
                 max_height=0.92)
    else:
        raise SystemExit(f'unknown icon: {name}')


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    names, out_dir = _parse(argv)
    N.setup_scene()
    t0 = time.time()
    for name in names:
        t = time.time()
        bake_one(name, out_dir)
        print(f'[NAV] {name} {time.time() - t:.1f}s')
    print(f'[NAV] baked {len(names)} icons in {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
