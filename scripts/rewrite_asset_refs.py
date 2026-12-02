"""
Rewrites image references in the web source from .png/.jpg to .webp for baked art folders.

Usage:
    python scripts/rewrite_asset_refs.py [--include-ship]

Only lines that reference `assets/baked/...` or `assets/backgrounds/...` are touched.
Ship sprites (`assets/baked/ship/`) are skipped unless --include-ship is passed.
"""
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TARGETS = [os.path.join(ROOT, 'src'), os.path.join(ROOT, 'index.html')]
EXTS = ('.ts', '.tsx', '.css', '.html')
PATH_RE = re.compile(r"(assets/(?:baked|backgrounds)/[^'\"`)\s]*?)\.(?:png|jpe?g)")


def rewrite_line(line: str, include_ship: bool) -> str:
    def sub(m: re.Match) -> str:
        if not include_ship and m.group(1).startswith('assets/baked/ship/'):
            return m.group(0)
        return m.group(1) + '.webp'

    return PATH_RE.sub(sub, line)


def files() -> list[str]:
    out: list[str] = []
    for t in TARGETS:
        if os.path.isfile(t):
            out.append(t)
            continue
        for base, _, names in os.walk(t):
            out.extend(os.path.join(base, n) for n in names if n.endswith(EXTS))
    return out


def main() -> None:
    include_ship = '--include-ship' in sys.argv
    changed = 0
    for path in files():
        with open(path, encoding='utf-8', newline='') as fh:
            src = fh.read()
        new = '\n'.join(rewrite_line(l, include_ship) for l in src.split('\n'))
        if new != src:
            with open(path, 'w', encoding='utf-8', newline='') as fh:
                fh.write(new)
            changed += 1
    print(f'Rewrote references in {changed} files')


if __name__ == '__main__':
    main()
