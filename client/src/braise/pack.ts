// LA BRAISE — sealing the ballot (braise_ballot.dart, pack / tryUnpack),
// in WebCrypto. Never a home-made cipher: HKDF and AES-256-GCM are the
// platform's, the seal's layout is the Ether Seal's (ether/seal.ts).
//
// Derivation: HKDF-SHA256 over the passage key — one key, two lives: the
// hex form knocks at the ether, the derived form seals the ballot. The
// secret is the key's own 16 bytes, the salt is empty, the info is
// `kenos-braise-v1`, 32 bytes come out (base64 — the seal's key form).
// An empty salt is HashLen zeros under RFC 5869, which is what HMAC
// computes with an empty key: the product's pure-Dart HKDF (an empty
// nonce), its browser one and this agree byte for byte.
//
// Seal: AES-256-GCM under the derived key, `nonce(12) ‖ ciphertext ‖
// mac(16)`, no AAD — base64url without `=`. The fragment stays a single
// URL-safe segment; the ether never sees a byte of it.

import { base64ToBytes, bytesToBase64, randomBytes } from '../ether/bytes';
import { openBytes, sealBytesWith } from '../ether/seal';
import { ballotFromJson, ballotToJson, type BraiseBallot } from './ballot';

export const BALLOT_INFO = 'kenos-braise-v1';
const DERIVED_BITS = 256;
const NONCE_LENGTH = 12;
const PACKED_SHAPE = /^[A-Za-z0-9_-]+$/;

// braise_ballot.dart, _hexToBytes: two hexals at a time.
function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(hex.length / 2);
  for (let at = 0; at + 1 < hex.length; at += 2) {
    bytes[at / 2] = Number.parseInt(hex.slice(at, at + 2), 16);
  }
  return bytes;
}

function toBase64Url(bytes: Uint8Array<ArrayBuffer>): string {
  return bytesToBase64(bytes).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** HKDF-SHA256(16 bytes of the key hex, salt empty, info `kenos-braise-v1`) → 32 bytes, base64. */
export async function deriveBallotKey(keyHex: string): Promise<string> {
  const material = await crypto.subtle.importKey('raw', hexToBytes(keyHex), 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(BALLOT_INFO) }, material, DERIVED_BITS);
  return bytesToBase64(new Uint8Array(bits));
}

/** Seals the ballot into the URL-safe fragment payload. */
export async function packBallot(ballot: BraiseBallot, keyHex: string): Promise<string> {
  const key = base64ToBytes(await deriveBallotKey(keyHex));
  const clear = new TextEncoder().encode(JSON.stringify(ballotToJson(ballot)));
  return toBase64Url(await sealBytesWith(key, randomBytes(NONCE_LENGTH), clear));
}

/**
 * Opens a sealed ballot. Any failure — a wrong key, a tampered seal, a
 * decayed payload, a field of the wrong kind — is a forgotten memory:
 * null, never a broken passage. The claim itself does not depend on the
 * souvenirs.
 */
export async function openBallot(packed: string, keyHex: string): Promise<BraiseBallot | null> {
  try {
    if (!PACKED_SHAPE.test(packed)) return null;
    // base64Url.decode wants its padding back.
    const normalized = packed + '='.repeat((4 - (packed.length % 4)) % 4);
    const blob = base64ToBytes(normalized.replaceAll('-', '+').replaceAll('_', '/'));
    const clear = await openBytes(await deriveBallotKey(keyHex), blob);
    return ballotFromJson(JSON.parse(new TextDecoder().decode(clear)));
  } catch {
    return null;
  }
}
