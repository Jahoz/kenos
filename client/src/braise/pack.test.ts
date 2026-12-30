import { createDecipheriv } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64, randomBytes } from '../ether/bytes';
import { sealBytesWith } from '../ether/seal';
import { emptyStats, type UserStats } from '../stats/stats';
import { type SalonAnchor } from './anchor';
import { type BraiseBallot } from './ballot';
import { deriveBallotKey, openBallot, packBallot } from './pack';

// The vectors braise_test.dart forges with (its « le ballot scellé »).
const KEY = '00112233445566778899aabbccddeeff';
const STATS: UserStats = { ...emptyStats(), totalEchosSent: 3, totalReceptionsReceived: 1, totalTracesLeft: 2, readCount: 7, stardust: 9, seenReceptions: 1, constellationsTouched: 4 };

function anchor(n: number): SalonAnchor {
  return {
    id: `ring-${n}`,
    token: `a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d${n}`,
    seedX: 0.5,
    seedY: 0.4 + n * 0.01,
    kind: 'POEM',
    target: 5,
    heldSince: 1_760_000_000_000 + n,
  };
}

const hex = (bytes: Uint8Array): string => [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
const fromHex = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(text.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));

// A JSON of one's own choosing, sealed exactly as packBallot seals: the
// derived key, the Ether Seal's layout, base64url without padding.
async function sealJson(json: string, keyHex: string): Promise<string> {
  const key = base64ToBytes(await deriveBallotKey(keyHex));
  const blob = await sealBytesWith(key, randomBytes(12), new TextEncoder().encode(json));
  return bytesToBase64(blob).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

const flip = (text: string): string => (text.endsWith('aa') ? `${text.slice(0, -2)}bb` : `${text.slice(0, -2)}aa`);

describe('the key of the seal — HKDF-SHA256 by WebCrypto, never a home-made one', () => {
  it('answers RFC 5869’s first case to the byte — the same calls deriveBallotKey makes', async () => {
    const material = await crypto.subtle.importKey('raw', Uint8Array.from({ length: 22 }, () => 0x0b), 'HKDF', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: fromHex('000102030405060708090a0b0c'), info: fromHex('f0f1f2f3f4f5f6f7f8f9') }, material, 336);
    expect(hex(new Uint8Array(bits))).toBe('3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865');
  });

  it('derives the ember’s key: the key’s sixteen bytes, an empty salt, kenos-braise-v1, thirty-two out', async () => {
    // Computed apart from this code — RFC 5869’s extract-then-expand by
    // hand (HMAC-SHA256 under thirty-two zero bytes, which is what an
    // empty salt means), and by Node’s own hkdf: all three agree.
    // The Dart’s pure HKDF salts with an empty nonce — the same PRK, since
    // HMAC pads a short key with zeros.
    expect(await deriveBallotKey(KEY)).toBe('8AiFyNORusotQS90S8ADGkCU2GQyRr+qO3P7EZ4ye0I=');
    expect(await deriveBallotKey('ffffffffffffffffffffffffffffffff')).toBe('FYtvpNeuzkr2nSHvI9vBAj8szSprg2BHXjitqX9byVM=');
  });
});

