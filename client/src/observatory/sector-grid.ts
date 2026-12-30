// The Grille des secteurs (lib/features/observatory/presentation/widgets/
// sector_grid.dart): the sky grid as an indigo heat map. Where the map
// culls (24 per sector), the guardian sees the pressure: each cell's
// warmth is its star count. A shape, never a star.

import type { SectorCell } from './metrics';

/** The grid the ether maps today: eight sectors to an axis. */
export const SECTOR_GRID_MIN = 8;

/** 0 stars: near-invisible; the fullest sector: bright indigo. Above the 24-star culling cap the cell saturates — pressure reads instantly. */
export function sectorWarmth(count: number, max: number): number {
  if (count <= 0) return 0.04;
  return Math.min(0.85, Math.max(0.14, 0.14 + (0.66 * count) / Math.max(max, 1)));
}

export interface SectorHeat {
  /** Cells to an axis — eight, or more when the ether maps a wider sky. */
  readonly size: number;
  /** `alphas[y * size + x]`: the indigo opacity of each cell, row by row. */
  readonly alphas: readonly number[];
  /** The densest sector's count. */
  readonly busiest: number;
}

/**
 * The warmth of every cell. The ether folds a coordinate at both rims
 * of its 8×8 grid — `greatest(least(floor(coord × 8), 7), 0)`
 * (20261230130000_heatmap_floor.sql, the backend wave of
 * docs/PORT_WEB_V4.md S15): a thought sown beyond the square lands on
 * the rim, and the grid sums to the drift. The generated sector
 * columns the culling reads still have no floor (0004_sector_culling);
 * an ether that has not taken the wave yet names negative cells, which
 * the Dart threw away — and this grid still does, as the Dart did. The
 * grid grows to the widest index the ether names, never past it.
 */
export function sectorHeat(sectors: readonly SectorCell[]): SectorHeat {
  const counts = new Map<string, number>();
  let size = SECTOR_GRID_MIN;
  let busiest = 0;
  for (const cell of sectors) {
    if (!Number.isInteger(cell.x) || !Number.isInteger(cell.y) || cell.x < 0 || cell.y < 0) continue;
    // A repeated cell keeps its last count, as the Dart's map did.
    counts.set(`${cell.x},${cell.y}`, Math.max(0, cell.count));
    size = Math.max(size, cell.x + 1, cell.y + 1);
  }
  let max = 1;
  for (const value of counts.values()) max = Math.max(max, value);
  const alphas: number[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const count = counts.get(`${x},${y}`) ?? 0;
      busiest = Math.max(busiest, count);
      alphas.push(sectorWarmth(count, max));
    }
  }
  return { size, alphas, busiest };
}

/** The grid's one line for the screen reader (SectorGrid, Semantics). */
export function sectorAria(heat: SectorHeat): string {
  return `Grille des secteurs : le secteur le plus dense porte ${heat.busiest} échos.`;
}
