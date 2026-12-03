import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronRight,
  FastForward,
  MessageSquare,
  Radio,
  RotateCcw,
  ShieldCheck,
  Signal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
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

const MOOD_STYLE: Record<
  StoryMood,
  { label: string; glow: string; border: string; badgeBg: string; text: string }
> = {
  calm: {
    label: 'NOMINAL LINK',
    glow: 'rgba(56, 189, 248, 0.22)',
    border: 'rgba(56, 189, 248, 0.52)',
    badgeBg: 'rgba(14, 116, 144, 0.28)',
    text: '#7dd3fc',
  },
  tense: {
    label: 'ELEVATED TENSION',
    glow: 'rgba(245, 158, 11, 0.26)',
    border: 'rgba(245, 158, 11, 0.62)',
    badgeBg: 'rgba(180, 83, 9, 0.30)',
    text: '#fcd34d',
  },
  urgent: {
    label: 'PRIORITY ALERT',
    glow: 'rgba(244, 63, 94, 0.30)',
    border: 'rgba(244, 63, 94, 0.68)',
    badgeBg: 'rgba(190, 18, 60, 0.32)',
    text: '#fda4af',
  },
  mystery: {
    label: 'ENCRYPTED CARRIER',
    glow: 'rgba(192, 132, 252, 0.32)',
    border: 'rgba(192, 132, 252, 0.72)',
    badgeBg: 'rgba(107, 33, 168, 0.34)',
    text: '#e9d5ff',
  },
  betrayal: {
    label: 'HOSTILE HIJACK',
    glow: 'rgba(225, 29, 72, 0.42)',
    border: 'rgba(244, 63, 94, 0.88)',
    badgeBg: 'rgba(159, 18, 57, 0.45)',
    text: '#fecdd3',
  },
  triumphant: {
    label: 'COMMAND SYNCED',
    glow: 'rgba(52, 211, 153, 0.30)',
    border: 'rgba(52, 211, 153, 0.68)',
    badgeBg: 'rgba(6, 95, 70, 0.34)',
    text: '#6ee7b7',
  },
};

/**
 * High-Craft AAA Sci-Fi Holographic Speaker Portrait / Sealed Aerospace Helmet.
 * Strictly geometric emblems & opaque sealed helmets — zero human faces or eyes.
 */
