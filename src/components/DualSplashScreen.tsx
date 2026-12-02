import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  'assets/brand/f7_mark.svg',
  'assets/brand/f7_splash_final.png',
  'assets/cinematic/scene_01_relay_collapse.jpg',
  'assets/cinematic/scene_02_starforge_drydock.jpg',
  'assets/cinematic/scene_03_asteroid_launch.jpg',
  'assets/cinematic/scene_04_horizon_protocol.jpg',
];

/**
 * Dual Steam-standard opening splash sequence (fast & skippable):
 *   1. Game Splash — STARFORGE IDLE: Horizon Protocol
 *   2. Publisher/Developer Splash — F7 Developer (silent WebM + PNG/SVG fallback, zero music)
 * Preloads save metadata & core visual assets in the background.
 */
export const DualSplashScreen: React.FC<DualSplashScreenProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<1 | 2>(1);
  const [videoFailed, setVideoFailed] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete();
  }, [onComplete]);

  // Background pre-load: migrate save slots & warm image cache during splash
  useEffect(() => {
    ensureSlotMigration();
    PRELOAD_IMAGES.forEach((src) => {
      const im = new Image();
      im.src = src;
    });
  }, []);

  // Skip via Space / Enter / Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        if (stage === 1) setStage(2);
        else finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, finish]);

  useEffect(() => {
    if (!contentRef.current) return;
    const tl = gsap.timeline();
    tl.fromTo(
      contentRef.current,
      { opacity: 0, scale: 0.95, y: 10 },
      { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: 'power3.out' }
    );
    const delay = stage === 1 ? 1550 : 2100;
    const timer = window.setTimeout(() => {
      if (stage === 1) {
        gsap.to(contentRef.current, {
          opacity: 0,
          duration: 0.3,
          onComplete: () => setStage(2),
        });
      } else {
        gsap.to(contentRef.current, {
          opacity: 0,
          duration: 0.35,
          onComplete: finish,
        });
      }
    }, delay);

    return () => {
      tl.kill();
      window.clearTimeout(timer);
    };
  }, [stage, finish]);

  const handleClick = () => {
    if (stage === 1) setStage(2);
    else finish();
  };

  return (
    <div
      onClick={handleClick}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: stage === 1
          ? 'radial-gradient(circle at 50% 42%, #111e36 0%, #050912 72%)'
          : '#050810',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      <div
        ref={contentRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: stage === 1 ? 32 : 0,
        }}
      >
        {stage === 1 ? (
          <>
            <img
              src="assets/baked/ship/hull_t10.webp"
              alt="Starwright Flagship"
              style={{
                width: 144,
                height: 144,
                objectFit: 'contain',
                marginBottom: 14,
                filter: 'drop-shadow(0 0 28px rgba(56,189,248,0.48))',
              }}
            />
            <div
              className="font-display"
              style={{
                fontSize: 42,
                fontWeight: 800,
                letterSpacing: '0.16em',
                color: '#f8fafc',
                textShadow: '0 4px 24px rgba(56,189,248,0.38)',
              }}
            >
              STARWRIGHT
            </div>
            <div
              className="font-display"
              style={{
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.32em',
                color: '#f6c445',
                marginTop: 6,
              }}
            >
              GALACTIC FLAGSHIP COMMAND
            </div>
            <div style={{ marginTop: 18, fontSize: 11.5, color: '#7dd3fc', letterSpacing: '0.14em' }}>
              50 GALACTIC DISCIPLINES • 25 FRONTIER SECTORS • MODULAR FLAGSHIPS
            </div>
          </>
        ) : !videoFailed ? (
          <video
            src="assets/brand/f7_splash_silent.webm"
            poster="assets/brand/f7_splash_final.png"
            autoPlay
            muted
            playsInline
            onEnded={finish}
            onError={() => setVideoFailed(true)}
            style={{
              width: 'min(100vw, 960px)',
              maxHeight: '78vh',
              objectFit: 'contain',
              borderRadius: 10,
              boxShadow: '0 0 60px rgba(0, 0, 0, 0.85)',
            }}
          />
        ) : (
          <div
            className="baked-panel-gold"
            style={{
              padding: '28px 48px',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <img
              src="assets/brand/f7_mark.svg"
              alt="F7 Developer"
              style={{ width: 72, height: 72, objectFit: 'contain' }}
            />
            <div
              className="font-display"
              style={{
                fontSize: 36,
                fontWeight: 800,
                letterSpacing: '0.2em',
                color: '#f8fafc',
              }}
            >
              F7 <span style={{ color: '#f6c445' }}>DEVELOPER</span>
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', letterSpacing: '0.2em' }}>
              PRECISION GAMES &amp; AEROSPACE ENGINEERING
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 22,
          right: 26,
          fontSize: 11.5,
          color: '#64748b',
          letterSpacing: '0.09em',
          textTransform: 'uppercase',
        }}
      >
        Click or press Space to skip ({stage}/2)
      </div>
    </div>
  );
};
