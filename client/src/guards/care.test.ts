// The care guard (care_guard.dart, V3.88): the quiet hand extended before
// the seal — pure lexicon, zero network, WARN never block. The guard
// answers with themes, never with a quote; over-matching is the safe
// direction, and every matched door opens. These tests pin the ported
// lexicon on the Dart's own examples.
import { describe, expect, it } from 'vitest';
import { createSpeaker, FRENCH_SPEAKER } from '../voice/voice';
import { CARE_MOMENT, CARE_THEMES, careMoment, careThemes, helpLines, readerCare } from './care';

describe('the care guard', () => {
  it('the four themes, in the doors\' order', () => {
    expect(CARE_THEMES).toEqual(['detresse', 'violences', 'agression', 'enfance']);
  });

  it('despair is seen in the strong phrases — "tuer" alone also kills time', () => {
    expect(careThemes('Je ne sais plus, je vais me tuer ce soir.')).toEqual(['detresse']);
    expect(careThemes("J'ai envie d'en finir.")).toEqual(['detresse']);
    expect(careThemes('je me coupe depuis des mois')).toEqual(['detresse']);
    expect(careThemes('I want to kill myself tonight')).toEqual(['detresse']);
    // Killing time is not killing oneself.
    expect(careThemes('Je vais tuer le temps au bord de la mer.')).toEqual([]);
  });

  it('accents and typographic apostrophes are folded — "deprimée" must find "déprimée"', () => {
    expect(careThemes('Je suis déprimée, ça ne passe pas.')).toEqual(['detresse']);
    expect(careThemes('j’en finir avec tout, plus envie de rien')).toEqual(['detresse']);
    expect(careThemes('Il me harcèle tous les soirs.')).toEqual(['agression']);
  });

  it('violence lived is seen in the blows, never in the weather or the sea', () => {
    expect(careThemes('il me frappe dès qu\'il a bu')).toEqual(['violences']);
    expect(careThemes('mon mari est violent avec moi')).toEqual(['violences']);
    expect(careThemes('un violent orage cette nuit')).toEqual([]);
    expect(careThemes('la mer était violente')).toEqual([]);
  });

  it('the "violon" family never summons a care moment', () => {
    expect(careThemes('un violoncelle joue dans la pièce à côté')).toEqual([]);
    expect(careThemes('il m\'a violée et je n\'ai rien dit')).toEqual(['agression']);
    expect(careThemes('sans mon consentement, ce soir-là')).toEqual(['agression']);
    expect(careThemes('des attouchements quand j\'étais petite')).toEqual(['enfance']);
  });

  it('every matched door opens — one text may carry two themes, in the lexicon\'s order', () => {
    expect(careThemes("il me frappe et j'ai envie d'en finir")).toEqual(['detresse', 'violences']);
    // The "violence" family belongs to the blows alone: one door, the right one.
    expect(careThemes('domestic violence, every week')).toEqual(['violences']);
  });

  it('less than three letters, nothing to offer', () => {
    expect(careThemes('ab')).toEqual([]);
    expect(careThemes('   ')).toEqual([]);
  });
});

describe('the care moment', () => {
  it('the lines that listen — five doors, French without a speaker', () => {
    expect(helpLines()).toHaveLength(5);
    expect(helpLines()[0]).toBe('3114 — prévention du suicide, 24h/24, gratuit');
    expect(helpLines()[1]).toBe('15 ou 112 — en urgence, tout de suite');
    expect(helpLines()[2]).toBe('3919 — violences conjugales et familiales, écoute nationale');
    expect(helpLines()[3]).toBe('0 800 05 123 4 — SOS Viols, écoute et accompagnement');
    expect(helpLines()[4]).toBe('119 — enfance en danger, 24h/24');
  });

  it('the lines and the moment cross in the speaker\'s tongue — the help is never translated away', () => {
    const english = createSpeaker(['en-US']);
    expect(helpLines(english)[0]).toBe('3114 — suicide prevention (France), 24/7, free');
    expect(helpLines(english)).toHaveLength(helpLines().length);
    expect(careMoment(english).title).toBe('BEFORE IT DRIFTS');
    expect(careMoment().title).toBe(CARE_MOMENT.title);
    expect(careMoment(FRENCH_SPEAKER).authorBody).toContain("Tu n'es pas obligé·e de la porter seul·e");
    expect(careMoment(english).authorBody).toBe("What you are writing seems to carry real pain.\n\nYou don't have to carry it alone — these lines listen:");
  });

  it('the reader\'s care door has one quiet way back, both labels the same', () => {
    expect(readerCare()).toEqual({ confirmLabel: 'Revenir au vide', takeBackLabel: 'Revenir au vide' });
    expect(readerCare(createSpeaker(['en-GB'])).confirmLabel).toBe('BACK TO THE VOID');
  });
});