export const RadioCharacterEmblem: React.FC<{
  character: RadioCharacterDef;
  size?: number;
  speaking?: boolean;
}> = ({ character, size = 86, speaking = false }) => {
  const c = character.accent;
  const uid = character.id;
  return (
    <div
      className={speaking ? 'story-emblem-speaking' : ''}
      style={{
        width: size,
        height: size,
        borderRadius: size >= 110 ? 12 : 9,
        background: `radial-gradient(circle at 50% 28%, ${character.bg} 0%, #050a14 82%)`,
        border: `1.5px solid ${speaking ? c : `${c}77`}`,
        boxShadow: speaking
          ? `0 0 32px ${c}66, inset 0 0 24px ${c}30`
          : `0 0 14px ${c}24, inset 0 0 12px ${c}14`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {/* Subtle Holographic Grid + Scanlines */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(255,255,255,0.035) 3px, rgba(255,255,255,0.035) 4px)',
          pointerEvents: 'none',
        }}
      />
      {/* Corner HUD Reticle Brackets */}
      {size >= 96 && (
        <>
          <span style={{ position: 'absolute', top: 6, left: 6, width: 10, height: 10, borderTop: `2px solid ${c}`, borderLeft: `2px solid ${c}`, opacity: 0.7 }} />
          <span style={{ position: 'absolute', top: 6, right: 6, width: 10, height: 10, borderTop: `2px solid ${c}`, borderRight: `2px solid ${c}`, opacity: 0.7 }} />
          <span style={{ position: 'absolute', bottom: 6, left: 6, width: 10, height: 10, borderBottom: `2px solid ${c}`, borderLeft: `2px solid ${c}`, opacity: 0.7 }} />
          <span style={{ position: 'absolute', bottom: 6, right: 6, width: 10, height: 10, borderBottom: `2px solid ${c}`, borderRight: `2px solid ${c}`, opacity: 0.7 }} />
        </>
      )}

      <svg width={size * 0.80} height={size * 0.80} viewBox="0 0 80 80" fill="none">
        <defs>
          <radialGradient id={`glow_${uid}`} cx="50%" cy="45%" r="52%">
            <stop offset="0%" stopColor={c} stopOpacity="0.55" />
            <stop offset="100%" stopColor={c} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="34" fill={`url(#glow_${uid})`} />

        {character.emblemKind === 'aria_core' && (
          <>
            <circle cx="40" cy="40" r="31" stroke={c} strokeWidth="1.2" strokeDasharray="5 5" opacity="0.65" />
            <polygon points="40,7 69,24 69,56 40,73 11,56 11,24" stroke={c} strokeWidth="2.2" fill={`${c}14`} />
            <polygon points="40,15 62,40 40,65 18,40" stroke={c} strokeWidth="2.2" fill={`${c}22`} />
            <polygon points="40,23 53,40 40,57 27,40" stroke="#ffffff" strokeWidth="1.3" opacity="0.82" />
            <circle cx="40" cy="40" r="8" fill={c} />
            <circle cx="40" cy="40" r="3.5" fill="#ffffff" />
            <line x1="40" y1="7" x2="40" y2="15" stroke="#ffffff" strokeWidth="1.4" opacity="0.7" />
            <line x1="40" y1="65" x2="40" y2="73" stroke="#ffffff" strokeWidth="1.4" opacity="0.7" />
          </>
        )}

        {character.emblemKind === 'vex_visor' && (
          <>
            {/* Armored Command Collar & High-Ranking Shoulder Pauldrons */}
            <path d="M12 73 C12 56 23 49 40 49 C57 49 68 56 68 73" fill="#182032" stroke={c} strokeWidth="2.2" />
            <path d="M22 54 L40 62 L58 54" stroke={c} strokeWidth="1.6" opacity="0.85" />
            <polygon points="40,56 46,62 40,68 34,62" fill={c} />
            {/* Angular Sealed Executive Aerospace Helmet */}
            <path d="M20 33 C20 15 29 9 40 9 C51 9 60 15 60 33 C60 44 52 51 40 51 C28 51 20 44 20 33 Z" fill="#0d1526" stroke="#94a3b8" strokeWidth="2.2" />
            <path d="M25 16 L40 12 L55 16" stroke={c} strokeWidth="1.5" opacity="0.7" />
            {/* Reflective Golden Tactical Visor */}
            <polygon points="23,28 57,28 52,38 28,38" fill={c} opacity="0.95" />
            <polygon points="26,30 54,30 52,33 28,33" fill="#ffffff" opacity="0.55" />
            <path d="M32 44 L48 44" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          </>
        )}

        {character.emblemKind === 'engineer_visor' && (
          <>
            {/* Heavy Drydock Foundry Armor Shoulders */}
            <path d="M13 73 C13 56 23 50 40 50 C57 50 67 56 67 73" fill="#10251f" stroke={c} strokeWidth="2.2" />
            <rect x="26" y="56" width="28" height="7" rx="3" fill="#081612" stroke={c} strokeWidth="1.4" />
            <line x1="31" y1="59.5" x2="49" y2="59.5" stroke={c} strokeWidth="2" strokeLinecap="round" />
            {/* Industrial Welding/Drydock Helmet + Twin Side Lamps */}
            <rect x="21" y="12" width="38" height="38" rx="13" fill="#0b1a16" stroke="#94a3b8" strokeWidth="2.2" />
            <circle cx="19" cy="31" r="4" fill="#1e293b" stroke={c} strokeWidth="1.6" />
            <circle cx="61" cy="31" r="4" fill="#1e293b" stroke={c} strokeWidth="1.6" />
            {/* Wide Panoramic Emerald HUD Visor */}
            <rect x="25" y="25" width="30" height="12" rx="4" fill={c} opacity="0.94" />
            <rect x="28" y="27.5" width="24" height="3" rx="1.5" fill="#ffffff" opacity="0.65" />
          </>
        )}

        {character.emblemKind === 'zero_cipher' && (
          <>
            <circle cx="40" cy="40" r="32" stroke={c} strokeWidth="1.8" strokeDasharray="10 5" />
            <circle cx="40" cy="40" r="24" stroke="#ffffff" strokeWidth="1" strokeDasharray="3 4" opacity="0.45" />
            <polygon points="40,10 66,58 14,58" stroke={c} strokeWidth="2.2" fill={`${c}18`} />
            <polygon points="40,70 14,22 66,22" stroke="#ffffff" strokeWidth="1.3" opacity="0.6" />
            <rect x="33" y="33" width="14" height="14" transform="rotate(45 40 40)" fill={c} />
            <circle cx="40" cy="40" r="3.5" fill="#ffffff" />
          </>
        )}

        {character.emblemKind === 'rival_wing' && (
          <>
            <polygon points="40,8 70,34 56,39 67,69 40,53 13,69 24,39 10,34" stroke={c} strokeWidth="2.2" fill={`${c}22`} />
            <polygon points="40,21 52,44 40,38 28,44" fill="#ffffff" opacity="0.92" />
            <circle cx="40" cy="48" r="4" fill={c} />
          </>
        )}
      </svg>
    </div>
  );
};

