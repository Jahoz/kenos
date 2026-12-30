// The shapes of the ether: a thought as the map returns it, as the demo
// seeds it, as the Mirror launches it. One type everywhere — the sky,
// the ritual, the sheets all read the same echo.

import type { EchoTheme } from '../sky/tokens';
import type { Excerpt } from './excerpt';

// What may travel with a thought (echo_media.dart): one fragment — an
// image from the gallery, or twenty seconds of voice — sealed under the
// echo's key. media.ts draws it.
export interface EchoMedia {
  readonly kind: 'image' | 'audio';
  readonly dataUrl: string;
  readonly bytes: number;
  readonly name: string;
}

export interface Echo {
  readonly id: string;
  // Sealed on the ether: null until the single read hands it over, and
  // null again on the author's own copy — even its author never reads
  // it again. The demo seeds its confidences in clear.
  readonly text: string | null;
  readonly theme: EchoTheme;
  readonly createdAt: number;
  readonly coordX: number;
  readonly coordY: number;
  readonly coordZ: number;
  readonly momentum: number;
  readonly parentId: string | null;
  readonly isMine: boolean;
  readonly excerpt: Excerpt | null;
  readonly origin: string;
  readonly media: EchoMedia | null;
}

// A vestige on the drift (vestige.dart, assets/vestiges.json): culture,
// never a confidence — re-lisible, it never burns. `kind` is the word the
// panel speaks (CITATION, ÉTYMOLOGIE…); `x` and `y` its true place in the
// [0,1] sky, `at` where it rests on the sky (laid clear of other bodies).
export interface Vestige {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly x: number;
  readonly y: number;
  readonly at: { readonly x: number; readonly y: number };
  // When the ether grew the shard (V3.58); absent or null — the bundled
  // canon, timeless by definition.
  readonly createdAt?: number | null;
  // The device's memory of it (artifact_memory.dart): read within the
  // week — a visible ghost; kept in the reliquaire — ember, owed.
  readonly read?: boolean;
  readonly kept?: boolean;
  // Born within the moon of favour (V3.58b): it looks the part.
  readonly fresh?: boolean;
}

// A shard of the curated library as the Dart's domain holds it
// (vestige.dart): what a repository answers, before the page lays it on
// the sky. `kind` is the wire's own word (quote, etymology, haiku,
// history, fact); the label it wears is kindLabel's (culture/).
export interface VestigeShard {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly x: number;
  readonly y: number;
  // V3.58 — when the ether grew the shard. Null: the bundled library,
  // the offline canon, timeless by definition.
  readonly createdAt: number | null;
}
