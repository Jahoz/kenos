// The names of the pentatonic scale (audio.ts, PENTATONIC — gen_audio.py's
// DO RÉ MI SOL LA over four octaves, 65.41 Hz to 880 Hz): what the
// composer's pad and the Symphonie's desk say of the note under the
// finger. The French solfège is the product's own voice — never translated.

import { PENTATONIC } from './audio';

const SYLLABLES: readonly string[] = Object.freeze(['DO', 'RÉ', 'MI', 'SOL', 'LA']);
const SUBSCRIPT_DIGITS: readonly string[] = Object.freeze(['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']);
// Five notes to an octave; the scale's lowest DO is the second octave's.
const NOTES_PER_OCTAVE = SYLLABLES.length;
const FIRST_OCTAVE = 2;

const subscriptOf = (octave: string): string => octave.split('').map((digit) => SUBSCRIPT_DIGITS[Number(digit)]!).join('');

/** A note's name in two parts: its syllable, and its octave's digit written plain. */
export interface NoteParts {
  readonly syllable: string;
  readonly octave: string;
}

function partsOnScale(index: number): NoteParts {
  return { syllable: SYLLABLES[index % NOTES_PER_OCTAVE]!, octave: String(FIRST_OCTAVE + Math.floor(index / NOTES_PER_OCTAVE)) };
}

// The name of a note known to stand on the scale.
function nameOnScale(index: number): string {
  const parts = partsOnScale(index);
  return `${parts.syllable}${subscriptOf(parts.octave)}`;
}

/** The note's name in the French solfège — « DO₂ » for the scale's first note, « LA₃ » for its tenth; null off the scale. */
export function noteName(index: number): string | null {
  if (!Number.isInteger(index) || index < 0 || index >= PENTATONIC.length) return null;
  return nameOnScale(index);
}

/** The same name in two parts, for a view that gives the digit a size of its own: a font's subscript glyph stands four pixels tall where its letters stand nine. Null off the scale. */
export function noteParts(index: number): NoteParts | null {
  return noteName(index) === null ? null : partsOnScale(index);
}

/** One octave of the scale: the index of the DO that opens it, its number, its name. */
export interface ScaleOctave {
  readonly note: number;
  readonly octave: number;
  readonly name: string;
}

/** The octaves the scale spans, low to high — each opened by its DO. */
export function scaleOctaves(): readonly ScaleOctave[] {
  const octaves: ScaleOctave[] = [];
  for (let note = 0; note < PENTATONIC.length; note += NOTES_PER_OCTAVE) {
    octaves.push(Object.freeze({ note, octave: FIRST_OCTAVE + note / NOTES_PER_OCTAVE, name: nameOnScale(note) }));
  }
  return octaves;
}
