import { sfxEngine } from './sfxEngine';

/**
 * English Male Command Voice-Over controller using Web Speech Synthesis.
 * Explicitly prioritizes deep authoritative English male voices on Windows/Edge/Chrome/macOS
 * and filters out female voices, paired with tactical radio squelch SFX.
 */

const MALE_VOICE_PRIORITY = [
  /microsoft\s+(guy|ryan|andrew|brian|christopher|eric|roger|steffan|george|david|mark)/i,
  /google\s+uk\s+english\s+male/i,
  /\b(daniel|alex|aaron|oliver|arthur|thomas|james|william|male)\b/i,
];

const FEMALE_VOICE_EXCLUDE =
  /\b(zira|aria|jenny|samantha|victoria|karen|moira|tessa|susan|hazel|catherine|heera|eva|helena|female|libby|sonia|natasha|clara|emma|ava|google us english)\b/i;

class ShipAiVoiceController {
  private voicesLoaded = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        this.voicesLoaded = true;
      };
    }
  }

  private pickMaleEnglishVoice(): { voice: SpeechSynthesisVoice | null; isConfirmedMale: boolean } {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return { voice: null, isConfirmedMale: false };
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) {
      return { voice: null, isConfirmedMale: false };
    }
    const english = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
    if (english.length === 0) return { voice: null, isConfirmedMale: false };

    // 1. High-priority known English male voices (prefer Natural / Online / David / Mark / UK Male)
    for (const pattern of MALE_VOICE_PRIORITY) {
      const naturalHit = english.find((v) => pattern.test(v.name) && /natural|online/i.test(v.name));
      if (naturalHit) return { voice: naturalHit, isConfirmedMale: true };
      const hit = english.find((v) => pattern.test(v.name));
      if (hit) return { voice: hit, isConfirmedMale: true };
    }

    // 2. Any English voice not matching known female voice names
    const nonFemale = english.find((v) => !FEMALE_VOICE_EXCLUDE.test(v.name));
    if (nonFemale) return { voice: nonFemale, isConfirmedMale: false };

    // 3. Fallback: first en-GB or en-US voice (pitch will be lowered for deeper tone)
    const fallback = english.find((v) => /en[-_](GB|US)/i.test(v.lang)) ?? english[0];
    return { voice: fallback, isConfirmedMale: false };
  }

  public speak(text: string, enabled: boolean, volume: number): void {
    this.stop();
    if (!enabled || !text) return;
    sfxEngine.playRadioStatic();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const triggerSpeak = () => {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        const { voice, isConfirmedMale } = this.pickMaleEnglishVoice();
        if (voice) {
          utter.voice = voice;
          utter.lang = voice.lang || 'en-US';
        } else {
          utter.lang = 'en-US';
        }
        // Calm, deep, authoritative Fleet Command cadence
        utter.rate = 0.93;
        utter.pitch = isConfirmedMale ? 0.84 : 0.72;
        utter.volume = Math.max(0.25, Math.min(1, volume * 1.35));
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore if speech synthesis is unavailable
      }
    };

    // Chrome populates getVoices() asynchronously on first page load
    if (!this.voicesLoaded && window.speechSynthesis.getVoices().length === 0) {
      window.setTimeout(triggerSpeak, 120);
    } else {
      window.setTimeout(triggerSpeak, 75);
    }
  }

  public stop(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export const shipAiVoice = new ShipAiVoiceController();
