// The sling (reveal_sheet.dart, V3.91): the gesture that decides a read
// echo's fate must be meant — a long travel OR a real flick — and the
// panel follows the hand while it decides.
import { describe, expect, it } from 'vitest';
import {
  SLING_DAMP,
  SLING_FLICK_PX_PER_S,
  SLING_FOLLOW,
  SLING_TRAVEL_PX,
  createSlingTracker,
  slingVelocity,
  slingVerdict,
} from './sling';

describe('the sling decides only a meant gesture', () => {
  it('by travel: past ninety damped pixels — a hundred of the hand', () => {
    expect(slingVerdict(SLING_TRAVEL_PX, 0)).toBeNull();
    expect(slingVerdict(SLING_TRAVEL_PX + 0.001, 0)).toBe('rest');
    expect(slingVerdict(-SLING_TRAVEL_PX, 0)).toBeNull();
    expect(slingVerdict(-SLING_TRAVEL_PX - 0.001, 0)).toBe('relaunch');
    // The V4's old law — sixty pixels, no velocity — decided a slip.
    expect(slingVerdict(60 / SLING_DAMP, 0)).toBeNull();
  });

  it('by flick: past 650 pixels a second, however short the travel', () => {
    expect(slingVerdict(0, SLING_FLICK_PX_PER_S)).toBeNull();
    expect(slingVerdict(0, SLING_FLICK_PX_PER_S + 0.001)).toBe('rest');
    expect(slingVerdict(0, -SLING_FLICK_PX_PER_S)).toBeNull();
    expect(slingVerdict(0, -SLING_FLICK_PX_PER_S - 0.001)).toBe('relaunch');
  });

  it('either one is enough — the OR of the Dart', () => {
    // A short travel against a flick that decides: the flick wins, both ways.
    expect(slingVerdict(40, -700)).toBe('relaunch');
    expect(slingVerdict(-40, 700)).toBe('rest');
    // A travel that decides against a still hand.
    expect(slingVerdict(-120, 0)).toBe('relaunch');
  });

  it('a slow drag decides by its travel alone, a slow slip by nothing', () => {
    // A hundred and fifty real pixels over a full second: 135 damped, the travel decides.
    expect(slingVerdict(150 * SLING_DAMP, 150)).toBe('rest');
    // Sixty real pixels, slowly: neither a travel nor a flick.
    expect(slingVerdict(60 * SLING_DAMP, 60)).toBeNull();
  });
});

describe('the flick is measured over the last hundred milliseconds', () => {
  it('a steady drag reads its own speed', () => {
    const samples = [0, 20, 40, 60, 80, 100].map((ms) => ({ y: (ms / 1000) * 800, atMs: 1000 + ms }));
    expect(slingVelocity(samples, 1100)).toBeCloseTo(800, 6);
    // Down is positive; up is negative.
    const up = samples.map((sample) => ({ y: -sample.y, atMs: sample.atMs }));
    expect(slingVelocity(up, 1100)).toBeCloseTo(-800, 6);
  });

  it('a drag that stopped before the release reads as still', () => {
    const samples = [0, 20, 40, 60, 80].map((ms) => ({ y: (ms / 1000) * 1200, atMs: 1000 + ms }));
    // Released 300 ms after the last move: nothing in the window.
    expect(slingVelocity(samples, 1380)).toBe(0);
    // One sample, or none: still.
    expect(slingVelocity([{ y: 50, atMs: 1000 }], 1010)).toBe(0);
    expect(slingVelocity([], 1010)).toBe(0);
  });

  it('a quick flick at the end of a slow drag is read for what it is', () => {
    const samples = [
      { y: 0, atMs: 1000 },
      { y: 4, atMs: 1050 },
      { y: 8, atMs: 1100 },
      { y: 8, atMs: 1150 },
      { y: -30, atMs: 1180 },
      { y: -90, atMs: 1200 },
    ];
    // The window at the release holds the last ~100 ms: the hand went up fast.
    expect(slingVelocity(samples, 1200)).toBeLessThan(-SLING_FLICK_PX_PER_S);
  });
});

describe('the tracker of one gesture', () => {
  it('damps the travel as the Dart does, and the panel follows at a third', () => {
    const sling = createSlingTracker();
    sling.start(400, 1000);
    expect(sling.travelPx).toBe(0);
    // A hundred real pixels up: ninety damped; the panel rose 31.5.
    expect(sling.move(350, 1030)).toBeCloseTo(-45 * SLING_FOLLOW, 10);
    expect(sling.move(300, 1060)).toBeCloseTo(-90 * SLING_FOLLOW, 10);
    expect(sling.travelPx).toBeCloseTo(-100 * SLING_DAMP, 10);
    expect(sling.end(1060)).toBe('relaunch');
  });

  it('a slip of the hand decides nothing', () => {
    const sling = createSlingTracker();
    sling.start(400, 1000);
    sling.move(380, 1200);
    sling.move(360, 1400);
    sling.move(350, 1600);
    // Fifty real pixels over six hundred ms: neither a travel nor a flick.
    expect(sling.travelPx).toBeCloseTo(-45, 10);
    expect(sling.end(1600)).toBeNull();
  });

  it('a short, fast flick decides — the travel alone would not', () => {
    const sling = createSlingTracker();
    sling.start(400, 1000);
    sling.move(390, 1010);
    sling.move(370, 1020);
    sling.move(340, 1030);
    // Sixty real pixels in thirty ms: 54 damped — under ninety; the flick (2 000 px/s) decides.
    expect(sling.travelPx).toBeCloseTo(-54, 10);
    expect(sling.end(1030)).toBe('relaunch');
  });

  it('each gesture starts clean', () => {
    const sling = createSlingTracker();
    sling.start(400, 1000);
    sling.move(500, 1050);
    sling.start(300, 2000);
    expect(sling.travelPx).toBe(0);
    expect(sling.move(305, 2040)).toBeCloseTo(4.5 * SLING_FOLLOW, 10);
    expect(sling.end(2040)).toBeNull();
  });
});
