import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import {
  CaptainQuickReply,
  RADIO_CHARACTERS,
  RadioCharacterDef,
  STORY_CHAPTER_MAP,
  StoryMood,
} from '../data/storyPhase2';
import { sfxEngine } from '../audio/sfxEngine';
import { RadioSpeakerId, StasisVaultChoice } from '../types/game';

interface WordTiming {
  w: string;
  s: number;
  e: number;
}

interface BeatTimingEntry {
  durationSec: number;
  words: WordTiming[];
}

const MOOD_AMBIENT: Record<StoryMood, string> = {
  calm: 'rgba(56, 189, 248, 0.18)',
  tense: 'rgba(245, 158, 11, 0.22)',
  urgent: 'rgba(244, 63, 94, 0.24)',
  mystery: 'rgba(192, 132, 252, 0.26)',
  betrayal: 'rgba(225, 29, 72, 0.34)',
  triumphant: 'rgba(52, 211, 153, 0.22)',
};

/**
 * Blender-Baked 3D Studio Character Portrait (512x512 WebP, sculpted sealed aerospace helmets
 * & crystalline AI / Precursor cores — zero human faces/eyes, zero crude 2D SVGs).
 * Used across Story Dialog, Quests/Story Archive, and Guidance Callouts.
 */
export const RadioCharacterEmblem: React.FC<{
  character: RadioCharacterDef;
  size?: number;
  speaking?: boolean;
}> = ({ character, size = 88, speaking = false }) => {
  const c = character.accent;
  const portraitSrc = `assets/baked/portraits/portrait_${character.id}.webp`;

  return (
    <div
      className={speaking ? 'story-emblem-speaking' : ''}
      style={{
        width: size,
        height: size,
        borderRadius: size >= 110 ? 12 : 8,
        background: `radial-gradient(circle at 50% 35%, ${character.bg}, #04070f)`,
        border: `1px solid ${speaking ? `${c}cc` : `${c}44`}`,
        boxShadow: speaking
          ? `0 12px 34px rgba(0, 0, 0, 0.72), 0 0 28px ${c}44`
          : '0 8px 22px rgba(0, 0, 0, 0.65)',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
        transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
      }}
    >
      <img
        src={portraitSrc}
        alt={character.name}
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          transform: speaking ? 'scale(1.03)' : 'scale(1)',
          transition: 'transform 0.6s ease',
        }}
      />
      {/* Subtle cinema inner vignette along bottom edge */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(0,0,0,0) 65%, rgba(0,0,0,0.42) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

/**
 * Clean AAA Studio Cinematic Story Dialog Theater.
 * Zero technical/debug widgets (no VO switches, no 1-of-4 counters, no signal bars, no fake channels).
 * Features Blender-baked 3D character portraits, subtle painted space atmosphere,
 * studio ElevenLabs character voice-overs synced word-by-word, and clean dramatic pacing.
 */
export const StoryRadioModal: React.FC = () => {
  const activeStoryId = useGameStore((s) => s.story.activeStoryId);
  const stasisChoice = useGameStore((s) => s.story.stasisChoice);
  const sfxEnabled = useGameStore((s) => s.sfxEnabled);
  const volume = useGameStore((s) => s.volume);
  const completeStoryChapter = useGameStore((s) => s.completeStoryChapter);

  const chapter = activeStoryId ? STORY_CHAPTER_MAP[activeStoryId] : null;
  const [beatIdx, setBeatIdx] = useState(0);
  const [audioTimeSec, setAudioTimeSec] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [beatFinished, setBeatFinished] = useState(false);
  const [pickedReply, setPickedReply] = useState<CaptainQuickReply | null>(null);
  const [timingsMap, setTimingsMap] = useState<Record<string, BeatTimingEntry>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
    setPickedReply(null);
  }, [activeStoryId]);

  useEffect(() => {
    setPickedReply(null);
  }, [beatIdx]);

  const currentBeat = beats[Math.min(beatIdx, Math.max(0, beats.length - 1))];
  const beatVoiceKey = currentBeat?.resolvedVoiceKey ?? '';
  const beatTiming = beatVoiceKey ? timingsMap[beatVoiceKey] : undefined;
  const isLastBeat = beatIdx >= beats.length - 1;
  const needsChoice = Boolean(chapter?.choicePrompt && !stasisChoice && isLastBeat);

  // Play studio ElevenLabs character VO MP3 synced cleanly with dialog text
  useEffect(() => {
    if (!chapter || !currentBeat || !beatVoiceKey) {
      stopAudio();
      return;
    }
    stopAudio();
    setAudioTimeSec(0);
    setBeatFinished(false);

    const audio = new Audio(`assets/audio/vo/story/${beatVoiceKey}.mp3`);
    audio.preload = 'auto';
    audio.muted = !sfxEnabled;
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
    }, 100);

    const tick = (now: number) => {
      if (audioRef.current !== audio) return;
      if (playing && !audio.paused && !ended) {
        setAudioTimeSec(audio.currentTime);
        setIsSpeaking(!audio.muted);
      } else if (!playing && !ended) {
        const elapsed = Math.max(0, (now - fallbackStart) / 1000);
        setAudioTimeSec(elapsed);
        const estDur = beatTiming?.durationSec ?? Math.max(4, currentBeat.text.length / 19);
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
  }, [activeStoryId, beatIdx, beatVoiceKey, sfxEnabled, volume]);

  const handleAdvance = () => {
    if (!chapter) return;
    if (needsChoice) return;
    stopAudio();
    sfxEngine.playClick();
    if (!isLastBeat) {
      setBeatIdx((i) => i + 1);
    } else {
      completeStoryChapter(chapter.id);
    }
  };

  const handleDismiss = () => {
    if (!chapter) return;
    stopAudio();
    if (chapter.choicePrompt && !stasisChoice) {
      setBeatIdx(beats.length - 1);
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

  useEffect(() => {
    if (!chapter) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleDismiss();
      } else if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!chapter || !currentBeat) return null;

  const activeSpeakerId: RadioSpeakerId = pickedReply ? pickedReply.responseSpeaker : currentBeat.speaker;
  const speaker = RADIO_CHARACTERS[activeSpeakerId] ?? RADIO_CHARACTERS.aria;
  const mood: StoryMood = currentBeat.mood ?? 'calm';
  const ambientGlow = MOOD_AMBIENT[mood];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        alignItems: 'center',
        padding: '0 24px 36px',
        overflow: 'hidden',
      }}
    >
      {/* Subtle Full-Screen Painted Space Cinema Atmosphere */}
      <div
        className="story-backdrop-pan"
        style={{
          position: 'absolute',
          inset: -14,
          backgroundImage: `url(${chapter.backdrop})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.34,
          filter: mood === 'betrayal' ? 'saturate(1.2) hue-rotate(-14deg) blur(1.5px)' : 'blur(1.5px)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 50% 35%, rgba(4, 8, 18, 0.45) 0%, rgba(2, 5, 12, 0.88) 72%, rgba(2, 4, 10, 0.96) 100%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Quiet Theatrical Chapter Title above the dialog bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: 'min(94vw, 940px)',
          marginBottom: 14,
          paddingLeft: 4,
          pointerEvents: 'none',
        }}
      >
        <div
          className="font-display"
          style={{
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.26em',
            color: 'rgba(226, 232, 240, 0.62)',
            textTransform: 'uppercase',
            textShadow: '0 2px 12px rgba(0, 0, 0, 0.9)',
          }}
        >
          {chapter.title}
        </div>
      </div>

      {/* Unified Sleek Studio Dialog Stage (Zero Debug Chrome, Zero Nested Boxes) */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: 'min(94vw, 940px)',
          borderRadius: 12,
          padding: '22px 26px',
          background: 'linear-gradient(180deg, rgba(8, 14, 26, 0.92) 0%, rgba(4, 8, 16, 0.97) 100%)',
          border: `1px solid ${speaker.accent}44`,
          boxShadow: `0 28px 80px rgba(0, 0, 0, 0.88), 0 0 60px ${ambientGlow}`,
          backdropFilter: 'blur(14px)',
          display: 'grid',
          gridTemplateColumns: '168px minmax(0, 1fr)',
          gap: 24,
          alignItems: 'center',
        }}
      >
        {/* Left: Sculpted Blender 3D Studio Portrait */}
        <RadioCharacterEmblem
          character={speaker}
          size={168}
          speaking={isSpeaking && !pickedReply}
        />

        {/* Right: Clean Dramatic Speaker & Dialog */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          {/* Speaker Identity */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <div
              className="font-display"
              style={{
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: speaker.accent,
                textShadow: `0 0 22px ${speaker.accent}44`,
              }}
            >
              {speaker.name}
            </div>
            <div
              style={{
                fontSize: 12.5,
                color: '#8fa5c4',
                letterSpacing: '0.04em',
              }}
            >
              {speaker.role}
            </div>
          </div>

          {/* Spacious, Justified Dialog Text (Synced Word-by-Word with ElevenLabs Studio VO) */}
          <div
            onClick={!needsChoice ? handleAdvance : undefined}
            style={{
              cursor: needsChoice ? 'default' : 'pointer',
              minHeight: 82,
            }}
          >
            {pickedReply ? (
              <p
                className="text-justified"
                style={{
                  margin: 0,
                  fontSize: 16.5,
                  lineHeight: 1.72,
                  color: '#f4f8ff',
                }}
              >
                {pickedReply.responseText}
              </p>
            ) : (
              <p
                className="text-justified"
                style={{
                  margin: 0,
                  fontSize: 16.5,
                  lineHeight: 1.72,
                  color: '#f1f6fd',
                }}
              >
                {beatTiming && beatTiming.words.length > 0
                  ? beatTiming.words.map((wt, idx) => {
                      const spoken = beatFinished || audioTimeSec >= wt.s - 0.04;
                      const active =
                        !beatFinished &&
                        audioTimeSec >= wt.s - 0.04 &&
                        audioTimeSec <= wt.e + 0.14;
                      return (
                        <React.Fragment key={`${beatVoiceKey}_${idx}`}>
                          <span
                            style={{
                              color: active ? '#ffffff' : spoken ? '#eef5ff' : 'rgba(186, 202, 224, 0.56)',
                              transition: 'color 110ms ease',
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
            )}
          </div>

          {/* Clean Narrative Captain Replies (when present on a beat) */}
          {currentBeat.captainReplies && currentBeat.captainReplies.length > 0 && !pickedReply && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
              {currentBeat.captainReplies.map((rep) => (
                <button
                  key={rep.id}
                  onClick={() => {
                    sfxEngine.playClick();
                    stopAudio();
                    setPickedReply(rep);
                    setBeatFinished(true);
                  }}
                  style={{
                    flex: '1 1 200px',
                    textAlign: 'left',
                    padding: '9px 13px',
                    borderRadius: 7,
                    cursor: 'pointer',
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: `1px solid ${speaker.accent}44`,
                    color: '#e6eef8',
                    fontSize: 13,
                    lineHeight: 1.4,
                    transition: 'background 0.16s ease, border-color 0.16s ease',
                  }}
                >
                  {rep.label}
                </button>
              ))}
            </div>
          )}

          {/* Act III Stasis Vault Branching Choice */}
          {needsChoice && chapter.choicePrompt && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 4 }}>
              {chapter.choicePrompt.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleChoose(opt.id)}
                  style={{
                    textAlign: 'left',
                    padding: '14px 16px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    background: `linear-gradient(155deg, ${opt.accent}22, rgba(8, 14, 26, 0.92))`,
                    border: `1px solid ${opt.accent}88`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', letterSpacing: '0.04em' }}>
                    {opt.title}
                  </div>
                  <p className="text-justified" style={{ margin: 0, fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.55 }}>
                    {opt.summary}
                  </p>
                  <div style={{ fontSize: 12, fontWeight: 600, color: opt.accent, marginTop: 'auto' }}>
                    {opt.perkLabel}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Single Understated Continue Action (Zero Debug Counters) */}
          {!needsChoice && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 2 }}>
              <button
                onClick={handleAdvance}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 18px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  background: isLastBeat || beatFinished ? `${speaker.accent}26` : 'rgba(255, 255, 255, 0.06)',
                  border: `1px solid ${isLastBeat || beatFinished ? speaker.accent : 'rgba(148, 163, 184, 0.32)'}`,
                  color: '#ffffff',
                  fontSize: 13.5,
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  transition: 'all 0.18s ease',
                }}
              >
                {isLastBeat ? 'Begin' : 'Continue'} <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
