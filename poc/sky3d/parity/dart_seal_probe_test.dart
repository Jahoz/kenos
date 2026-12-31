// sky3d parity probe — the Ether Seal, both ways. Prints, as one JSON
// line, what the PRODUCT's EchoCipher says (echo_cipher.dart):
//   - dartSeals: what its real `seal` makes for the short probe texts;
//   - dartMedia: what its real `sealBytesWithKey` makes under each key;
//   - knownAnswers: the probe texts sealed under a fixed key and nonce —
//     the client seals the same inputs to the same bytes
//     (client/src/ether/seal.probe.test.ts);
//   - tamperedDead: `openOrNull` on a known answer whose last byte was
//     flipped answers null — a dead echo, never an error.
// Run from the repo root, then copy the PARITY line into
// client/src/ether/dart-seal-parity.fixture.ts:
//   flutter test poc/sky3d/parity/dart_seal_probe_test.dart
import 'dart:convert';
import 'dart:typed_data';

import 'package:cryptography/cryptography.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kenos/features/echo/domain/echo_cipher.dart';

void main() {
  test('sky3d seal parity probe', () async {
    final texts = <String>[
      '',
      'Je souris toute la journée puis je pleure dans le métro.',
      'Éàçœ«» — ’ “ ”',
      'une ligne\nune autre\r\net la fin',
      '🪶 🌒 éther',
      'x' * 280,
      'r' * 140,
    ];
    // The short ones cross with their real seal; the two caps would only
    // weigh the fixture down (they have their known answers below).
    const short = 5;

    final dartSeals = <Map<String, String>>[];
    final dartMedia = <Map<String, String>>[];
    for (final text in texts.take(short)) {
      final sealed = await EchoCipher.seal(text);
      dartSeals.add({
        'text': text,
        'key': sealed.keyB64,
        'payload': sealed.payloadB64,
      });
      final clear = Uint8List.fromList(utf8.encode('bytes:$text'));
      final blob = await EchoCipher.sealBytesWithKey(clear, sealed.keyB64);
      dartMedia.add({
        'key': sealed.keyB64,
        'clear': base64Encode(clear),
        'blob': base64Encode(blob),
      });
    }

    // The known answers: the fixed key and nonce the client holds
    // (0x00…0x1f and 0xa0…0xab). EchoCipher.seal, minus its randomness.
    final key = Uint8List.fromList(List<int>.generate(32, (i) => i));
    final nonce = Uint8List.fromList(List<int>.generate(12, (i) => 0xa0 + i));
    final aes = AesGcm.with256bits();
    final knownAnswers = <String>[];
    for (final text in texts) {
      final box = await aes.encrypt(
        utf8.encode(text),
        secretKey: SecretKey(key),
        nonce: nonce,
      );
      knownAnswers.add(
        base64Encode(
          Uint8List.fromList([...nonce, ...box.cipherText, ...box.mac.bytes]),
        ),
      );
    }

    // A dead echo: the last byte of a known answer flipped.
    final tampered = base64Decode(knownAnswers[1]);
    tampered[tampered.length - 1] ^= 0x01;
    final tamperedDead =
        await EchoCipher.openOrNull(base64Encode(key), base64Encode(tampered)) ==
        null;

    // ignore: avoid_print
    print(
      'PARITY ${jsonEncode({
        'dartSeals': dartSeals,
        'dartMedia': dartMedia,
        'knownAnswers': knownAnswers,
        'tamperedDead': tamperedDead,
      })}',
    );
  });
}
