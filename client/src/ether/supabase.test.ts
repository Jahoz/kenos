import { describe, expect, it } from 'vitest';
import { bytesFromDataUrl, mediaDataUrl, playbackAudioMime } from './supabase';

const EBML = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x00, 0x00, 0x00, 0x00, 0x00]);
const FTPYP = Uint8Array.from([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
const ODDS = Uint8Array.from([0x01, 0x02, 0x03]);

describe('a fragment the winner receives', () => {
  it('plays in its real container — the wire carries a kind, never a container', () => {
    expect(playbackAudioMime(EBML)).toBe('audio/webm');
    expect(playbackAudioMime(FTPYP)).toBe('audio/mp4');
    expect(playbackAudioMime(ODDS)).toBe('audio/mp4');
    expect(playbackAudioMime(new Uint8Array(0))).toBe('audio/mp4');
  });

  it('becomes a data URL the page can show, and comes back as the same bytes', () => {
    const voice = mediaDataUrl('audio', EBML);
    expect(voice.startsWith('data:audio/webm;base64,')).toBe(true);
    expect([...bytesFromDataUrl(voice)]).toEqual([...EBML]);
    const picture = mediaDataUrl('image', ODDS);
    expect(picture.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect([...bytesFromDataUrl(picture)]).toEqual([1, 2, 3]);
    expect(bytesFromDataUrl('pas-une-url')).toHaveLength(0);
  });
});
