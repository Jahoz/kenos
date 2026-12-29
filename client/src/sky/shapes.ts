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
});

export type ShapeName = keyof typeof SHAPE;
export type ShapeCode = (typeof SHAPE)[ShapeName];
