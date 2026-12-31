// The hand's conduct while the Symphonie is open: one step at a time, the
// next gesture named — then the quiet recap, once every gesture is known.
// The words are the guide's own (index.html, #symphony-guide): the sky
// never teaches what the veil did not already say.

export type ConductStep = 'first' | 'phrase' | 'join' | 'recap';

// What the hand has already done this session.
export interface HandMemo {
  played: boolean;
  glided: boolean;
}

/** The step the hand stands at: the first gesture, then the phrase, a wave to join when one is in earshot, then the recap. */
export function conductStep(memo: HandMemo, joinable: boolean): ConductStep {
  if (!memo.played) return 'first';
  if (joinable) return 'join';
  if (!memo.glided) return 'phrase';
  return 'recap';
}

// The desk's line per step. The first gesture is the sky's own to name —
// the invitation at the centre of the void (frequencies_screen.dart,
// _Hint): the desk stays quiet under it.
export const CONDUCT_LINES: Readonly<Record<ConductStep, string>> = Object.freeze({
  first: '',
  phrase: 'TIENS LA NOTE, GLISSE UNE PHRASE.',
  join: 'TOUCHE UNE ONDE POUR LA REJOINDRE.',
  recap: 'TOUCHE · TIENS · GLISSE · REJOINS UNE ONDE',
});

// The invitation at the centre of the void while the hand has not played
// (frequencies_screen.dart, _Hint) — the product's own two lines.
export const SKY_INVITE: Readonly<{ word: string; line: string }> = Object.freeze({
  word: 'TOUCHE L\u2019ESPACE',
  line: 'le haut respire l\u2019espérance — le bas, la mélancolie',
});
