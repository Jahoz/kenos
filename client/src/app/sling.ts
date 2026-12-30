// THE SLING-SHOT (reveal_sheet.dart, V3.91): on the ashes of the reading,
// one gesture decides the echo's fate — a drag up relaunches it (the
// phoenix), a drag down lets it rest. The gesture must be MEANT: a long
// travel or a real flick — never a slip of the finger — and the panel
// follows the hand while it decides, a third of the drag.
//
// The law is pure; the sheet (hud.ts) only hands it the pointer.

/** reveal_sheet.dart, onVerticalDragUpdate: the drag is damped as it is measured — `delta.dy * 0.9`. */
export const SLING_DAMP = 0.9;
/**
 * reveal_sheet.dart, _onSlingEnd: the travelled distance that decides, in
 * damped pixels — a hundred real pixels of the hand (90 / 0.9).
 */
export const SLING_TRAVEL_PX = 90;
/** reveal_sheet.dart, _onSlingEnd: the flick that decides, in pixels per second. */
export const SLING_FLICK_PX_PER_S = 650;
/** reveal_sheet.dart: the panel follows the hand at `_slingDy * 0.35`. */
export const SLING_FOLLOW = 0.35;
/**
 * The flick is read over the last hundred milliseconds of the gesture —
 * the window of Flutter's own velocity tracker, a least-squares slope
 * over the samples it holds.
 */
export const SLING_WINDOW_MS = 100;
/** A hand that has not moved this far has not meant a drag: the panel holds still, the taps stay taps. */
export const SLING_SLOP_PX = 10;

/** The fate a sling decides: up is the phoenix, down is the rest. Null: the gesture was not meant. */
export type SlingVerdict = 'relaunch' | 'rest' | null;

/** One place of the pointer: its height on the screen (down is positive) and its time. */
export interface SlingSample {
  readonly y: number;
  readonly atMs: number;
}

// reveal_sheet.dart, _onSlingEnd:
//   if (total < -90 || dy < -650) rebound; else if (total > 90 || dy > 650) rest;
// The travel and the velocity are both positive downward.
export function slingVerdict(travelPx: number, velocityPxPerS: number): Exclude<SlingVerdict, null> | null {
  if (travelPx < -SLING_TRAVEL_PX || velocityPxPerS < -SLING_FLICK_PX_PER_S) return 'relaunch';
  if (travelPx > SLING_TRAVEL_PX || velocityPxPerS > SLING_FLICK_PX_PER_S) return 'rest';
  return null;
}

/**
 * The pointer's velocity over the window — the least-squares slope of its
 * height against its time, in pixels per second. Fewer than two samples
 * in the window, or one instant: still.
 */
export function slingVelocity(samples: readonly SlingSample[], atMs: number): number {
  let sumT = 0;
  let sumY = 0;
  let sumTT = 0;
  let sumTY = 0;
  let count = 0;
  for (const sample of samples) {
    if (atMs - sample.atMs > SLING_WINDOW_MS) continue;
    const t = (sample.atMs - atMs) / 1000;
    sumT += t;
    sumY += sample.y;
    sumTT += t * t;
    sumTY += t * sample.y;
    count += 1;
  }
  const spread = count * sumTT - sumT * sumT;
  if (count < 2 || spread === 0) return 0;
  return (count * sumTY - sumT * sumY) / spread;
}

export interface SlingTracker {
  // A new gesture: nothing travelled yet.
  start(y: number, atMs: number): void;
  /** The hand moved: the damped travel grows, the samples roll; the panel's offset comes back. */
  move(y: number, atMs: number): number;
  /** The damped travel so far, positive downward. */
  readonly travelPx: number;
  /** The gesture ended: the fate it decides — or none. */
  end(atMs: number): Exclude<SlingVerdict, null> | null;
}

/** One gesture's memory: what the hand travelled, and where it went. */
export function createSlingTracker(): SlingTracker {
  let travelPx = 0;
  let samples: SlingSample[] = [];
  let lastY = 0;
  return {
    start(y, atMs) {
      travelPx = 0;
      samples = [{ y, atMs }];
      lastY = y;
    },
    move(y, atMs) {
      travelPx += (y - lastY) * SLING_DAMP;
      lastY = y;
      samples.push({ y, atMs });
      // The window rolls with the hand.
      while (samples.length > 2 && atMs - samples[0]!.atMs > SLING_WINDOW_MS) samples.shift();
      return travelPx * SLING_FOLLOW;
    },
    get travelPx(): number {
      return travelPx;
    },
    end(atMs) {
      return slingVerdict(travelPx, slingVelocity(samples, atMs));
    },
  };
}
