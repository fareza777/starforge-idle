import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronRight, Compass, EyeOff, Lightbulb, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/useGameStore';
import { RADIO_CHARACTERS } from '../data/storyPhase2';
import { RadioCharacterEmblem } from './StoryRadioModal';
import { sfxEngine } from '../audio/sfxEngine';
import { ITEMS } from '../data/skills';
import {
  currentGuidedStep,
  GUIDED_STEP_REWARDS,
  GuideJump,
  GuideStepSpec,
  isGuideStepAlreadyMet,
  resolveGuideStep,
} from '../data/guidedOnboarding';

const PAD = 7;
const CARD_W = 380;
const CARD_EST_H = 230;
const SIDE_GAP = 18;
/** Extra room for the badge that sits just outside the highlight. */
const BADGE_ROOM = 30;
/** Keep the card clear of the top command bar and the bottom telemetry bar. */
const SAFE_TOP = 60;
const SAFE_BOTTOM = 52;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function rewardText(spec: GuideStepSpec): string {
  const r = GUIDED_STEP_REWARDS[spec.step];
  const itemName = ITEMS[r.itemId]?.name ?? r.itemId;
  return `+${r.cr} CR, ${r.qty} ${itemName}`;
}

/** Finds the first visible target, scrolls it into view once, and returns its padded box. */
function useTargetBox(spec: GuideStepSpec | null, key: string): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  const scrolledFor = useRef('');

  useEffect(() => {
    if (!spec) {
      setBox(null);
      return;
    }
    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      for (const sel of spec.selectors) {
        const el = document.querySelector(sel) as HTMLElement | null;
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 4 || r.height <= 4) continue;
        // Bring the target into view once if it is off screen or covered by a docked panel.
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const covered = Boolean(hit && !el.contains(hit) && !hit.closest('.guide-card-anchor'));
        if ((covered || r.bottom > vh - SAFE_BOTTOM || r.top < SAFE_TOP) && scrolledFor.current !== key) {
          scrolledFor.current = key;
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
        const x = Math.max(4, r.left - PAD);
        const y = Math.max(4, r.top - PAD);
        const right = Math.min(vw - 4, r.right + PAD);
        const bottom = Math.min(vh - 4, r.bottom + PAD);
        if (right - x > 12 && bottom - y > 12) {
          setBox({ x, y, w: right - x, h: bottom - y });
          return;
        }
      }
      setBox(null);
    };
    measure();
    const interval = window.setInterval(measure, 300);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
    // The key captures everything about spec that changes the target.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return box;
}

/** The badge sits above the highlight unless the highlight touches the top edge. */
function badgeIsAbove(box: Box | null): boolean {
  return box ? box.y > 40 : true;
}

/** Places the card beside the highlight (below, above, right, left) without covering it or its badge. */
function placeCard(box: Box | null, vw: number, vh: number): { top: number; left: number } {
  const w = Math.min(CARD_W, vw - 28);
  const fallback = { top: vh - CARD_EST_H - SAFE_BOTTOM - 8, left: vw - w - 22 };
  if (!box) return fallback;
  const gapBelow = SIDE_GAP + (badgeIsAbove(box) ? 0 : BADGE_ROOM);
  const gapAbove = SIDE_GAP + (badgeIsAbove(box) ? BADGE_ROOM : 0);
  const clampLeft = (l: number) => Math.max(14, Math.min(vw - w - 14, l));
  const clampTop = (t: number) => Math.max(SAFE_TOP, Math.min(vh - CARD_EST_H - SAFE_BOTTOM, t));
  if (box.y + box.h + gapBelow + CARD_EST_H < vh - SAFE_BOTTOM) {
    return { top: box.y + box.h + gapBelow, left: clampLeft(box.x + box.w / 2 - w / 2) };
  }
  if (box.y - gapAbove - CARD_EST_H > SAFE_TOP) {
    return { top: box.y - gapAbove - CARD_EST_H, left: clampLeft(box.x + box.w / 2 - w / 2) };
  }
  if (box.x + box.w + SIDE_GAP + w < vw - 8) {
    return { top: clampTop(box.y), left: box.x + box.w + SIDE_GAP };
  }
  if (box.x - SIDE_GAP - w > 8) {
    return { top: clampTop(box.y), left: box.x - SIDE_GAP - w };
  }
  return fallback;
}

/**
 * The single step-by-step guide for new captains: one highlighted control and one short
 * instruction at a time, walking from mining to the Story & Ops hub across every screen.
 */
