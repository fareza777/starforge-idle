import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronRight, EyeOff, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { RADIO_CHARACTERS } from '../data/storyPhase2';
import { RadioCharacterEmblem } from './StoryRadioModal';
import { sfxEngine } from '../audio/sfxEngine';
import { GuidedOnboardingStepId } from '../types/game';

interface HighlightStepSpec {
  stepId: GuidedOnboardingStepId;
  stepNum: number;
  title: string;
  speaker: 'aria' | 'chief_engineer' | 'vex';
  instruction: string;
  whyItMatters: string;
  reward: string;
  selectors: string[];
  badgeText: string;
  onQuickJump?: () => void;
  quickJumpLabel?: string;
  canConfirmHere?: boolean;
  confirmLabel?: string;
}

/**
 * Comprehensive 8-Stage AAA Spotlight Highlighted Onboarding Tour.
 * Guides new commanders step-by-step across EVERY major game system:
 *  1. Asteroid Mining (Extraction Bay)
 *  2. Ore Refining (Starwright Foundry production chain)
 *  3. 3D Ship Builder (Equip live 3D hardware)
 *  4. Blueprint Forge / Enhance / Core Tuning
 *  5. Sector 01 Tactical Combat
 *  6. Cargo Hold & Starport Exchange
 *  7. Galactic Star-Map (25 Sectors, Anomalies & Mystery Planets)
 *  8. Story & Ops Command Hub (5-Act Story, Factions, Black-Boxes, Rivals & Trials)
 */
