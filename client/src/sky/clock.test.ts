// The sky's clock is the wall (map_screen.dart: DateTime.now() at every
// orbit tick) — never a count of frames.
import { describe, expect, it } from 'vitest';
import { createSkyClock } from './clock';

describe('the sky’s clock', () => {
  it('reads the wall, whoever paints: no frame, still the true time', () => {
    let wall = 1_000;
    const clock = createSkyClock(1_798_459_200_000, () => wall);
    expect(clock.now()).toBe(1_798_459_200_000);
    // The tab stayed in the background for half an hour: nothing ticked.
    wall += 1_800_000;
    expect(clock.now()).toBe(1_798_459_200_000 + 1_800_000);
    wall += 250;
    expect(clock.now()).toBe(1_798_459_200_000 + 1_800_250);
  });

  it('speaks whole milliseconds, as Date.now() does — ridesAMoon wants integers', () => {
    const clock = createSkyClock(1_798_459_200_000.7, () => 12.9);
    expect(Number.isInteger(clock.now())).toBe(true);
    expect(clock.now()).toBe(1_798_459_200_000);
  });

  it('never runs backwards', () => {
    let wall = 500;
    const clock = createSkyClock(1_000, () => wall);
    expect(clock.now()).toBe(1_000);
    wall = 120;
    expect(clock.now()).toBe(1_000);
  });
});
