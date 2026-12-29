// The rings' figure, their notes and their phrases against the Dart probe
// (constellation_figure.dart, note_phrase.dart).
import { describe, expect, it } from 'vitest';
import { DART_PARITY } from '../sky/dart-parity.fixture';
import { HOLD_MAX_MS, HOLD_MIN_MS, encodePhrase, noteForY, parsePhrase, starAt } from './corpse';

const TOLERANCE = 1e-9;

describe('the figure of a ring', () => {
  it('every station of every probe ring, star for star', () => {
    const mine = DART_PARITY.echoes.flatMap((probe) =>
      [4, 6, 7].map((target) => Array.from({ length: target }, (_, k) => [starAt(k, target, probe.id).x, starAt(k, target, probe.id).y])),
    );
    expect(mine).toHaveLength(DART_PARITY.figure.length);
    mine.forEach((ring, r) => {
      const theirs = DART_PARITY.figure[r];
      expect(theirs).toHaveLength(ring.length);
      ring.forEach((star, k) => {
        expect(Math.abs((star[0] ?? Number.NaN) - (theirs?.[k]?.[0] ?? Number.NaN))).toBeLessThanOrEqual(TOLERANCE);
        expect(Math.abs((star[1] ?? Number.NaN) - (theirs?.[k]?.[1] ?? Number.NaN))).toBeLessThanOrEqual(TOLERANCE);
      });
    });
  });
});

describe('a song', () => {
  it('the pad’s height is the note', () => {
    expect([0, 0.049, 0.05, 0.5, 0.999, 1].map((y) => noteForY(y))).toEqual(DART_PARITY.notes);
  });

  it('a phrase parses or refuses as the product does', () => {
    const asked = [
      '{"n":[3,7,12,19],"d":[500,300.5,119,4001]}',
      '{"n":[0],"d":[]}',
      '{"n":[2,4],"d":["x",null]}',
      '{"n":[],"d":[]}',
      '{"n":[20],"d":[]}',
      '{"n":[1,2,3,4,5,6,7,8,9],"d":[]}',
      '{"d":[1]}',
      'une ligne de poème',
    ];
    expect(asked.map((raw) => parsePhrase(raw)?.holds ?? [-1])).toEqual(DART_PARITY.phrases);
  });

  it('what it encodes, it parses', () => {
    const notes = [0, 1, 2, 3];
    const holds = [HOLD_MIN_MS, HOLD_MAX_MS, 700, 1400];
    const parsed = parsePhrase(encodePhrase(notes, holds));
    expect(parsed?.notes).toEqual(notes);
    expect(parsed?.holds).toEqual(holds);
  });
});
