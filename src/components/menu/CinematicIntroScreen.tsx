import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CINEMATIC_SCENES } from '../../data/campaignSetup';
import { useGameStore } from '../../store/useGameStore';
import { shipAiVoice } from '../../audio/shipAiVoice';

interface WordTiming {
  w: string;
  s: number;
  e: number;
}

interface SceneTimingEntry {
  id: string;
  durationSec: number;
  words: WordTiming[];
}

interface CinematicIntroScreenProps {
  onComplete: () => void;
  actionLabel?: string;
}

const SCENE_END_BREATH_SEC = 0.85;

/**
 * Pure Hollywood Widescreen Cinematic Intro:
 *   - 2.39:1 anamorphic matte letterbox bars, zero technical HUD boxes, zero debug chrome.
 *   - Smooth Ken Burns motion + velvet scene dissolves + subtle dust particles.
 *   - Studio English male narration (ElevenLabs MP3) locked 1:1 with clean theatrical subtitles.
 *   - Silent standard controls: Esc skips, Space/Enter/Right/Click advances cleanly.
 */
export const CinematicIntroScreen: React.FC<CinematicIntroScreenProps> = ({ onComplete }) => {
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const volume = useGameStore((s) => s.volume);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [audioTimeSec, setAudioTimeSec] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [timingsMap, setTimingsMap] = useState<Record<string, SceneTimingEntry>>({});

  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const doneRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);

  const scene = CINEMATIC_SCENES[sceneIdx] ?? CINEMATIC_SCENES[0];
  const sceneTiming = timingsMap[scene.voiceKey];

  // Load forced-alignment word timings once
  useEffect(() => {
    let active = true;
    fetch('assets/audio/vo/intro_timings.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((list: SceneTimingEntry[] | null) => {
        if (!active || !Array.isArray(list)) return;
        const map: Record<string, SceneTimingEntry> = {};
        for (const item of list) {
          if (item?.id) map[item.id] = item;
        }
        setTimingsMap(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const stopActiveAudio = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    const a = audioRef.current;
    if (a) {
      a.onended = null;
      a.onerror = null;
      a.pause();
      a.src = '';
      audioRef.current = null;
    }
    shipAiVoice.stop();
  }, []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    stopActiveAudio();
    onComplete();
  }, [onComplete, stopActiveAudio]);

  const advanceScene = useCallback(() => {
    stopActiveAudio();
    if (sceneIdx + 1 >= CINEMATIC_SCENES.length) {
      finish();
    } else {
      setAudioTimeSec(0);
      setSceneProgress(0);
      setSceneIdx((i) => i + 1);
    }
  }, [sceneIdx, finish, stopActiveAudio]);

  // Play studio ElevenLabs narration locked 1:1 to Ken Burns & subtitles
  useEffect(() => {
    stopActiveAudio();
    setAudioTimeSec(0);
    setSceneProgress(0);

    const audio = new Audio(scene.voiceSrc);
    audio.preload = 'auto';
    audio.muted = !sfxEnabled;
    audio.volume = Math.max(0.25, Math.min(1, volume * 1.4));
    audioRef.current = audio;

    let audioActive = false;
    let audioEnded = false;
    let fallbackStart = performance.now();
    let rafId = 0;

    const scheduleNextAfterBreath = () => {
      if (advanceTimerRef.current !== null || doneRef.current) return;
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        advanceScene();
      }, SCENE_END_BREATH_SEC * 1000);
    };

    audio.onended = () => {
      audioEnded = true;
      setSceneProgress(1);
      scheduleNextAfterBreath();
    };

    audio.onerror = () => {
      audioActive = false;
    };

    const playTimer = window.setTimeout(() => {
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (audioRef.current !== audio) return;
          audioActive = true;
        }).catch(() => {
          if (audioRef.current !== audio) return;
          audioActive = false;
          fallbackStart = performance.now();
        });
      }
    }, 180);

    const tick = (now: number) => {
      if (audioRef.current !== audio) return;
      const expectedDur =
        Number.isFinite(audio.duration) && audio.duration > 1
          ? audio.duration
          : sceneTiming?.durationSec ?? scene.durationSec;

      if (audioActive && !audio.paused && !audioEnded) {
        const ct = audio.currentTime;
        setAudioTimeSec(ct);
        setSceneProgress(Math.min(1, ct / Math.max(1, expectedDur)));
      } else if (!audioActive && !audioEnded) {
        const elapsed = Math.max(0, (now - fallbackStart) / 1000);
        setAudioTimeSec(elapsed);
        const p = Math.min(1, elapsed / Math.max(1, expectedDur));
        setSceneProgress(p);
        if (p >= 1) {
          audioEnded = true;
          scheduleNextAfterBreath();
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(playTimer);
      cancelAnimationFrame(rafId);
      stopActiveAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneIdx, scene.voiceSrc, sfxEnabled, volume]);

  // Standard silent cinema keyboard shortcuts (Esc skips, Space/Enter/Right advances)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finish();
      } else if (e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        advanceScene();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish, advanceScene]);

  // Subtle atmospheric cinema dust motes
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: -0.005 - Math.random() * 0.012,
      vy: (Math.random() - 0.5) * 0.007,
      size: 0.7 + Math.random() * 1.5,
      alpha: 0.10 + Math.random() * 0.28,
    }));

    let rafId = 0;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      for (const m of motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < 0) m.x = 1;
        if (m.y < 0) m.y = 1;
        if (m.y > 1) m.y = 0;
        ctx.fillStyle = '#e2edf8';
        ctx.globalAlpha = m.alpha;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Smooth Ken Burns camera pan & zoom
  const kb = scene.kenBurns;
  const scale = kb.startScale + (kb.endScale - kb.startScale) * sceneProgress;
  const tx = kb.startX + (kb.endX - kb.startX) * sceneProgress;
  const ty = kb.startY + (kb.endY - kb.startY) * sceneProgress;

  // Ephemeral theatrical title card fades gently in at scene start, then vanishes into pure film
  const titleOpacity =
    audioTimeSec < 0.35
      ? Math.max(0, audioTimeSec / 0.35)
      : audioTimeSec < 3.4
      ? 1
      : Math.max(0, 1 - (audioTimeSec - 3.4) / 1.1);

  return (
    <div
      onClick={advanceScene}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        background: '#000000',
        overflow: 'hidden',
        cursor: 'default',
        userSelect: 'none',
      }}
    >
      {/* Full-Bleed Anamorphic Artwork Layers with Velvet Crossfade */}
      {CINEMATIC_SCENES.map((sc, idx) => {
        const active = idx === sceneIdx;
        return (
          <img
            key={sc.id}
            src={sc.artworkSrc}
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: active ? 1 : 0,
              transform: active
                ? `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`
                : 'scale(1.06)',
              transition: 'opacity 1100ms ease-in-out',
              willChange: 'transform, opacity',
              pointerEvents: 'none',
            }}
          />
        );
      })}

      {/* Soft Cinema Vignette & Lower Subtitle Legibility Scrim (No Boxes, No Borders) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(0, 0, 0, 0) 42%, rgba(0, 0, 0, 0.52) 100%), linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0) 22%, rgba(0, 0, 0, 0) 58%, rgba(0, 0, 0, 0.88) 88%, rgba(0, 0, 0, 0.96) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Floating Atmospheric Space Dust */}
      <canvas
        ref={particleCanvasRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      />

      {/* Top & Bottom 2.39:1 Hollywood Cinema Letterbox Bars */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '8.5vh',
          background: '#000000',
          zIndex: 3,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '8.5vh',
          background: '#000000',
          zIndex: 3,
          pointerEvents: 'none',
        }}
      />

      {/* Ephemeral Theatrical Chapter Title (Fades In, Then Vanishes Cleanly) */}
      {titleOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            top: '13.5vh',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 4,
            opacity: titleOpacity,
            textAlign: 'center',
            pointerEvents: 'none',
            width: 'min(90vw, 860px)',
          }}
        >
          <div
            className="font-display"
            style={{
              fontSize: 'clamp(22px, 2.5vw, 34px)',
              fontWeight: 600,
              letterSpacing: '0.32em',
              color: '#f8fafc',
              textShadow: '0 4px 28px rgba(0, 0, 0, 0.95)',
              textTransform: 'uppercase',
            }}
          >
            {scene.title}
          </div>
        </div>
      )}

      {/* Pure Theatrical Movie Subtitles (Zero Box, Zero Card, Zero Border) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: '10.8vh',
          transform: 'translateX(-50%)',
          width: 'min(86vw, 860px)',
          zIndex: 4,
          pointerEvents: 'none',
          textAlign: 'center',
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 'clamp(16px, 1.45vw, 20.5px)',
            lineHeight: 1.64,
            fontWeight: 500,
            letterSpacing: '0.015em',
            color: '#f4f7fb',
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.98), 0 0 24px rgba(0, 0, 0, 0.92)',
          }}
        >
          {sceneTiming && sceneTiming.words.length > 0
            ? sceneTiming.words.map((wt, idx) => {
                const spoken = audioTimeSec >= wt.s - 0.04;
                const active = audioTimeSec >= wt.s - 0.04 && audioTimeSec <= wt.e + 0.14;
                return (
                  <React.Fragment key={`${scene.id}_${idx}`}>
                    <span
                      style={{
                        color: active ? '#ffffff' : spoken ? '#eef4fb' : 'rgba(203, 213, 225, 0.56)',
                        transition: 'color 120ms ease',
                      }}
                    >
                      {wt.w}
                    </span>
                    {idx < sceneTiming.words.length - 1 ? ' ' : ''}
                  </React.Fragment>
                );
              })
            : scene.subtitle}
        </p>
      </div>
    </div>
  );
};
