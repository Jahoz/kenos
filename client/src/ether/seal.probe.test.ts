// The Ether Seal against the product's own hand (echo_cipher.dart):
//   - the seals the Dart probe made with its real `EchoCipher` open here,
//     word for word — text and bytes alike;
//   - under a key and a nonce both sides hold, the same plaintext seals
//     to the same bytes: what this side seals, the Flutter app opens;
//   - a seal tampered with is a dead echo on both sides.
// seal.test.ts already proves the layout against Node's AES-GCM; this one
// closes the chain with the cryptography package the Flutter app ships.
//
// The Dart's answers live in dart-seal-parity.fixture.ts. To re-run the
// round trip, from the repo root:
//   flutter test poc/sky3d/parity/dart_seal_probe_test.dart
// and copy its PARITY line into the fixture (with the Write tool).
import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64 } from './bytes';
import { DART_SEAL_PARITY } from './dart-seal-parity.fixture';
import { openBytes, openOrNull, sealBytesWith } from './seal';

// What crosses the border: the edge of every law — the empty thought,
// the accents, the line breaks, a sign outside the BMP, the two caps.
// The Dart probe holds the same list, in the same order.
const PROBE_TEXTS: readonly string[] = [
  '',
  'Je souris toute la journée puis je pleure dans le métro.',
  'Éàçœ«» — ’ “ ”',
  'une ligne\nune autre\r\net la fin',
  '🪶 🌒 éther',
  'x'.repeat(280),
  'r'.repeat(140),
];

// The fixed inputs of the known answers: 0x00…0x1f and 0xa0…0xab.
const FIXED_KEY = Uint8Array.from({ length: 32 }, (_, index) => index);
const FIXED_NONCE = Uint8Array.from({ length: 12 }, (_, index) => 0xa0 + index);

describe('the Ether Seal, the Dart against the client', () => {
  it('every seal the Dart made opens here, word for word', async () => {
    expect(DART_SEAL_PARITY.dartSeals.length).toBeGreaterThan(0);
    for (const made of DART_SEAL_PARITY.dartSeals) {
      expect(await openOrNull(made.key, made.payload)).toBe(made.text);
    }
  });

  it('the binary path too — a fragment sealed under an echo’s key', async () => {
    expect(DART_SEAL_PARITY.dartMedia.length).toBeGreaterThan(0);
    const decoder = new TextDecoder();
    for (const made of DART_SEAL_PARITY.dartMedia) {
      const clear = await openBytes(made.key, base64ToBytes(made.blob));
      expect(decoder.decode(clear)).toBe(decoder.decode(base64ToBytes(made.clear)));
    }
  });

  it('the same key, the same nonce, the same seal — bit for bit', async () => {
    // The Dart probe sealed the probe texts under the fixed key and nonce:
    // known answers. Equal bytes mean this side’s seals are the Flutter
    // app’s seals — an echo launched here opens there.
    expect(DART_SEAL_PARITY.knownAnswers).toHaveLength(PROBE_TEXTS.length);
    const encoder = new TextEncoder();
    for (const [index, text] of PROBE_TEXTS.entries()) {
      const mine = await sealBytesWith(FIXED_KEY, FIXED_NONCE, encoder.encode(text));
      expect(bytesToBase64(mine)).toBe(DART_SEAL_PARITY.knownAnswers[index]);
    }
  });

  it('a seal tampered with is a dead echo on both sides', async () => {
    // Here: a byte of a Dart seal flipped.
    const made = DART_SEAL_PARITY.dartSeals[1];
    if (made === undefined) throw new Error('The Dart probe left no second seal.');
    const blob = base64ToBytes(made.payload);
    blob[blob.length - 1] = (blob[blob.length - 1] ?? 0) ^ 0x01;
    expect(await openOrNull(made.key, bytesToBase64(blob))).toBeNull();
    // There: the Dart probe flipped a byte of a known answer.
    expect(DART_SEAL_PARITY.tamperedDead).toBe(true);
  });
});
