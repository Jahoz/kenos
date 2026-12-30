// The Ether Seal against the product's own: Node's AES-GCM stands for
// the Flutter app's `cryptography` package. The seal must open there, and
// a seal made there must open here — the format is the contract.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { open, openOrNull, seal, sealBytesWithKey, sealMediaBytes, openBytes } from './seal';

const TEXT = 'Je souris toute la journée puis je pleure dans le métro.';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i] ?? 0);
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

describe('the Ether Seal', () => {
  it('seals under a fresh 256-bit key and opens again', async () => {
    const sealed = await seal(TEXT);
    expect(sealed.keyB64).toHaveLength(44);
    expect(base64ToBytes(sealed.keyB64)).toHaveLength(32);
    const blob = base64ToBytes(sealed.payloadB64);
    // nonce(12) ‖ ciphertext ‖ tag(16), ciphertext as long as the text.
    expect(blob.length).toBe(12 + new TextEncoder().encode(TEXT).length + 16);
    expect(await open(sealed.keyB64, sealed.payloadB64)).toBe(TEXT);
  });

  it('two seals of the same text share nothing', async () => {
    const first = await seal(TEXT);
    const second = await seal(TEXT);
    expect(first.keyB64).not.toBe(second.keyB64);
    expect(first.payloadB64).not.toBe(second.payloadB64);
  });

  it('opens a seal made the way the product makes it', async () => {
    const key = randomBytes(32);
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    const encrypted = Uint8Array.from([
      ...cipher.update(TEXT, 'utf8'),
      ...cipher.final(),
      ...cipher.getAuthTag(),
    ]);
    const blob = new Uint8Array(12 + encrypted.length);
    blob.set(nonce, 0);
    blob.set(encrypted, 12);
    const opened = await open(bytesToBase64(key), bytesToBase64(blob));
    expect(opened).toBe(TEXT);
  });

  it('a seal made here opens the way the product opens it', async () => {
    const sealed = await seal(TEXT);
    const blob = base64ToBytes(sealed.payloadB64);
    const decipher = createDecipheriv('aes-256-gcm', base64ToBytes(sealed.keyB64), blob.subarray(0, 12));
    decipher.setAuthTag(blob.subarray(blob.length - 16));
    const clear = Uint8Array.from([...decipher.update(blob.subarray(12, blob.length - 16)), ...decipher.final()]);
    expect(new TextDecoder().decode(clear)).toBe(TEXT);
  });

  it('a seal that fails to open is dead, never an error', async () => {
    const sealed = await seal(TEXT);
    const other = await seal(TEXT);
    expect(await openOrNull(other.keyB64, sealed.payloadB64)).toBeNull();
    const blob = base64ToBytes(sealed.payloadB64);
    const last = blob.length - 1;
    blob[last] = (blob[last] ?? 0) ^ 0xff;
    expect(await openOrNull(sealed.keyB64, bytesToBase64(blob))).toBeNull();
    expect(await openOrNull(sealed.keyB64, bytesToBase64(blob.subarray(0, 20)))).toBeNull();
    await expect(open(sealed.keyB64, bytesToBase64(new Uint8Array(8)))).rejects.toThrow('sealed echo too short');
  });

  it('a fragment seals under the echo key, under its own nonce', async () => {
    const sealed = await seal(TEXT);
    const clear = new TextEncoder().encode('spotify:track:4cOdK2wGLETKBW3PvgPWqT');
    const first = await sealBytesWithKey(clear, sealed.keyB64);
    const second = await sealBytesWithKey(clear, sealed.keyB64);
    // Same key, same clear — the nonces differ, so the seals do.
    expect(first).not.toBe(second);
    expect(new TextDecoder().decode(await openBytes(sealed.keyB64, base64ToBytes(first)))).toBe(
      'spotify:track:4cOdK2wGLETKBW3PvgPWqT',
    );
    expect(await openOrNull(sealed.keyB64, first)).toBe('spotify:track:4cOdK2wGLETKBW3PvgPWqT');
  });

  it('a fragment goes to the ether as sealed BYTES — what the bucket holds, never their base64 text', async () => {
    // Seen live on the local stack (30/12): a text blob of 19 732 bytes
    // stood in the bucket for a 14 Ko fragment — four characters for
    // three bytes — and no key could ever open it.
    const sealed = await seal(TEXT);
    const clear = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    const stored = await sealMediaBytes(clear, sealed.keyB64);
    // nonce(12) ‖ cipher(as long as the clear) ‖ tag(16): twenty-eight more than the clear.
    expect(stored.byteLength).toBe(clear.byteLength + 28);
    expect([...await openBytes(sealed.keyB64, stored)]).toEqual([...clear]);
    // Not a coat: the base64 text of the same seal would be longer.
    expect(Math.ceil(stored.byteLength / 3) * 4).toBeGreaterThan(stored.byteLength);
    // The text form is the same seal under a base64 coat.
    const coated = base64ToBytes(await sealBytesWithKey(clear, sealed.keyB64));
    expect(coated.byteLength).toBe(clear.byteLength + 28);
  });
});
