// sky3d parity probe: prints, as one JSON line, what the PRODUCT's laws
// say for fixed inputs. parity/check.mjs replays the same inputs through
// src/laws.js and refuses any drift. Run from the repo root:
//   flutter test poc/sky3d/parity/dart_probe_test.dart | node poc/sky3d/parity/check.mjs
import 'dart:convert';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:kenos/core/heavens/heavens.dart';
import 'package:kenos/core/utils/parallax_math.dart';
import 'package:kenos/features/constellations/domain/constellation_figure.dart';
import 'package:kenos/features/constellations/domain/note_phrase.dart';
import 'package:kenos/features/cosmic_map/application/deep_field.dart';
import 'package:kenos/features/cosmic_map/application/kenos_system.dart';
import 'package:kenos/features/cosmic_map/application/travel_camera.dart';
import 'package:kenos/features/cosmic_map/application/void_territories.dart';
import 'package:kenos/features/echo/domain/echo.dart';
import 'package:kenos/features/echo/domain/echo_color_theme.dart';
import 'package:kenos/features/frequencies/domain/kenos_wave.dart';
import 'package:kenos/features/frequencies/domain/spatial_wave_math.dart';

void main() {
  test('sky3d parity probe', () {
    final at = DateTime.utc(2026, 12, 28, 12);
    final probes = [
      ('11111111-2222-4333-8444-555555555555', EchoColorTheme.teal, 0, DateTime.utc(2026, 12, 1, 9)),
      ('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', EchoColorTheme.indigo, 0, DateTime.utc(2026, 12, 1, 9, 4)),
      ('0f0f0f0f-1e1e-4d2d-8c3c-4b5b6a7b8b9b', EchoColorTheme.lumen, 0, DateTime.utc(2026, 11, 30)),
      ('deadbeef-cafe-4ba0-8d00-feedfacefeed', EchoColorTheme.teal, 2, DateTime.utc(2026, 12, 20, 18, 30)),
      ('12345678-9abc-4def-8012-3456789abcde', EchoColorTheme.indigo, 3, DateTime.utc(2026, 12, 10, 6, 15)),
      ('ffffffff-0000-4000-8000-000000000001', EchoColorTheme.lumen, 0, DateTime.utc(2026, 12, 27, 23, 59)),
    ];
    final echoes = [
      for (final (id, theme, momentum, createdAt) in probes)
        Echo(
          id: id,
          coordX: 0.5,
          coordY: 0.5,
          coordZ: 0.5,
          theme: theme,
          createdAt: createdAt,
          momentum: momentum,
        ),
    ];

    final occupied = <Offset>[];
    final resting = <List<double>>[];
    for (final p in const [Offset(0.1, 0.1), Offset(0.9, 0.62), Offset(-0.1, -0.1)]) {
      final q = KenosSystem.resolveResting(p, occupied: occupied);
      occupied.add(q);
      resting.add([q.dx, q.dy]);
    }

    final out = {
      'at': at.millisecondsSinceEpoch,
      'planets': [
        for (var i = 0; i < 3; i++) Heavens.planetPosition(i, at).pair,
      ],
      'wanderers': [
        for (var i = 0; i < Heavens.wandererCount; i++)
          Heavens.wandererPosition(i, at).pair,
      ],
      'echoes': [
        for (final echo in echoes)
          {
            'id': echo.id,
            'wire': echo.theme.wire,
            'createdAt': echo.createdAt.millisecondsSinceEpoch,
            'momentum': echo.momentum,
            'hash': echo.id.hashCode,
            'moon': Heavens.ridesAMoon(echo.createdAt),
            'aphelion': KenosSystem.orbitAphelion(echo, at),
            'eccentricity': KenosSystem.liaisonEccentricity(echo),
            'position': KenosSystem.echoPosition(echo, at).pair,
            'body': echo.momentum > 0
                ? KenosSystem.blackHole.pair
                : (Heavens.ridesAMoon(echo.createdAt)
                      ? Heavens.wandererPosition(
                          (echo.id.hashCode >> 7) % Heavens.wandererCount,
                          at,
                        )
                      : Heavens.planetPosition(echo.theme.skyPlanetIndex, at))
                  .pair,
          },
      ],
      'resting': resting,
      'reception': [
        for (final star in const [Offset(0.56, 0.5), Offset(0.6, 0.5), Offset(0.7, 0.5)])
          ParallaxMath.receptionIntensity(eye: const Offset(0.5, 0.5), star: star),
      ],
      'territories': [
        for (final p in const [Offset(0.5, 0.5), Offset(0.8, 0.5), Offset(1.3, 0.5)])
          VoidTerritories.territoryAt(p).name,
      ],
      'presence': [
        for (final p in const [Offset(0.5, 0.5), Offset(1.5, 0.5), Offset(3, 0.5)])
          ParallaxMath.etherPresence(p),
      ],
      'zoomFloor': [TravelCamera.zoomFloorFor(const Size(390, 844)), TravelCamera.zoomFloorFor(const Size(1280, 800))],
      'calm': [ParallaxMath.parallaxCalm(0.9), ParallaxMath.parallaxCalm(4), ParallaxMath.parallaxCalm(8)],
      'drift': ParallaxMath.driftZ(sentAt: at.subtract(const Duration(hours: 5)), now: at),
      'drone': [VoidTerritories.droneFactor(0.1), VoidTerritories.droneFactor(0.45), VoidTerritories.droneFactor(0.9)],
      'spatial': [
        SpatialWaveMath.panFor(0.6, 0.5),
        SpatialWaveMath.panFor(1.0, 0.5),
        SpatialWaveMath.gainFor(0.1),
        SpatialWaveMath.gainFor(0.5),
      ],
      'dust': [
        for (final mote in deepFieldDust(0).take(3)) [mote.at.dx, mote.at.dy, mote.radius, mote.alpha],
      ],
      // The breath's compass (V3.30): the hour on a clock face.
      'clock': [
        for (final d in const [
          Offset(0, -1),
          Offset(1, 0),
          Offset(0, 1),
          Offset(-1, 0),
          Offset(0.3, -1),
          Offset(1, -0.6),
          Offset(-2, 0.5),
          Offset(0.1, 0.05),
          Offset(-3, -7),
          Offset(0.02, 1),
          Offset(-0.4, -1),
          Offset(5, -0.2),
        ])
          ParallaxMath.clockDirection(d),
      ],
      // The Exquisite Corpse: the figure the id signs, and the phrase.
      'figure': [
        for (final (id, _, _, _) in probes)
          for (final target in const [4, 6, 7])
            [
              for (var k = 0; k < target; k++)
                ConstellationFigure.starAt(k, target: target, id: id).pair,
            ],
      ],
      'notes': [
        for (final y in const [0.0, 0.049, 0.05, 0.5, 0.999, 1.0]) WaveMath.noteForY(y),
      ],
      'phrases': [
        for (final raw in const [
          '{"n":[3,7,12,19],"d":[500,300.5,119,4001]}',
          '{"n":[0],"d":[]}',
          '{"n":[2,4],"d":["x",null]}',
          '{"n":[],"d":[]}',
          '{"n":[20],"d":[]}',
          '{"n":[1,2,3,4,5,6,7,8,9],"d":[]}',
          '{"d":[1]}',
          'une ligne de poème',
        ])
          NotePhrase.tryParse(raw)?.holds ?? const [-1],
      ],
    };
    // ignore: avoid_print
    print('PARITY ${jsonEncode(out)}');
  });
}

extension on Offset {
  List<double> get pair => [dx, dy];
}
