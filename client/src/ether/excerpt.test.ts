// The cultural door (echo_excerpt.dart): a link — a Spotify track or a
// YouTube video — sealed with the echo as a compact reference, rebuilt
// for its single reader and opened outside the void. The lenient parse
// takes what a human pastes; the strict one takes what the wire carries;
// anything else is not a door. Pinned on the share URLs people actually
// paste — and on what must never become one.
import { describe, expect, it } from 'vitest';
import { doorHost, doorUrl, excerptFromRef, excerptRef, parseLink } from './excerpt';

const TRACK = '4uLU6hMCjMI75M1A2tKUQC';
const VIDEO = 'dQw4w9WgXcQ';

describe('the lenient parse — what a human pastes', () => {
  it('a Spotify track, with or without its tracking tail', () => {
    expect(parseLink(`https://open.spotify.com/track/${TRACK}`)).toEqual({ kind: 'song', id: TRACK, startSeconds: 0 });
    expect(parseLink(`https://open.spotify.com/track/${TRACK}?si=0123456789abcdef`)).toEqual({ kind: 'song', id: TRACK, startSeconds: 0 });
    expect(parseLink(`https://open.spotify.com/intl-fr/track/${TRACK}?si=abc`)).toEqual({ kind: 'song', id: TRACK, startSeconds: 0 });
    expect(parseLink(`https://play.spotify.com/track/${TRACK}`)).toEqual({ kind: 'song', id: TRACK, startSeconds: 0 });
    expect(parseLink(`spotify:track:${TRACK}`)).toEqual({ kind: 'song', id: TRACK, startSeconds: 0 });
  });

  it('a YouTube short, a watch link — wherever v stands — and the start YouTube writes', () => {
    expect(parseLink(`https://youtu.be/${VIDEO}`)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 0 });
    expect(parseLink(`https://youtu.be/${VIDEO}?t=42`)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 42 });
    expect(parseLink(`https://www.youtube.com/watch?v=${VIDEO}`)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 0 });
    expect(parseLink(`https://m.youtube.com/watch?list=PL123&v=${VIDEO}&t=1m30s`)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 90 });
    expect(parseLink(`https://www.youtube.com/watch?v=${VIDEO}&t=1h2m3s`)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 3723 });
  });

  it('a start beyond a day is no start at all, an unreadable one is zero', () => {
    expect(parseLink(`https://www.youtube.com/watch?v=${VIDEO}&t=99999999`)?.startSeconds).toBe(86400);
    expect(parseLink(`https://www.youtube.com/watch?v=${VIDEO}&t=abc`)?.startSeconds).toBe(0);
  });

  it('what is pasted around the link does not count', () => {
    expect(parseLink(`  https://youtu.be/${VIDEO}  `)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 0 });
    expect(parseLink('   ')).toBeNull();
    expect(parseLink('')).toBeNull();
  });

  it('an album, a playlist, an artist are not doors — a track alone is', () => {
    expect(parseLink(`https://open.spotify.com/album/${TRACK}`)).toBeNull();
    expect(parseLink(`https://open.spotify.com/playlist/${TRACK}?si=abc`)).toBeNull();
    expect(parseLink(`https://open.spotify.com/artist/${TRACK}`)).toBeNull();
  });

  it('an id of the wrong length, on either side, is not a door', () => {
    expect(parseLink(`https://open.spotify.com/track=${TRACK.slice(0, 21)}`)).toBeNull();
    expect(parseLink(`https://open.spotify.com/track/${TRACK}X`)).toBeNull();
    expect(parseLink(`https://youtu.be/${VIDEO.slice(0, 10)}`)).toBeNull();
    expect(parseLink(`https://youtu.be/${VIDEO}X`)).toBeNull();
  });

  it('a host that merely looks like the door\'s is not the door', () => {
    expect(parseLink(`https://open.spotify.com.example.org/track/${TRACK}`)).toBeNull();
    expect(parseLink(`https://example.org/track/${TRACK}`)).toBeNull();
    expect(parseLink(`https://youtu.be.example.org/${VIDEO}`)).toBeNull();
    expect(parseLink(`https://www.youtube.com.example.org/watch?v=${VIDEO}`)).toBeNull();
  });

  it('no other scheme, no script, no bare host', () => {
    expect(parseLink(`javascript:alert('${TRACK}')`)).toBeNull();
    expect(parseLink(`ftp://open.spotify.com/track/${TRACK}`)).toBeNull();
    expect(parseLink('https://www.youtube.com/')).toBeNull();
    expect(parseLink('une phrase, puis le vide')).toBeNull();
  });
});

