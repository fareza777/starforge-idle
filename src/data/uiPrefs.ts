import { MainViewMode } from '../types/game';

/** Device-level display preferences (kept out of save slots: they belong to the screen, not the campaign). */
export type UiScalePref = 'auto' | 1 | 1.1 | 1.25;

export interface UiPrefs {
  uiScale: UiScalePref;
  /** null = decide from the viewport height. */
  academyCollapsed: boolean | null;
}

export const UI_PREFS_STORAGE_KEY = 'starwright.uiPrefs';

/** Zoom used on handheld-sized screens (Steam Deck 1280x800) so the smallest UI labels stay legible. */
export const HANDHELD_UI_SCALE = 1.25;
const HANDHELD_MAX_LONG_EDGE = 1280;
const HANDHELD_MAX_SHORT_EDGE = 800;

/** Below this CSS viewport height the Academy strip starts collapsed (it would eat ~30% of the screen). */
const ACADEMY_AUTO_COLLAPSE_HEIGHT = 760;

export const UI_SCALE_OPTIONS: ReadonlyArray<{ value: UiScalePref; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 1, label: '100%' },
  { value: 1.1, label: '110%' },
  { value: 1.25, label: '125%' },
];

const DEFAULT_PREFS: UiPrefs = { uiScale: 'auto', academyCollapsed: null };

function isUiScalePref(v: unknown): v is UiScalePref {
  return UI_SCALE_OPTIONS.some((o) => o.value === v);
}

/** Parses the stored JSON; anything missing, corrupt or out of range falls back to the defaults. */
export function parseUiPrefs(raw: string | null): UiPrefs {
  if (!raw) return { ...DEFAULT_PREFS };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_PREFS };
  }
  if (typeof data !== 'object' || data === null) return { ...DEFAULT_PREFS };
  const rec = data as Record<string, unknown>;
  return {
    uiScale: isUiScalePref(rec.uiScale) ? rec.uiScale : DEFAULT_PREFS.uiScale,
    academyCollapsed: typeof rec.academyCollapsed === 'boolean' ? rec.academyCollapsed : DEFAULT_PREFS.academyCollapsed,
  };
}

/** Physical screen size in device pixels decides 'auto'; an explicit choice always wins. */
export function resolveUiScale(pref: UiScalePref, physicalW: number, physicalH: number): number {
  if (pref !== 'auto') return pref;
  const longEdge = Math.max(physicalW, physicalH);
  const shortEdge = Math.min(physicalW, physicalH);
  return longEdge <= HANDHELD_MAX_LONG_EDGE && shortEdge <= HANDHELD_MAX_SHORT_EDGE ? HANDHELD_UI_SCALE : 1;
}

export function resolveAcademyCollapsed(pref: boolean | null, viewportH: number): boolean {
  return pref ?? viewportH < ACADEMY_AUTO_COLLAPSE_HEIGHT;
}

/** Narrowest viewport where the Skill screen's open-sky corner fits the floating HUD (the desktop window minimum). */
const SKILL_HUD_FLOAT_MIN_WIDTH = 1180;

/**
 * Screens whose panels a floating HUD would cover; the HUD docks in the bottom bar there.
 * The Skill screen only keeps the floating HUD when the viewport is wide enough for it.
 */
export function isDenseHudView(view: MainViewMode, viewportW: number): boolean {
  if (view === 'starmap') return false;
  if (view === 'skill') return viewportW < SKILL_HUD_FLOAT_MIN_WIDTH;
  return true;
}