/**
 * AAA Widescreen Cinematic Bridge Transmission Modal for STARWRIGHT's 5-Act Storyline.
 * Features:
 *  - Act-specific painted Space Backdrop with atmospheric mood lighting & scanlines
 *  - 148px Holographic Speaker Chamber + 24-Bar Reactive Spectrum Analyzer + Signal Telemetry
 *  - Multi-Speaker Cast Comms Presence Strip + Previous Line Echo for real drama
 *  - Interactive Captain Quick-Replies on key turning points
 *  - Studio ElevenLabs Voice-Over MP3 playback with millisecond word-level glow sync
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
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [audioTimeSec, setAudioTimeSec] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [beatFinished, setBeatFinished] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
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

  // Unique cast list participating in this chapter
  const chapterCast = useMemo<RadioSpeakerId[]>(() => {
    const ids: RadioSpeakerId[] = [];
    for (const b of beats) {
      if (!ids.includes(b.speaker)) ids.push(b.speaker);
    }
    return ids;
  }, [beats]);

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
    setVoiceMuted(!sfxEnabled);
  }, [activeStoryId, sfxEnabled]);

  useEffect(() => {
    setPickedReply(null);
  }, [beatIdx]);

  const currentBeat = beats[Math.min(beatIdx, Math.max(0, beats.length - 1))];
  const prevBeat = beatIdx > 0 ? beats[beatIdx - 1] : null;
  const beatVoiceKey = currentBeat?.resolvedVoiceKey ?? '';
  const beatTiming = beatVoiceKey ? timingsMap[beatVoiceKey] : undefined;
  const isLastBeat = beatIdx >= beats.length - 1;
  const needsChoice = Boolean(chapter?.choicePrompt && !stasisChoice && isLastBeat);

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
  }, [activeStoryId, beatIdx, beatVoiceKey, replayNonce]);

  // Optional smooth Auto-Advance when enabled and no choice is waiting
  useEffect(() => {
    if (!autoAdvance || !beatFinished || needsChoice || isLastBeat) return;
    if (currentBeat?.captainReplies && !pickedReply) return;
    const t = window.setTimeout(() => {
      setBeatIdx((i) => i + 1);
    }, 850);
    return () => window.clearTimeout(t);
  }, [autoAdvance, beatFinished, needsChoice, isLastBeat, currentBeat, pickedReply]);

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

  const activeSpeakerId: RadioSpeakerId = pickedReply ? pickedReply.responseSpeaker : currentBeat.speaker;
  const speaker = RADIO_CHARACTERS[activeSpeakerId] ?? RADIO_CHARACTERS.aria;
  const prevSpeaker = prevBeat ? RADIO_CHARACTERS[prevBeat.speaker] ?? RADIO_CHARACTERS.aria : null;
  const mood: StoryMood = currentBeat.mood ?? 'calm';
  const moodMeta = MOOD_STYLE[mood];
  const sigPct = Math.round((currentBeat.signalStrength ?? 0.98) * 100);
  const isGlitchy = sigPct < 75 || mood === 'betrayal';

  return (
    <div
      className="story-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'radial-gradient(circle at 50% 42%, rgba(5, 10, 22, 0.78), rgba(2, 4, 10, 0.94))',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className={`story-theater-shell ${mood === 'betrayal' ? 'story-mood-betrayal' : ''}`}
        style={{
          width: 'min(95vw, 960px)',
          maxHeight: '92vh',
          borderRadius: 12,
          overflow: 'hidden',
          position: 'relative',
          background: '#060c18',
          border: `1.5px solid ${moodMeta.border}`,
          boxShadow: `0 32px 90px rgba(0, 0, 0, 0.92), 0 0 60px ${moodMeta.glow}`,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* ==================== TOP CINEMATIC SPACE BACKDROP BANNER ==================== */}
        <div
          style={{
            position: 'relative',
            padding: '16px 24px 14px',
            minHeight: 112,
            overflow: 'hidden',
            borderBottom: `1px solid ${moodMeta.border}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          {/* Painted Space Backdrop Image with Subtle Motion & Mood Tint */}
          <div
            className="story-backdrop-pan"
            style={{
              position: 'absolute',
              inset: -12,
              backgroundImage: `url(${chapter.backdrop})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              opacity: 0.42,
              filter: mood === 'betrayal' ? 'saturate(1.3) hue-rotate(-14deg)' : 'saturate(1.15)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `linear-gradient(100deg, rgba(4, 9, 20, 0.92) 0%, rgba(6, 13, 28, 0.68) 55%, ${moodMeta.glow} 100%)`,
              pointerEvents: 'none',
            }}
          />
          {/* Subtle Scanline Texture */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(255,255,255,0.025) 3px, rgba(255,255,255,0.025) 4px)',
              pointerEvents: 'none',
            }}
          />

          {/* Top Control Row */}
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                className="font-display"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 4,
                  fontSize: 11.5,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: chapter.accent,
                  background: `${chapter.accent}24`,
                  border: `1px solid ${chapter.accent}77`,
                }}
              >
                <Radio size={12} /> {chapter.actLabel}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  padding: '3px 9px',
                  borderRadius: 4,
                  background: moodMeta.badgeBg,
                  border: `1px solid ${moodMeta.border}`,
                  color: moodMeta.text,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Activity size={11} /> {moodMeta.label}
              </span>
              <span style={{ fontSize: 11.5, color: '#cbd5e1', letterSpacing: '0.06em' }}>
                {chapter.location}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                className="baked-btn baked-btn-primary"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => setReplayNonce((n) => n + 1)}
                title="Replay Voice Line"
              >
                <RotateCcw size={12} /> Replay
              </button>
              <button
                className={`baked-btn ${autoAdvance ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => setAutoAdvance((a) => !a)}
                title="Automatically advance to next line after voice finishes"
              >
                Auto {autoAdvance ? 'ON' : 'OFF'}
              </button>
              <button
                className="baked-btn baked-btn-primary"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => setVoiceMuted((m) => !m)}
                title="Toggle Studio Voice-Over"
              >
                {voiceMuted ? <VolumeX size={12} /> : <Volume2 size={12} />} {voiceMuted ? 'Muted' : 'VO ON'}
              </button>
              <button
                className="baked-btn baked-btn-primary"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={handleSkip}
              >
                <FastForward size={12} /> {chapter.choicePrompt && !stasisChoice ? 'To Decision' : 'Skip'}{' '}
                <span className="keycap">ESC</span>
              </button>
            </div>
          </div>

          {/* Chapter Cinematic Headline + Cast Channel Roster */}
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
            <div>
              <div
                className="font-display"
                style={{
                  fontSize: 27,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  color: '#ffffff',
                  textShadow: `0 2px 24px ${chapter.accent}80`,
                  lineHeight: 1.12,
                }}
              >
                {chapter.title}
              </div>
              <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 3 }}>
                {chapter.subtitle}
              </div>
            </div>

            {/* Active Cast Comms Presence Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {chapterCast.map((cid) => {
                const cDef = RADIO_CHARACTERS[cid];
                const isActive = cid === activeSpeakerId;
                return (
                  <div
                    key={cid}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 9px',
                      borderRadius: 99,
                      background: isActive ? `${cDef.accent}2c` : 'rgba(6, 12, 24, 0.72)',
                      border: `1px solid ${isActive ? cDef.accent : 'rgba(148, 163, 184, 0.25)'}`,
                      color: isActive ? '#ffffff' : '#94a3b8',
                      fontSize: 11,
                      fontWeight: 600,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: isActive ? cDef.accent : '#475569',
                        boxShadow: isActive ? `0 0 8px ${cDef.accent}` : 'none',
                      }}
                    />
                    {cDef.name}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ==================== MAIN WIDESCREEN SPEAKER + DIALOGUE STAGE ==================== */}
        <div
          style={{
            padding: '18px 24px 16px',
            display: 'grid',
            gridTemplateColumns: '205px minmax(0, 1fr)',
            gap: 20,
            alignItems: 'stretch',
            overflowY: 'auto',
            background:
              'linear-gradient(180deg, rgba(8, 15, 29, 0.98) 0%, rgba(5, 10, 20, 0.99) 100%)',
          }}
        >
          {/* LEFT: AAA Holographic Portrait Chamber + 24-Bar Spectrum + Signal Telemetry */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              padding: '14px 12px',
              borderRadius: 10,
              background: `linear-gradient(175deg, ${speaker.bg}cc, rgba(4, 8, 16, 0.96))`,
              border: `1px solid ${speaker.accent}55`,
              boxShadow: `inset 0 0 24px ${speaker.accent}18`,
            }}
          >
            <RadioCharacterEmblem
              character={speaker}
              size={144}
              speaking={isSpeaking && !voiceMuted && !pickedReply}
            />

            {/* 24-Bar Live Studio Audio Spectrum Equalizer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 2,
                height: 26,
                width: '100%',
                padding: '3px 6px',
                borderRadius: 5,
                background: 'rgba(3, 7, 15, 0.92)',
                border: `1px solid ${speaker.accent}44`,
              }}
            >
              {Array.from({ length: 24 }, (_, i) => {
                const wave =
                  isSpeaking && !voiceMuted && !pickedReply
                    ? 4 +
                      Math.abs(Math.sin(audioTimeSec * 14 + i * 0.72)) * 12 +
                      Math.abs(Math.cos(audioTimeSec * 8.5 - i * 0.4)) * 6
                    : 2.5 + (i % 3 === 0 ? 1.5 : 0);
                return (
                  <span
                    key={i}
                    style={{
                      flex: 1,
                      height: `${Math.min(20, wave).toFixed(1)}px`,
                      background: `linear-gradient(180deg, #ffffff, ${speaker.accent})`,
                      borderRadius: 1,
                      opacity: isSpeaking && !voiceMuted && !pickedReply ? 0.95 : 0.3,
                    }}
                  />
                );
              })}
            </div>

            {/* Signal Strength & Encryption Telemetry */}
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontSize: 11,
                color: '#9fb4d1',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Signal size={11} color={isGlitchy ? '#f59e0b' : '#34d399'} /> SIGNAL
                </span>
                <strong style={{ color: isGlitchy ? '#fcd34d' : '#6ee7b7' }}>{sigPct}%</strong>
              </div>
              <div style={{ height: 4, borderRadius: 99, background: 'rgba(148,163,184,0.2)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${sigPct}%`,
                    height: '100%',
                    background: isGlitchy ? '#f59e0b' : speaker.accent,
                  }}
                />
              </div>
              <div style={{ fontSize: 10.5, color: '#8ea3c2', textAlign: 'center', marginTop: 2 }}>
                {speaker.channel}
              </div>
            </div>
          </div>

          {/* RIGHT: Dramatic Dialogue Theater, Previous Line Echo & Interactive Replies */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            {/* Previous Line Echo (gives real conversational momentum!) */}
            {prevBeat && prevSpeaker && !pickedReply && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  background: 'rgba(15, 23, 42, 0.56)',
                  borderLeft: `3px solid ${prevSpeaker.accent}88`,
                  fontSize: 12,
                  color: '#94a3b8',
                  lineHeight: 1.45,
                }}
              >
                <strong style={{ color: prevSpeaker.accent, marginRight: 6 }}>{prevSpeaker.name}:</strong>
                <span style={{ fontStyle: 'italic' }}>
                  “{prevBeat.text.length > 155 ? `${prevBeat.text.slice(0, 152)}...` : prevBeat.text}”
                </span>
              </div>
            )}

            {/* Active Speaker Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                paddingBottom: 8,
                borderBottom: `1px solid ${speaker.accent}38`,
              }}
            >
              <div>
                <div
                  className="font-display"
                  style={{
                    fontSize: 21,
                    fontWeight: 700,
                    color: speaker.accent,
                    letterSpacing: '0.06em',
                    textShadow: `0 0 18px ${speaker.accent}44`,
                  }}
                >
                  {speaker.name}
                </div>
                <div style={{ fontSize: 12, color: '#9fb4d1' }}>{speaker.role}</div>
              </div>
              {(pickedReply ? pickedReply.tone : currentBeat.tag) && (
                <span
                  className="font-display"
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.10em',
                    padding: '4px 10px',
                    borderRadius: 4,
                    background: `${speaker.accent}24`,
                    border: `1px solid ${speaker.accent}66`,
                    color: '#ffffff',
                  }}
                >
                  {pickedReply ? `CAPTAIN RESPONSE // ${pickedReply.tone}` : currentBeat.tag}
                </span>
              )}
            </div>

            {/* Active Dialogue Text Box (Word-by-Word Studio VO Glow Sync!) */}
            <div
              style={{
                flex: 1,
                padding: '14px 16px',
                borderRadius: 8,
                background: 'rgba(4, 9, 19, 0.78)',
                border: `1px solid ${speaker.accent}33`,
                borderLeft: `4px solid ${speaker.accent}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                minHeight: 118,
              }}
            >
              {pickedReply ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 12.5, color: '#f6c445', fontStyle: 'italic' }}>
                    CAPTAIN: {pickedReply.label}
                  </div>
                  <p
                    className="text-justified"
                    style={{
                      margin: 0,
                      fontSize: 16,
                      lineHeight: 1.72,
                      color: '#f3f7ff',
                    }}
                  >
                    “{pickedReply.responseText}”
                  </p>
                </div>
              ) : (
                <p
                  className="text-justified"
                  style={{
                    margin: 0,
                    fontSize: 16,
                    lineHeight: 1.75,
                    color: '#eef5ff',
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
                                color: active ? '#ffffff' : spoken ? '#eef5ff' : '#6c82a3',
                                textShadow: active ? `0 0 14px ${speaker.accent}` : 'none',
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
              )}
            </div>

            {/* Interactive Captain Tactical Quick-Replies (gives player agency in the chair!) */}
            {currentBeat.captainReplies && currentBeat.captainReplies.length > 0 && !pickedReply && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.09em', color: '#f6c445', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <MessageSquare size={12} /> CAPTAIN BRIDGE RESPONSE (OPTIONAL):
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${currentBeat.captainReplies.length}, 1fr)`, gap: 8 }}>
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
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 6,
                        cursor: 'pointer',
                        background: 'linear-gradient(155deg, rgba(246, 196, 69, 0.14), rgba(10, 18, 34, 0.92))',
                        border: '1px solid rgba(246, 196, 69, 0.45)',
                        color: '#f8fafc',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                        transition: 'transform 0.12s ease, border-color 0.12s ease',
                      }}
                    >
                      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', color: '#f6c445' }}>
                        {rep.tone}
                      </span>
                      <span style={{ fontSize: 12, lineHeight: 1.35, color: '#e2e8f0' }}>{rep.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Act III Stasis Vault Irreversible Campaign Choice */}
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
                        padding: '13px 15px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        background: `linear-gradient(155deg, ${opt.accent}2c, rgba(8, 15, 29, 0.95))`,
                        border: `1.5px solid ${opt.accent}`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#ffffff' }}>
                        {opt.title}
                      </div>
                      <p className="text-justified" style={{ margin: 0, fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.5 }}>
                        {opt.summary}
                      </p>
                      <div style={{ fontSize: 12, fontWeight: 700, color: opt.accent, marginTop: 'auto' }}>
                        ✦ {opt.perkLabel}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ==================== FOOTER TIMELINE & ADVANCE BAR ==================== */}
        <div
          style={{
            padding: '12px 24px',
            borderTop: '1px solid rgba(56, 189, 248, 0.22)',
            background: 'rgba(4, 8, 17, 0.98)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {beats.map((_, i) => (
              <span
                key={i}
                style={{
                  width: i === beatIdx ? 28 : 9,
                  height: 6,
                  borderRadius: 99,
                  background: i <= beatIdx ? speaker.accent : 'rgba(148, 163, 184, 0.25)',
                  transition: 'all 0.22s ease',
                }}
              />
            ))}
            <span style={{ fontSize: 11.5, color: '#94a3b8', marginLeft: 8, fontWeight: 600 }}>
              TRANSMISSION {beatIdx + 1} OF {beats.length}
            </span>
          </div>

          {!needsChoice && (
            <button
              className={`baked-btn ${isLastBeat || beatFinished ? 'baked-btn-gold' : 'baked-btn-primary'}`}
              style={{ padding: '7px 18px', fontSize: 13 }}
              onClick={handleAdvance}
            >
              {isLastBeat ? (
                chapter.id === 'act1_opening' ? (
                  <>
                    <ShieldCheck size={14} /> Launch 8-Stage Starwright Academy
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} /> Acknowledge &amp; Continue
                  </>
                )
              ) : (
                <>
                  Next Transmission <ChevronRight size={14} />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