describe('the strict parse — what the wire carries', () => {
  it('the two wire forms, and nothing else', () => {
    expect(excerptFromRef(`spotify:track:${TRACK}`)).toEqual({ kind: 'song', id: TRACK, startSeconds: 0 });
    expect(excerptFromRef(`youtube:${VIDEO}:90`)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 90 });
    expect(excerptFromRef(`youtube:${VIDEO}:0`)).toEqual({ kind: 'video', id: VIDEO, startSeconds: 0 });
  });

  it('a malformed reference yields nothing — the door simply never appears', () => {
    expect(excerptFromRef(`youtube:${VIDEO}:86401`)).toBeNull();
    expect(excerptFromRef(`youtube:${VIDEO}:`)).toBeNull();
    expect(excerptFromRef(`youtube:${VIDEO}`)).toBeNull();
    expect(excerptFromRef(`youtube:${VIDEO}:1e3`)).toBeNull();
    expect(excerptFromRef(`spotify:track:${TRACK.slice(0, 21)}`)).toBeNull();
    expect(excerptFromRef(`spotify:track:${TRACK}:90`)).toBeNull();
    expect(excerptFromRef(`https://open.spotify.com/track/${TRACK}`)).toBeNull();
    expect(excerptFromRef('')).toBeNull();
    expect(excerptFromRef(`youtube:${VIDEO}:+5`)).toBeNull();
  });

  it('what is sealed is what is read — the round trip loses nothing', () => {
    const pasted = [
      `https://open.spotify.com/track/${TRACK}?si=abc`,
      `https://youtu.be/${VIDEO}?t=42`,
      `https://www.youtube.com/watch?list=PL1&v=${VIDEO}&t=1h2m3s`,
    ];
    for (const link of pasted) {
      const excerpt = parseLink(link);
      if (excerpt === null) throw new Error(`not a door: ${link}`);
      expect(excerptFromRef(excerptRef(excerpt))).toEqual(excerpt);
    }
  });
});

describe('the door, rebuilt for its single reader', () => {
  it('a track opens on its canonical page', () => {
    expect(doorUrl({ kind: 'song', id: TRACK, startSeconds: 0 })).toBe(`https://open.spotify.com/track/${TRACK}`);
    expect(doorHost({ kind: 'song', id: TRACK, startSeconds: 0 })).toBe('open.spotify.com');
  });

  it('a video opens where it begins — and carries no start when it begins at zero', () => {
    expect(doorUrl({ kind: 'video', id: VIDEO, startSeconds: 90 })).toBe(`https://www.youtube.com/watch?v=${VIDEO}&t=90s`);
    expect(doorUrl({ kind: 'video', id: VIDEO, startSeconds: 0 })).toBe(`https://www.youtube.com/watch?v=${VIDEO}`);
  });

  it('the chip names the host alone, and the start when there is one', () => {
    expect(doorHost({ kind: 'video', id: VIDEO, startSeconds: 0 })).toBe('youtube.com');
    expect(doorHost({ kind: 'video', id: VIDEO, startSeconds: 90 })).toBe('youtube.com · 1:30');
    expect(doorHost({ kind: 'video', id: VIDEO, startSeconds: 3723 })).toBe('youtube.com · 62:03');
  });
});
