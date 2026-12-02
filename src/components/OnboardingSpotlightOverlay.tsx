import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { RADIO_CHARACTERS } from '../data/storyPhase2';
import { RadioCharacterEmblem } from './StoryRadioModal';
import { sfxEngine } from '../audio/sfxEngine';

interface HighlightStepSpec {
  stepNum: 1 | 2 | 3;
  title: string;
  instruction: string;
  reward: string;
  selectors: string[];
  badgeText: string;
  onQuickJump?: () => void;
  quickJumpLabel?: string;
}

/**
 * Crystal-clear AAA Spotlight Highlighted Onboarding Tour.
 * Activates automatically right after the Opening Story transmission completes.
 * Auto-scrolls offscreen targets (such as Ship Builder's Equip 3D button) smoothly into view
 * and clamps the 4-quadrant spotlight cutout strictly inside visible viewport bounds.
 */
export const OnboardingSpotlightOverlay: React.FC = () => {
  const guided = useGameStore((s) => s.guidedOnboarding);
  const activeStoryId = useGameStore((s) => s.story.activeStoryId);
  const activeView = useGameStore((s) => s.activeView);
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const dismiss = useGameStore((s) => s.dismissGuidedOnboarding);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const setView = useGameStore((s) => s.setView);

  const [rect, setRect] = useState<DOMRect | null>(null);
  const scrolledKeyRef = useRef<string>('');

  const shouldShow =
    guided.active &&
    guided.storyOpeningDone &&
    !activeStoryId &&
    !(guided.miningDone && guided.equipDone && guided.combatDone);

  let spec: HighlightStepSpec | null = null;
  if (shouldShow) {
    if (!guided.miningDone) {
      if (activeView === 'skill' && selectedSkillId === 'asteroid_mining') {
        spec = {
          stepNum: 1,
          title: 'STEP 1 OF 3 — HARVEST FIRST ORE',
          instruction:
            'Click this highlighted Asteroid Mining operation to fire your extraction laser and harvest your first Ferrite Ore.',
          reward: '+150 CR',
          selectors: ['[data-onboard="mining-first-action"]'],
          badgeText: 'CLICK HERE TO START MINING',
        };
      } else {
        spec = {
          stepNum: 1,
          title: 'STEP 1 OF 3 — OPEN ASTEROID MINING',
          instruction:
            'Return to the Asteroid Mining deck to fire your extraction laser and gather Ferrite Ore.',
          reward: '+150 CR',
          selectors: ['[data-onboard="guide-jump-btn"]'],
          badgeText: 'OPEN ASTEROID MINING',
          onQuickJump: () => {
            sfxEngine.playClick();
            selectSkill('asteroid_mining');
          },
          quickJumpLabel: 'Jump to Mining',
        };
      }
    } else if (!guided.equipDone) {
      if (activeView !== 'shipyard') {
        spec = {
          stepNum: 2,
          title: 'STEP 2 OF 3 — OPEN SHIP BUILDER',
          instruction:
            'Click Ship Builder in the command header to inspect your live 3D Flagship and mount your spare modular part.',
          reward: '+200 CR & +5 Plates',
          selectors: ['[data-nav-anchor="shipyard"]'],
          badgeText: 'CLICK SHIP BUILDER',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('shipyard');
          },
          quickJumpLabel: 'Open Ship Builder',
        };
      } else {
        spec = {
          stepNum: 2,
          title: 'STEP 2 OF 3 — MOUNT 3D HARDWARE',
          instruction:
            'Click "Equip 3D" on your spare starter part (or enhance any mounted module) to watch it assemble onto your hull live!',
          reward: '+200 CR & +5 Plates',
          selectors: [
            '[data-onboard="shipyard-equip-action"]',
            '[data-onboard="shipyard-enhance-action"]',
            '[data-onboard="shipyard-armory-tab"]',
          ],
          badgeText: 'CLICK EQUIP 3D',
        };
      }
    } else if (!guided.combatDone) {
      if (activeView !== 'combat') {
        spec = {
          stepNum: 3,
          title: 'STEP 3 OF 3 — DEPLOY TO SECTOR 01 COMBAT',
          instruction:
            'Your ship is armed and ready. Click Combat in the top bar to lock onto your first Sector 01 hostile contact.',
          reward: '+300 CR & +10 Patch Gel',
          selectors: ['[data-nav-anchor="combat"]'],
          badgeText: 'CLICK COMBAT',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('combat');
          },
          quickJumpLabel: 'Open Combat',
        };
      } else {
        spec = {
          stepNum: 3,
          title: 'STEP 3 OF 3 — ENGAGE 1ST HOSTILE',
          instruction:
            'Click Fight on this highlighted Sector 01 patrol to test your flagship weapons and unlock deeper contacts!',
          reward: '+300 CR & +10 Patch Gel',
          selectors: ['[data-onboard="combat-first-enemy"]'],
          badgeText: 'CLICK FIGHT TO ENGAGE',
        };
      }
    }
  }

  const selectorKey = `${spec?.stepNum ?? 0}|${activeView}|${selectedSkillId}|${spec?.selectors.join('|') ?? ''}`;

  // Track live target bounding box & auto-scroll offscreen targets cleanly into the viewport
  useEffect(() => {
    if (!shouldShow || !spec) {
      setRect(null);
      scrolledKeyRef.current = '';
      return;
    }

    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      for (const sel of spec!.selectors) {
        const el = document.querySelector(sel) as HTMLElement | null;
        if (!el) continue;

        const r = el.getBoundingClientRect();
        if (r.width <= 4 || r.height <= 4) continue;

        // If target is scrolled outside the visible viewport (e.g. Ship Part Armory below hardpoint grid), scroll it into view!
        const offscreen = r.bottom > vh - 46 || r.top < 56;
        if (offscreen && scrolledKeyRef.current !== selectorKey) {
          scrolledKeyRef.current = selectorKey;
          try {
            el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          } catch {
            el.scrollIntoView();
          }
        }

        // Only highlight when element has visible intersection inside the viewport
        const visTop = Math.max(4, r.top);
        const visBottom = Math.min(vh - 4, r.bottom);
        const visLeft = Math.max(4, r.left);
        const visRight = Math.min(vw - 4, r.right);
        if (visBottom - visTop > 8 && visRight - visLeft > 8) {
          setRect(new DOMRect(visLeft, visTop, visRight - visLeft, visBottom - visTop));
          return;
        }
      }
      setRect(null);
    };

    measure();
    const t1 = window.setTimeout(measure, 120);
    const t2 = window.setTimeout(measure, 360);
    const t3 = window.setTimeout(measure, 680);
    const interval = window.setInterval(measure, 320);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearInterval(interval);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldShow, selectorKey]);

  if (!shouldShow || !spec) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 7;

  const x = rect ? Math.max(4, rect.left - pad) : 0;
  const y = rect ? Math.max(4, rect.top - pad) : 0;
  const w = rect ? Math.max(0, Math.min(vw - x - 4, rect.width + pad * 2)) : 0;
  const h = rect ? Math.max(0, Math.min(vh - y - 4, rect.height + pad * 2)) : 0;
  const hasValidBox = Boolean(rect && w >= 12 && h >= 12);

  // Smartly position the callout card so it NEVER overlaps the target button or leaves the screen
  const cardW = Math.min(390, vw - 28);
  const cardEstH = 166;
  let cardTop = Math.max(76, vh - cardEstH - 44);
  let cardLeft = Math.max(14, vw - cardW - 20);
  let placeBelow = true;

  if (hasValidBox) {
    if (y + h + cardEstH + 22 < vh) {
      placeBelow = true;
      cardTop = y + h + 16;
    } else if (y - cardEstH - 22 > 58) {
      placeBelow = false;
      cardTop = y - cardEstH - 16;
    } else {
      // Side placement fallback if target sits mid-screen
      placeBelow = true;
      cardTop = Math.max(76, Math.min(vh - cardEstH - 40, y));
    }
    cardLeft = Math.max(14, Math.min(vw - cardW - 14, x + w / 2 - cardW / 2));
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 82, pointerEvents: 'none' }}>
      {hasValidBox && (
        <>
          {/* 4-Quadrant Dimming Backdrop leaving the highlighted target 100% crisp & clickable */}
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: y, background: 'rgba(2, 6, 16, 0.56)' }} />
          <div style={{ position: 'fixed', top: y + h, left: 0, right: 0, bottom: 0, background: 'rgba(2, 6, 16, 0.56)' }} />
          <div style={{ position: 'fixed', top: y, left: 0, width: x, height: h, background: 'rgba(2, 6, 16, 0.56)' }} />
          <div style={{ position: 'fixed', top: y, left: x + w, right: 0, height: h, background: 'rgba(2, 6, 16, 0.56)' }} />

          {/* Pulsing Golden-Cyan Spotlight Target Reticle */}
          <div
            className="parry-pulse"
            style={{
              position: 'fixed',
              top: y,
              left: x,
              width: w,
              height: h,
              borderRadius: 8,
              border: '2.5px solid #f6c445',
              boxShadow: '0 0 0 3px rgba(56, 189, 248, 0.45), 0 0 28px rgba(246, 196, 69, 0.72)',
              pointerEvents: 'none',
            }}
          >
            <div
              className="font-display"
              style={{
                position: 'absolute',
                top: y > 38 ? -26 : undefined,
                bottom: y <= 38 ? -26 : undefined,
                left: '50%',
                transform: 'translateX(-50%)',
                whiteSpace: 'nowrap',
                padding: '2px 10px',
                borderRadius: 99,
                background: 'linear-gradient(90deg, #d97706, #f6c445)',
                color: '#050912',
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: '0.08em',
                boxShadow: '0 4px 16px rgba(246, 196, 69, 0.55)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {y > 38 ? <ArrowDown size={12} /> : <ArrowUp size={12} />} {spec.badgeText}
            </div>
          </div>
        </>
      )}

      {/* Floating A.R.I.A. Highlighted Guidance Callout */}
      <div
        className="baked-panel-gold"
        style={{
          position: 'fixed',
          top: cardTop,
          left: cardLeft,
          width: cardW,
          padding: '12px 14px',
          pointerEvents: 'auto',
          boxShadow: '0 18px 46px rgba(0, 0, 0, 0.85), 0 0 24px rgba(56, 189, 248, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <RadioCharacterEmblem character={RADIO_CHARACTERS.aria} size={42} speaking />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#f6c445', letterSpacing: '0.06em' }}>
              {spec.title}
            </div>
            <div style={{ fontSize: 11, color: '#7dd3fc', fontWeight: 700 }}>
              A.R.I.A. GUIDANCE • REWARD: <strong style={{ color: '#6ee7b7' }}>{spec.reward}</strong>
            </div>
          </div>
          <button
            onClick={() => {
              sfxEngine.playClick();
              dismiss();
            }}
            title="Skip Guided Tour"
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.35)',
              borderRadius: 5,
              padding: '3px 7px',
              color: '#cbd5e1',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <X size={12} /> Skip
          </button>
        </div>

        <p className="text-justified" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: '#e6effa' }}>
          {spec.instruction}
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Sparkles size={11} color="#f6c445" /> {placeBelow ? 'Click directly inside the glowing box' : 'Click the highlighted button above'}
          </span>
          {spec.onQuickJump && spec.quickJumpLabel && (
            <button
              className="baked-btn baked-btn-gold"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={spec.onQuickJump}
            >
              {spec.quickJumpLabel} <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
