// The composer's draft and its breath line, against the Dart's law
// (note_phrase.dart, constellation_sheets.dart): holds bounded, eight
// notes at most, the band as wide as what will be heard.
import { describe, expect, it } from 'vitest';
import { HOLD_DEFAULT_MS, HOLD_MAX_MS, HOLD_MIN_MS } from './corpse';
import {
  breathCount,
  breathOf,
  clockAfterRemoval,
  cursorAt,
  draftPhrase,
  groupSpanMs,
  livePhrase,
  phraseSlots,
  songSlots,
  withTap,
  withoutLast,
  type PadTap,
} from './breath';

const tap = (note: number, atMs: number): PadTap => ({ note, atMs, x: 0.5, y: 0.5 });
const near = (value: number | undefined): number => Math.round((value ?? Number.NaN) * 1e9) / 1e9;

describe('the composer’s draft', () => {
  it('holds each note until the next touch, the last one for its default', () => {
    expect(draftPhrase([tap(3, 0), tap(7, 500), tap(12, 1300)])).toEqual({ notes: [3, 7, 12], holds: [500, 800, HOLD_DEFAULT_MS] });
  });

  it('bounds every hold as the Dart seals it — a flutter to a breath', () => {
    const phrase = draftPhrase([tap(1, 0), tap(2, 60), tap(3, 9000), tap(4, 9001)]);
    expect(phrase?.holds).toEqual([HOLD_MIN_MS, HOLD_MAX_MS, HOLD_MIN_MS, HOLD_DEFAULT_MS]);
  });

  it('is nothing before the first touch', () => {
    expect(draftPhrase([])).toBeNull();
    expect(livePhrase([], 4000)).toBeNull();
    expect(withoutLast([])).toEqual([]);
  });

  it('grows the last note with the instant, never past the breath', () => {
    const taps = [tap(3, 0), tap(7, 500)];
    expect(livePhrase(taps, 900)?.holds).toEqual([500, 400]);
    expect(livePhrase(taps, 520)?.holds).toEqual([500, HOLD_MIN_MS]);
    expect(livePhrase(taps, 12000)?.holds).toEqual([500, HOLD_MAX_MS]);
    // The draft itself never moves: the last note is its default.
    expect(draftPhrase(taps)?.holds).toEqual([500, HOLD_DEFAULT_MS]);
  });

  it('refuses a ninth note — eight is the most a phrase holds', () => {
    let taps: readonly PadTap[] = [];
    for (let index = 0; index < 8; index += 1) taps = withTap(taps, tap(index, index * 300)) ?? taps;
    expect(taps).toHaveLength(8);
    expect(withTap(taps, tap(9, 9000))).toBeNull();
  });

  it('takes back the last note and leaves the others their place', () => {
    const taps = [tap(3, 0), tap(7, 500), tap(12, 1300)];
    expect(withoutLast(taps)).toEqual([tap(3, 0), tap(7, 500)]);
    expect(draftPhrase(withoutLast(taps))).toEqual({ notes: [3, 7], holds: [500, HOLD_DEFAULT_MS] });
  });

  it('starts the clock again from the note that ends the phrase after a removal', () => {
    expect(clockAfterRemoval([tap(3, 0), tap(7, 500)], 9000)).toBe(8500);
    expect(clockAfterRemoval([], 9000)).toBe(0);
  });
});

describe('the breath line', () => {
  it('lays the notes left to right, each as wide as its hold', () => {
    const line = breathOf(phraseSlots({ notes: [2, 9, 14], holds: [500, 1500, 1000] }));
    expect(line.totalMs).toBe(3000);
    expect(line.segments.map((segment) => [segment.note, segment.holdMs, near(segment.from), near(segment.to), segment.onsetMs, segment.sinceMs])).toEqual([
      [2, 500, 0, near(1 / 6), 0, 0],
      [9, 1500, near(1 / 6), near(2 / 3), 500, 500],
      [14, 1000, near(2 / 3), 1, 2000, 2000],
    ]);
  });

  it('reads each phrase of a song on its own clock, wherever it stands on the band', () => {
    const line = breathOf(songSlots([{ notes: [4], holds: [300] }, { notes: [11, 2], holds: [2000, 700] }], 600));
    expect(line.segments.map((segment) => [segment.group, segment.onsetMs, segment.sinceMs])).toEqual([[0, 0, 0], [1, 900, 0], [1, 2900, 2000]]);
    // A phrase spans to its last onset; a single note, a default hold.
    expect(groupSpanMs(line, 1)).toBe(2000);
    expect(groupSpanMs(line, 0)).toBe(HOLD_DEFAULT_MS);
    expect(groupSpanMs(line, 7)).toBe(0);
  });

  it('is the whole band for one note', () => {
    const line = breathOf(phraseSlots({ notes: [19], holds: [HOLD_DEFAULT_MS] }));
    expect(line.totalMs).toBe(HOLD_DEFAULT_MS);
    expect(line.segments).toHaveLength(1);
    expect(line.segments[0]?.from).toBe(0);
    expect(line.segments[0]?.to).toBe(1);
  });

  it('is nothing for nothing', () => {
    expect(breathOf([])).toEqual({ totalMs: 0, segments: [] });
    expect(cursorAt(breathOf([]), 500)).toEqual({ x: 0, segment: null, phrase: null });
  });

  it('keeps a gap of air between two phrases of a song on the band, sounding nothing', () => {
    const line = breathOf(songSlots([{ notes: [4], holds: [400] }, { notes: [11], holds: [600] }], 200));
    expect(line.totalMs).toBe(1200);
    expect(line.segments.map((segment) => [segment.group, segment.onsetMs])).toEqual([[0, 0], [1, 600]]);
    // In the air after the first phrase: no note, the first station still holds.
    expect(cursorAt(line, 500)).toMatchObject({ segment: null, phrase: 0 });
    expect(cursorAt(line, -1).phrase).toBeNull();
  });

  it('follows the listening: the cursor crosses the band and names the note that sounds', () => {
    const line = breathOf(songSlots([{ notes: [4, 8], holds: [1000, 1000] }, { notes: [11], holds: [2000] }], 1000));
    expect(cursorAt(line, 0)).toMatchObject({ x: 0, phrase: 0 });
    expect(cursorAt(line, 1500).segment?.note).toBe(8);
    // Five seconds in all: two notes, a second of air, a note of two.
    expect(cursorAt(line, 4500)).toMatchObject({ x: 0.9, phrase: 1 });
    expect(cursorAt(line, 4500).segment?.note).toBe(11);
    // Past the end: the cursor rests at the band's edge, nothing sounds.
    expect(cursorAt(line, 99999)).toMatchObject({ x: 1, segment: null, phrase: 1 });
  });
});

describe('the count beside the band', () => {
  it('counts the notes and the seconds in French', () => {
    expect(breathCount(4, 1800)).toBe('4 notes · 1,8 s');
    expect(breathCount(1, HOLD_DEFAULT_MS)).toBe('1 note · 1,4 s');
    expect(breathCount(7, 12340)).toBe('7 notes · 12,3 s');
    expect(breathCount(0, 0)).toBe('');
  });

  it('says the maximum at the eighth note', () => {
    expect(breathCount(8, 9000)).toBe('Huit notes — le maximum');
  });
});
