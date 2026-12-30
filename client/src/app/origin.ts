// The origin whisper (lib/features/create_echo/data/origin_whisper.dart,
// V3.26): the browser resolves the shore's name — country · region ·
// city — from the visitor's own address, ONCE per session and ONLY when
// the author asks. The ether never sees the address, only the short
// label. Two keyless CORS-open shores, tried in order (ipwho.is sits on
// popular blocklists, geojs.io rows behind it). Fail-open by contract:
// an unreachable shore means an unnamed light, never a blocked launch.

import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';

const TIMEOUT_MS = 4000;
// The ether bounds the shore's name at 96 characters (SQL law).
const LABEL_MAX_CHARS = 96;

// A keyless CORS-open shore, and the fields its answer names.
interface Shore {
  readonly url: string;
  readonly keys: readonly string[];
}

const SHORES: readonly Shore[] = Object.freeze([
  { url: 'https://ipwho.is/?fields=country,region,city', keys: ['country', 'region', 'city'] },
  { url: 'https://get.geojs.io/v1/ip/geo.json', keys: ['country', 'region', 'city'] },
]);

let cached: string | null = null;

// Resolves the label ('France · Auvergne-Rhône-Alpes · Lyon' — whatever
// the shore can name, joined with ' · '), or null when it stays
// unnamed. Cached for the session.
export async function resolveOrigin(): Promise<string | null> {
  if (cached !== null) return cached;
  for (const shore of SHORES) {
    const guard = new AbortController();
    const timer = setTimeout(() => guard.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(shore.url, { signal: guard.signal });
      if (response.status !== 200) continue;
      const data: unknown = await response.json();
      if (typeof data !== 'object' || data === null) continue;
      const fields = data as Record<string, unknown>;
      const parts = shore.keys
        .map((key) => fields[key])
        .filter((part): part is string => typeof part === 'string' && part.trim() !== '');
      if (parts.length === 0) continue;
      // A clamp, never a blind slice.
      cached = parts.join(' · ').slice(0, LABEL_MAX_CHARS);
      return cached;
    } catch {
      // The shore stays silent: an unnamed light, never a wall.
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

// The line's four states (mirror_screen.dart): rest, resolving, named
// (a tap takes the name back), unreachable (a tap tries again). French
// canonical; the English is the Dart's own (mirror_screen.dart,
// _OriginLine) — first journey only.
export interface OriginWords {
  readonly rest: string;
  readonly resolving: string;
  readonly named: (label: string) => string;
  readonly unreachable: string;
}

export const ORIGIN_WORDS: OriginWords = Object.freeze({
  rest: 'Nommer l\u2019origine',
  resolving: 'Nommer l\u2019origine…',
  named: (label: string): string => `PARTI DE ${label.toUpperCase()} — TOUCHER POUR RETIRER`,
  unreachable: 'ORIGINE INJOIGNABLE — TOUCHER POUR RÉESSAYER',
});

export function originWords(speak: Speaker = FRENCH_SPEAKER): OriginWords {
  if (!speak.isEnglish) return ORIGIN_WORDS;
  return Object.freeze({
    rest: 'NAME THE ORIGIN',
    resolving: 'NAMING THE ORIGIN…',
    named: (label: string): string => `SET OUT FROM ${label.toUpperCase()} — TOUCH TO REMOVE`,
    unreachable: 'ORIGIN UNREACHABLE — TOUCH TO TRY AGAIN',
  });
}
