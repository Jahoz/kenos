// THE FIRST SKY'S TUTORIAL — the port's own (31/12). A traveller meets the
// sky's gestures and its three places once, between the pact and the first
// sky; then never again, unless asked for from LA CARTE. The product had
// no such teaching: its Seuil carried one line, its rings' guide one call
// — Hugo, on his phone: "tutorial screens are missing".
//
// The key is a body's (`kenos.tutorial`, stats/keys.ts): erased with the
// body, the next one learns again — as the three guide veils do.

import { TUTORIAL_KEY } from '../stats/keys';

const SEEN = '1';

// Anything with the hands of a key-value store (the keystore,
// window.localStorage) — nothing here needs the window.
export interface TutorialStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface Tutorial {
  /** True once this body met the tutorial — through its last door, or passed. */
  seen(): boolean;
  /** Remembers it for good — for this body. */
  markSeen(): void;
}

/** Opens the body's memory of the tutorial over a storage; a forbidden storage never stops the page. */
export function createTutorial(storage: TutorialStorage): Tutorial {
  return {
    seen(): boolean {
      try {
        return storage.getItem(TUTORIAL_KEY) === SEEN;
      } catch {
        // Forbidden: never seen — the tutorial may stand, and simply not be kept.
        return false;
      }
    },
    markSeen(): void {
      try {
        storage.setItem(TUTORIAL_KEY, SEEN);
      } catch {
        // Not kept: it will stand again, next time.
      }
    },
  };
}
