import { describe, expect, it } from 'vitest';
import { EtherError } from '../ether/wire';
import {
  JoinRefused,
  WAVE_FRESH_MS,
  WAVE_LIFE_MS,
  WAVE_REST_MS,
  hearWave,
  hearWaves,
  readWavePath,
  toEmitArgs,
  wavesFailure,
  type SentWave,
} from './waves-ether';

// The Symphonie's ether, read with suspicion: every row is re-read
// before it becomes a wave, and nothing the ether did not promise is
// kept (PORT_WEB_V4 §9, migration 20261230051000).

const NOW = Date.parse('2026-12-30T05:00:00.000Z');
const BORN = new Date(NOW - 1500).toISOString();

function row(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'b7a1c2d3-e4f5-4678-90ab-cdef01234567',
    x_pos: 0.5,
    y_pos: 0.5,
    note_index: 9,
    hue_index: 2,
    created_at: BORN,
    hold_ms: 2400,
    path: null,
    parent_id: null,
    ...patch,
  };
}

const plain: SentWave = { x: 0.5, y: 0.5, note: 9, timbre: 2, holdMs: 1800, path: [], parentId: null };

describe('a heard row, re-read with suspicion', () => {
  it('a wave of the ether becomes a wave of the sky — its age read against our clock', () => {
    expect(hearWave(row(), NOW)).toEqual({
      id: 'b7a1c2d3-e4f5-4678-90ab-cdef01234567',
      x: 0.5,
      y: 0.5,
      note: 9,
      timbre: 2,
      holdMs: 2400,
      path: [],
      parentId: null,
      ageMs: 1500,
    });
  });

  it('a clock ahead of the ether never makes a negative age', () => {
    expect(hearWave(row({ created_at: new Date(NOW + 4000).toISOString() }), NOW)?.ageMs).toBe(0);
  });

  it('whatever else the row carries is dropped — a name never becomes a wave', () => {
    const heard = hearWave(row({ author_id: 'someone', encrypted_text: 'a secret' }), NOW);
    expect(heard).not.toHaveProperty('author_id');
    expect(heard).not.toHaveProperty('encrypted_text');
    expect(Object.keys(heard ?? {}).sort()).toEqual(['ageMs', 'holdMs', 'id', 'note', 'parentId', 'path', 'timbre', 'x', 'y']);
  });

  it('a place outside the traversable void is silence', () => {
    expect(hearWave(row({ x_pos: 1.7 }), NOW)).toBeNull();
    expect(hearWave(row({ y_pos: -0.61 }), NOW)).toBeNull();
    expect(hearWave(row({ x_pos: Number.POSITIVE_INFINITY }), NOW)).toBeNull();
    expect(hearWave(row({ x_pos: '0.5' }), NOW)).toBeNull();
  });

  it('a note off the scale, a hue off the four, a hold past nine seconds are silence', () => {
    expect(hearWave(row({ note_index: 20 }), NOW)).toBeNull();
    expect(hearWave(row({ note_index: 2.5 }), NOW)).toBeNull();
    expect(hearWave(row({ hue_index: 4 }), NOW)).toBeNull();
    expect(hearWave(row({ hold_ms: 9001 }), NOW)).toBeNull();
    expect(hearWave(row({ hold_ms: null }), NOW)).toBeNull();
  });

  it('a wave past its minute of life is left alone, one without an id is nothing', () => {
    expect(hearWave(row({ created_at: new Date(NOW - WAVE_LIFE_MS - 1).toISOString() }), NOW)).toBeNull();
    expect(hearWave(row({ created_at: 'pas une date' }), NOW)).toBeNull();
    expect(hearWave(row({ id: '' }), NOW)).toBeNull();
    expect(hearWave(null, NOW)).toBeNull();
    expect(hearWave('a wave', NOW)).toBeNull();
  });

  it('the wave rises in the traversable void, beyond the old square', () => {
    expect(hearWave(row({ x_pos: -0.45, y_pos: 1.45 }), NOW)?.x).toBe(-0.45);
  });

  it('the three gestures cross whole: the hold, the journey, the wave it joins', () => {
    const path = [{ x: 0.5, y: 0.5, n: 9 }, { x: 0.55, y: 0.45, n: 11 }, { x: -0.3, y: 1.2, n: 12 }];
    const heard = hearWave(row({ path, parent_id: 'a-parent' }), NOW);
    expect(heard?.path).toEqual(path);
    expect(heard?.parentId).toBe('a-parent');
  });

  it('the ages are the product’s own: fresh at ten seconds, at rest at forty-five', () => {
    expect(WAVE_FRESH_MS).toBe(10000);
    expect(WAVE_REST_MS).toBe(45000);
    expect(WAVE_LIFE_MS).toBe(60000);
  });

  it('the rows are read one by one — the silence among them stays silence', () => {
    const rows = hearWaves([row({ id: 'one' }), 'nothing', null, row({ id: 'two', note_index: 99 }), row({ id: 'three' })], NOW);
    expect(rows.map((wave) => wave.id)).toEqual(['one', 'three']);
    expect(hearWaves(null, NOW)).toEqual([]);
    expect(hearWaves({ not: 'an array' }, NOW)).toEqual([]);
  });
});

