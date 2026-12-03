"""
STARWRIGHT — story-dialog character portraits (v3), Blender + Cycles bake, fully procedural.

Usage:
  blender --background --python blender/scripts/bake_portraits.py -- [ids...] [--samples N]
          [--res PX] [--out DIR]
  ids: aria vex zero_one chief_engineer kestrel ironclad virex halcyon (default: all)

Writes portrait_<id>.png (default: public/assets/baked/portraits). Convert to WebP afterwards with
  python scripts/compress_assets.py public/assets/baked/portraits

Content rules (hard): humanoids are fully sealed — closed under-shell + opaque visor, no face,
no eye shapes; AI characters are machines; no religious symbols (crests are geometric armour).
"""
import os
import sys
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import portrait_kit as K  # noqa: E402
import portrait_cast_a  # noqa: E402

ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..'))
DEFAULT_OUT = os.path.join(ROOT, 'public', 'assets', 'baked', 'portraits')
ORDER = ['aria', 'vex', 'zero_one', 'chief_engineer', 'kestrel', 'ironclad', 'virex', 'halcyon']


def _builders():
    table = {}
    table.update(portrait_cast_a.BUILDERS)
    for mod_name in ('portrait_cast_b', 'portrait_cores'):
        try:
            mod = __import__(mod_name)
        except ImportError as exc:
            print(f'[portrait] {mod_name} unavailable: {exc}')
            continue
        table.update(mod.BUILDERS)
    return table


def _args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ids, opts, i = [], {'samples': 128, 'res': K.RES_PX, 'out': DEFAULT_OUT}, 0
    while i < len(argv):
        a = argv[i]
        if a.startswith('--'):
            key = a[2:]
            if key not in opts:
                raise SystemExit(f'unknown option {a}')
            opts[key] = type(opts[key])(argv[i + 1])
            i += 2
        else:
            ids.append(a)
            i += 1
    return ids or ORDER, opts


def main():
    ids, opts = _args()
    table = _builders()
    unknown = [c for c in ids if c not in table]
    if unknown:
        raise SystemExit(f'unknown/unbuilt portrait ids: {unknown} (have {sorted(table)})')
    os.makedirs(opts['out'], exist_ok=True)
    for cid in ids:
        t0 = time.time()
        scene = K.reset_scene(samples=opts['samples'])
        table[cid]()
        scene.render.resolution_x = scene.render.resolution_y = opts['res']
        K.render_to(os.path.join(opts['out'], f'portrait_{cid}.png'))
        print(f'[portrait] {cid}: {time.time() - t0:.1f}s')


if __name__ == '__main__':
    main()
