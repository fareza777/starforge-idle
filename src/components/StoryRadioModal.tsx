import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, FastForward, Radio, ShieldCheck, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { RADIO_CHARACTERS, RadioCharacterDef, STORY_CHAPTER_MAP } from '../data/storyPhase2';
import { sfxEngine } from '../audio/sfxEngine';
import { StasisVaultChoice } from '../types/game';

interface WordTiming {
  w: string;
  s: number;
  e: number;
}

interface BeatTimingEntry {
  durationSec: number;
  words: WordTiming[];
}

/** Geometric emblems & sealed opaque aerospace helmets — strictly zero human faces or eyes. */
export const RadioCharacterEmblem: React.FC<{ character: RadioCharacterDef; size?: number; speaking?: boolean }> = ({
  character,
  size = 86,
  speaking = false,
}) => {
  const c = character.accent;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: `radial-gradient(circle at 50% 35%, ${character.bg}, #050912)`,
        border: `1.5px solid ${c}88`,
        boxShadow: speaking ? `0 0 26px ${c}55, inset 0 0 18px ${c}28` : `0 0 14px ${c}28`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(255,255,255,0.03) 3px, rgba(255,255,255,0.03) 4px)',
          pointerEvents: 'none',
        }}
      />
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 64 64" fill="none">
        {character.emblemKind === 'aria_core' && (
          <>
            <polygon points="32,5 56,19 56,45 32,59 8,45 8,19" stroke={c} strokeWidth="2.2" fill={`${c}14`} />
            <polygon points="32,14 48,32 32,50 16,32" stroke={c} strokeWidth="2.2" fill={`${c}22`} />
            <circle cx="32" cy="32" r="6" fill={c} />
            <circle cx="32" cy="32" r="14" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.7" />
          </>
        )}
        {character.emblemKind === 'vex_visor' && (
          <>
            <path d="M13 57 C13 44 21 39 32 39 C43 39 51 44 51 57" fill="#182032" stroke={c} strokeWidth="2" />
            <path d="M17 27 C17 13 24 8 32 8 C40 8 47 13 47 27 C47 36 41 41 32 41 C23 41 17 36 17 27 Z" fill="#0d1524" stroke="#64748b" strokeWidth="2" />
            <polygon points="20,23 44,23 41,30 23,30" fill={c} opacity="0.92" />
            <line x1="23" y1="26.5" x2="41" y2="26.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.75" />
            <polygon points="32,44 37,49 32,54 27,49" fill={c} opacity="0.85" />
          </>
        )}
        {character.emblemKind === 'engineer_visor' && (
          <>
            <path d="M14 57 C14 44 21 40 32 40 C43 40 50 44 50 57" fill="#132620" stroke={c} strokeWidth="2" />
            <rect x="18" y="10" width="28" height="30" rx="10" fill="#0b1815" stroke="#64748b" strokeWidth="2" />
            <rect x="21" y="21" width="22" height="8" rx="3" fill={c} opacity="0.92" />
            <line x1="23" y1="25" x2="41" y2="25" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
            <path d="M24 47 L40 47" stroke={c} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {character.emblemKind === 'zero_cipher' && (
          <>
            <circle cx="32" cy="32" r="24" stroke={c} strokeWidth="2" strokeDasharray="8 5" />
            <polygon points="32,10 52,46 12,46" stroke={c} strokeWidth="2.2" fill={`${c}18`} />
            <polygon points="32,54 12,18 52,18" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
            <rect x="28" y="28" width="8" height="8" transform="rotate(45 32 32)" fill={c} />
          </>
        )}
        {character.emblemKind === 'rival_wing' && (
          <>
            <polygon points="32,8 56,28 45,32 54,54 32,42 10,54 19,32 8,28" stroke={c} strokeWidth="2.2" fill={`${c}22`} />
            <polygon points="32,18 40,34 32,30 24,34" fill="#ffffff" opacity="0.9" />
          </>
        )}
      </svg>
    </div>
  );
};

/**
 * AAA Radio Transmission Overlay for the 5-Act Storyline & Opening Bridge Briefing.
 * Plays studio ElevenLabs character voice-overs (distinct voices for Director Vex, A.R.I.A., and ZERO-ONE)
 * with exact millisecond word-level subtitle sync and live waveform visualization.
 */
