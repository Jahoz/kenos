// LE PREMIER CIEL's words (voice/tutorial.ts): three veils, French
// canonical, English where the first journey speaks it — the same number
// of veils, the same shape, in both tongues.
import { describe, expect, it } from 'vitest';
import { createSpeaker, FRENCH_SPEAKER } from './voice';
import { tutorialWords, type TutorialWords } from './tutorial';

const fr = tutorialWords(FRENCH_SPEAKER);
const en = tutorialWords(createSpeaker(['en-US']));

// A veil's shape, without its words: how many lines, a plan or a teaching, a mouse's other way.
const shape = (words: TutorialWords): string[] => words.veils.map((veil) => `${veil.body.length}|${veil.places === true}|${veil.bodyDesk === undefined ? '-' : 'desk'}`);

describe('LE PREMIER CIEL', () => {
  it('three veils in both tongues, the same shape: to travel, to read, where the doors stand', () => {
    expect(fr.veils).toHaveLength(3);
    expect(shape(fr)).toEqual(shape(en));
    expect(fr.veils.map((veil) => veil.name)).toEqual(['VOYAGER', 'LIRE UN ÉCHO', 'L’ÉCRAN']);
    expect(en.veils.map((veil) => veil.name)).toEqual(['TRAVEL', 'READ AN ECHO', 'THE SCREEN']);
  });

  it('every veil has a name and its line; only the first knows a mouse’s other way', () => {
    for (const words of [fr, en]) {
      for (const veil of words.veils) {
        expect(veil.name.length).toBeGreaterThan(2);
        expect(veil.line.length).toBeGreaterThan(8);
        expect(veil.body.length).toBeGreaterThan(0);
        for (const line of veil.body) expect(line.length).toBeGreaterThan(4);
      }
      expect(words.veils[0]!.bodyDesk).toHaveLength(1);
      expect(words.veils[1]!.bodyDesk).toBeUndefined();
      expect(words.veils[2]!.bodyDesk).toBeUndefined();
    }
  });

  it('the last veil is the plan — three places, as many as the sky shows', () => {
    expect(fr.veils[2]!.places).toBe(true);
    expect(fr.veils[2]!.body).toHaveLength(3);
    expect(fr.veils[0]!.places).toBeUndefined();
    expect(en.veils[2]!.body).toHaveLength(3);
  });

  it('leans on the product’s own words — the Seuil’s teach line, its second rule, the wheel’s whisper', () => {
    expect(fr.veils[1]!.line).toBe('Maintiens une étoile trois secondes, à portée de ton œil.');
    expect(fr.veils[1]!.body[0]).toBe('Un écho ne se lit qu’une seule fois, par une seule personne — jamais toi.');
    expect(fr.veils[0]!.bodyDesk![0]).toBe('La molette approche le ciel — comme le pincement des doigts.');
  });

  it('the doors say what they do; PASSER leaves all three', () => {
    expect(fr).toMatchObject({ title: 'LE PREMIER CIEL', next: 'TOUCHE POUR CONTINUER', enter: 'TOUCHE POUR ENTRER', skip: 'PASSER', again: 'REVOIR LE TUTORIEL' });
    expect(en).toMatchObject({ title: 'THE FIRST SKY', next: 'TOUCH TO CONTINUE', enter: 'TOUCH TO ENTER', skip: 'SKIP', again: 'SEE THE TUTORIAL AGAIN' });
  });

  it('French is canonical — a French platform reads the French table, whatever its second language', () => {
    expect(tutorialWords(createSpeaker(['fr-FR', 'en-US']))).toBe(fr);
    expect(tutorialWords(createSpeaker(['en-GB']))).toBe(en);
  });
});
