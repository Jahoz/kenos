// The interface voice (lib/core/voice/kenos_voice.dart, V3.52).
//
// FRENCH IS CANONICAL — the product's own tongue, everywhere, for
// everyone. English serves only the FIRST JOURNEY (the threshold, the
// two gates, the Mirror, the revelation, the artifact reading) and only
// when the traveller's platform speaks English: a stranger who evaluates
// the sanctuary in thirty seconds must see the ritual, not a wall of
// French.
//
// The laws this voice obeys:
//  - USER CONTENT IS NEVER TRANSLATED (V3.16): sealed thoughts cross
//    borders in the tongue they were whispered in. The voice dresses the
//    doors, never the confidences.
//  - Everything beyond the first journey stays French — the sky, the
//    HUD, the territories, the salons. Deep travellers accept the
//    sanctuary as it speaks.

export type Voice = 'french' | 'english';

export interface Speaker {
  readonly voice: Voice;
  readonly isEnglish: boolean;
  /** The one-word choice: canonical first, the traveller's tongue second. */
  pick(fr: string, en: string): string;
}

/** Pure resolution: English for an English platform, the canonical voice everywhere else. */
export function resolveVoice(platformLanguages: readonly string[]): Voice {
  const english = platformLanguages.some((language) => language.toLowerCase().startsWith('en'));
  return english ? 'english' : 'french';
}

/** The canonical voice as a speaker — what every factory falls back on when no speak option came (tests in node, the French default). */
export const FRENCH_SPEAKER: Speaker = Object.freeze({
  voice: 'french' as const,
  isEnglish: false,
  pick: (fr: string): string => fr,
});

export function createSpeaker(platformLanguages: readonly string[]): Speaker {
  const voice = resolveVoice(platformLanguages);
  return {
    voice,
    isEnglish: voice === 'english',
    pick(fr, en) {
      return voice === 'english' ? en : fr;
    },
  };
}

/** What the page's platform says it speaks — the whole list, best first. */
export function readPlatformLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  if (navigator.languages.length > 0) return [...navigator.languages];
  return navigator.language.length > 0 ? [navigator.language] : [];
}
