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
// never a confidence — re-lisible, it never burns.
export interface Vestige {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly x: number;
  readonly y: number;
  readonly at: { readonly x: number; readonly y: number };
}
