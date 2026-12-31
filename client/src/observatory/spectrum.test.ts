import { describe, expect, it } from 'vitest';
import type { DailyPoint } from './metrics';
import { SPECTRUM_DEFAULT_LAYER, SPECTRUM_LAYERS, spectrumAnchors, spectrumAria, spectrumBars, spectrumLayerOf, spectrumScale } from './spectrum';

function day(stamp: string, patch: Partial<DailyPoint>): DailyPoint {
  return {
    day: stamp,
    launched: 0,
    consumed: 0,
    rebound: 0,
    traces: 0,
    reports: 0,
    corpsesSeeded: 0,
    corpsesClosed: 0,
    lines: 0,
    newUsers: 0,
    activeReaders: 0,
    salonsSeeded: 0,
    corpsesReported: 0,
    corpsesRetracted: 0,
    vestigesPublished: 0,
    braisesPassed: 0,
    ...patch,
  };
}

// The Dart's own fake sky: corpses seeded 2, closed 1.
const fake = Array.from({ length: 30 }, (_, i) => day(`2026-09-${String((i % 28) + 1).padStart(2, '0')}`, { launched: 10 + (i % 7), consumed: 8 + (i % 5), rebound: 2, traces: 3, corpsesSeeded: 2, corpsesClosed: 1, newUsers: 5, activeReaders: 6 }));

describe('the Spectre', () => {
  it('has four breaths, each carrying its own pair of counters and colors', () => {
    expect(SPECTRUM_LAYERS.map((layer) => [layer.label, layer.firstLabel, layer.secondLabel])).toEqual([
      ['ÉCHOS', 'semés', 'lus'],
      ['SOUFFLES', 'renaissances', 'traces'],
      ['CADAVRES', 'semés', 'fermés'],
      ['VOYAGEURS', 'naissances', 'lecteurs'],
    ]);
    const point = day('d', { launched: 10, consumed: 9, rebound: 1, traces: 3, corpsesSeeded: 2, corpsesClosed: 1, newUsers: 5, activeReaders: 6 });
    expect(SPECTRUM_LAYERS.map((layer) => [layer.first(point), layer.second(point)])).toEqual([
      [10, 9],
      [1, 3],
      [2, 1],
      [5, 6],
    ]);
    // ROSE stays reserved for destruction.
    expect(SPECTRUM_LAYERS.some((layer) => layer.firstColor === 0xf43f5e || layer.secondColor === 0xf43f5e)).toBe(false);
    expect(SPECTRUM_DEFAULT_LAYER.id).toBe('echoes');
    expect(spectrumLayerOf('corpses').label).toBe('CADAVRES');
    expect(spectrumLayerOf('nope')).toBe(SPECTRUM_DEFAULT_LAYER);
  });

  it('scales to the window’s tallest bar, never below one', () => {
    expect(spectrumScale([], SPECTRUM_DEFAULT_LAYER)).toBe(1);
    expect(spectrumScale([day('a', {})], SPECTRUM_DEFAULT_LAYER)).toBe(1);
    expect(spectrumScale(fake, SPECTRUM_DEFAULT_LAYER)).toBe(16);
    expect(spectrumScale(fake, spectrumLayerOf('corpses'))).toBe(2);
  });

  it('draws two bars a day, a quarter of the slot each — a zero none', () => {
    const series = [day('a', { launched: 10, consumed: 5 }), day('b', {})];
    const bars = spectrumBars(series, SPECTRUM_DEFAULT_LAYER, 200, 100);
    expect(bars).toEqual([
      { x: 23, y: 0, width: 26, height: 100, side: 'first' },
      { x: 51, y: 50, width: 26, height: 50, side: 'second' },
    ]);
    // Ninety days in 508 pixels: a slot of 5.6, bars of 1.46 — never
    // under one pixel.
    const many = Array.from({ length: 90 }, (_, i) => day(`d${i}`, { launched: 1 + (i % 3), consumed: 1 }));
    const thin = spectrumBars(many, SPECTRUM_DEFAULT_LAYER, 508, 110);
    expect(thin).toHaveLength(180);
    expect(thin.every((bar) => bar.width >= 1)).toBe(true);
    expect(spectrumBars([], SPECTRUM_DEFAULT_LAYER, 200, 100)).toEqual([]);
    expect(spectrumBars(series, SPECTRUM_DEFAULT_LAYER, 0, 100)).toEqual([]);
  });

  it('anchors the window with MM-DD at both ends; nothing over an empty sky', () => {
    expect(spectrumAnchors([day('2026-12-01', {}), day('2026-12-30', {})])).toEqual({ first: '12-01', last: '12-30' });
    expect(spectrumAnchors([day('short', {})])).toEqual({ first: 'short', last: 'short' });
    expect(spectrumAnchors([])).toBeNull();
  });

  it('tells the screen reader what it drew', () => {
    expect(spectrumAria(fake, SPECTRUM_DEFAULT_LAYER)).toBe('Spectre échos sur 30 jours : jusqu\'à 16 semés et 12 lus par jour.');
    expect(spectrumAria(fake, spectrumLayerOf('corpses'))).toBe('Spectre cadavres sur 30 jours : jusqu\'à 2 semés et 1 fermés par jour.');
  });
});
