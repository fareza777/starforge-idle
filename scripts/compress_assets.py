"""
Converts baked PNG / JPG game art to WebP (alpha preserved) and deletes the originals.

Usage:
    python scripts/compress_assets.py [folder ...]

Without arguments it processes every art folder under public/assets/baked plus backgrounds.
Run it after `npm run bake:blender` (the bake script chains it automatically) — the Blender
pipeline writes PNG, the game loads WebP.
"""
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'public', 'assets'))
DEFAULT_DIRS = [
    os.path.join(ROOT, 'baked', d) for d in ('enemies', 'gui', 'icons', 'megastructures', 'props', 'ship', 'starmap', 'stronghold', 'vfx')
] + [os.path.join(ROOT, 'backgrounds')]

PNG_QUALITY = 90  # alpha sprites: high quality keeps rim-light gradients clean
JPG_QUALITY = 84  # painted backdrops


def convert(path: str) -> tuple[int, int]:
    before = os.path.getsize(path)
    out = os.path.splitext(path)[0] + '.webp'
    with Image.open(path) as im:
        is_png = path.lower().endswith('.png')
        if is_png and im.mode not in ('RGBA', 'LA'):
            im = im.convert('RGBA')
        elif not is_png:
            im = im.convert('RGB')
        im.save(out, 'WEBP', quality=PNG_QUALITY if is_png else JPG_QUALITY, method=6)
    after = os.path.getsize(out)
    os.remove(path)
    return before, after


def main() -> None:
    dirs = [os.path.abspath(d) for d in sys.argv[1:]] or DEFAULT_DIRS
    total_before = total_after = count = 0
    for d in dirs:
        for base, _, files in os.walk(d):
            for f in files:
                if not f.lower().endswith(('.png', '.jpg', '.jpeg')):
                    continue
                b, a = convert(os.path.join(base, f))
                total_before += b
                total_after += a
                count += 1
    if count:
        print(f'Converted {count} files: {total_before / 1e6:.1f} MB -> {total_after / 1e6:.1f} MB '
              f'({100 * (1 - total_after / total_before):.0f}% smaller)')
    else:
        print('Nothing to convert.')


if __name__ == '__main__':
    main()
