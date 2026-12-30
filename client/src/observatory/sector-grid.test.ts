import { describe, expect, it } from 'vitest';
import { sectorAria, sectorHeat, sectorWarmth } from './sector-grid';

describe('the Grille des secteurs', () => {
  it('keeps an empty cell near-invisible and warms a full one to bright indigo', () => {
    expect(sectorWarmth(0, 18)).toBe(0.04);
    expect(sectorWarmth(18, 18)).toBeCloseTo(0.8, 10);
    expect(sectorWarmth(7, 18)).toBeCloseTo(0.14 + (0.66 * 7) / 18, 10);
    // Above the culling cap the cell saturates.
    expect(sectorWarmth(48, 18)).toBe(0.85);
    expect(sectorWarmth(1, 0)).toBeCloseTo(0.8, 10);
  });

  it('maps the sky’s pressure cell by cell, row by row', () => {
    const heat = sectorHeat([
      { x: 3, y: 4, count: 18 },
      { x: 5, y: 2, count: 7 },
    ]);
    expect(heat.size).toBe(8);
    expect(heat.alphas).toHaveLength(64);
    expect(heat.busiest).toBe(18);
    expect(heat.alphas[4 * 8 + 3]).toBeCloseTo(0.8, 10);
    expect(heat.alphas[2 * 8 + 5]).toBeCloseTo(0.14 + (0.66 * 7) / 18, 10);
    expect(heat.alphas.filter((alpha) => alpha === 0.04)).toHaveLength(62);
    expect(sectorAria(heat)).toBe('Grille des secteurs : le secteur le plus dense porte 18 échos.');
  });

  it('leaves a negative index invisible — the sky beyond the square waits for the backend wave', () => {
    const heat = sectorHeat([
      { x: -1, y: 2, count: 7 },
      { x: 2, y: -3, count: 9 },
      { x: 1.5, y: 2, count: 9 },
    ]);
    expect(heat.size).toBe(8);
    expect(heat.busiest).toBe(0);
    expect(heat.alphas.every((alpha) => alpha === 0.04)).toBe(true);
  });

  it('grows to the widest index the ether names, and keeps a repeated cell’s last count', () => {
    const heat = sectorHeat([
      { x: 9, y: 3, count: 4 },
      { x: 2, y: 2, count: 1 },
      { x: 2, y: 2, count: 8 },
      { x: 2, y: 2, count: -3 },
    ]);
    expect(heat.size).toBe(10);
    expect(heat.alphas).toHaveLength(100);
    expect(heat.alphas[3 * 10 + 9]).toBeCloseTo(0.14 + (0.66 * 4) / 4, 10);
    expect(heat.busiest).toBe(4);
    // A negative count is no pressure at all.
    expect(heat.alphas[2 * 10 + 2]).toBe(0.04);
  });

  it('is an even, cold grid under an empty sky', () => {
    const heat = sectorHeat([]);
    expect(heat.size).toBe(8);
    expect(heat.busiest).toBe(0);
    expect(heat.alphas.every((alpha) => alpha === 0.04)).toBe(true);
  });
});