describe('a journey, read point by point', () => {
  it('a journey of points is kept as it was drawn', () => {
    expect(readWavePath([{ x: 0.5, y: 0.5, n: 9 }, { x: 0.6, y: 0.4, n: 3 }])).toEqual([{ x: 0.5, y: 0.5, n: 9 }, { x: 0.6, y: 0.4, n: 3 }]);
  });

  it('one point that is not a point is no journey — twenty-four is the ceiling', () => {
    const tooLong = Array.from({ length: 25 }, () => ({ x: 0.5, y: 0.5, n: 1 }));
    expect(readWavePath(tooLong)).toEqual([]);
    expect(readWavePath(Array.from({ length: 24 }, () => ({ x: 0.5, y: 0.5, n: 1 })))).toHaveLength(24);
  });

  it('a point carrying a word is no journey — nothing rides a phrase that is not a point', () => {
    expect(readWavePath([{ x: 0.5, y: 0.5, n: 9, word: 'hello' }, { x: 0.5, y: 0.5, n: 9 }])).toEqual([]);
  });

  it('a point outside the void, a note off the scale, a missing leg — no journey', () => {
    expect(readWavePath([{ x: 1.7, y: 0.5, n: 9 }])).toEqual([]);
    expect(readWavePath([{ x: 0.5, y: 0.5, n: 20 }])).toEqual([]);
    expect(readWavePath([{ x: 0.5, n: 9 }])).toEqual([]);
    expect(readWavePath([{ x: 0.5, y: 0.5, n: 2.5 }])).toEqual([]);
    expect(readWavePath([42])).toEqual([]);
  });

  it('no journey is an empty one', () => {
    expect(readWavePath(null)).toEqual([]);
    expect(readWavePath([])).toEqual([]);
    expect(readWavePath('[{"x":0.5}]')).toEqual([]);
  });
});

describe('what a hand gives the ether', () => {
  it('a plain note crosses without a journey — null, not an empty array', () => {
    expect(toEmitArgs(plain)).toEqual({
      p_x: 0.5,
      p_y: 0.5,
      p_note_index: 9,
      p_hue_index: 2,
      p_hold_ms: 1800,
      p_path: null,
      p_parent_id: null,
    });
  });

  it('a phrase and a join cross in the same call — one wave, whatever it carries', () => {
    const path = [{ x: 0.5, y: 0.5, n: 9 }, { x: 0.55, y: 0.45, n: 11 }];
    const args = toEmitArgs({ ...plain, path, parentId: 'a-parent' });
    expect(args.p_path).toEqual(path);
    expect(args.p_parent_id).toBe('a-parent');
  });

  it('a place crosses with four decimals — the float’s noise stays home', () => {
    const args = toEmitArgs({ ...plain, y: 0.5349999999999999, path: [{ x: 0.5600000000000001, y: 0.5349999999999999, n: 9 }] });
    expect(args.p_y).toBe(0.535);
    expect(args.p_path).toEqual([{ x: 0.56, y: 0.535, n: 9 }]);
  });
});

describe('what the ether answers', () => {
  it('a refused join keeps its name — the wave may still cross without its thread', () => {
    const refused = wavesFailure({ message: 'KENOS_INVALID_PARENT', code: 'P0001' });
    expect(refused).toBeInstanceOf(JoinRefused);
  });

  it('a plain object carrying a message is read, as the ether sends it', () => {
    expect(wavesFailure({ message: 'KENOS_RATE_LIMIT', code: 'P0001' })).toEqual(new EtherError('rateLimit'));
    expect(wavesFailure(new Error('boom'))).toEqual(new EtherError('unreachable'));
    expect(wavesFailure('nothing readable')).toEqual(new EtherError('unreachable'));
    expect(wavesFailure(new EtherError('forbidden'))).toEqual(new EtherError('forbidden'));
  });
});
