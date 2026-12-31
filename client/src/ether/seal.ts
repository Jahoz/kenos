// KENOS Ether Seal — real encryption at rest (echo_cipher.dart), in
// WebCrypto. The author's device draws a random 256-bit ephemeral key per
// echo and seals the text with AES-256-GCM before it ever leaves the
// device: the ether (server, backups, dumps of the ciphertext column)
// never sees the plaintext. The key is handed back by the ether inside
// the same atomic transaction that destroys the echo — exchanged exactly
// once, at interception.
//
// Wire format, byte for byte the product's: `payload = base64(nonce(12) ‖
// ciphertext ‖ tag(16))`, `key = base64(32 raw bytes)`, no AAD. WebCrypto
// appends the tag to the ciphertext by itself. seal.test.ts proves the
// layout both ways against Node's own AES-GCM.

import { base64ToBytes, bytesToBase64, importAesGcmKey, randomBytes } from './bytes';

export interface SealedEchoContent {
  readonly keyB64: string;
  readonly payloadB64: string;
}

const NONCE_LENGTH = 12;
const MAC_LENGTH = 16;
const KEY_LENGTH = 32;

/** Seals `plaintext` under a fresh ephemeral key. */
export async function seal(plaintext: string): Promise<SealedEchoContent> {
  const keyB64 = bytesToBase64(randomBytes(KEY_LENGTH));
  const payloadB64 = await sealBytesWithKey(new TextEncoder().encode(plaintext), keyB64);
  return { keyB64, payloadB64 };
}

/** Seals a fragment as bytes — what the ether stores (the text and the door travel as base64). */
export async function sealMediaBytes(clear: Uint8Array<ArrayBuffer>, keyB64: string): Promise<Uint8Array<ArrayBuffer>> {
  return sealBytesWith(base64ToBytes(keyB64), randomBytes(NONCE_LENGTH), clear);
}

/** Seals binary media (or a door's reference) with an existing echo key, under a distinct nonce. */
export async function sealBytesWithKey(clear: Uint8Array<ArrayBuffer>, keyB64: string): Promise<string> {
  return bytesToBase64(await sealMediaBytes(clear, keyB64));
}

/**
 * The seal itself, under a key and a nonce the caller holds: what the two
 * paths above draw at random. The parity proof with the Flutter app feeds
 * it fixed inputs (seal.probe.test.ts).
 */
export async function sealBytesWith(key: Uint8Array<ArrayBuffer>, nonce: Uint8Array<ArrayBuffer>, clear: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const cryptoKey = await importAesGcmKey(bytesToBase64(key), ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, cryptoKey, clear));
  const blob = new Uint8Array(NONCE_LENGTH + sealed.byteLength);
  blob.set(nonce, 0);
  blob.set(sealed, NONCE_LENGTH);
  return blob;
}

/** Opens a sealed payload. Rejects on tampering or corruption (GCM authenticated decryption) — callers decide how to mourn. */
export async function open(keyB64: string, payloadB64: string): Promise<string> {
  const blob = base64ToBytes(payloadB64);
  if (blob.length < NONCE_LENGTH + MAC_LENGTH) throw new Error('sealed echo too short');
  const clear = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: blob.subarray(0, NONCE_LENGTH) },
    await importAesGcmKey(keyB64, ['decrypt']),
    blob.subarray(NONCE_LENGTH),
  );
  return new TextDecoder().decode(clear);
}

// The consumption path's variant: a seal that fails to open (altered
// ciphertext, wrong key, corruption) means the echo is dead — null lets
// the caller treat it as dissolved and remove the star, instead of
// surfacing a transport error.
export async function openOrNull(keyB64: string, payloadB64: string): Promise<string | null> {
  try {
    return await open(keyB64, payloadB64);
  } catch {
    return null;
  }
}

/** Opens a binary fragment the ether hands only to the single reader. */
export async function openBytes(keyB64: string, blob: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  if (blob.length < NONCE_LENGTH + MAC_LENGTH) throw new Error('sealed media too short');
  const key = await importAesGcmKey(keyB64, ['decrypt']);
  const clear = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: blob.subarray(0, NONCE_LENGTH) },
    key,
    blob.subarray(NONCE_LENGTH),
  );
  return new Uint8Array(clear);
}
