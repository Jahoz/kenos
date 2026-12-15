import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kenos/app/kenos_app.dart';
import 'package:kenos/core/constants/app_colors.dart';
import 'package:kenos/core/constants/app_meta.dart';
import 'package:kenos/features/cosmic_map/application/motion_service.dart';
import 'package:kenos/features/echo/data/echo_providers.dart';
import 'package:kenos/features/echo/data/local_echo_repository.dart';

import 'controllers_test.dart' show FakeLocalEchoStore;

/// V3.41 — LES DEUX PORTES: the map's two acts, readable and
/// reachable. The contract pinned here: both doors stand at least
/// 44 px tall (the thumb's law), both sit on OPAQUE fills (the sky
/// never prints through the words), the first door carries the teal
/// light and near-full text, and the corpse's indigo is gone from
/// the gate (it lives on the map, where it has contrast).
void main() {
  Future<void> boot(WidgetTester tester, {bool raiseGates = true}) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    // V3.89 — a signed pact (fake store: under the frozen test clock,
    // the real store's keychain-timeout write would never return).
    final store = FakeLocalEchoStore()..pactVersion = kAubePactVersion;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          bootstrapProvider.overrideWithValue(
            const Bootstrap(supabaseConfigured: false, hasOnboarded: true),
          ),
          echoRepositoryProvider.overrideWith(
            (ref) => LocalEchoRepository.seeded(
              latency: const Duration(milliseconds: 1),
            ),
          ),
          localEchoStoreProvider.overrideWithValue(store),
          tiltProvider.overrideWith((ref) => Stream.value(Tilt.zero)),
        ],
        child: const KenosApp(),
      ),
    );
    await tester.pump(const Duration(seconds: 3));
    for (final gate in ['TOUCHE POUR ENTRER', 'TOUCHE LE VIDE POUR ENTRER']) {
      if (find.text(gate).evaluate().isNotEmpty) {
        await tester.tap(find.text(gate));
        await tester.pump(const Duration(milliseconds: 300));
        await tester.pump(const Duration(milliseconds: 2100));
      }
    }
    // V3.70 — the doors kneel into a pebble at the survey gaze (the
    // opening zoom): raise them through the pebble.
    if (raiseGates) {
      final pebble = find.byKey(const ValueKey('gate-pebble'));
      if (pebble.evaluate().isNotEmpty) {
        await tester.tap(pebble);
        await tester.pump(const Duration(milliseconds: 500));
      }
    }
  }

  BoxDecoration doorDecoration(WidgetTester tester, Key key) {
    final container = find
        .descendant(
          of: find.byKey(key),
          matching: find.byType(Container),
        )
        .first;
    final widget = tester.widget<Container>(container);
    return widget.decoration! as BoxDecoration;
  }

  testWidgets('V3.70 — au survey, les portes se replient en un galet',
      (tester) async {
    await boot(tester, raiseGates: false);

    // The opening gaze (zoom 1.0 < 1.2): the pebble owns the floor,
    // the doors are nowhere — the sky keeps its window.
    expect(find.byKey(const ValueKey('gate-pebble')), findsOneWidget);
    expect(find.byKey(const ValueKey('gate-echo')), findsNothing);
    expect(find.byKey(const ValueKey('gate-constellation')), findsNothing);

    // One tap pins the doors back open.
    await tester.tap(find.byKey(const ValueKey('gate-pebble')));
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.byKey(const ValueKey('gate-echo')), findsOneWidget);
    expect(find.byKey(const ValueKey('gate-pebble')), findsNothing);
  });

  testWidgets('V3.94 — le galet dit son nom, le cercle garde sa place',
      (tester) async {
    await boot(tester, raiseGates: false);

    // The machine label is on the sky now: the circle was wordless to
    // a traveller who had just arrived (external diagnostic, 2026-12-15).
    expect(find.text('OUVRIR LES PORTES'), findsOneWidget);

    final pebble = find.byKey(const ValueKey('gate-pebble'));
    final ring = find
        .descendant(of: pebble, matching: find.byType(Container))
        .first;
    // The ring keeps its size and its place on the gate floor…
    expect(tester.getSize(ring), const Size(46, 46));
    expect(tester.getRect(ring).bottom, tester.getRect(pebble).bottom);
    // …the caption is a breath above it, never below.
    expect(
      tester.getRect(find.text('OUVRIR LES PORTES')).bottom,
      lessThan(tester.getRect(ring).top),
    );
  });

  testWidgets('deux portes, la taille du pouce, des mots opaques',
      (tester) async {
    await boot(tester);

    expect(find.text('FORMULER UN ÉCHO'), findsOneWidget);
    expect(find.text('SEMER UNE CONSTELLATION'), findsOneWidget);

    for (final key in [
      const ValueKey('gate-echo'),
      const ValueKey('gate-constellation'),
    ]) {
      final size = tester.getSize(find.byKey(key));
      expect(size.height, greaterThanOrEqualTo(44),
          reason: 'la porte se tient sous le pouce');
      expect(size.width, greaterThan(180));
      final decor = doorDecoration(tester, key);
      // Opaque: a door is a surface, never a window.
      expect(decor.color!.a, 1.0, reason: 'le ciel n\'imprime pas à travers');
      // And the corpse's muddy indigo is gone from the gates.
      final side = decor.border!.top.color;
      final isTeal =
          side.r == AppColors.teal.r && side.g == AppColors.teal.g;
      final isLight = side.r == AppColors.pureLight.r &&
          side.g == AppColors.pureLight.g;
      expect(isTeal || isLight, isTrue,
          reason: 'les portes parlent teal ou lumière — plus de violet');
    }
  });

  testWidgets('la première porte porte la lumière', (tester) async {
    await boot(tester);

    final first = doorDecoration(tester, const ValueKey('gate-echo'));
    final second =
        doorDecoration(tester, const ValueKey('gate-constellation'));

    // The hierarchy rides LIGHT: the first door glows, the second
    // does not.
    expect(first.boxShadow, isNotEmpty);
    expect(second.boxShadow, isEmpty);

    // And the first door's text is the fuller voice.
    final echoText = tester.widget<Text>(find.text('FORMULER UN ÉCHO'));
    expect(echoText.style!.fontSize, greaterThan(10));
    expect(echoText.style!.color!.a, greaterThan(0.9));
  });

  testWidgets('V3.43 — la disposition : empilées sur téléphone, côte à côte en large',
      (tester) async {
    await boot(tester); // 390×844 — the phone.

    final semer =
        tester.getRect(find.byKey(const ValueKey('gate-constellation')));
    final echo = tester.getRect(find.byKey(const ValueKey('gate-echo')));
    expect(echo.top, greaterThan(semer.bottom),
        reason: 'sur téléphone, la première porte est sous le pouce');

    // The wide window: two doors, side by side — the disposition of
    // a threshold, not a stack.
    tester.view.physicalSize = const Size(1280, 800);
    await tester.pumpWidget(
      tester.widget<ProviderScope>(find.byType(ProviderScope)),
    );
    await tester.pump(const Duration(seconds: 2));
    for (final gate in ['TOUCHE POUR ENTRER', 'TOUCHE LE VIDE POUR ENTRER']) {
      if (find.text(gate).evaluate().isNotEmpty) {
        await tester.tap(find.text(gate));
        await tester.pump(const Duration(milliseconds: 300));
        await tester.pump(const Duration(milliseconds: 2100));
      }
    }
    final semerWide =
        tester.getRect(find.byKey(const ValueKey('gate-constellation')));
    final echoWide = tester.getRect(find.byKey(const ValueKey('gate-echo')));
    expect((semerWide.bottom - echoWide.bottom).abs(), lessThan(1),
        reason: 'côte à côte : posées sur le même sol');
    expect(semerWide.right, lessThan(echoWide.left),
        reason: 'la seconde porte à gauche de la première');
  });
}
