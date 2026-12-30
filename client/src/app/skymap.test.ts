// The CARTE's law against the Flutter sheet's (sky_map_sheet.dart: named
// bodies carry generous hit zones, anchors first, then the wanderers).
import { describe, expect, it } from 'vitest';
import { planetPosition, wandererPosition } from '../sky/laws';
import { BODIES, WANDERERS } from '../sky/tokens';
import { BODY_HIT_RADIUS, bodyUnder, mapTarget } from './skymap';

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
