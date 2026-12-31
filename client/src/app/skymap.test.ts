// The CARTE's law against the Flutter sheet's (sky_map_sheet.dart: named
// bodies carry generous hit zones, anchors first, then the wanderers; the
// card's measures, the resting field, the lanes, the touch and the names).
import { describe, expect, it } from 'vitest';
import { BLACK_HOLE, BLACK_HOLE_EXCLUSION, POLARIS, WANDERER_COUNT, planetPosition, wandererPosition } from '../sky/laws';
import { BODIES, WANDERERS } from '../sky/tokens';
import { BODY_HIT_RADIUS, FIELD_CLEARANCE, FIELD_COUNT, FIELD_SEED, SHEET_WIDTH, bodyAtPoint, bodyReach, bodySpot, bodyUnder, diagramPoint, labelSpot, laneRadiusOf, mapTarget, restingField, sheetWidthFor, wandererRingRadius } from './skymap';

const NOW_MS = 1_800_000_000_000;

const near = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => Math.hypot(a.x - b.x, a.y - b.y) < 1e-9;

describe('the tap on the map', () => {
  it('the zones are generous — 0.07 sky units, as the product keeps them', () => {
    expect(BODY_HIT_RADIUS).toBe(0.07);
  });

  it('a tap on a named body travels to the body, at its exact place', () => {
    for (let index = 0; index < BODIES.length; index += 1) {
      const body = planetPosition(index, NOW_MS);
      expect(mapTarget({ x: body.x + 0.03, y: body.y - 0.02 }, NOW_MS)).toEqual(body);
    }
    for (let index = 0; index < WANDERERS.length; index += 1) {
      const body = wandererPosition(index, NOW_MS);
      expect(mapTarget({ x: body.x - 0.04, y: body.y }, NOW_MS)).toEqual(body);
    }
  });

  it('the edge of the zone lands on the body; past it, on the finger', () => {
    const moon = planetPosition(BODIES.findIndex((body) => body.name === 'LA LUNE'), NOW_MS);
    const justInside = BODY_HIT_RADIUS - 0.001;
    const justOutside = BODY_HIT_RADIUS + 0.001;
    // Another body may own the point past the zone: the map then lands on that one.
    const outside = { x: moon.x + justOutside, y: moon.y };
    const owner = bodyUnder(outside, NOW_MS);
    expect(near(mapTarget({ x: moon.x + justInside, y: moon.y }, NOW_MS), moon)).toBe(true);
    expect(near(mapTarget(outside, NOW_MS), owner === null ? outside : owner.at)).toBe(true);
  });

  it('a tap on the void travels to the point itself', () => {
    let found: { x: number; y: number } | null = null;
    for (let x = -0.3; found === null && x <= 1.3; x += 0.05) {
      for (let y = -0.3; found === null && y <= 1.3; y += 0.05) {
        const point = { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
        if (bodyUnder(point, NOW_MS) === null) found = point;
      }
    }
    if (found === null) throw new Error('The sky at this hour has no void left.');
    expect(mapTarget(found, NOW_MS)).toEqual(found);
    expect(bodyUnder(found, NOW_MS)).toBeNull();
  });

  it('the body under a point is named — the pointer says what the finger will hit', () => {
    const venus = BODIES.findIndex((body) => body.name === 'VÉNUS');
    const body = planetPosition(venus, NOW_MS);
    expect(bodyUnder(body, NOW_MS)).toEqual({ at: body, name: 'VÉNUS' });
    const pluton = wandererPosition(0, NOW_MS);
    expect(bodyUnder(pluton, NOW_MS)?.name).toBe(WANDERERS[0]);
  });
});

describe('the sheet against the Flutter\u2019s (sky_map_sheet.dart)', () => {
  it('the card is the Dart\u2019s width — 380 on a phone, 460 from 700 px (V3.44)', () => {
    expect(sheetWidthFor(390)).toBe(380);
    expect(sheetWidthFor(699)).toBe(380);
    expect(sheetWidthFor(700)).toBe(460);
    expect(sheetWidthFor(1280)).toBe(460);
    expect(SHEET_WIDTH).toEqual({ phone: 380, wide: 460 });
  });

  it('the resting field is the Dart\u2019s — thirty-four tries of one seed, none in the heart\u2019s exclusion', () => {
    const field = restingField();
    expect(FIELD_SEED).toBe(104729);
    expect(FIELD_COUNT).toBe(34);
    expect(field.length).toBeLessThan(FIELD_COUNT);
    expect(field.length).toBeGreaterThan(15);
    for (const point of field) {
      expect(point.x).toBeGreaterThanOrEqual(0.06);
      expect(point.x).toBeLessThanOrEqual(0.94);
      expect(point.y).toBeGreaterThanOrEqual(0.06);
      expect(point.y).toBeLessThanOrEqual(0.94);
      expect(Math.hypot(point.x - BLACK_HOLE.x, point.y - BLACK_HOLE.y)).toBeGreaterThanOrEqual(BLACK_HOLE_EXCLUSION + FIELD_CLEARANCE);
    }
    // Deterministic: the same seed gives the same points on every device; another seed, others.
    expect(restingField()).toEqual(field);
    expect(restingField(7)).not.toEqual(field);
  });

  it('the lanes drawn are the ones the bodies ride', () => {
    expect(laneRadiusOf(0)).toBe(0.42);
    expect(laneRadiusOf(1)).toBe(0.72);
    for (const nowMs of [0, 1_800_000_000_000, 1_800_0690_000, 1_801_200_000_000]) {
      for (const index of [0, 1]) {
        const at = planetPosition(index, nowMs);
        expect(Math.hypot(at.x - BLACK_HOLE.x, at.y - BLACK_HOLE.y)).toBeCloseTo(laneRadiusOf(index), 10);
      }
    }
  });

  it('the wanderers\u2019 rings sit where the wanderers fly — the plan\u2019s dérive 9, not the product\u2019s 0.55', () => {
    for (const nowMs of [0, 1_800_000_000_000, 1_803_600_000_000]) {
      for (let index = 0; index < WANDERER_COUNT; index += 1) {
        const at = wandererPosition(index, nowMs);
        expect(Math.hypot(at.x - 0.5, at.y - 0.5)).toBeCloseTo(wandererRingRadius(index), 10);
      }
    }
    for (let index = 0; index < WANDERER_COUNT; index += 1) {
      expect(wandererRingRadius(index)).toBeGreaterThanOrEqual(0.98);
      expect(wandererRingRadius(index)).not.toBe(0.55 + 0.05 * (index % 3));
    }
  });

  it('a touch over the square is the Dart\u2019s own division — the finger over the side', () => {
    expect(diagramPoint(157, 0, 314)).toEqual({ x: 0.5, y: 0 });
    expect(diagramPoint(0, 314, 314)).toEqual({ x: 0, y: 1 });
    expect(diagramPoint(314, 314, 314)).toEqual({ x: 1, y: 1 });
    expect(diagramPoint(78.5, 235.5, 314)).toEqual({ x: 0.25, y: 0.75 });
  });

  it('a name never leaves the square — Polaris, beyond the corner, is named inside it', () => {
    // A body in the open keeps the Dart\u2019s offset: five right, three up.
    expect(labelSpot({ x: 0.5, y: 0.5 }, 314, 47)).toEqual({ x: 162, y: 154 });
    // Polaris holds (−0.10, −0.10): its name is held at the square\u2019s margin.
    expect(labelSpot({ x: -0.1, y: -0.1 }, 314, 57)).toEqual({ x: 2, y: 2 });
    // A body at the far corner: its name ends inside, not past the edge.
    const far = labelSpot({ x: 0.99, y: 0.99 }, 314, 47);
    expect(far.x + 47).toBeLessThanOrEqual(312);
    expect(far.y + 14).toBeLessThanOrEqual(312);
  });

  it('the heart\u2019s centre is nobody\u2019s — a touch there departs nowhere', () => {
    for (const nowMs of [0, 600_000, 1_800_000_000_000, 1_800_000_000_000 + 123_456]) {
      expect(bodyUnder({ x: 0.5, y: 0.5 }, nowMs)).toBeNull();
      expect(bodyAtPoint({ x: 0.5, y: 0.5 }, 314, nowMs)).toBeNull();
    }
  });

  it('Vénus and Polaris never enter the square — the hublot points them at its edge, in their direction', () => {
    // A full lap of Vénus: never inside the [0,1] square (her lane is 0.72, the square\u2019s half is 0.5).
    let inside = 0;
    for (let step = 0; step < 360; step += 1) {
      const at = planetPosition(1, 1_800_000_000_000 + step * 33_334);
      if (at.x >= 0 && at.x <= 1 && at.y >= 0 && at.y <= 1) inside += 1;
    }
    expect(inside).toBe(0);
    expect(POLARIS.x).toBeLessThan(0);
    // Inside: the body\u2019s own place.
    expect(bodySpot({ x: 0.5, y: 0.5 }, 314)).toEqual({ x: 157, y: 157 });
    const open = bodySpot({ x: 0.3, y: 0.7 }, 314);
    expect(open.x).toBeCloseTo(94.2, 10);
    expect(open.y).toBeCloseTo(219.8, 10);
    // Polaris: the north corner\u2019s mark, four pixels in.
    expect(bodySpot(POLARIS, 314)).toEqual({ x: 4, y: 4 });
    // Beyond the right edge: the mark sits on that edge, at the body\u2019s height.
    const mark = bodySpot({ x: 1.2, y: 0.5 }, 314);
    expect(mark.x).toBe(310);
    expect(mark.y).toBeCloseTo(157, 10);
    // Past a corner: the mark leaves the centre toward the body.
    expect(bodySpot({ x: 1.4, y: 1.4 }, 314)).toEqual({ x: 310, y: 310 });
    // Every body of the sky has its mark inside the square, at any hour.
    for (const nowMs of [0, 1_800_000_000_000, 1_801_000_000_000]) {
      const spots = [...BODIES.keys()].map((index) => bodySpot(planetPosition(index, nowMs), 314)).concat([...WANDERERS.keys()].map((index) => bodySpot(wandererPosition(index, nowMs), 314)));
      for (const spot of spots) {
        expect(spot.x).toBeGreaterThanOrEqual(4);
        expect(spot.x).toBeLessThanOrEqual(310);
        expect(spot.y).toBeGreaterThanOrEqual(4);
        expect(spot.y).toBeLessThanOrEqual(310);
      }
    }
  });

  it('a body\u2019s zone is the Dart\u2019s on a wide hublot, and never under a 44 px target', () => {
    expect(bodyReach(1000)).toBeCloseTo(70, 10);
    expect(bodyReach(420)).toBeCloseTo(29.4, 10);
    expect(bodyReach(314)).toBe(22);
    expect(bodyReach(250)).toBe(22);
    expect(bodyReach(100)).toBe(22);
    expect(bodyReach(314) * 2).toBe(BODY_HIT_RADIUS * 314 > 22 ? BODY_HIT_RADIUS * 314 * 2 : 44);
  });

  it('the edge mark answers the finger — Polaris, beyond the corner, departs from its mark', () => {
    const size = 314;
    const touch = { x: 4 / size, y: 4 / size };
    // Nobody by the Dart\u2019s own zones: the corner is far from every true place.
    expect(bodyUnder(touch, NOW_MS)).toBeNull();
    // Polaris by the mark.
    const found = bodyAtPoint(touch, size, NOW_MS);
    expect(found?.name).toBe('POLARIS');
    expect(found?.at).toEqual(POLARIS);
    // LA LUNE inside the square: her own place, as the Dart has it.
    const moon = planetPosition(0, NOW_MS);
    expect(bodyAtPoint(moon, size, NOW_MS)?.name).toBe('LA LUNE');
    // A touch beside the void stays nobody\u2019s.
    expect(bodyAtPoint({ x: 0.25, y: 0.5 }, size, NOW_MS)?.name ?? null).not.toBe('POLARIS');
  });

  it('the seven names are the Dart\u2019s, in its order — three anchors, four wanderers', () => {
    expect(BODIES.map((body) => body.name)).toEqual(['LA LUNE', 'VÉNUS', 'POLARIS']);
    expect([...WANDERERS]).toEqual(['PLUTON', 'TRITON', 'EUROPE', 'TITAN']);
    expect(BODIES.length + WANDERERS.length).toBe(7);
  });
});
