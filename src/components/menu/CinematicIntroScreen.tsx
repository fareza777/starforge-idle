import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, FastForward, Radio, Volume2, VolumeX } from 'lucide-react';
import { CINEMATIC_SCENES } from '../../data/campaignSetup';
import { useGameStore } from '../../store/useGameStore';
import { sfxEngine } from '../../audio/sfxEngine';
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

const SCENE_END_BREATH_SEC = 0.75;

/**
 * 4-scene cinematic story intro with studio English male narration (MP3),
 * forced-alignment word-level subtitle synchronization, smooth Ken Burns camera motion,
 * and zero audio cutoff between scenes.
 */
export const CinematicIntroScreen: React.FC<CinematicIntroScreenProps> = ({
  onComplete,
  actionLabel = 'Skip Intro',
}) => {
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const volume = useGameStore((s) => s.volume);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [audioTimeSec, setAudioTimeSec] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [voiceMuted, setVoiceMuted] = useState(!sfxEnabled);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [timingsMap, setTimingsMap] = useState<Record<string, SceneTimingEntry>>({});

  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const doneRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);

  const scene = CINEMATIC_SCENES[sceneIdx] ?? CINEMATIC_SCENES[0];
  const sceneTiming = timingsMap[scene.voiceKey];

  // Load exact forced-alignment word timings once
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
    setIsSpeaking(false);
  }, []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    stopActiveAudio();
    sfxEngine.playClick();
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

  // Keep live audio mute/volume synchronized without restarting playback
  useEffect(() => {
    const a = audioRef.current;
    if (a) {
      a.muted = voiceMuted;
      a.volume = Math.max(0.2, Math.min(1, volume * 1.4));
    }
  }, [voiceMuted, volume]);

  // Play studio male VO MP3 for the active scene and lock progress + advance strictly to it
  useEffect(() => {
    stopActiveAudio();
    setAudioTimeSec(0);
    setSceneProgress(0);
    setAutoplayBlocked(false);

    if (!voiceMuted) {
      sfxEngine.playRadioStatic();
    }

    const audio = new Audio(scene.voiceSrc);
    audio.preload = 'auto';
    audio.muted = voiceMuted;
    audio.volume = Math.max(0.2, Math.min(1, volume * 1.4));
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
      setIsSpeaking(false);
      setSceneProgress(1);
      scheduleNextAfterBreath();
    };

    audio.onerror = () => {
      audioActive = false;
      setIsSpeaking(false);
    };

    const startPlay = () => {
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (audioRef.current !== audio) return;
          audioActive = true;
          setAutoplayBlocked(false);
          setIsSpeaking(!audio.muted);
        }).catch(() => {
          if (audioRef.current !== audio) return;
          audioActive = false;
          setAutoplayBlocked(true);
          setIsSpeaking(false);
          fallbackStart = performance.now();
        });
      }
    };

    // Tiny 85ms delay lets the radio squelch open before the narrator speaks
    const playTimer = window.setTimeout(startPlay, 85);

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
        setIsSpeaking(!audio.muted);
      } else if (!audioActive && !audioEnded) {
        // Fallback wall-clock sync only if autoplay was blocked or file errored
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
  }, [sceneIdx, scene.voiceSrc]);

  const handleUnlockAudio = () => {
    const a = audioRef.current;
    if (!a) return;
    setVoiceMuted(false);
    a.muted = false;
    a.volume = Math.max(0.2, Math.min(1, volume * 1.4));
    a.play()
      .then(() => {
        setAutoplayBlocked(false);
        setIsSpeaking(true);
      })
      .catch(() => {});
  };

  // Keyboard shortcuts (Esc to skip, Space/Enter/Right to advance)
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

  // Subtle floating dust / spark overlay over the cinematic artwork
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes = Array.from({ length: 54 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: -0.008 - Math.random() * 0.018,
      vy: (Math.random() - 0.5) * 0.01,
      size: 0.9 + Math.random() * 1.9,
      alpha: 0.16 + Math.random() * 0.42,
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
        ctx.fillStyle = scene.accent;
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
  }, [scene.accent]);

  // Smooth Ken Burns transform locked to audio progress
  const kb = scene.kenBurns;
  const scale = kb.startScale + (kb.endScale - kb.startScale) * sceneProgress;
  const tx = kb.startX + (kb.endX - kb.startX) * sceneProgress;
  const ty = kb.startY + (kb.endY - kb.startY) * sceneProgress;

  const sceneOpacity =
    sceneProgress < 0.04
      ? Math.max(0.15, sceneProgress / 0.04)
      : 1;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 110, background: '#03060c', overflow: 'hidden' }}>
      {/* Full-bleed AAA Cinematic Artwork Layers */}
      {CINEMATIC_SCENES.map((sc, idx) => {
        const active = idx === sceneIdx;
        return (
          <img
            key={sc.id}
            src={sc.artworkSrc}
            alt={sc.title}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: active ? sceneOpacity : 0,
              transform: active
                ? `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`
                : 'scale(1.04)',
              transition: 'opacity 550ms ease',
              willChange: 'transform, opacity',
              pointerEvents: 'none',
            }}
          />
        );
      })}

      {/* Atmospheric vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(3, 6, 14, 0.78) 0%, rgba(3, 6, 14, 0.14) 24%, rgba(3, 6, 14, 0.18) 56%, rgba(3, 6, 14, 0.95) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Ambient embers / space dust */}
      <canvas
        ref={particleCanvasRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      />

      {/* Aerospace Frame Border */}
      <div
        style={{
          position: 'absolute',
          inset: 14,
          border: `1px solid ${scene.accent}22`,
          pointerEvents: 'none',
        }}
      />

      {/* Top HUD Telemetry & Controls */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          left: 26,
          right: 26,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          zIndex: 4,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            className="font-display"
            style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: scene.accent,
              padding: '4px 11px',
              borderRadius: 4,
              background: 'rgba(6, 12, 24, 0.82)',
              border: `1px solid ${scene.accent}66`,
            }}
          >
            {scene.tag}
          </span>
          <span
            style={{
              fontSize: 11.5,
              color: '#cbd5e1',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textShadow: '0 1px 6px rgba(0,0,0,0.85)',
            }}
          >
            {scene.coords}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {autoplayBlocked && (
            <button
              className="baked-btn baked-btn-gold"
              style={{ padding: '5px 11px', fontSize: 11.5 }}
              onClick={handleUnlockAudio}
            >
              <Volume2 size={13} /> Enable Narration Audio
            </button>
          )}
          <button
            className="baked-btn baked-btn-primary"
            style={{ padding: '5px 11px', fontSize: 11.5 }}
            onClick={() => {
              if (autoplayBlocked) {
                handleUnlockAudio();
              } else {
                setVoiceMuted((v) => !v);
              }
            }}
            title="Toggle Command Voice-Over"
          >
            {voiceMuted ? <VolumeX size={13} /> : <Volume2 size={13} />} {voiceMuted ? 'VO Muted' : 'Command VO'}
          </button>
          <button
            className="baked-btn baked-btn-gold"
            style={{ padding: '5px 12px', fontSize: 11.5 }}
            onClick={finish}
          >
            <FastForward size={13} /> {actionLabel} <span className="keycap">ESC</span>
          </button>
        </div>
      </div>

      {/* Bottom Cinematic Narrative & Exact Word-Synced Justified Subtitles */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 24,
          transform: 'translateX(-50%)',
          width: 'min(92vw, 840px)',
          zIndex: 4,
        }}
      >
        <div
          style={{
            padding: '18px 24px 16px',
            borderRadius: 8,
            background: 'linear-gradient(180deg, rgba(6, 12, 24, 0.86), rgba(4, 8, 16, 0.95))',
            border: `1px solid ${scene.accent}55`,
            boxShadow: `0 16px 48px rgba(0, 0, 0, 0.74), inset 0 1px 0 ${scene.accent}33`,
            backdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 9px',
                  borderRadius: 4,
                  background: `${scene.accent}22`,
                  border: `1px solid ${scene.accent}55`,
                  color: scene.accent,
                  fontSize: 10.5,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  flexShrink: 0,
                }}
              >
                <Radio size={11} />
                SCENE {sceneIdx + 1}/{CINEMATIC_SCENES.length}
                {isSpeaking && !voiceMuted && (
                  <span style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 1.5, height: 10, marginLeft: 2 }}>
                    {[0, 1, 2, 3].map((b) => {
                      const h = 3 + Math.abs(Math.sin(audioTimeSec * 11 + b * 1.4)) * 7;
                      return (
                        <span
                          key={b}
                          style={{
                            width: 2,
                            height: `${h.toFixed(1)}px`,
                            background: scene.accent,
                            borderRadius: 1,
                          }}
                        />
                      );
                    })}
                  </span>
                )}
              </span>
              <div
                className="font-display"
                style={{
                  fontSize: 23,
                  fontWeight: 800,
                  letterSpacing: '0.09em',
                  color: '#ffffff',
                  textShadow: `0 0 20px ${scene.accent}66`,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {scene.title}
              </div>
            </div>

            <button
              className="baked-btn baked-btn-primary"
              style={{ padding: '5px 12px', fontSize: 11.5, flexShrink: 0 }}
              onClick={advanceScene}
            >
              {sceneIdx + 1 >= CINEMATIC_SCENES.length ? 'Configure Flagship' : 'Next'} <ChevronRight size={13} />
            </button>
          </div>

          {/* Exact millisecond-synced justified subtitle text */}
          <p
            className="text-justified"
            style={{
              margin: 0,
              fontSize: 15.5,
              lineHeight: 1.72,
              color: '#dbe7f5',
              textShadow: '0 1px 4px rgba(0,0,0,0.65)',
            }}
          >
            {sceneTiming && sceneTiming.words.length > 0
              ? sceneTiming.words.map((wt, idx) => {
                  const spoken = audioTimeSec >= wt.s - 0.04;
                  const active = audioTimeSec >= wt.s - 0.04 && audioTimeSec <= wt.e + 0.12;
                  return (
                    <React.Fragment key={`${scene.id}_${idx}`}>
                      <span
                        style={{
                          color: active ? '#ffffff' : spoken ? '#e6f0fb' : '#7b90ae',
                          textShadow: active ? `0 0 12px ${scene.accent}` : 'none',
                          transition: 'color 90ms linear',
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

          {/* 4-segment interactive timeline bar */}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${CINEMATIC_SCENES.length}, 1fr)`, gap: 7, marginTop: 4 }}>
            {CINEMATIC_SCENES.map((sc, i) => {
              const fill = i < sceneIdx ? 100 : i === sceneIdx ? sceneProgress * 100 : 0;
              return (
                <div
                  key={sc.id}
                  onClick={() => {
                    sfxEngine.playClick();
                    setAudioTimeSec(0);
                    setSceneProgress(0);
                    setSceneIdx(i);
                  }}
                  title={sc.title}
                  style={{
                    height: 5,
                    borderRadius: 99,
                    background: 'rgba(148, 163, 184, 0.24)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: `${fill.toFixed(1)}%`,
                      height: '100%',
                      background: sc.accent,
                      boxShadow: i === sceneIdx ? `0 0 8px ${sc.accent}` : 'none',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
