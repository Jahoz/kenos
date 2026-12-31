// The hand's conduct over the Symphonie's desk (audio/symphony-conduct.ts):
// one step at a time, in the order a hand learns — the first gesture, the
// phrase, the join, then the recap. Pinned so a later line cannot teach
// two gestures at once, nor speak a word the guide did not say.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { conductStep, CONDUCT_LINES, type HandMemo, SKY_INVITE } from './symphony-conduct';

const fresh: HandMemo = { played: false, glided: false };
const tapped: HandMemo = { played: true, glided: false };
const phrased: HandMemo = { played: true, glided: true };

describe('the hand’s conduct', () => {
  it('names the first gesture until the hand has played — whatever stands in earshot', () => {
    expect(conductStep(fresh, false)).toBe('first');
    expect(conductStep(fresh, true)).toBe('first');
  });

  it('then the phrase — and a wave to join whenever one is in earshot', () => {
    expect(conductStep(tapped, false)).toBe('phrase');
    expect(conductStep(tapped, true)).toBe('join');
  });

  it('then the recap, and the join again whenever a wave comes', () => {
    expect(conductStep(phrased, false)).toBe('recap');
    expect(conductStep(phrased, true)).toBe('join');
  });

  it('one line per step — the desk quiet under the sky’s own first invitation', () => {
    expect(CONDUCT_LINES.first).toBe('');
    expect(new Set(Object.values(CONDUCT_LINES)).size).toBe(4);
  });

  it('speaks the guide’s own words, never a new lesson', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const guide = html.slice(html.indexOf('id="symphony-guide"'), html.indexOf('id="symphony-guide-enter"')).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, '\u00a0').replace(/\s+/g, ' ');
    for (const piece of ['Tiens la note, glisse une phrase', 'touche une onde pour la rejoindre', 'Touche le vide']) {
      expect(guide, piece).toContain(piece);
    }
    // The recap is the desk's line since the port — kept to the character,
    // the page's own text until the hand's conduct speaks.
    expect(html).toContain(`id="symphony-conduct">${CONDUCT_LINES.recap}</p>`);
    // The first invitation is the product's own (frequencies_screen.dart, _Hint).
    expect(SKY_INVITE.word).toBe('TOUCHE L\u2019ESPACE');
    expect(SKY_INVITE.line).toBe('le haut respire l\u2019espérance — le bas, la mélancolie');
  });
});
