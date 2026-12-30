// The hold's rings (ring_painters.dart, parallax_math.dart): the box a
// star shares with its charge ring, the ring's radius, the sweep the arc
// wears, and the keyboard's mark at the box's own radius.
import { describe, expect, it } from 'vitest';
import {
  HOLD_ARC_SLICES,
  arcPath,
  arcPoint,
  cssFade,
  holdRingRadiusPx,
  rgbOf,
  starBoxPx,
  sweepColor,
} from './hold-ring';

const TEAL_CYAN = 0x22d3ee; // the teal theme's halo

describe('the box a star shares with its charge ring', () => {
  it('is 22 + 42 z — parallax_math.dart, starDiameter (V3.29)', () => {
    expect(starBoxPx(0)).toBe(22);
    expect(starBoxPx(0.5)).toBe(43);
    expect(starBoxPx(1)).toBe(64);
    // The V4's old law: the core × 1.9 — at the surface, 11.5 × 1.9 = 21.85 of radius.
    expect(holdRingRadiusPx(starBoxPx(1))).toBe(30);
    expect(holdRingRadiusPx(starBoxPx(0))).toBe(9);
  });

  it('keeps the Dart proportions against the core — 4.5 + 7 z', () => {
    for (const depth of [0.05, 0.3, 0.6, 1]) {
      const core = 4.5 + 7 * depth;
      const ratio = holdRingRadiusPx(starBoxPx(depth)) / core;
      expect(ratio).toBeGreaterThan(2);
      expect(ratio).toBeLessThan(2.8);
    }
  });
});

describe('the sweep the charged arc wears', () => {
  it('reads the halo faint at the start, itself at the half, white at the end', () => {
    expect(sweepColor(TEAL_CYAN, 0)).toBe('rgba(34, 211, 238, 0.150)');
    expect(sweepColor(TEAL_CYAN, 0.25)).toBe('rgba(34, 211, 238, 0.575)');
    expect(sweepColor(TEAL_CYAN, 0.5)).toBe('rgba(34, 211, 238, 1)');
    expect(sweepColor(TEAL_CYAN, 0.75)).toBe('rgba(145, 233, 247, 1)');
    expect(sweepColor(TEAL_CYAN, 1)).toBe('rgba(255, 255, 255, 1)');
    expect(sweepColor(TEAL_CYAN, 0.999)).toBe('rgba(255, 255, 255, 1)');
  });

  // HoldRingPainter turns its sweep twice by a quarter: its letter has the
  // tip dim again over the last quarter of the charge. The client keeps the
  // painter's word — the gradient along the fill, never back.
  it('brightens all the way: the tip never dims while the charge completes', () => {
    const alphaOf = (fraction: number): number => {
      const css = sweepColor(TEAL_CYAN, fraction);
      return css.startsWith('rgba(34, 211, 238') ? Number.parseFloat(css.split(',')[3]!) : 1;
    };
    let last = 0;
    for (let step = 0; step <= 100; step += 1) {
      const alpha = alphaOf(step / 100);
      expect(alpha).toBeGreaterThanOrEqual(last);
      last = alpha;
    }
    expect(last).toBe(1);
  });

  it('fades a colour as the Dart does', () => {
    const { r, g, b } = rgbOf(TEAL_CYAN);
    expect(cssFade(TEAL_CYAN, 0.15)).toBe(`rgba(${r}, ${g}, ${b}, 0.150)`);
  });
});

describe('the arc, clockwise from the top', () => {
  it('starts at the top, passes the right, closes on itself', () => {
    const top = arcPoint(50, 50, 50, 0);
    expect(top.x).toBeCloseTo(50, 8);
    expect(top.y).toBeCloseTo(0, 8);
    const right = arcPoint(50, 50, 50, Math.PI / 2);
    expect(right.x).toBeCloseTo(100, 8);
    expect(right.y).toBeCloseTo(50, 8);
    expect(arcPath(50, 50, 50, 0, Math.PI / 2)).toBe('M 50.000 0.000 A 50 50 0 0 1 100.000 50.000');
    // Past a half-turn the arc takes the long way.
    expect(arcPath(50, 50, 50, 0, Math.PI * 1.5)).toContain('A 50 50 0 1 1');
  });

  it('covers the circle in twelve slices of thirty degrees', () => {
    for (let k = 0; k < HOLD_ARC_SLICES; k += 1) {
      const from = (k / HOLD_ARC_SLICES) * Math.PI * 2;
      const to = ((k + 1) / HOLD_ARC_SLICES) * Math.PI * 2;
      const end = arcPoint(50, 50, 50, to);
      expect(arcPath(50, 50, 50, from, to).endsWith(`${end.x.toFixed(3)} ${end.y.toFixed(3)}`)).toBe(true);
    }
  });
});