describe('the sealed ballot (braise_ballot.dart)', () => {
  it('travels whole: sealed, carried in a fragment, opened, replanted', async () => {
    const ballot: BraiseBallot = { onboarded: true, stats: STATS, freqGuideSeen: true, corpseGuideSeen: false, eyeGuideSeen: true, anchors: [anchor(1), anchor(2)] };
    const packed = await packBallot(ballot, KEY);
    expect(packed).toMatch(/^[A-Za-z0-9_-]+$/);
    const back = await openBallot(packed, KEY);
    expect(back).toEqual(ballot);
    expect(back?.anchors[0]?.id).toBe('ring-1');
    expect(back?.anchors[1]?.token).toBe(anchor(2).token);
  });

  it('opens nothing under another key — silence, not an error', async () => {
    const packed = await packBallot({ onboarded: true, stats: STATS, freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [] }, KEY);
    expect(await openBallot(packed, 'ffffffffffffffffffffffffffffffff')).toBeNull();
  });

  it('forgets a tampered ballot', async () => {
    const packed = await packBallot({ onboarded: true, stats: STATS, freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [] }, KEY);
    // The tail (the MAC) and the middle (the nonce): both break the seal.
    expect(await openBallot(flip(packed), KEY)).toBeNull();
    const middle = packed.slice(0, 8) + (packed[8] === 'a' ? 'b' : 'a') + packed.slice(9);
    expect(await openBallot(middle, KEY)).toBeNull();
    expect(await openBallot(`${packed}aaaa`, KEY)).toBeNull();
    expect(await openBallot(packed.slice(0, 12), KEY)).toBeNull();
    // Not a fragment's alphabet at all.
    expect(await openBallot('pas+du/base64=', KEY)).toBeNull();
    expect(await openBallot('', KEY)).toBeNull();
  });

  it('survives a missing field — a memory, not a covenant', async () => {
    const packed = await sealJson(
      JSON.stringify({
        onboarded: true,
        stats: { totalEchosSent: 2, lastEchoSentAt: '2026-09-15T10:00:00.000Z', aFieldOfTomorrow: 'ignored' },
        anchors: [{ id: 'ring-9', token: 'a-door', seedX: 0.5, seedY: 0.5 }],
      }),
      KEY,
    );
    expect(await openBallot(packed, KEY)).toEqual({
      onboarded: true,
      stats: { ...emptyStats(), totalEchosSent: 2, lastEchoSentAt: '2026-09-15T10:00:00.000Z' },
      freqGuideSeen: false,
      corpseGuideSeen: false,
      eyeGuideSeen: false,
      anchors: [{ id: 'ring-9', token: 'a-door', seedX: 0.5, seedY: 0.5, kind: 'POEM', target: 0, heldSince: 0 }],
    });
    // The barest ballot of all, and one a Dart forged (its nine fields only).
    expect(await openBallot(await sealJson('{}', KEY), KEY)).toEqual({ onboarded: false, stats: emptyStats(), freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [] });
    const dart = await openBallot(
      await sealJson(JSON.stringify({ onboarded: true, stats: { totalEchosSent: 1, totalReceptionsReceived: 0, totalTracesLeft: 0, lastEchoSentAt: null, readCount: 0, stardust: 0, seenReceptions: 0, constellationsTouched: 0, lastVisitAt: null } }), KEY),
      KEY,
    );
    // The Dart's nine fields only, the rest absent: the port's six read as zero.
    expect(dart?.stats).toEqual({ ...emptyStats(), totalEchosSent: 1 });
    expect(dart?.onboarded).toBe(true);
  });

  it('forgets a field of the wrong kind — as the Dart’s own casts refused it', async () => {
    const sealed = async (json: unknown): Promise<string> => sealJson(JSON.stringify(json), KEY);
    expect(await openBallot(await sealed({ onboarded: 'yes' }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ freqGuideSeen: 1 }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ stats: { totalEchosSent: 2.5 } }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ stats: { totalEchosSent: 'deux' } }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ stats: { lastEchoSentAt: 'pas une date' } }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ stats: [] }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ anchors: {} }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ anchors: ['une porte'] }), KEY)).toBeNull();
    expect(await openBallot(await sealed({ anchors: [{ id: 'ring-9' }] }), KEY)).toBeNull();
    expect(await openBallot(await sealed(['un tableau']), KEY)).toBeNull();
    expect(await openBallot(await sealJson('{not json', KEY), KEY)).toBeNull();
  });

  it('wears the Ether Seal’s layout — nonce(12) ‖ ciphertext ‖ mac(16), no AAD — so a Dart opens it', async () => {
    const ballot: BraiseBallot = { onboarded: true, stats: STATS, freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [anchor(7)] };
    const packed = await packBallot(ballot, KEY);
    const blob = base64ToBytes(packed.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(packed.length / 4) * 4, '='));
    const clear = new TextEncoder().encode(JSON.stringify({ onboarded: true, stats: STATS, freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [anchor(7)] }));
    expect(blob.byteLength).toBe(12 + clear.byteLength + 16);
    // Node's own AES-256-GCM, not WebCrypto's, opens what WebCrypto sealed.
    const decipher = createDecipheriv('aes-256-gcm', base64ToBytes(await deriveBallotKey(KEY)), blob.subarray(0, 12));
    decipher.setAuthTag(blob.subarray(blob.byteLength - 16));
    const opened = Buffer.concat([decipher.update(blob.subarray(12, blob.byteLength - 16)), decipher.final()]);
    expect(opened.toString('utf8')).toBe(new TextDecoder().decode(clear));
    expect(JSON.parse(opened.toString('utf8'))).toEqual({ onboarded: true, stats: STATS, freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [anchor(7)] });
  });
});
