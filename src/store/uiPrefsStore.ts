import { create } from 'zustand';
import { parseUiPrefs, resolveUiScale, UI_PREFS_STORAGE_KEY, UiPrefs, UiScalePref } from '../data/uiPrefs';

interface DesktopZoomBridge {
  setZoomFactor?: (factor: number) => void;
}

interface UiPrefsState {
  uiScalePref: UiScalePref;
  /** Session-only: the docked activity HUD opened from the bottom bar on dense screens. */
  miniHudOpen: boolean;
  setUiScalePref: (pref: UiScalePref) => void;
  setMiniHudOpen: (open: boolean) => void;
}

function readStoredPrefs(): UiPrefs {
  try {
    return parseUiPrefs(typeof localStorage === 'undefined' ? null : localStorage.getItem(UI_PREFS_STORAGE_KEY));
  } catch {
    return parseUiPrefs(null);
  }
}

function writeStoredPrefs(prefs: UiPrefs): void {
  try {
    localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage full or blocked: the preference still applies for this session.
  }
}

/** Physical screen size: CSS screen size times devicePixelRatio, so the current zoom never feeds back into 'auto'. */
function physicalScreen(): { w: number; h: number } {
  if (typeof window === 'undefined' || !window.screen) return { w: 1920, h: 1080 };
  const dpr = window.devicePixelRatio || 1;
  return { w: Math.round(window.screen.width * dpr), h: Math.round(window.screen.height * dpr) };
}

/** The scale a preference resolves to on this screen, without changing the current zoom. */
export function previewUiScale(pref: UiScalePref): number {
  const { w, h } = physicalScreen();
  return resolveUiScale(pref, w, h);
}

/** Applies the zoom through Electron's native page zoom (layout, vw/vh and canvases all stay consistent). */
export function applyUiScale(pref: UiScalePref): number {
  const scale = previewUiScale(pref);
  const desk = (window as unknown as { starforgeDesktop?: DesktopZoomBridge }).starforgeDesktop;
  desk?.setZoomFactor?.(scale);
  return scale;
}

const initial = readStoredPrefs();

export const useUiPrefsStore = create<UiPrefsState>((set) => ({
  uiScalePref: initial.uiScale,
  miniHudOpen: false,
  setUiScalePref: (pref) => {
    set({ uiScalePref: pref });
    writeStoredPrefs({ uiScale: pref });
    applyUiScale(pref);
  },
  setMiniHudOpen: (open) => set({ miniHudOpen: open }),
}));
