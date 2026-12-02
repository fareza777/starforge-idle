import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface DualSplashScreenProps {
  onComplete: () => void;
}

export const DualSplashScreen: React.FC<DualSplashScreenProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<1 | 2>(1);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;
    const tl = gsap.timeline();
    tl.fromTo(
      contentRef.current,
      { opacity: 0, scale: 0.94, y: 12 },
      { opacity: 1, scale: 1, y: 0, duration: 0.65, ease: 'power3.out' }
    );
    const timer = window.setTimeout(() => {
      if (stage === 1) {
        gsap.to(contentRef.current, {
          opacity: 0,
          duration: 0.35,
          onComplete: () => setStage(2),
        });
      } else {
        gsap.to(contentRef.current, {
          opacity: 0,
          duration: 0.4,
          onComplete,
        });
      }
    }, stage === 1 ? 1550 : 1350);

    return () => {
      tl.kill();
      window.clearTimeout(timer);
    };
  }, [stage, onComplete]);

  return (
    <div
      onClick={onComplete}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'radial-gradient(circle at 50% 42%, #111b2e 0%, #060911 72%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
      }}
    >
      <div ref={contentRef} style={{ textAlign: 'center', padding: 32 }}>
        {stage === 1 ? (
          <>
            <img
              src="assets/baked/ship/hull_t10.png"
              alt="Starforge Flagship"
              style={{
                width: 132,
                height: 132,
                objectFit: 'contain',
                marginBottom: 14,
                filter: 'drop-shadow(0 0 28px rgba(56,189,248,0.45))',
              }}
            />
            <div
              className="font-display"
              style={{
                fontSize: 40,
                fontWeight: 700,
                letterSpacing: '0.16em',
                color: '#f8fafc',
                textShadow: '0 4px 22px rgba(56,189,248,0.35)',
              }}
            >
              STARFORGE IDLE
            </div>
            <div
              className="font-display"
              style={{
                fontSize: 15,
                letterSpacing: '0.32em',
                color: '#e5b94c',
                marginTop: 4,
              }}
            >
              HORIZON PROTOCOL
            </div>
            <div style={{ marginTop: 18, fontSize: 11, color: '#64748b', letterSpacing: '0.12em' }}>
              STEAM EDITION • 50 GALACTIC DISCIPLINES
            </div>
          </>
        ) : (
          <>
            <div
              className="baked-panel-gold"
              style={{
                padding: '22px 44px',
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <div
                className="font-display"
                style={{
                  fontSize: 38,
                  fontWeight: 700,
                  letterSpacing: '0.2em',
                  color: '#f8fafc',
                }}
              >
                F7 <span style={{ color: '#e5b94c' }}>DEVELOPER</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', letterSpacing: '0.22em', marginTop: 4 }}>
                CRAFTED WITH BLENDER 3D &amp; PRECISION ENGINEERING
              </div>
            </div>
          </>
        )}
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 24,
          fontSize: 11,
          color: '#475569',
          letterSpacing: '0.08em',
        }}
      >
        Click anywhere to enter command bridge
      </div>
    </div>
  );
};
