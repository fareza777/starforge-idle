import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HANDHELD_UI_SCALE,
  isDenseHudView,
  parseUiPrefs,
  resolveAcademyCollapsed,
  resolveUiScale,
  UI_PREFS_STORAGE_KEY,
} from '../data/uiPrefs';
import { useUiPrefsStore } from '../store/uiPrefsStore';

describe('UI scale resolution', () => {
  it('auto picks the handheld scale on a Steam Deck sized screen and 100% on desktop screens', () => {
    expect(resolveUiScale('auto', 1280, 800)).toBe(HANDHELD_UI_SCALE);
    expect(resolveUiScale('auto', 800, 1280)).toBe(HANDHELD_UI_SCALE);
    expect(resolveUiScale('auto', 1920, 1080)).toBe(1);
    expect(resolveUiScale('auto', 2560, 1440)).toBe(1);
  });

  it('an explicit choice always wins over auto detection', () => {
    expect(resolveUiScale(1, 1280, 800)).toBe(1);
    expect(resolveUiScale(1.25, 1920, 1080)).toBe(1.25);
    expect(resolveUiScale(1.1, 1920, 1080)).toBe(1.1);
  });

  it('handheld scale keeps 10.5px labels above Valve 12px recommended font size', () => {
    expect(10.5 * HANDHELD_UI_SCALE).toBeGreaterThanOrEqual(12);
  });
});

describe('UI prefs parsing (untrusted localStorage)', () => {
  it('falls back to defaults for missing, corrupt or out-of-range data', () => {
    const defaults = { uiScale: 'auto', academyCollapsed: null };
    expect(parseUiPrefs(null)).toEqual(defaults);
    expect(parseUiPrefs('not json')).toEqual(defaults);
    expect(parseUiPrefs(JSON.stringify({ uiScale: 3, academyCollapsed: 'yes' }))).toEqual(defaults);
    expect(parseUiPrefs(JSON.stringify({ uiScale: 1.25, academyCollapsed: true }))).toEqual({ uiScale: 1.25, academyCollapsed: true });
  });
});

describe('Academy strip auto-collapse', () => {
  it('collapses on short viewports unless the player chose otherwise', () => {
    expect(resolveAcademyCollapsed(null, 640)).toBe(true);
    expect(resolveAcademyCollapsed(null, 1080)).toBe(false);
    expect(resolveAcademyCollapsed(false, 640)).toBe(false);
    expect(resolveAcademyCollapsed(true, 1080)).toBe(true);
  });
});

describe('mini-HUD placement', () => {
  it('treats management screens as dense and keeps the open-sky screens free-floating', () => {
    for (const v of ['combat', 'shipyard', 'market', 'cargo', 'stronghold', 'missions'] as const) expect(isDenseHudView(v, 1920)).toBe(true);
    for (const v of ['skill', 'starmap'] as const) expect(isDenseHudView(v, 1920)).toBe(false);
  });

  it('docks the HUD on the Skill screen too when the viewport is too narrow for its open-sky corner', () => {
    expect(isDenseHudView('skill', 1024)).toBe(true);
    expect(isDenseHudView('skill', 1280)).toBe(false);
    expect(isDenseHudView('starmap', 1024)).toBe(false);
  });
});

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => { data.delete(k); },
    setItem: (k, v) => { data.set(k, String(v)); },
  };
}

describe('UI prefs store', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    useUiPrefsStore.setState({ uiScalePref: 'auto', academyCollapsedPref: null, miniHudOpen: false });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('persists the chosen scale and academy state per device and applies the zoom to the desktop shell', () => {
    const setZoomFactor = vi.fn();
    (window as unknown as { starforgeDesktop?: { setZoomFactor: (f: number) => void } }).starforgeDesktop = { setZoomFactor };
    try {
      useUiPrefsStore.getState().setUiScalePref(1.25);
      useUiPrefsStore.getState().setAcademyCollapsedPref(true);
      expect(useUiPrefsStore.getState().uiScalePref).toBe(1.25);
      expect(setZoomFactor).toHaveBeenLastCalledWith(1.25);
      expect(parseUiPrefs(localStorage.getItem(UI_PREFS_STORAGE_KEY))).toEqual({ uiScale: 1.25, academyCollapsed: true });
    } finally {
      delete (window as unknown as { starforgeDesktop?: unknown }).starforgeDesktop;
    }
  });

  it('toggles the docked mini-HUD without touching saved prefs', () => {
    useUiPrefsStore.getState().setMiniHudOpen(true);
    expect(useUiPrefsStore.getState().miniHudOpen).toBe(true);
    expect(localStorage.getItem(UI_PREFS_STORAGE_KEY)).toBeNull();
  });
});
