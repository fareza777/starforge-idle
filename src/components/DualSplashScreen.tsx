import React, { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ensureSlotMigration } from '../store/saveSlots';

interface DualSplashScreenProps {
  onComplete: () => void;
}

const PRELOAD_IMAGES = [
  'assets/baked/ship/hull_t1.webp',
  'assets/baked/ship/hull_t10.webp',
  'assets/backgrounds/bg_asteroid_belt.webp',
  'assets/backgrounds/bg_combat_frontier.webp',
  'assets/cinematic/scene_01_relay_collapse.jpg',
  'assets/cinematic/scene_02_starforge_drydock.jpg',
  'assets/cinematic/scene_03_asteroid_launch.jpg',
  'assets/cinematic/scene_04_horizon_protocol.jpg',
];

/**
 * Single-stage AAA Aerospace Boot Sequence for STARWRIGHT.
 * Preloads save metadata & core visual assets cleanly and skips immediately on any key/click.
 */
export const DualSplashScreen: React.FC<DualSplashScreenProps> = ({ onComplete }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    ensureSlotMigration();
    PRELOAD_IMAGES.forEach((src) => {
      const im = new Image();
      im.src = src;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  useEffect(() => {
    if (!contentRef.current) return;
    const tl = gsap.timeline();
    tl.fromTo(
      contentRef.current,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.48, ease: 'power3.out' }
    );
    if (barRef.current) {
      gsap.fromTo(
        barRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: 1.35, ease: 'power2.inOut', transformOrigin: 'left center' }
      );
    }
    const timer = window.setTimeout(() => {
      gsap.to(contentRef.current, {
        opacity: 0,
        duration: 0.28,
        ease: 'power2.in',
        onComplete: finish,
      });
    }, 1400);

    return () => {
      tl.kill();
      window.clearTimeout(timer);
    };
  }, [finish]);

  return (
    <div
      onClick={finish}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'radial-gradient(ellipse at 50% 44%, #0d182b 0%, #050a14 68%, #02050b 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      {/* Subtle Architectural Hairline Grid & Corner Reticles */}
      <div
        style={{
          position: 'absolute',
          inset: 28,
          border: '1px solid rgba(148, 197, 255, 0.08)',
          pointerEvents: 'none',
        }}
      >
        <span style={{ position: 'absolute', top: -1, left: -1, width: 18, height: 18, borderTop: '2px solid rgba(56,189,248,0.5)', borderLeft: '2px solid rgba(56,189,248,0.5)' }} />
        <span style={{ position: 'absolute', top: -1, right: -1, width: 18, height: 18, borderTop: '2px solid rgba(56,189,248,0.5)', borderRight: '2px solid rgba(56,189,248,0.5)' }} />
        <span style={{ position: 'absolute', bottom: -1, left: -1, width: 18, height: 18, borderBottom: '2px solid rgba(56,189,248,0.5)', borderLeft: '2px solid rgba(56,189,248,0.5)' }} />
        <span style={{ position: 'absolute', bottom: -1, right: -1, width: 18, height: 18, borderBottom: '2px solid rgba(56,189,248,0.5)', borderRight: '2px solid rgba(56,189,248,0.5)' }} />
      </div>

      <div
        ref={contentRef}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: 32,
          maxWidth: 540,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 176,
            height: 176,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 18,
          }}
        >
          <img
            src="assets/brand/flagship_emblem.webp"
            alt="Starwright Sovereign Flagship"
            style={{
              width: 168,
              height: 168,
              objectFit: 'contain',
              position: 'relative',
              zIndex: 1,
            }}
          />
        </div>

        <div
          className="font-display"
          style={{
            fontSize: 48,
            fontWeight: 700,
            letterSpacing: '0.22em',
            paddingLeft: '0.22em',
            background: 'linear-gradient(180deg, #ffffff 15%, #b8d3ee 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            lineHeight: 1.05,
          }}
        >
          STARWRIGHT
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10 }}>
          <span style={{ width: 34, height: 1, background: 'rgba(232, 184, 75, 0.55)' }} />
          <span
            className="font-display"
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: '0.36em',
              paddingLeft: '0.36em',
              color: '#e8b84b',
            }}
          >
            HORIZON PROTOCOL
          </span>
          <span style={{ width: 34, height: 1, background: 'rgba(232, 184, 75, 0.55)' }} />
        </div>

        {/* Hairline Calibration Bar */}
        <div
          style={{
            marginTop: 28,
            width: 220,
            height: 2,
            background: 'rgba(148, 178, 214, 0.16)',
            overflow: 'hidden',
          }}
        >
          <div
            ref={barRef}
            style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(90deg, #38bdf8, #e8b84b)',
            }}
          />
        </div>
        <div
          style={{
            marginTop: 10,
            fontSize: 10.5,
            color: '#6e86a8',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
          }}
        >
          INITIALIZING ORBITAL TELEMETRY
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 38,
          right: 42,
          fontSize: 10.5,
          color: '#5a7294',
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
        }}
      >
        CLICK OR PRESS SPACE TO SKIP
      </div>
    </div>
  );
};
