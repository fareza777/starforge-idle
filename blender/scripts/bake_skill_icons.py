"""
bake_skill_icons.py - bakes the 50 unique skill icons (Blender 4.5, EEVEE Next).

Every skill has its own hand-built model (see skill_icons_*.py), so no two icons share
a silhouette. Output: public/assets/baked/icons/skills/<skill_id>.png (256px, transparent).
Run scripts/compress_assets.py afterwards to convert them to WebP.

CLI:
  blender --background --python blender/scripts/bake_skill_icons.py            # all 50
  blender --background --python blender/scripts/bake_skill_icons.py -- id1 id2  # subset
"""
import os
import sys
import tempfile
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import icon_kit as K  # noqa: E402
import skill_icons_combat  # noqa: E402
import skill_icons_craft  # noqa: E402
import skill_icons_gather  # noqa: E402
import skill_icons_science  # noqa: E402
import skill_icons_support  # noqa: E402

SKILL_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..', 'public', 'assets', 'baked', 'icons', 'skills'))
TMP_DIR = os.path.join(tempfile.gettempdir(), 'starforge_skill_icons')

# (skill_id, accent colour) - accents kept from the original SKILL_SPECS where sensible.
SKILL_ICON_SPECS = [
    ('kinetic_ballistics', '#f97316'), ('directed_energy', '#06b6d4'), ('ordnance_missiles', '#ef4444'),
    ('drone_warfare', '#10b981'), ('hull_integrity', '#e11d48'), ('deflector_shields', '#2563eb'),
    ('evasive_piloting', '#0ea5e9'), ('electronic_warfare', '#9333ea'), ('bounty_hunting', '#f59e0b'),
    ('tactical_command', '#eab308'), ('asteroid_mining', '#f59e0b'), ('gas_siphoning', '#3b82f6'),
    ('ice_harvesting', '#06b6d4'), ('wreckage_salvaging', '#f97316'), ('deep_scavenging', '#eab308'),
    ('solar_skimming', '#f59e0b'), ('core_drilling', '#ea580c'), ('exo_botany', '#22c55e'),
    ('nebula_condensing', '#ec4899'), ('graviton_trapping', '#a855f7'), ('ore_refining', '#f97316'),
    ('hull_forging', '#3b82f6'), ('weaponry_assembly', '#e11d48'), ('shield_engineering', '#0284c7'),
    ('thruster_propulsion', '#0ea5e9'), ('reactor_physics', '#eab308'), ('micro_circuitry', '#14b8a6'),
    ('munitions_synthesis', '#e11d48'), ('robotics_drones', '#10b981'), ('bio_ration_synthesis', '#22c55e'),
    ('cryo_chemistry', '#0ea5e9'), ('nanotech_assembly', '#10b981'), ('star_cartography', '#6366f1'),
    ('exo_geology', '#ea580c'), ('signal_decryption', '#06b6d4'), ('quantum_computing', '#0284c7'),
    ('wormhole_navigation', '#9333ea'), ('telemetry_radar', '#0ea5e9'), ('xeno_archaeology', '#f59e0b'),
    ('warp_mechanics', '#6366f1'), ('colony_logistics', '#10b981'), ('deep_recon', '#14b8a6'),
    ('trade_brokerage', '#f59e0b'), ('cargo_logistics', '#ea580c'), ('smuggler_interception', '#e11d48'),
    ('fleet_diplomacy', '#3b82f6'), ('crew_training', '#0ea5e9'), ('ship_maintenance', '#06b6d4'),
    ('research_lab', '#9333ea'), ('citadel_construction', '#f59e0b'),
]

BUILDERS = {}
for _mod in (skill_icons_combat, skill_icons_gather, skill_icons_craft, skill_icons_science,
             skill_icons_support):
    BUILDERS.update(_mod.BUILDERS)


def bake_all_skill_icons(only=None, out_dir=SKILL_DIR):
    """Render every skill icon (or just the ids in `only`) to <out_dir>/<id>.png."""
    wanted = set(only or [])
    unknown = wanted - {sid for sid, _ in SKILL_ICON_SPECS}
    if unknown:
        raise ValueError(f'Unknown skill ids: {sorted(unknown)}')
    missing = [sid for sid, _ in SKILL_ICON_SPECS if sid not in BUILDERS]
    if missing:
        raise RuntimeError(f'No builder for: {missing}')
    K.setup_scene()
    t0 = time.time()
    done = 0
    for sid, accent in SKILL_ICON_SPECS:
        if wanted and sid not in wanted:
            continue
        t = time.time()
        K.clear_icon()
        pal = K.Palette(accent)
        BUILDERS[sid](pal)
        K.render_icon(os.path.join(out_dir, f'{sid}.png'), pal.accent, TMP_DIR)
        done += 1
        print(f'[SKILL_ICON] {sid} ({time.time() - t:.1f}s)')
    print(f'[SKILL_ICON] baked {done} icons in {time.time() - t0:.1f}s -> {out_dir}')


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    bake_all_skill_icons(argv or None)
