import { describe, expect, it } from 'vitest';
import { THEMES } from '../sky/tokens';
import type { Echo } from './echo';
import { cull, MAX_PER_SECTOR, sectorIndexOf } from './sector-grid';

// The 8×8 grid the ether and the demo share — read beyond the old
// square since V3.77 (PORT_WEB_V4, dérive 7).

function star(id: string, x: number, y: number, createdAt: number): Echo {
  return {
    id,
    text: null,
    theme: THEMES.TEAL,
    createdAt,
    coordX: x,
    coordY: y,
    coordZ: 1,
    momentum: 0,
    parentId: null,
    isMine: false,
    excerpt: null,
    origin: '',
    media: null,
  };
}

describe('the sector grid beyond the square', () => {
  it('bins a coordinate as the ether bins it — negative past the near shore, the last cell at the far one', () => {
    expect(sectorIndexOf(0.05)).toBe(0);
    expect(sectorIndexOf(0.5)).toBe(4);
    expect(sectorIndexOf(1)).toBe(7);
    expect(sectorIndexOf(1.5)).toBe(7);
    expect(sectorIndexOf(-0.1)).toBe(-1);
    expect(sectorIndexOf(-0.5)).toBe(-4);
  });

  it('two cells beyond the square never share a cell', () => {
    // Twenty-four stars fill the cell (−1, 3); one older star stands in
    // the cell (0, −5). A product of the two indices merged them (−5).
    const dense = Array.from({ length: MAX_PER_SECTOR }, (_, at) => star(`dense-${at}`, -0.05, 0.45, 1000 - at));
    const lone = star('lone', 0.05, -0.59, 1);
    const kept = cull([...dense, lone]);
    expect(kept).toHaveLength(MAX_PER_SECTOR + 1);
    expect(kept.map((echo) => echo.id)).toContain('lone');
  });

  it('a dense cell never starves a calm one', () => {
    const dense = Array.from({ length: 30 }, (_, at) => star(`dense-${at}`, 0.51, 0.51, 1000 - at));
    const calm = [star('calm-1', 0.11, 0.11, 500), star('calm-2', 0.12, 0.12, 400)];
    const kept = cull([...dense, ...calm]);
    expect(kept.filter((echo) => echo.id.startsWith('dense-'))).toHaveLength(MAX_PER_SECTOR);
    expect(kept.filter((echo) => echo.id.startsWith('calm-'))).toHaveLength(2);
  });
});
