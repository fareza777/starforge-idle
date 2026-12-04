import React from 'react';
import { UI_SCALE_OPTIONS } from '../data/uiPrefs';
import { previewUiScale, useUiPrefsStore } from '../store/uiPrefsStore';

const isDesktopShell = (): boolean =>
  Boolean((window as unknown as { starforgeDesktop?: { isDesktop?: boolean } }).starforgeDesktop?.isDesktop);

/** Interface Scale selector shared by the main-menu and in-game Settings screens. */
export const UiScalePicker: React.FC = () => {
  const uiScalePref = useUiPrefsStore((s) => s.uiScalePref);
  const setUiScalePref = useUiPrefsStore((s) => s.setUiScalePref);
  const autoScale = Math.round(previewUiScale('auto') * 100);

  return (
    <div>
      <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6, color: 'var(--text-primary, #e2f1ff)' }}>
        Interface Scale
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${UI_SCALE_OPTIONS.length}, 1fr)`, gap: 7 }}>
        {UI_SCALE_OPTIONS.map((opt) => (
          <button
            key={String(opt.value)}
            onClick={() => setUiScalePref(opt.value)}
            className={`baked-btn ${uiScalePref === opt.value ? 'baked-btn-gold' : 'baked-btn-primary'}`}
            style={{ fontSize: 12, padding: '7px 8px' }}
          >
            {opt.value === 'auto' ? `Auto (${autoScale}%)` : opt.label}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12, marginTop: 6, color: 'var(--text-secondary, #94a3b8)' }}>
        Enlarges all text and controls. Auto uses 125% on handheld-sized screens.
        {!isDesktopShell() && ' Applies in the desktop app.'}
      </div>
    </div>
  );
};

