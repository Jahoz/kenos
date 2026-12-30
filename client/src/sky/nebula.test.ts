// The hearth — home seen from the far country (background_painters.dart,
// NebulaPainter, V3.63): a compass clamped to the rim, three even stops,
// the glow of the distance; and the veils that die with it.
import { describe, expect, it } from 'vitest';
import { etherPresence } from './laws';
import { HEARTH_INDIGO_ALPHA, HEARTH_MIN_GLOW, HEARTH_RIM, HEARTH_TEAL_ALPHA, hearthAlphaAt, hearthGlowOf, hearthRim, nebulaDressing } from './nebula';

describe('the hearth — home seen from the far country', () => {
  it('is a compass clamped to the rim: never nearer the frame’s edge than 0.14', () => {
    expect(hearthRim(0.5)).toBe(0.5);
    expect(hearthRim(-3)).toBe(HEARTH_RIM);
    expect(hearthRim(0.02)).toBe(HEARTH_RIM);
    expect(hearthRim(1.4)).toBe(0.86);
  });

  it('glows with the distance — nothing at home, whole in the far country', () => {
    expect(hearthGlowOf(1)).toBe(0);
    expect(hearthGlowOf(0.3)).toBeCloseTo(0.7, 10);
    expect(hearthGlowOf(0.06)).toBeCloseTo(0.94, 10);
    expect(hearthGlowOf(1.2)).toBe(0);
    // Where the ether is present, no hearth: the known ether's own law.
    expect(hearthGlowOf(etherPresence({ x: 0.5, y: 0.5 }))).toBe(0);
    expect(hearthGlowOf(etherPresence({ x: 0.5, y: 0.5 + 0.79 }))).toBe(0);
    // Past the lit band, the hearth wakes past the painter's floor — whole
    // at the far corner of the traversable sky ([-0.6, 1.6]², dérive 7).
    expect(hearthGlowOf(etherPresence({ x: 0.5, y: 0.5 + 0.9 }))).toBeGreaterThan(HEARTH_MIN_GLOW);
    expect(hearthGlowOf(etherPresence({ x: 1.6, y: 1.6 }))).toBeGreaterThan(0.9);
    expect(hearthGlowOf(etherPresence({ x: 1.6, y: 0.5 }))).toBeCloseTo(0.33, 2);
  });

  it('wears three even stops — the teal at 0.16, the indigo at 0.09, nothing at the rim', () => {
    expect(HEARTH_TEAL_ALPHA).toBe(0.16);
    expect(HEARTH_INDIGO_ALPHA).toBe(0.09);
    expect(hearthAlphaAt(0)).toBe(HEARTH_TEAL_ALPHA);
    expect(hearthAlphaAt(0.25)).toBeCloseTo(0.125, 12);
    expect(hearthAlphaAt(0.5)).toBe(HEARTH_INDIGO_ALPHA);
    expect(hearthAlphaAt(0.75)).toBeCloseTo(0.045, 12);
    expect(hearthAlphaAt(1)).toBe(0);
    expect(hearthAlphaAt(1.5)).toBe(0);
    expect(hearthAlphaAt(-1)).toBe(HEARTH_TEAL_ALPHA);
  });

  it('undresses the veils with the distance — the far country is not decorated', () => {
    expect(nebulaDressing(1)).toBe(1);
    expect(nebulaDressing(0)).toBeCloseTo(0.2, 12);
    expect(nebulaDressing(0.5)).toBeCloseTo(0.6, 12);
  });
});
