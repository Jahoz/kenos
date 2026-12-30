import { describe, expect, it } from 'vitest';
import { bytesFromDataUrl, doorVoice, fragmentFits, mediaDataUrl, playbackAudioMime, SupabaseEther } from './supabase';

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

  it('is weighed by the ether as it lies in the bucket — seal included', () => {
    // consume-media dissolves an object over the limit, once the read is
    // spent. The limit is on the stored bytes: a clear fragment one byte
    // under the limit is already over it once sealed (nonce and tag, 28).
    expect(fragmentFits(1024 * 1024, 'image')).toBe(true);
    expect(fragmentFits(1024 * 1024 + 1, 'image')).toBe(false);
    expect(fragmentFits(512 * 1024, 'audio')).toBe(true);
    expect(fragmentFits(512 * 1024 + 1, 'audio')).toBe(false);
  });
});

describe('a song door’s borrowed voice', () => {
  it('is lent only as an https address — anything else the ether answers is silence', () => {
    // door-preview degrades gracefully: { url: null, reason } for an
    // unconfigured ether, a cold token, a catalog without a preview, or
    // over the courtesy cap. A refused call, a malformed answer: the same.
    expect(doorVoice({ url: 'https://p.scdn.co/preview/track' }, false)).toBe('https://p.scdn.co/preview/track');
    expect(doorVoice({ url: null, reason: 'unconfigured' }, false)).toBeNull();
    expect(doorVoice({ url: 'http://p.scdn.co/preview/track' }, false)).toBeNull();
    expect(doorVoice({ url: 'javascript:alert(1)' }, false)).toBeNull();
    expect(doorVoice({ reason: 'rate' }, false)).toBeNull();
    expect(doorVoice({ url: 'https://p.scdn.co/preview/track' }, true)).toBeNull();
    expect(doorVoice(null, false)).toBeNull();
    expect(doorVoice('https://p.scdn.co/preview/track', false)).toBeNull();
  });
});

describe('the anonymous session’s door — one body at a time', () => {
  it('two asks at once birth ONE body: the page’s first gaze and a passage’s claim never race', async () => {
    // router.dart lands a passage before the page's first gaze resolves;
    // both ask for the session. Two sign-ins would birth two bodies, and
    // the claim would carry the ember to the one the page then loses.
    const ether = new SupabaseEther({ url: 'http://127.0.0.1:9', publishableKey: 'a-test-key' });
    let bodies = 0;
    let births = 0;
    const auth = {
      async getSession() {
        return { data: { session: bodies > 0 ? { access_token: 'kept' } : null }, error: null };
      },
      async signInAnonymously() {
        births += 1;
        await new Promise((resolve) => setTimeout(resolve, 5));
        bodies += 1;
        return { data: { session: { access_token: 'born' } }, error: null };
      },
    };
    Object.defineProperty(ether, 'client', { value: { auth } });
    await Promise.all([ether.ensureSession(), ether.ensureSession(), ether.ensureSession()]);
    expect(births).toBe(1);
    // The body is kept: a later ask signs nothing.
    await ether.ensureSession();
    expect(births).toBe(1);
  });
});
