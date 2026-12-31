// THE HOLD'S RINGS (ring_painters.dart, mindful_hold_star.dart): the box
// a star shares with its charge ring — the hold's target, the focus ring's
// measure — and the charge ring itself: the theme's halo in a sweep, a
// stroke of 2.5, a glow that wakes with the charge.
//
// The law is pure; the sky sizes the box (sky.ts), the ritual hands the
// charge (ritual.ts), the HUD draws it (hud.ts).

import { starDiameter } from '../sky/laws';

/** parallax_math.dart, starDiameter (V3.29): the box a star and its charge ring take — `22 + 42 z` (sky/laws.ts). */
export const starBoxPx = starDiameter;

/** HoldRingPainter: the ring's radius is the box's, two pixels in. */
export const HOLD_RING_INSET_PX = 2;

/** The charge ring's radius for a star's box (HoldRingPainter: `min(w, h) / 2 - 2`). */
export function holdRingRadiusPx(boxPx: number): number {
  return boxPx / 2 - HOLD_RING_INSET_PX;
}

/** HoldRingPainter: the discreet track. */
export const HOLD_TRACK_STROKE_PX = 1.5;
export const HOLD_TRACK_ALPHA = 0.07;
/** HoldRingPainter: the glow under the charge ring — six wide, blurred four, at a fifteenth of the progress. */
export const HOLD_GLOW_STROKE_PX = 6;
export const HOLD_GLOW_BLUR_PX = 4;
export const HOLD_GLOW_ALPHA = 0.15;
/** HoldRingPainter: the charged arc — two and a half, round ends. */
export const HOLD_ARC_STROKE_PX = 2.5;
/** The sweep is drawn in slices of thirty degrees, each in its own colour — a sweep SVG cannot stroke with. */
export const HOLD_ARC_SLICES = 12;
/** HoldRingPainter's first stop: the halo at a fifteenth of itself. */
export const HOLD_SWEEP_FADE_ALPHA = 0.15;
/**
 * HoldRingPainter declares its sweep from −π/2 AND rotates it by −π/2:
 * turned twice, its first colour stands at the LEFT, and the arc — drawn
 * from the top — would begin at a quarter of the sweep and see its tip
 * dim again over the last quarter of the charge. The painter's own word
 * is "gradient along the fill direction": the client keeps the sweep
 * where the arc begins — faint, then the halo, then white, never back.
 * A choice told to the pilot (docs/PORT_WEB_V4.md §4's rule: not bug for
 * bug); set to 0.25, it is the Dart's letter.
 */
export const HOLD_SWEEP_TURN = 0;

/** mindful_hold_star.dart, the keyboard's mark: teal at 0.55, a hair wide, at the box's own radius. */
export const FOCUS_RING_ALPHA = 0.55;

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** A 0xRRGGBB colour as its channels. */
export function rgbOf(hex: number): Rgb {
  return { r: (hex >> 16) & 255, g: (hex >> 8) & 255, b: hex & 255 };
}

/** AppColors.fade: the colour at an alpha, as CSS writes it. */
export function cssFade(hex: number, alpha: number): string {
  const { r, g, b } = rgbOf(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

const WHITE = 0xffffff;

/**
 * HoldRingPainter's sweep along the fill, read at a fraction of the arc
 * (clockwise from the top): the halo faint at a fifteenth, itself at the
 * half, white at the end.
 */
export function sweepColor(halo: number, arcFraction: number): string {
  const f = Math.max(0, Math.min(1, arcFraction));
  const g = HOLD_SWEEP_TURN === 0 ? f : (HOLD_SWEEP_TURN + f) % 1;
  const { r, g: gg, b } = rgbOf(halo);
  if (g < 0.5) {
    const t = g / 0.5;
    return `rgba(${r}, ${gg}, ${b}, ${(HOLD_SWEEP_FADE_ALPHA + (1 - HOLD_SWEEP_FADE_ALPHA) * t).toFixed(3)})`;
  }
  const t = (g - 0.5) / 0.5;
  const to = rgbOf(WHITE);
  const mix = (from: number, toChannel: number): number => Math.round(from + (toChannel - from) * t);
  return `rgba(${mix(r, to.r)}, ${mix(gg, to.g)}, ${mix(b, to.b)}, 1)`;
}

/** The point of a circle at an angle, clockwise from the top — the way the arc is drawn. */
export function arcPoint(cx: number, cy: number, radius: number, angle: number): { x: number; y: number } {
  return { x: cx + radius * Math.sin(angle), y: cy - radius * Math.cos(angle) };
}

/**
 * An SVG arc's path from one angle to the next, clockwise from the top,
 * on a circle of the given radius — the outline of a slice of the charge.
 * A full turn closes on itself, as a slice never does.
 */
export function arcPath(cx: number, cy: number, radius: number, fromAngle: number, toAngle: number): string {
  const from = arcPoint(cx, cy, radius, fromAngle);
  const to = arcPoint(cx, cy, radius, toAngle);
  const largeArc = toAngle - fromAngle > Math.PI ? 1 : 0;
  return `M ${from.x.toFixed(3)} ${from.y.toFixed(3)} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x.toFixed(3)} ${to.y.toFixed(3)}`;
}
