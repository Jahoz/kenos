// The first journey's voice (kenos_voice.dart, V3.52): English serves
// only the opening doors — the Seuil, the Aube's pact, the Mirror, the
// reading and its fate — and only on an English platform. French is
// canonical: without a speaker every table answers today's French. And
// the one law above both tongues: USER CONTENT IS NEVER TRANSLATED.
import { describe, expect, it } from 'vitest';
import { createSpeaker, FRENCH_SPEAKER, type Speaker } from './voice';
import { pactWords, seuilWords } from './threshold';

const english = (): Speaker => createSpeaker(['en-US']);

describe('the first journey', () => {
  it('the Seuil speaks the Dart\'s English on an English platform', () => {
    const seuil = seuilWords(english());
    expect(seuil.motto).toBe('emptying of oneself');
    expect(seuil.rules[0]).toBe('No profile, no name, no trail of you. What you release here never gets a reply — you will only know it was read.');
    expect(seuil.rules[1]).toBe('Each echo can be read only once, by one single stranger — never you.');
    expect(seuil.rules[2]).toBe('Nothing to win. No likes, no comments. We give to let go.');
    expect(seuil.teach).toBe('TO READ AN ECHO: HOLD ITS STAR FOR THREE SECONDS, WITHIN YOUR EYE\'S REACH.');
    expect(seuil.enter).toBe('ENTER');
  });

  it('the Seuil keeps the canonical French without a speaker — the door says ENTRER, as the Dart writes it', () => {
    const seuil = seuilWords();
    expect(seuil.motto).toBe('se vider de soi-même');
    expect(seuil.rules[1]).toBe('Chaque écho ne peut être lu qu\'une seule fois, par une seule personne — jamais toi.');
    // onboarding_screen.dart: voice.pick('ENTRER', 'ENTER'). The touch of the
    // void is the Aube's line, kept at the Aube (awakening_sas.dart).
    expect(seuil.enter).toBe('ENTRER');
    expect(seuil.enter).not.toBe('Touche le vide pour entrer');
    expect(seuilWords(FRENCH_SPEAKER).teach).toBe('POUR LIRE UN ÉCHO : MAINTIEN SON ÉTOILE TROIS SECONDES, À PORTÉE DE TON ŒIL.');
  });

  it('the Aube\'s pact crosses in the traveller\'s tongue — and French stays', () => {
    const pact = pactWords(english());
    expect(pact.name).toBe('THE PACT OF THE ETHER');
    expect(pact.terms[0]).toBe('Here, no one has a name. What you seal leaves unreadable — even to us.');
    expect(pact.terms[3]).toBe('If a night weighs too much, lines listen: 3114, 3919, 0 800 05 123 4, 119 (France) — and 15 in an emergency.');
    expect(pact.accept).toBe('I ACCEPT — I ENTER');
    expect(pactWords().name).toBe('LE PACTE DE L\'ÉTHER');
    expect(pactWords().accept).toBe('J\'accepte — je rentre');
  });

  it('user content is never translated — the echo crosses in the tongue it was whispered in', () => {
    const thought = 'Pensée scellée à Calais — l\u2019écume tient des confidences.';
    for (const speak of [english(), FRENCH_SPEAKER]) {
      // The reading sheet's call sites speak the text itself, never a
      // twin: pick on identical strings — or no pick at all — leaves
      // the confidence byte for byte, whatever the platform says.
      expect(speak.pick(thought, thought)).toBe(thought);
      expect(speak.isEnglish || speak.voice === 'french').toBe(true);
    }
  });
});
