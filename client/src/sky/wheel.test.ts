// The wheel's coalescing (map_screen.dart, V3.22): factors multiply, the
// anchor stays the freshest cursor's, and a closed window starts clean.
import { describe, expect, it } from 'vitest';
import { closeWheel, openWheelWindow, pushWheel, WHEEL_COALESCE_MS } from './wheel';

describe('the wheel\'s window', () => {
  it('the window lasts thirty-two milliseconds — about thirty rebuilds a second', () => {
    expect(WHEEL_COALESCE_MS).toBe(32);
  });

  it('the factors multiply within the window, as the Dart does — a flick of three signals zooms once', () => {
    const batch = openWheelWindow<{ x: number; y: number }>();
    pushWheel(batch, 1.1, { x: 10, y: 20 });
    pushWheel(batch, 1.2, { x: 11, y: 21 });
    pushWheel(batch, 0.9, { x: 12, y: 22 });
    const gathered = closeWheel(batch);
    expect(gathered.factor).toBeCloseTo(1.1 * 1.2 * 0.9, 12);
  });

  it('the anchor is the freshest cursor\'s — never the first signal\'s', () => {
    const batch = openWheelWindow<{ x: number; y: number }>();
    pushWheel(batch, 1.1, { x: 10, y: 20 });
    pushWheel(batch, 1.1, { x: 400, y: 300 });
    expect(closeWheel(batch).anchor).toEqual({ x: 400, y: 300 });
  });

  it('a closed window starts clean — the next window gathers alone', () => {
    const batch = openWheelWindow<string>();
    pushWheel(batch, 2, 'first');
    closeWheel(batch);
    expect(closeWheel(batch)).toEqual({ factor: 1, anchor: null });
    pushWheel(batch, 1.5, 'second');
    expect(closeWheel(batch)).toEqual({ factor: 1.5, anchor: 'second' });
  });

  it('an empty window gathers nothing — no anchor, a factor of one', () => {
    const batch = openWheelWindow<number>();
    expect(closeWheel(batch)).toEqual({ factor: 1, anchor: null });
  });
});
