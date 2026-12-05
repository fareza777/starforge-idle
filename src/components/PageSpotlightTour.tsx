import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Lightbulb, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { PAGE_TOUR_GUIDES } from '../data/pageTourGuides';
import { shouldAutoRunPageTour } from '../data/guidedOnboarding';
import { sfxEngine } from '../audio/sfxEngine';

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const PAD = 7;

/**
 * AAA PER-PAGE INTERACTIVE SPOTLIGHT ONBOARDING SYSTEM:
 * The first time a player opens a page (only the current Academy stage's page while the Academy runs),
 * or whenever they click the top-bar "?" Page Guide,
 * illuminates every major system on THAT page in sequence with a true SVG mask cutout,
 * aerospace targeting corner reticles, and a smart non-overlapping tactical briefing card.
 */
export const PageSpotlightTour: React.FC = () => {
  const activeView = useGameStore((s) => s.activeView);
  const completedPageTours = useGameStore((s) => s.completedPageTours);
  const replayingPageTour = useGameStore((s) => s.replayingPageTour);
  const activeStoryId = useGameStore((s) => s.story.activeStoryId);
  const catchUp = useGameStore((s) => s.catchUp);
  const showDailyModal = useGameStore((s) => s.showDailyModal);
  const showMasteryModal = useGameStore((s) => s.showMasteryModal);
  const showTelemetryModal = useGameStore((s) => s.showTelemetryModal);
  const offlineReport = useGameStore((s) => s.offlineReport);
  const completePageTour = useGameStore((s) => s.completePageTour);
  const guided = useGameStore((s) => s.guidedOnboarding);

  const guide = PAGE_TOUR_GUIDES[activeView];
  const isBlockedByModal = Boolean(
    activeStoryId || catchUp || showDailyModal || showMasteryModal || showTelemetryModal || offlineReport
  );
  const shouldRun = Boolean(
    guide &&
      !isBlockedByModal &&
      (replayingPageTour === activeView || (!completedPageTours[activeView] && shouldAutoRunPageTour(activeView, guided)))
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardH, setCardH] = useState(310);
  const [vp, setVp] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  // Reset to step 0 whenever entering a new page tour or replaying
  useEffect(() => {
    setStepIdx(0);
  }, [activeView, replayingPageTour]);

  const currentStep = guide ? guide.steps[Math.min(stepIdx, guide.steps.length - 1)] : null;

  const measureTarget = useCallback(() => {
    if (!shouldRun || !currentStep) {
      setRect(null);
      return;
    }
    setVp({ w: window.innerWidth, h: window.innerHeight });

    let el: HTMLElement | null = null;
    for (const sel of currentStep.selectors) {
      const found = document.querySelector(sel) as HTMLElement | null;
      if (found) {
        const r = found.getBoundingClientRect();
        if (r.width > 12 && r.height > 12) {
          el = found;
          break;
        }
      }
    }

    if (!el) {
      setRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    const clampedLeft = Math.max(6, r.left - PAD);
    const clampedTop = Math.max(6, r.top - PAD);
    const clampedRight = Math.min(window.innerWidth - 6, r.right + PAD);
    const clampedBottom = Math.min(window.innerHeight - 6, r.bottom + PAD);
    setRect({
      left: clampedLeft,
      top: clampedTop,
      width: Math.max(24, clampedRight - clampedLeft),
      height: Math.max(24, clampedBottom - clampedTop),
    });
  }, [shouldRun, currentStep]);

  // Smoothly scroll target into view when step changes, then measure
  useEffect(() => {
    if (!shouldRun || !currentStep) return;
    for (const sel of currentStep.selectors) {
      const found = document.querySelector(sel) as HTMLElement | null;
      if (found) {
        const r = found.getBoundingClientRect();
        if (r.top < 72 || r.bottom > window.innerHeight - 48) {
          found.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        break;
      }
    }
    const t1 = window.setTimeout(measureTarget, 40);
    const t2 = window.setTimeout(measureTarget, 240);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [shouldRun, currentStep, measureTarget]);

  useLayoutEffect(() => {
    if (!shouldRun) return;
    measureTarget();
    const onUpdate = () => measureTarget();
    window.addEventListener('resize', onUpdate);
    window.addEventListener('scroll', onUpdate, true);
    const id = window.setInterval(onUpdate, 450);
    return () => {
      window.removeEventListener('resize', onUpdate);
      window.removeEventListener('scroll', onUpdate, true);
      window.clearInterval(id);
    };
  }, [shouldRun, measureTarget]);

  const handleFinish = useCallback(() => {
    sfxEngine.playClick();
    completePageTour(activeView);
  }, [activeView, completePageTour]);

  const handleNext = useCallback(() => {
    if (!guide) return;
    sfxEngine.playClick();
    if (stepIdx + 1 >= guide.steps.length) {
      completePageTour(activeView);
    } else {
      setStepIdx((i) => i + 1);
    }
  }, [guide, stepIdx, activeView, completePageTour]);

  const handleBack = useCallback(() => {
    if (stepIdx <= 0) return;
    sfxEngine.playClick();
    setStepIdx((i) => Math.max(0, i - 1));
  }, [stepIdx]);

  // Keyboard navigation (ArrowRight / Enter = Next, ArrowLeft = Back, Escape = Skip)
  useEffect(() => {
    if (!shouldRun) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleFinish();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        handleBack();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [shouldRun, handleFinish, handleNext, handleBack]);

  useLayoutEffect(() => {
    if (!shouldRun) return;
    if (cardRef.current) {
      const h = Math.ceil(cardRef.current.getBoundingClientRect().height);
      if (h > 80 && Math.abs(h - cardH) > 2) setCardH(h);
    }
  }, [shouldRun, stepIdx, activeView, vp.w, vp.h, cardH]);

  if (!shouldRun || !guide || !currentStep) return null;

  const total = guide.steps.length;
  const isLast = stepIdx >= total - 1;
  const accent = guide.accent;

  // Smart Callout Card Placement using ACTUAL rendered card height + strict viewport clamping (ZERO clipping ever!)
  const cardW = Math.min(392, vp.w - 28);
  const actualCardH = Math.min(cardH, vp.h - 28);
  const margin = 14;
  let cardLeft = Math.round((vp.w - cardW) / 2);
  let cardTop = Math.round((vp.h - actualCardH) / 2);

  if (rect) {
    const spaceRight = vp.w - (rect.left + rect.width);
    const spaceLeft = rect.left;
    const spaceBottom = vp.h - (rect.top + rect.height);
    const spaceTop = rect.top;

    if (spaceRight >= cardW + 24) {
      cardLeft = rect.left + rect.width + 14;
      cardTop = Math.max(margin, Math.min(vp.h - actualCardH - margin, rect.top));
    } else if (spaceLeft >= cardW + 24) {
      cardLeft = rect.left - cardW - 14;
      cardTop = Math.max(margin, Math.min(vp.h - actualCardH - margin, rect.top));
    } else if (spaceBottom >= actualCardH + 22) {
      cardLeft = Math.max(margin, Math.min(vp.w - cardW - margin, rect.left + rect.width / 2 - cardW / 2));
      cardTop = rect.top + rect.height + 14;
    } else if (spaceTop >= actualCardH + 22) {
      cardLeft = Math.max(margin, Math.min(vp.w - cardW - margin, rect.left + rect.width / 2 - cardW / 2));
      cardTop = rect.top - actualCardH - 14;
    } else {
      // Large element occupying most of viewport: dock cleanly inside safe viewport bounds
      cardLeft = Math.max(margin, vp.w - cardW - 22);
      cardTop = Math.max(76, vp.h - actualCardH - 48);
    }
  }

  // Absolute final clamp guarantees 100% of the card (header + body + Next button) stays inside the viewport!
  cardLeft = Math.max(margin, Math.min(vp.w - cardW - margin, Math.round(cardLeft)));
  cardTop = Math.max(margin, Math.min(vp.h - actualCardH - margin, Math.round(cardTop)));

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 92,
        pointerEvents: 'auto',
      }}
    >
      {/* True SVG Cutout Dim Backdrop */}
      <svg
        width={vp.w}
        height={vp.h}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'auto',
        }}
        onClick={(e) => {
          // Clicking dimmed backdrop advances cleanly only if not accidental — keep explicit controls authoritative
          e.stopPropagation();
        }}
      >
        <defs>
          <mask id="starwright-spotlight-mask">
            <rect x="0" y="0" width={vp.w} height={vp.h} fill="white" />
            {rect && (
              <rect
                x={rect.left}
                y={rect.top}
                width={rect.width}
                height={rect.height}
                rx="7"
                ry="7"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={vp.w}
          height={vp.h}
          fill="rgba(3, 7, 16, 0.72)"
          mask="url(#starwright-spotlight-mask)"
        />
      </svg>

      {/* Precision Aerospace Target Reticle Frame around Highlighted Element */}
      {rect && (
        <div
          style={{
            position: 'fixed',
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            borderRadius: 7,
            border: `1.5px solid ${accent}aa`,
            boxShadow: `0 0 0 1px rgba(255,255,255,0.08), 0 0 24px ${accent}38`,
            pointerEvents: 'none',
            transition: 'all 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
            animation: 'spotlightReticlePulse 2.2s ease-in-out infinite',
          }}
        >
          {/* 4 Machined Corner Brackets */}
          <span style={{ position: 'absolute', top: -2, left: -2, width: 14, height: 14, borderTop: `2.5px solid ${accent}`, borderLeft: `2.5px solid ${accent}`, borderTopLeftRadius: 4 }} />
          <span style={{ position: 'absolute', top: -2, right: -2, width: 14, height: 14, borderTop: `2.5px solid ${accent}`, borderRight: `2.5px solid ${accent}`, borderTopRightRadius: 4 }} />
          <span style={{ position: 'absolute', bottom: -2, left: -2, width: 14, height: 14, borderBottom: `2.5px solid ${accent}`, borderLeft: `2.5px solid ${accent}`, borderBottomLeftRadius: 4 }} />
          <span style={{ position: 'absolute', bottom: -2, right: -2, width: 14, height: 14, borderBottom: `2.5px solid ${accent}`, borderRight: `2.5px solid ${accent}`, borderBottomRightRadius: 4 }} />
        </div>
      )}

      {/* Smart Floating AAA Tactical Briefing Callout Card */}
      <div
        ref={cardRef}
        className="page-spotlight-card"
        style={{
          position: 'fixed',
          left: cardLeft,
          top: cardTop,
          width: cardW,
          maxHeight: 'calc(100vh - 28px)',
          overflowY: 'auto',
          padding: '15px 17px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          borderTopColor: accent,
          transition: 'left 0.22s cubic-bezier(0.22, 1, 0.36, 1), top 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          zIndex: 94,
        }}
      >
        {/* Top Meta Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Compass size={13} color={accent} />
            <span
              className="font-display tabular-nums"
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.14em',
                color: accent,
              }}
            >
              {guide.pageLabel} · {stepIdx + 1} / {total}
            </span>
          </div>
          <button
            onClick={handleFinish}
            title="Skip this page briefing (Esc)"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#8ea3c2',
              cursor: 'pointer',
              padding: 2,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            <span>Skip</span>
            <X size={14} />
          </button>
        </div>

        {/* Hairline Progress Segments */}
        <div style={{ display: 'flex', gap: 4 }}>
          {guide.steps.map((s, idx) => (
            <div
              key={s.id}
              onClick={() => setStepIdx(idx)}
              style={{
                flex: 1,
                height: 3,
                borderRadius: 99,
                cursor: 'pointer',
                background: idx <= stepIdx ? accent : 'rgba(148, 178, 214, 0.22)',
                opacity: idx === stepIdx ? 1 : idx < stepIdx ? 0.65 : 0.45,
                transition: 'background 0.16s ease',
              }}
            />
          ))}
        </div>

        {/* Title & Deep Mechanics Body */}
        <div>
          <div
            className="font-display"
            style={{
              fontSize: 16.5,
              fontWeight: 700,
              letterSpacing: '0.03em',
              color: 'var(--text-primary)',
              marginBottom: 5,
            }}
          >
            {currentStep.title}
          </div>
          <p
            style={{
              margin: 0,
              fontSize: 12.8,
              lineHeight: 1.56,
              color: 'var(--text-secondary)',
            }}
          >
            {currentStep.body}
          </p>
        </div>

        {/* Tactical Pro Tip Box */}
        <div
          className="melvor-well"
          style={{
            padding: '8px 10px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            borderLeft: `2.5px solid ${accent}`,
          }}
        >
          <Lightbulb size={14} color={accent} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 11.8, lineHeight: 1.46, color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Tactical Tip:</strong> {currentStep.tacticalTip}
          </div>
        </div>

        {/* Footer Controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
          <span style={{ fontSize: 10.5, color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
            KEYS: ← / → / ESC
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {stepIdx > 0 && (
              <button
                className="baked-btn"
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={handleBack}
              >
                <ChevronLeft size={13} /> Back
              </button>
            )}
            <button
              className={`baked-btn ${isLast ? 'baked-btn-gold' : 'baked-btn-primary'}`}
              style={{ padding: '5px 13px', fontSize: 11.5 }}
              onClick={handleNext}
            >
              {isLast ? 'Complete Briefing' : 'Next'}
              {!isLast && <ChevronRight size={13} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
