// The glyphs the sky draws as camera-facing quads (billboards.ts reads
// the number). World law decides which light wears which.
export const SHAPE = Object.freeze({
  glow: 0,
  ring: 1,
  disc: 2,
  diamond: 3,
  crescent: 4,
  flare: 5,
  horizon: 6,
  soft: 7,
  beacon: 8,
  // The reading scar: the fractional part carries the tick's angle in
  // turns — `SHAPE.scar + angle / TAU`.
  scar: 10,
  // A shard of culture at rest: an engraved diamond in its own aura —
  // still (12), under « reduce animations »; or catching the light at its
  // own hour, slow (13) — the fractional part carries the glint's phase,
  // in turns.
  shard: 12,
  shardGlint: 13,
});

export type ShapeName = keyof typeof SHAPE;
export type ShapeCode = (typeof SHAPE)[ShapeName];