export const OnboardingSpotlightOverlay: React.FC = () => {
  const guided = useGameStore((s) => s.guidedOnboarding);
  const activeView = useGameStore((s) => s.activeView);
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const inCombat = useGameStore((s) => Boolean(s.activeCombat));
  const blocked = useGameStore(
    (s) =>
      Boolean(s.story.activeStoryId) ||
      Boolean(s.replayingPageTour) ||
      Boolean(s.catchUp) ||
      Boolean(s.offlineReport) ||
      s.showDailyModal
  );
  const progress = useGameStore(
    useShallow((s) => ({
    miningStarted:
      s.activeSkillTask?.skillId === 'asteroid_mining' ||
      (s.skills.asteroid_mining?.xp ?? 0) > 0 ||
      s.escortDrones.some((d) => d.skillId === 'asteroid_mining'),
    refiningStarted:
      s.activeSkillTask?.skillId === 'ore_refining' ||
      (s.skills.ore_refining?.xp ?? 0) > 0 ||
      s.escortDrones.some((d) => d.skillId === 'ore_refining'),
    equippedCount: Object.keys(s.equippedParts).length,
    hasUpgrade:
      s.ownedParts.some((p) => (p.enhanceLevel ?? 0) > 0) ||
      Object.values(s.ship.modules).some((lv) => lv > 0) ||
      s.ownedParts.length > 4 ||
      s.ship.hullTier > 1,
    enemiesDefeated: s.stats.totalEnemiesDefeated,
    }))
  );
  const completeGuidedStep = useGameStore((s) => s.completeGuidedStep);
  const dismiss = useGameStore((s) => s.dismissGuidedOnboarding);
  const toggleMinimized = useGameStore((s) => s.toggleOnboardingSpotlight);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const setView = useGameStore((s) => s.setView);

  const current = guided.active && guided.storyOpeningDone ? currentGuidedStep(guided) : null;
  const alreadyMet = current ? isGuideStepAlreadyMet(current, progress) : false;

  // A stage the player already did ahead of time clears as soon as the guide reaches it.
  useEffect(() => {
    if (current && alreadyMet) completeGuidedStep(current);
  }, [current, alreadyMet, completeGuidedStep]);

  const spec = blocked ? null : resolveGuideStep(guided, { view: activeView, selectedSkillId, inCombat });
  const showSpotlight = Boolean(spec && !guided.spotlightMinimized);
  const key = spec ? `${spec.step}|${spec.title}|${activeView}|${selectedSkillId}` : '';
  const box = useTargetBox(showSpotlight ? spec : null, key);

  if (!spec) return null;

  if (guided.spotlightMinimized) {
    return (
      <div className="guide-pill" role="status">
        <Compass size={13} />
        <span>
          Guide {spec.stageNum}/{spec.stageCount}: {spec.title}
        </span>
        <button className="baked-btn baked-btn-gold" style={{ padding: '3px 10px', fontSize: 12 }} onClick={toggleMinimized}>
          Resume
        </button>
      </div>
    );
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cardW = Math.min(CARD_W, vw - 28);
  const { top, left } = placeCard(box, vw, vh);
  const speaker = RADIO_CHARACTERS[spec.speaker] ?? RADIO_CHARACTERS.aria;
  const badgeAbove = badgeIsAbove(box);

  const runJump = (jump: GuideJump) => {
    sfxEngine.playClick();
    if (jump.kind === 'skill') selectSkill(jump.skillId);
    else setView(jump.view);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 82, pointerEvents: 'none' }}>
      {box && (
        <>
          <div className="guide-dim" style={{ top: 0, left: 0, right: 0, height: box.y }} />
          <div className="guide-dim" style={{ top: box.y + box.h, left: 0, right: 0, bottom: 0 }} />
          <div className="guide-dim" style={{ top: box.y, left: 0, width: box.x, height: box.h }} />
          <div className="guide-dim" style={{ top: box.y, left: box.x + box.w, right: 0, height: box.h }} />
          <div className="guide-target" style={{ top: box.y, left: box.x, width: box.w, height: box.h }}>
            {/* Re-keyed per step so the lock-on reticle and light sweep replay on each new target. */}
            <div key={key} className="guide-target-fx" aria-hidden>
              <span className="guide-corner tl" />
              <span className="guide-corner tr" />
              <span className="guide-corner bl" />
              <span className="guide-corner br" />
              <span className="guide-sweep" />
            </div>
            <div key={`badge-${key}`} className={`guide-badge font-display ${badgeAbove ? 'is-above' : 'is-below'}`}>
              {badgeAbove ? <ArrowDown size={12} /> : <ArrowUp size={12} />} {spec.badge}
            </div>
          </div>
        </>
      )}

      <div className="guide-card-anchor" style={{ top, left, width: cardW }}>
      <div key={key} className="guide-card baked-panel-gold">
        <div className="guide-card-head">
          <RadioCharacterEmblem character={speaker} size={38} speaking />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="guide-card-speaker">{speaker.name}</div>
            <div className="guide-card-step">
              Step {spec.stageNum} of {spec.stageCount}
            </div>
          </div>
          <button onClick={toggleMinimized} title="Minimize the guide" aria-label="Minimize the guide" className="guided-ctrl-btn">
            <EyeOff size={12} />
          </button>
          <button
            onClick={() => {
              sfxEngine.playClick();
              dismiss();
            }}
            title="Skip the guide"
            className="guided-ctrl-btn"
          >
            <X size={12} /> Skip
          </button>
        </div>

        <div className="guide-progress" aria-hidden>
          {Array.from({ length: spec.stageCount }, (_, i) => (
            <span
              key={i}
              className={i + 1 < spec.stageNum ? 'is-done' : i + 1 === spec.stageNum ? 'is-current' : ''}
            />
          ))}
        </div>

        <div className="guide-card-title font-display">{spec.title}</div>
        <p className="guide-card-body">{spec.body}</p>
        {spec.tip && (
          <p className="guide-card-tip">
            <Lightbulb size={12} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{spec.tip}</span>
          </p>
        )}

        <div className="guide-card-foot">
          <span className="guide-card-reward">Reward: {rewardText(spec)}</span>
          {spec.confirmLabel ? (
            <button className="baked-btn baked-btn-gold" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => completeGuidedStep(spec.step)}>
              <CheckCircle2 size={12} /> {spec.confirmLabel}
            </button>
          ) : (
            !box &&
            spec.jump && (
              <button className="baked-btn baked-btn-gold" style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => runJump(spec.jump!)}>
                Take me there <ChevronRight size={12} />
              </button>
            )
          )}
        </div>
      </div>
      </div>
    </div>
  );
};
