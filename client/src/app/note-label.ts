// A note's name on screen: the syllable, then the octave's digit at a
// size a phone can read. The name itself keeps its subscript (« DO₂ », the
// scale's own voice) — but a font's subscript glyph stands four pixels
// tall where its letters stand nine, and four octave seams reading all
// « DO » say no more which octave is which. The digit is written plain, a
// little smaller, on the baseline (styles: .note-octave).

import { noteParts } from '../audio/note-name';

/** Writes the note's name into a node — or empties it, for no note. */
export function setNoteName(node: HTMLElement, note: number | null): void {
  const parts = note === null ? null : noteParts(note);
  node.textContent = '';
  if (parts === null) return;
  node.append(document.createTextNode(parts.syllable));
  const digit = document.createElement('i');
  digit.className = 'note-octave';
  digit.textContent = parts.octave;
  node.append(digit);
}
