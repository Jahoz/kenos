// The living sway under « reduce animations » (map_screen.dart, the
// scenery's build): "Ambient parallax calms down (×0.15) but stays alive:
// the ether is not a screenshot."
import { describe, expect, it } from 'vitest';
import { REDUCED_MOTION_SCALE, createTilt } from './tilt';

describe('the living sway under « reduce animations »', () => {
  it('calms to 0.15 and stays alive — never zeroed', () => {
    const calm = createTilt();
    const full = createTilt();
    expect(calm.sensor).toBe(false);
    expect(REDUCED_MOTION_SCALE).toBe(0.15);
    for (const wallMs of [0, 12_345, 60_000, 3_600_000]) {
      const whole = full.update(wallMs, false);
      const damped = calm.update(wallMs, true);
      expect(damped.x).toBeCloseTo(whole.x * REDUCED_MOTION_SCALE, 12);
      expect(damped.y).toBeCloseTo(whole.y * REDUCED_MOTION_SCALE, 12);
    }
    // At a moment the sway is not at its zero crossing, the damped sway is not zero either.
    const whole = full.update(3_000, false);
    const damped = calm.update(3_000, true);
    expect(Math.abs(whole.x)).toBeGreaterThan(0.1);
    expect(Math.abs(damped.x)).toBeGreaterThan(0.015);
  });

  it('a flag that turns back restores the whole sway at once', () => {
    const tilt = createTilt();
    const damped = tilt.update(10_000, true);
    const whole = tilt.update(10_000, false);
    expect(whole.x).toBeCloseTo(damped.x / REDUCED_MOTION_SCALE, 12);
    expect(whole.y).toBeCloseTo(damped.y / REDUCED_MOTION_SCALE, 12);
  });
});
