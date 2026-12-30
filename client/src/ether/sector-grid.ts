// sector_grid.dart — the 8×8 sector grid the backend RPC (fetch_map_sector)
// and the demo repository share, so both modes keep identical semantics:
// a dense neighborhood must never starve a calm one.

import type { Echo } from './echo';

export const SECTORS_PER_AXIS = 8;
export const MAX_PER_SECTOR = 24;
export const MAX_TOTAL = 400;
// The client-side budget for a VIEWPORT fetch (the first gaze and every
// travel sync): the screen paints stars, not a catalogue — the rest of
// the ether is discovered by travelling.
export const VIEW_BUDGET = 180;

export function sectorIndexOf(coord: number): number {
  const raw = Math.floor(coord * SECTORS_PER_AXIS);
  // coord 1.0 is legal and belongs to the last sector.
  return raw < SECTORS_PER_AXIS ? raw : SECTORS_PER_AXIS - 1;
}

/** Keeps the newest `maxPerSector` echoes per sector, capped at `maxTotal` overall — mirrors the SQL window function. */
export function cull(echoes: readonly Echo[], maxTotal = MAX_TOTAL): Echo[] {
  const sorted = [...echoes].sort((a, b) => b.createdAt - a.createdAt);
  const perSector = new Map<string, number>();
  const kept: Echo[] = [];
  for (const echo of sorted) {
    if (kept.length >= maxTotal) break;
    // The pair is the cell, as the SQL partitions it: beyond the square
    // the indices go negative, and a product of the two would merge
    // foreign cells (−1 × 8 + 3 and 0 × 8 − 5 are not one sector).
    const sector = `${sectorIndexOf(echo.coordX)}:${sectorIndexOf(echo.coordY)}`;
    const count = perSector.get(sector) ?? 0;
    if (count >= MAX_PER_SECTOR) continue;
    perSector.set(sector, count + 1);
    kept.push(echo);
  }
  return kept;
}
