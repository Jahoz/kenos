import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:kenos/app/kenos_app.dart';
import 'package:kenos/core/constants/app_meta.dart';
import 'package:kenos/core/voice/kenos_voice.dart';
import 'package:kenos/features/cosmic_map/application/motion_service.dart';
import 'package:kenos/features/echo/data/echo_providers.dart';
import 'package:kenos/features/echo/data/local_echo_repository.dart';

import 'controllers_test.dart' show FakeLocalEchoStore;

/// V3.94 — the HUD headline never opens on a zero (`_hudHeadline`, in
/// map_screen.dart): a sky that holds no readable light carries the
/// invitation instead of counting its emptiness, and the mode label
/// stays legible. While the first gaze travels, the line says only the
/// mode. The law's other side is pinned too: a sky that holds echoes
/// still counts them.
void main() {
  Future<void> bootOnSky(
    WidgetTester tester, {
    required bool seeded,
    Duration latency = const Duration(milliseconds: 1),
  }) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);
    // A signed pact: this journey crosses the veils, not the accord
    // door (it has its own tests). The fake store is pure memory: under
    // the frozen test clock, the real store's keychain-timeout write
    // would never return before a pump.
    final store = FakeLocalEchoStore()..pactVersion = kAubePactVersion;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          voiceProvider.overrideWithValue(KenosVoice.french),
          bootstrapProvider.overrideWithValue(
            const Bootstrap(supabaseConfigured: false, hasOnboarded: true),
          ),
          // The seeded demo ether, or the real ether on a day nobody
          // wrote: an unseeded repository answers every fetch with
          // nothing.
          echoRepositoryProvider.overrideWith(
            (ref) => seeded
                ? LocalEchoRepository.seeded(latency: latency)
                : LocalEchoRepository(latency: latency),
          ),
          localEchoStoreProvider.overrideWithValue(store),
          tiltProvider.overrideWith((ref) => Stream.value(Tilt.zero)),
        ],
        child: const KenosApp(),
      ),
    );
    await tester.pump();
  }

  /// Crosses whatever stands between the map and its HUD — the way a
  /// human would. No pumpAndSettle here: the sky breathes forever, it
  /// never settles.
  Future<void> crossVeils(WidgetTester tester) async {
    await tester.pump(const Duration(seconds: 3));
    for (final gate in ['TOUCHE POUR ENTRER', 'TOUCHE LE VIDE POUR ENTRER']) {
      if (find.text(gate).evaluate().isNotEmpty) {
        await tester.tap(find.text(gate));
        await tester.pump(const Duration(milliseconds: 300));
        await tester.pump(const Duration(milliseconds: 2100));
      }
    }
    await tester.pump(const Duration(seconds: 1));
  }

  testWidgets('a sky with no readable echo never opens on a zero', (
    tester,
  ) async {
    await bootOnSky(tester, seeded: false);
    await crossVeils(tester);

    // The tally of the void is gone from the headline…
    expect(find.text('0 ÉCHOS — DÉMO'), findsNothing);
    // …the invitation stands in its place, in the machine's line…
    expect(find.text('LE CIEL ATTEND TON ÉCHO — DÉMO'), findsOneWidget);
    // …and the mode label is still legible.
    expect(find.textContaining('— DÉMO'), findsOneWidget);
  });

  testWidgets('a sky that holds echoes still counts them', (tester) async {
    await bootOnSky(tester, seeded: true);
    await crossVeils(tester);

    expect(find.text('LE CIEL ATTEND TON ÉCHO — DÉMO'), findsNothing);
    expect(
      find.textContaining(RegExp(r'^[1-9]\d* ÉCHOS — DÉMO$')),
      findsOneWidget,
      reason: 'the readable ether is counted, never invited over',
    );
  });

  testWidgets('while the first gaze travels, the line says only the mode', (
    tester,
  ) async {
    // An ether that answers slowly: the eye holds nothing yet.
    await bootOnSky(
      tester,
      seeded: false,
      latency: const Duration(seconds: 20),
    );
    await tester.pump(const Duration(seconds: 3));

    expect(find.text('DÉMO'), findsOneWidget,
        reason: 'the mode is legible from the first frame');
    expect(find.text('0 ÉCHOS — DÉMO'), findsNothing);
    expect(find.text('LE CIEL ATTEND TON ÉCHO — DÉMO'), findsNothing,
        reason: 'no invitation to a sky the eye has not seen yet');
    expect(find.textContaining('ÉCHOS'), findsNothing);

    // Let the slow gaze land (its timer must not outlive the test):
    // the sky is known now, and empty — the invitation speaks.
    await tester.pump(const Duration(seconds: 25));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('LE CIEL ATTEND TON ÉCHO — DÉMO'), findsOneWidget);
  });
}
