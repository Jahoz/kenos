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

export interface SealedEchoContent {
  readonly keyB64: string;
  readonly payloadB64: string;
}

const NONCE_LENGTH = 12;
const MAC_LENGTH = 16;
const KEY_LENGTH = 32;

function bytesToBase64(bytes: Uint8Array<ArrayBuffer>): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function randomBytes(count: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(count));
}

function importKey(keyB64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', base64ToBytes(keyB64), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/** Seals `plaintext` under a fresh ephemeral key. */
export async function seal(plaintext: string): Promise<SealedEchoContent> {
  const keyB64 = bytesToBase64(randomBytes(KEY_LENGTH));
  const payloadB64 = await sealBytesWithKey(new TextEncoder().encode(plaintext), keyB64);
  return { keyB64, payloadB64 };
}

/** Seals binary media (or a door's reference) with an existing echo key, under a distinct nonce. */
export async function sealBytesWithKey(clear: Uint8Array<ArrayBuffer>, keyB64: string): Promise<string> {
  const nonce = randomBytes(NONCE_LENGTH);
  const key = await importKey(keyB64);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, clear));
  const blob = new Uint8Array(NONCE_LENGTH + sealed.byteLength);
  blob.set(nonce, 0);
  blob.set(sealed, NONCE_LENGTH);
  return bytesToBase64(blob);
}

/** Opens a sealed payload. Rejects on tampering or corruption (GCM authenticated decryption) — callers decide how to mourn. */
export async function open(keyB64: string, payloadB64: string): Promise<string> {
  const blob = base64ToBytes(payloadB64);
  if (blob.length < NONCE_LENGTH + MAC_LENGTH) throw new Error('sealed echo too short');
  const clear = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: blob.subarray(0, NONCE_LENGTH) },
    await importKey(keyB64),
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
  const key = await importKey(keyB64);
  const clear = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: blob.subarray(0, NONCE_LENGTH) },
    key,
    blob.subarray(NONCE_LENGTH),
  );
  return new Uint8Array(clear);
}
