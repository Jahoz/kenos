// The signs neither of the page's fonts carries. Measured in Chrome on the
// 30/12: a sign that no slice of a web font covers makes the browser ask
// for that font's other slices anyway, before it gives up and falls to a
// font of the device — one « ─ » at the Seuil costs 27,5 Ko of Space Mono
// for nothing; one block of the scramble, drawn in the serif italic of the
// reading, costs two slices of Playfair. So every such sign is dressed: it
// wears a font of the device, declared (styles.css, `--naked`), and the
// page's fonts are never asked for it. The signs are the product's own —
// the Dart's sound label, its attach chips, its play, its scramble
// alphabet, the narrow space of its French thousands — and stay to the
// character. naked.test.ts keeps this list equal to what the fonts lack.

/** Every sign the page speaks that neither font carries. */
export const NAKED_SIGNS = '─⋮█▓▒░▷□✕＋\u202F';

export function isNaked(sign: string): boolean {
  return NAKED_SIGNS.includes(sign);
}

/** A run of the text: a stretch in the font that writes it, or naked signs. */
export interface Clothed {
  readonly text: string;
  readonly naked: boolean;
}

/** The text in its runs — the naked signs apart, the rest as written. */
export function clothe(text: string): Clothed[] {
  const parts: Clothed[] = [];
  for (const letter of text) {
    const naked = isNaked(letter);
    const last = parts[parts.length - 1];
    if (last !== undefined && last.naked === naked) parts[parts.length - 1] = { text: last.text + letter, naked };
    else parts.push({ text: letter, naked });
  }
  return parts;
}
/** Writes the text under an element — each run of naked signs in a span of
 *  the device's font; a text without one is written plain, as before. */
export function dress(node: HTMLElement, text: string): void {
  const parts = clothe(text);
  if (parts.every((part) => !part.naked)) {
    node.textContent = text;
    return;
  }
  const children: Node[] = [];
  for (const part of parts) {
    if (!part.naked) {
      children.push(document.createTextNode(part.text));
      continue;
    }
    const span = document.createElement('span');
    span.className = 'naked';
    span.textContent = part.text;
    children.push(span);
  }
  node.replaceChildren(...children);
}