export const OnboardingSpotlightOverlay: React.FC = () => {
  const guided = useGameStore((s) => s.guidedOnboarding);
  const activeStoryId = useGameStore((s) => s.story.activeStoryId);
  const activeView = useGameStore((s) => s.activeView);
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const dismiss = useGameStore((s) => s.dismissGuidedOnboarding);
  const toggleSpotlight = useGameStore((s) => s.toggleOnboardingSpotlight);
  const completeGuidedStep = useGameStore((s) => s.completeGuidedStep);
  const selectSkill = useGameStore((s) => s.selectSkill);
  const setView = useGameStore((s) => s.setView);

  const [rect, setRect] = useState<DOMRect | null>(null);
  const scrolledKeyRef = useRef<string>('');

  const allDone =
    guided.miningDone &&
    guided.refiningDone &&
    guided.equipDone &&
    guided.forgeDone &&
    guided.combatDone &&
    guided.marketDone &&
    guided.starmapDone &&
    guided.missionsDone;

  const shouldShow =
    guided.active &&
    guided.storyOpeningDone &&
    !guided.spotlightMinimized &&
    !activeStoryId &&
    !allDone;

  let spec: HighlightStepSpec | null = null;
  if (shouldShow) {
    if (!guided.miningDone) {
      if (activeView === 'skill' && selectedSkillId === 'asteroid_mining') {
        spec = {
          stepId: 'mining',
          stepNum: 1,
          speaker: 'aria',
          title: 'STAGE 1 OF 8 — HARVEST FIRST FERRITE ORE',
          instruction:
            'Click this highlighted Asteroid Mining operation to ignite your extraction laser and start harvesting Ferrite Ore automatically.',
          whyItMatters:
            'Mining supplies raw ores for the Foundry, earns Discipline XP & Mastery Pool, and continues running while you manage other decks or go offline.',
          reward: '+150 CR & +12 Ferrite Ore',
          selectors: ['[data-onboard="mining-first-action"]'],
          badgeText: 'CLICK TO START MINING',
        };
      } else {
        spec = {
          stepId: 'mining',
          stepNum: 1,
          speaker: 'aria',
          title: 'STAGE 1 OF 8 — OPEN EXTRACTION BAY',
          instruction:
            'Jump back to Asteroid Mining on the Extraction Bay (EXT) deck to fire your extraction laser.',
          whyItMatters:
            'The left Ship Decks rail organizes all 50 disciplines into 5 compartments: TAC, EXT, FAB, SCI, and OPS.',
          reward: '+150 CR & +12 Ferrite Ore',
          selectors: ['[data-onboard="guide-jump-btn"]'],
          badgeText: 'OPEN ASTEROID MINING',
          onQuickJump: () => {
            sfxEngine.playClick();
            selectSkill('asteroid_mining');
          },
          quickJumpLabel: 'Jump to Mining',
        };
      }
    } else if (!guided.refiningDone) {
      if (activeView === 'skill' && selectedSkillId === 'ore_refining') {
        spec = {
          stepId: 'refining',
          stepNum: 2,
          speaker: 'chief_engineer',
          title: 'STAGE 2 OF 8 — SMELT FERRITE PLATES',
          instruction:
            'Click the highlighted Ferrite Plate refining job to convert your raw Ferrite Ore into structural ship-grade alloy plates.',
          whyItMatters:
            'Refined alloys are the backbone of STARWRIGHT: you need them to forge 3D ship parts, enhance modules up to +10, and evolve through all 10 Hull Tiers.',
          reward: '+200 CR & +8 Ferrite Plates',
          selectors: ['[data-onboard="mining-first-action"]', '[data-onboard="skill-first-action"]'],
          badgeText: 'CLICK TO REFINE PLATES',
        };
      } else {
        spec = {
          stepId: 'refining',
          stepNum: 2,
          speaker: 'chief_engineer',
          title: 'STAGE 2 OF 8 — OPEN STARWRIGHT FOUNDRY',
          instruction:
            'Chief Engineer Orin here. Now let us turn that raw ore into real armor plating—jump to Ore Refining on the FAB deck.',
          whyItMatters:
            'We just deposited +12 Ferrite Ore into your hold so you can test the Extraction → Fabrication production chain right away.',
          reward: '+200 CR & +8 Ferrite Plates',
          selectors: ['[data-onboard="guide-jump-btn"]'],
          badgeText: 'OPEN ORE REFINING',
          onQuickJump: () => {
            sfxEngine.playClick();
            selectSkill('ore_refining');
          },
          quickJumpLabel: 'Jump to Ore Refining',
        };
      }
    } else if (!guided.equipDone) {
      if (activeView !== 'shipyard') {
        spec = {
          stepId: 'equip',
          stepNum: 3,
          speaker: 'chief_engineer',
          title: 'STAGE 3 OF 8 — ENTER 3D SHIP BUILDER',
          instruction:
            'Open Ship Builder in the top command header to inspect your rotating 3D Flagship and mount modular hardware.',
          whyItMatters:
            'Unlike basic clickers, every part you mount physically attaches to your 3D flagship in the drydock, combat arena, and skill bay!',
          reward: '+250 CR & +8 Ferrite Plates',
          selectors: ['[data-nav-anchor="shipyard"]'],
          badgeText: 'OPEN 3D SHIP BUILDER',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('shipyard');
          },
          quickJumpLabel: 'Open Ship Builder',
        };
      } else {
        spec = {
          stepId: 'equip',
          stepNum: 3,
          speaker: 'chief_engineer',
          title: 'STAGE 3 OF 8 — MOUNT 3D HARDWARE',
          instruction:
            'Click "Equip 3D" on your spare starter module below (or enhance any mounted part) to bolt it straight onto your live 3D hull!',
          whyItMatters:
            'Equipping matching hardpoint pairs activates Modular Set Synergies (like Hyper-Velocity Volley or Harmonic Aegis Grid) for massive passive boosts.',
          reward: '+250 CR & +8 Ferrite Plates',
          selectors: [
            '[data-onboard="shipyard-equip-action"]',
            '[data-onboard="shipyard-enhance-action"]',
            '[data-onboard="shipyard-armory-tab"]',
          ],
          badgeText: 'CLICK EQUIP 3D',
        };
      }
    } else if (!guided.forgeDone) {
      if (activeView !== 'shipyard') {
        spec = {
          stepId: 'forge',
          stepNum: 4,
          speaker: 'chief_engineer',
          title: 'STAGE 4 OF 8 — FORGE & ENHANCE HARDWARE',
          instruction:
            'Return to Ship Builder to forge a new blueprint part, enhance a mounted module (+1), or upgrade a permanent Core Tuning hardpoint.',
          whyItMatters:
            'Forging upgrades lets you tailor your build—stacking Attack, Crit, Shield, Speed, or Loot Yield across 14 hardpoints and 3 saved Loadout Presets.',
          reward: '+300 CR & +4 Nav Data Cores',
          selectors: ['[data-nav-anchor="shipyard"]'],
          badgeText: 'OPEN SHIP BUILDER',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('shipyard');
          },
          quickJumpLabel: 'Open Ship Builder',
        };
      } else {
        spec = {
          stepId: 'forge',
          stepNum: 4,
          speaker: 'chief_engineer',
          title: 'STAGE 4 OF 8 — ENHANCE OR CRAFT A PART',
          instruction:
            'Click "+1 Enhance" on any owned part, OR open "Craft Parts" to forge a brand-new 3D part from blueprints, OR upgrade any slot in "Core Tuning".',
          whyItMatters:
            'Every +1 Enhancement permanently boosts that part’s stats. You can also salvage older parts for Credits & alloys anytime.',
          reward: '+300 CR & +4 Nav Data Cores',
          selectors: [
            '[data-onboard="shipyard-enhance-action"]',
            '[data-onboard="shipyard-forge-tab"]',
            '[data-onboard="shipyard-tuning-tab"]',
          ],
          badgeText: 'ENHANCE OR CRAFT PART',
        };
      }
    } else if (!guided.combatDone) {
      if (activeView !== 'combat') {
        spec = {
          stepId: 'combat',
          stepNum: 5,
          speaker: 'aria',
          title: 'STAGE 5 OF 8 — DEPLOY TO SECTOR 01 COMBAT',
          instruction:
            'Your upgraded flagship is combat-ready. Click Combat in the top bar to engage your first Sector 01 hostile contact.',
          whyItMatters:
            'Defeating Sector patrols unlocks deeper targets and the Sector Boss. Clearing each Sector Boss opens the next Jump-Gate (S01 → S25)!',
          reward: '+350 CR & +12 Patch Gel',
          selectors: ['[data-nav-anchor="combat"]'],
          badgeText: 'OPEN COMBAT BRIDGE',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('combat');
          },
          quickJumpLabel: 'Open Combat',
        };
      } else {
        spec = {
          stepId: 'combat',
          stepNum: 5,
          speaker: 'aria',
          title: 'STAGE 5 OF 8 — ENGAGE 1ST HOSTILE',
          instruction:
            'Click "Fight" on this highlighted Sector 01 target. Try switching Weapon Style to match weaknesses, and fire Overdrive or Shield Surge when charged!',
          whyItMatters:
            'Combat runs smoothly in the background too—you can monitor active battles from the bottom-right Mini-HUD while checking other screens.',
          reward: '+350 CR & +12 Patch Gel',
          selectors: ['[data-onboard="combat-first-enemy"]'],
          badgeText: 'CLICK FIGHT TO ENGAGE',
        };
      }
    } else if (!guided.marketDone) {
      if (activeView !== 'market' && activeView !== 'cargo') {
        spec = {
          stepId: 'market',
          stepNum: 6,
          speaker: 'aria',
          title: 'STAGE 6 OF 8 — CARGO HOLD & MARKET EXCHANGE',
          instruction:
            'Open Market (or Cargo Hold) in the top header to inspect your loot, liquidate surplus salvage, or purchase combat repair supplies.',
          whyItMatters:
            'A healthy Credit reserve keeps your drydock forging non-stop. Use the ×1 / ×5 / ×25 batch selector to buy Repair Kits or alloys fast.',
          reward: '+300 CR & +8 Titanium Alloy',
          selectors: ['[data-nav-anchor="market"]'],
          badgeText: 'OPEN GALACTIC MARKET',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('market');
          },
          quickJumpLabel: 'Open Market',
        };
      } else {
        spec = {
          stepId: 'market',
          stepNum: 6,
          speaker: 'aria',
          title: 'STAGE 6 OF 8 — EXECUTE YOUR FIRST TRADE',
          instruction:
            'Purchase any supply item (like Patch Gel or Fuel) OR sell surplus cargo from your Cargo Hold to verify trade relay clearance.',
          whyItMatters:
            'Keep Patch Gel or Nano Repair Kits stocked—your ship auto-consumes them in battle whenever Hull HP drops below your Auto-Repair threshold.',
          reward: '+300 CR & +8 Titanium Alloy',
          selectors: ['[data-onboard="market-first-buy"]', '[data-onboard="cargo-first-sell"]'],
          badgeText: 'BUY OR SELL AN ITEM',
          canConfirmHere: true,
          confirmLabel: 'Confirm Trade Briefing',
        };
      }
    } else if (!guided.starmapDone) {
      if (activeView !== 'starmap') {
        spec = {
          stepId: 'starmap',
          stepNum: 7,
          speaker: 'aria',
          title: 'STAGE 7 OF 8 — SURVEY THE GALACTIC STAR-MAP',
          instruction:
            'Click Star Map in the top bar to view all 25 Jump-Gate sectors, active Sector Anomalies, and Uncharted Mystery Planets.',
          whyItMatters:
            'Clicking pulsing golden/cyan Sector Anomalies grants instant burst Credits, XP, and rare items—while Uncharted Planets unlock Epic Blueprints!',
          reward: '+350 CR & +10 Cryo Crystal',
          selectors: ['[data-nav-anchor="starmap"]'],
          badgeText: 'OPEN GALACTIC STAR-MAP',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('starmap');
          },
          quickJumpLabel: 'Open Star Map',
        };
      } else {
        spec = {
          stepId: 'starmap',
          stepNum: 7,
          speaker: 'aria',
          title: 'STAGE 7 OF 8 — SECTORS, ANOMALIES & MYSTERY PLANETS',
          instruction:
            'Click any Sector node (or pulsing Anomaly / Mystery Planet) on the live 3D Star-Map to view its passive Sector Buff and Boss dossier, then confirm below.',
          whyItMatters:
            'Your flagship physically warps between sectors across 3 Regions: Outer Frontier (S01–09), Mid-Rim Nebula (S10–17), and Omega Core (S18–25).',
          reward: '+350 CR & +10 Cryo Crystal',
          selectors: ['[data-onboard="starmap-canvas"]', '[data-nav-anchor="starmap"]'],
          badgeText: 'INSPECT LIVE STAR-MAP',
          canConfirmHere: true,
          confirmLabel: 'Confirm Star-Map Briefing',
        };
      }
    } else if (!guided.missionsDone) {
      if (activeView !== 'missions') {
        spec = {
          stepId: 'missions',
          stepNum: 8,
          speaker: 'aria',
          title: 'STAGE 8 OF 8 — STORY, FACTIONS & COMMAND OPS',
          instruction:
            'Final commissioning check! Click Story & Ops in the top header to review the 5-Act Storyline, 4 Faction Contracts, Black-Box Wreckage, Ace Rivals, and Build Trials.',
          whyItMatters:
            'Claiming Faction steps, decoding Black-Boxes, and defeating Ace Rivals awards massive Credits, alloys, and exclusive Mk-III Epic Blueprints!',
          reward: '+500 CR & +6 Aether Composite',
          selectors: ['[data-nav-anchor="missions"]'],
          badgeText: 'OPEN STORY & OPS',
          onQuickJump: () => {
            sfxEngine.playClick();
            setView('missions');
          },
          quickJumpLabel: 'Open Story & Ops',
        };
      } else {
        spec = {
          stepId: 'missions',
          stepNum: 8,
          speaker: 'aria',
          title: 'STAGE 8 OF 8 — GRADUATE STARWRIGHT ACADEMY',
          instruction:
            'Here you can replay voiced Story Chapters, advance 4 Factions, decode Black-Box lore fragments, duel Ace Rivals, and claim Build Trials. Ready to take full command?',
          whyItMatters:
            'You can replay this 8-Stage Academy Guide anytime from Settings. Good hunting across all 25 sectors, Captain!',
          reward: '+500 CR & +6 Aether Composite',
          selectors: ['[data-onboard="quests-hub-tabs"]', '[data-nav-anchor="missions"]'],
          badgeText: '5-ACT STORY & 4 OPS SYSTEMS',
          canConfirmHere: true,
          confirmLabel: 'Graduate Academy (+500 CR)',
        };
      }
    }
  }

  const selectorKey = `${spec?.stepNum ?? 0}|${activeView}|${selectedSkillId}|${spec?.selectors.join('|') ?? ''}`;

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

        const offscreen = r.bottom > vh - 46 || r.top < 56;
        if (offscreen && scrolledKeyRef.current !== selectorKey) {
          scrolledKeyRef.current = selectorKey;
          try {
            el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          } catch {
            el.scrollIntoView();
          }
        }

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
  const hasValidBox = Boolean(rect && w >= 12 && h >= 12 && w < vw * 0.85);

  const cardW = Math.min(430, vw - 28);
  const cardEstH = 244;
  let cardTop = Math.max(82, vh - cardEstH - 52);
  let cardLeft = Math.max(14, vw - cardW - 22);
  let placeBelow = true;

  if (hasValidBox) {
    if (y + h + cardEstH + 26 < vh) {
      placeBelow = true;
      cardTop = y + h + 20;
    } else if (y - cardEstH - 26 > 64) {
      placeBelow = false;
      cardTop = y - cardEstH - 20;
    } else {
      placeBelow = true;
      cardTop = Math.max(82, Math.min(vh - cardEstH - 44, y));
    }
    cardLeft = Math.max(14, Math.min(vw - cardW - 14, x + w / 2 - cardW / 2));
  }

  const speakerDef = RADIO_CHARACTERS[spec.speaker] ?? RADIO_CHARACTERS.aria;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 82, pointerEvents: 'none' }}>
      {hasValidBox && (
        <>
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: y, background: 'rgba(2, 6, 16, 0.50)' }} />
          <div style={{ position: 'fixed', top: y + h, left: 0, right: 0, bottom: 0, background: 'rgba(2, 6, 16, 0.50)' }} />
          <div style={{ position: 'fixed', top: y, left: 0, width: x, height: h, background: 'rgba(2, 6, 16, 0.50)' }} />
          <div style={{ position: 'fixed', top: y, left: x + w, right: 0, height: h, background: 'rgba(2, 6, 16, 0.50)' }} />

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
                fontWeight: 800,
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

      {/* Floating Academy Guidance Callout */}
      <div
        className="baked-panel-gold spotlight-callout-card"
        style={{
          position: 'fixed',
          top: cardTop,
          left: cardLeft,
          width: cardW,
          padding: '13px 15px',
          pointerEvents: 'auto',
          boxShadow: '0 18px 46px rgba(0, 0, 0, 0.75), 0 0 24px rgba(56, 189, 248, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <RadioCharacterEmblem character={speakerDef} size={46} speaking />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="font-display spotlight-title" style={{ fontSize: 13.5, fontWeight: 700, letterSpacing: '0.05em' }}>
              {spec.title}
            </div>
            <div className="spotlight-meta" style={{ fontSize: 11.5, fontWeight: 600 }}>
              {speakerDef.name} • REWARD: <strong className="spotlight-reward">{spec.reward}</strong>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              onClick={toggleSpotlight}
              title="Minimize spotlight (keep top guide bar)"
              className="guided-ctrl-btn"
              style={{ padding: '3px 6px' }}
            >
              <EyeOff size={12} />
            </button>
            <button
              onClick={() => {
                sfxEngine.playClick();
                dismiss();
              }}
              title="Skip Academy Guide"
              className="guided-ctrl-btn"
              style={{ padding: '3px 7px' }}
            >
              <X size={12} /> Skip
            </button>
          </div>
        </div>

        {/* 8-Stage Progress Dots */}
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <span
              key={n}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 99,
                background:
                  n < spec!.stepNum
                    ? '#10b981'
                    : n === spec!.stepNum
                    ? '#f6c445'
                    : 'rgba(148, 163, 184, 0.28)',
              }}
            />
          ))}
        </div>

        <p className="text-justified spotlight-body" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.52 }}>
          {spec.instruction}
        </p>

        <div className="spotlight-why-box">
          <strong style={{ color: speakerDef.accent }}>WHY IT MATTERS:</strong> {spec.whyItMatters}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="spotlight-hint" style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Sparkles size={11} color="#f6c445" />{' '}
            {spec.canConfirmHere
              ? 'Explore freely, then confirm when ready'
              : hasValidBox
              ? placeBelow
                ? 'Click the highlighted control above'
                : 'Click inside the glowing reticle below'
              : 'Use the jump button to proceed'}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {spec.onQuickJump && spec.quickJumpLabel && (
              <button
                className="baked-btn baked-btn-gold"
                style={{ padding: '4px 10px', fontSize: 11.5 }}
                onClick={spec.onQuickJump}
              >
                {spec.quickJumpLabel} <ChevronRight size={12} />
              </button>
            )}
            {spec.canConfirmHere && (
              <button
                className="baked-btn baked-btn-gold"
                style={{ padding: '4px 11px', fontSize: 11.5 }}
                onClick={() => completeGuidedStep(spec!.stepId)}
              >
                <CheckCircle2 size={12} /> {spec.confirmLabel ?? 'Continue'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
