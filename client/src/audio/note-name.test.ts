// The names of the scale (PENTATONIC): the French solfège, octave under
// the syllable — what the pad and the desk say of the note under the finger.
import { describe, expect, it } from 'vitest';
import { PENTATONIC } from './audio';
import { noteName, scaleOctaves } from './note-name';

describe('the names of the scale', () => {
  it('spans DO₂ to LA₅ — twenty notes, the lowest the second octave’s DO', () => {
    expect(PENTATONIC).toHaveLength(20);
    expect(noteName(0)).toBe('DO₂');
    expect(noteName(19)).toBe('LA₅');
  });

  it('names the tenth note LA₃ — five notes to an octave', () => {
    expect(noteName(9)).toBe('LA₃');
    expect(noteName(10)).toBe('DO₄');
    expect([0, 1, 2, 3, 4].map((index) => noteName(index))).toEqual(['DO₂', 'RÉ₂', 'MI₂', 'SOL₂', 'LA₂']);
  });

  it('refuses a note off the scale', () => {
    expect(noteName(20)).toBeNull();
    expect(noteName(-1)).toBeNull();
    expect(noteName(2.5)).toBeNull();
  });

  it('opens the four octaves with their DO, low to high', () => {
    expect(scaleOctaves()).toEqual([
      { note: 0, octave: 2, name: 'DO₂' },
      { note: 5, octave: 3, name: 'DO₃' },
      { note: 10, octave: 4, name: 'DO₄' },
      { note: 15, octave: 5, name: 'DO₅' },
    ]);
  });
});
