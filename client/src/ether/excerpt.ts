// The cultural door (lib/features/echo/domain/echo_excerpt.dart): a
// link — a Spotify track or a YouTube video — sealed with the echo. Only
// its compact reference travels; the URL is rebuilt for the single
// reader and opened outside the void. Ported regex for regex.

export type ExcerptKind = 'song' | 'video';

export interface Excerpt {
  readonly kind: ExcerptKind;
  readonly id: string;
  readonly startSeconds: number;
}

// reveal_sheet.dart: a start beyond a day is no door at all.
const DAY_SECONDS = 86400;

const SPOTIFY_URL = /^https?:\/\/(?:open|play)\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([0-9A-Za-z]{22})(?![0-9A-Za-z])/;
const SPOTIFY_URI = /^spotify:track:([0-9A-Za-z]{22})(?![0-9A-Za-z])/;
const YOUTUBE_SHORT = /^https?:\/\/(?:www\.|m\.)?youtu\.be\/([0-9A-Za-z_-]{11})(?![0-9A-Za-z_-])/;
const YOUTUBE_WATCH = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/watch\?.*\bv=([0-9A-Za-z_-]{11})(?![0-9A-Za-z_-])/;
const YOUTUBE_START = /[?&]t=([0-9hms]+)/;
const REF_SONG = /^spotify:track:([0-9A-Za-z]{22})$/;
const REF_VIDEO = /^youtube:([0-9A-Za-z_-]{11}):([0-9]{1,5})$/;

export const EXCERPT_LABELS: Readonly<Record<ExcerptKind, string>> = Object.freeze({
  song: 'EXTRAIT MUSICAL',
  video: 'EXTRAIT VIDÉO',
});

// `t=90`, `t=90s`, `t=1m30s`, `t=1h2m3s` — YouTube's share formats.
function parseTimestamp(raw: string | null | undefined): number {
  if (raw === undefined || raw === null || raw === '') return 0;
  if (/^\d+$/.test(raw)) return Math.min(DAY_SECONDS, Math.max(0, Number(raw)));
  const hms = raw.match(/^((\d+)h)?((\d+)m)?((\d+)s)?$/);
  if (hms === null) return 0;
  const hours = Number(hms[2] ?? 0);
  const minutes = Number(hms[4] ?? 0);
  const seconds = Number(hms[6] ?? 0);
  return Math.min(DAY_SECONDS, Math.max(0, hours * 3600 + minutes * 60 + seconds));
}

// Lenient parse of what a human pastes into the Mirror: share URLs
// (with their tracking tails), URI schemes, `youtu.be` shorts,
// `t=1m30s` timestamps. Anything else is not a door: null.
export function parseLink(input: string): Excerpt | null {
  const link = input.trim();
  if (link.length === 0) return null;
  const spotifyUrl = link.match(SPOTIFY_URL);
  if (spotifyUrl !== null) return { kind: 'song', id: spotifyUrl[1] ?? '', startSeconds: 0 };
  const spotifyUri = link.match(SPOTIFY_URI);
  if (spotifyUri !== null) return { kind: 'song', id: spotifyUri[1] ?? '', startSeconds: 0 };
  const youTube = link.match(YOUTUBE_SHORT) ?? link.match(YOUTUBE_WATCH);
  if (youTube !== null) {
    const t = link.match(YOUTUBE_START);
    return { kind: 'video', id: youTube[1] ?? '', startSeconds: parseTimestamp(t === null ? null : t[1]) };
  }
  return null;
}

// Strict parse of the wire form (the winner's side). A malformed
// reference yields null — the door simply never appears.
export function excerptFromRef(ref: string): Excerpt | null {
  const song = ref.match(REF_SONG);
  if (song !== null) return { kind: 'song', id: song[1] ?? '', startSeconds: 0 };
  const video = ref.match(REF_VIDEO);
  if (video !== null) {
    const start = Number(video[2]);
    if (start > DAY_SECONDS) return null;
    return { kind: 'video', id: video[1] ?? '', startSeconds: start };
  }
  return null;
}

// The compact wire form, sealed before it ever leaves the device.
export function excerptRef(excerpt: Excerpt): string {
  return excerpt.kind === 'song' ? `spotify:track:${excerpt.id}` : `youtube:${excerpt.id}:${excerpt.startSeconds}`;
}

// The canonical door, opened OUTSIDE the void (browser or app).
export function doorUrl(excerpt: Excerpt): string {
  if (excerpt.kind === 'song') return `https://open.spotify.com/track/${excerpt.id}`;
  return excerpt.startSeconds > 0
    ? `https://www.youtube.com/watch?v=${excerpt.id}&t=${excerpt.startSeconds}s`
    : `https://www.youtube.com/watch?v=${excerpt.id}`;
}

// What the author sees on the chip: the host alone, and where the
// video begins when it does not begin at zero (mirror_screen.dart).
export function doorHost(excerpt: Excerpt): string {
  if (excerpt.kind === 'song') return 'open.spotify.com';
  if (excerpt.startSeconds === 0) return 'youtube.com';
  const total = Math.round(excerpt.startSeconds);
  return `youtube.com · ${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