export const StoryRadioModal: React.FC = () => {
  const activeStoryId = useGameStore((s) => s.story.activeStoryId);
  const stasisChoice = useGameStore((s) => s.story.stasisChoice);
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const volume = useGameStore((s) => s.volume);
  const completeStoryChapter = useGameStore((s) => s.completeStoryChapter);

  const chapter = activeStoryId ? STORY_CHAPTER_MAP[activeStoryId] : null;
  const [beatIdx, setBeatIdx] = useState(0);
  const [voiceMuted, setVoiceMuted] = useState(!sfxEnabled);
  const [audioTimeSec, setAudioTimeSec] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [beatFinished, setBeatFinished] = useState(false);
  const [timingsMap, setTimingsMap] = useState<Record<string, BeatTimingEntry>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load forced-alignment word timings once
  useEffect(() => {
    let alive = true;
    fetch('assets/audio/vo/story/story_timings.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Record<string, BeatTimingEntry> | null) => {
        if (alive && data && typeof data === 'object') setTimingsMap(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const beats = useMemo(() => {
    if (!chapter) return [];
    const base = chapter.beats.map((b, idx) => ({
      ...b,
      resolvedVoiceKey: b.voiceKey ?? `${chapter.id}_${idx}`,
    }));
    if (chapter.choiceClosingBeat && stasisChoice && chapter.choiceClosingBeat[stasisChoice]) {
      const ep = chapter.choiceClosingBeat[stasisChoice];
      base.push({
        ...ep,
        resolvedVoiceKey: ep.voiceKey ?? `${chapter.id}_epilogue_${stasisChoice}`,
      });
    }
    return base;
  }, [chapter, stasisChoice]);

  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (a) {
      a.onended = null;
      a.onerror = null;
      a.pause();
      a.src = '';
      audioRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    setBeatIdx(0);
    setAudioTimeSec(0);
    setBeatFinished(false);
    setVoiceMuted(!sfxEnabled);
  }, [activeStoryId, sfxEnabled]);

  const currentBeat = beats[Math.min(beatIdx, Math.max(0, beats.length - 1))];
  const beatVoiceKey = currentBeat?.resolvedVoiceKey ?? '';
  const beatTiming = beatVoiceKey ? timingsMap[beatVoiceKey] : undefined;
  const isLastBeat = beatIdx >= beats.length - 1;
  const needsChoice = Boolean(chapter?.choicePrompt && !stasisChoice && isLastBeat);

  // Sync mute & volume smoothly on active audio without restarting
  useEffect(() => {
    const a = audioRef.current;
    if (a) {
      a.muted = voiceMuted;
      a.volume = Math.max(0.25, Math.min(1, volume * 1.4));
    }
  }, [voiceMuted, volume]);

  // Play studio ElevenLabs character VO MP3 for the active beat
  useEffect(() => {
    if (!chapter || !currentBeat || !beatVoiceKey) {
      stopAudio();
      return;
    }
    stopAudio();
    setAudioTimeSec(0);
    setBeatFinished(false);

    if (!voiceMuted) {
      sfxEngine.playRadioStatic();
    }

    const audio = new Audio(`assets/audio/vo/story/${beatVoiceKey}.mp3`);
    audio.preload = 'auto';
    audio.muted = voiceMuted;
    audio.volume = Math.max(0.25, Math.min(1, volume * 1.4));
    audioRef.current = audio;

    let playing = false;
    let ended = false;
    let fallbackStart = performance.now();
    let rafId = 0;

    audio.onended = () => {
      ended = true;
      setIsSpeaking(false);
      setBeatFinished(true);
      setAudioTimeSec(beatTiming?.durationSec ?? 99);
    };

    audio.onerror = () => {
      playing = false;
      setIsSpeaking(false);
    };

    const startTimer = window.setTimeout(() => {
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (audioRef.current !== audio) return;
          playing = true;
          setIsSpeaking(!audio.muted);
        }).catch(() => {
          if (audioRef.current !== audio) return;
          playing = false;
          setIsSpeaking(false);
          fallbackStart = performance.now();
        });
      }
    }, 90);

    const tick = (now: number) => {
      if (audioRef.current !== audio) return;
      if (playing && !audio.paused && !ended) {
        setAudioTimeSec(audio.currentTime);
        setIsSpeaking(!audio.muted);
      } else if (!playing && !ended) {
        const elapsed = Math.max(0, (now - fallbackStart) / 1000);
        setAudioTimeSec(elapsed);
        const estDur = beatTiming?.durationSec ?? Math.max(4, currentBeat.text.length / 20);
        if (elapsed >= estDur) {
          ended = true;
          setBeatFinished(true);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(startTimer);
      cancelAnimationFrame(rafId);
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStoryId, beatIdx, beatVoiceKey]);

  const handleAdvance = () => {
    if (!chapter) return;
    if (needsChoice) return;
    stopAudio();
    if (!isLastBeat) {
      setBeatIdx((i) => i + 1);
    } else {
      completeStoryChapter(chapter.id);
    }
  };

  const handleSkip = () => {
    if (!chapter) return;
    stopAudio();
    if (chapter.choicePrompt && !stasisChoice) {
      setBeatIdx(beats.length - 1);
      sfxEngine.playClick();
      return;
    }
    completeStoryChapter(chapter.id);
  };

  const handleChoose = (optId: Exclude<StasisVaultChoice, null>) => {
    if (!chapter) return;
    stopAudio();
    sfxEngine.playDrydockLock();
    completeStoryChapter(chapter.id, optId);
  };

  // Keyboard shortcuts (Space/Enter to advance, Esc to skip)
  useEffect(() => {
    if (!chapter) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      } else if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!chapter || !currentBeat) return null;

  const speaker = RADIO_CHARACTERS[currentBeat.speaker] ?? RADIO_CHARACTERS.aria;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'radial-gradient(circle at 50% 45%, rgba(6, 12, 24, 0.72), rgba(2, 5, 12, 0.88))',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="baked-panel"
        style={{
          width: 'min(94vw, 770px)',
          padding: '20px 24px 18px',
          borderColor: `${speaker.accent}77`,
          boxShadow: `0 24px 68px rgba(0,0,0,0.85), 0 0 42px ${speaker.accent}24`,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* Top Act & Incoming Transmission Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span
              className="font-display"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 10px',
                borderRadius: 4,
                fontSize: 11.5,
                fontWeight: 800,
                letterSpacing: '0.12em',
                color: chapter.accent,
                background: `${chapter.accent}20`,
                border: `1px solid ${chapter.accent}66`,
              }}
            >
              <Radio size={12} /> {chapter.actLabel}
            </span>
            <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 700 }}>
              {chapter.subtitle}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <button
              className="baked-btn baked-btn-primary"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => setVoiceMuted((m) => !m)}
              title="Toggle Voice-Over"
            >
              {voiceMuted ? <VolumeX size={12} /> : <Volume2 size={12} />} {voiceMuted ? 'VO Muted' : 'Voice ON'}
            </button>
            <button
              className="baked-btn baked-btn-primary"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={handleSkip}
            >
              <FastForward size={12} /> {chapter.choicePrompt && !stasisChoice ? 'Jump to Decision' : 'Skip'} <span className="keycap">ESC</span>
            </button>
          </div>
        </div>

        {/* Chapter Headline */}
        <div
          className="font-display"
          style={{
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: '0.07em',
            color: '#ffffff',
            textShadow: `0 0 18px ${chapter.accent}55`,
            borderBottom: `1px solid ${speaker.accent}33`,
            paddingBottom: 8,
          }}
        >
          {chapter.title}
        </div>

        {/* Speaker Radio Deck */}
        <div
          className="melvor-well"
          style={{
            padding: '14px 16px',
            display: 'flex',
            gap: 16,
            alignItems: 'flex-start',
            borderColor: `${speaker.accent}55`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <RadioCharacterEmblem character={speaker} size={86} speaking={isSpeaking && !voiceMuted} />
            {/* Live Audio Waveform Equalizer locked to VO playback */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 2.5,
                height: 18,
                width: 82,
                padding: '2px 4px',
                borderRadius: 4,
                background: 'rgba(4, 9, 18, 0.85)',
                border: `1px solid ${speaker.accent}35`,
              }}
            >
              {Array.from({ length: 12 }, (_, i) => {
                const amp =
                  isSpeaking && !voiceMuted
                    ? 3 + Math.abs(Math.sin(audioTimeSec * 12 + i * 0.95)) * 11
                    : 2.5;
                return (
                  <span
                    key={i}
                    style={{
                      width: 3,
                      height: `${amp.toFixed(1)}px`,
                      background: speaker.accent,
                      borderRadius: 1,
                      opacity: isSpeaking && !voiceMuted ? 0.95 : 0.35,
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <div className="font-display" style={{ fontSize: 17.5, fontWeight: 800, color: speaker.accent, letterSpacing: '0.06em' }}>
                  {speaker.name}
                </div>
                <div style={{ fontSize: 11.5, color: '#9fb4d1', fontWeight: 600 }}>
                  {speaker.role} • {speaker.channel}
                </div>
              </div>
              {currentBeat.tag && (
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    letterSpacing: '0.09em',
                    padding: '2px 8px',
                    borderRadius: 4,
                    background: `${speaker.accent}22`,
                    border: `1px solid ${speaker.accent}55`,
                    color: '#ffffff',
                  }}
                >
                  {currentBeat.tag}
                </span>
              )}
            </div>

            {/* Word-level audio-synchronized justified dialogue */}
            <p
              className="text-justified"
              style={{
                margin: 0,
                fontSize: 15,
                lineHeight: 1.7,
                color: '#eef5ff',
                minHeight: 74,
              }}
            >
              {beatTiming && beatTiming.words.length > 0
                ? beatTiming.words.map((wt, idx) => {
                    const spoken = beatFinished || audioTimeSec >= wt.s - 0.04;
                    const active = !beatFinished && audioTimeSec >= wt.s - 0.04 && audioTimeSec <= wt.e + 0.12;
                    return (
                      <React.Fragment key={`${beatVoiceKey}_${idx}`}>
                        <span
                          style={{
                            color: active ? '#ffffff' : spoken ? '#e6f0fb' : '#7b90ae',
                            textShadow: active ? `0 0 12px ${speaker.accent}` : 'none',
                            transition: 'color 90ms linear',
                          }}
                        >
                          {wt.w}
                        </span>
                        {idx < beatTiming.words.length - 1 ? ' ' : ''}
                      </React.Fragment>
                    );
                  })
                : currentBeat.text}
            </p>
          </div>
        </div>

        {/* Optional Act III Stasis Vault Branching Choice */}
        {needsChoice && chapter.choicePrompt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="combat-section-label">
              <span style={{ color: '#f6c445' }}>
                <Sparkles size={12} style={{ marginRight: 5 }} /> {chapter.choicePrompt.headline}
              </span>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Permanent Campaign Choice</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {chapter.choicePrompt.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleChoose(opt.id)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    background: `linear-gradient(155deg, ${opt.accent}28, rgba(8, 15, 29, 0.94))`,
                    border: `1.5px solid ${opt.accent}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: '#ffffff' }}>
                    {opt.title}
                  </div>
                  <p className="text-justified" style={{ margin: 0, fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>
                    {opt.summary}
                  </p>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: opt.accent, marginTop: 'auto' }}>
                    ✦ {opt.perkLabel}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer Beat Progress + Next / Begin Action */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {beats.map((_, i) => (
              <span
                key={i}
                style={{
                  width: i === beatIdx ? 24 : 8,
                  height: 6,
                  borderRadius: 99,
                  background: i <= beatIdx ? speaker.accent : 'rgba(148, 163, 184, 0.25)',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
            <span style={{ fontSize: 11.5, color: '#94a3b8', marginLeft: 6, fontWeight: 700 }}>
              LOG {beatIdx + 1} / {beats.length}
            </span>
          </div>

          {!needsChoice && (
            <button
              className={`baked-btn ${isLastBeat || beatFinished ? 'baked-btn-gold' : 'baked-btn-primary'}`}
              style={{ padding: '7px 16px', fontSize: 13 }}
              onClick={handleAdvance}
            >
              {isLastBeat ? (
                chapter.id === 'act1_opening' ? (
                  <><ShieldCheck size={14} /> Begin Guided Launch</>
                ) : (
                  <><ShieldCheck size={14} /> Acknowledge &amp; Continue</>
                )
              ) : (
                <>Next Transmission <ChevronRight size={14} /></>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
