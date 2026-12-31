// LE PREMIER CIEL — the first sky's tutorial, the port's own (31/12). Three
// veils between the pact and the first sky: how to travel, how to read,
// where the doors stand. The words lean on the product's own — the Seuil's
// teach line, its second rule, the wheel's whisper, the pact's "then the
// void" — and speak English where the first journey does (voice.ts): a
// platform that crossed the Seuil in English learns the sky in English.
// The doors' own names stay as the sky shows them (Ondes, Impact, Carte:
// French on every platform).
//
// French is canonical: without a speaker the table answers what a French
// platform reads.

import { FRENCH_SPEAKER, type Speaker } from './voice';

export interface TutorialVeil {
  readonly name: string;
  /** The serif's line — the gesture, in a breath. */
  readonly line: string;
  /** The lines under it: the teaching. */
  readonly body: readonly string[];
  /** A mouse's eye learns another way — the wheel, never a pinch. */
  readonly bodyDesk?: readonly string[] | undefined;
  /** A veil of places rather than of teaching: its lines stand as a plan. */
  readonly places?: boolean | undefined;
}

export interface TutorialWords {
  /** The veil's own name, told to the screen reader. */
  readonly title: string;
  readonly veils: readonly TutorialVeil[];
  /** Every door but the last. */
  readonly next: string;
  /** The last door — the sky. */
  readonly enter: string;
  /** Leaves all three. */
  readonly skip: string;
  /** LA CARTE's door that shows the tutorial again. */
  readonly again: string;
}

const TUTORIAL_FR: TutorialWords = Object.freeze({
  title: 'LE PREMIER CIEL',
  veils: Object.freeze([
    Object.freeze({
      name: 'VOYAGER',
      line: 'Glisse le ciel : tu dérives.',
      body: Object.freeze(['Écarte deux doigts pour approcher les étoiles, rapproche-les pour reculer.']),
      bodyDesk: Object.freeze(['La molette approche le ciel — comme le pincement des doigts.']),
    }),
    Object.freeze({
      name: 'LIRE UN ÉCHO',
      line: 'Maintiens une étoile trois secondes, à portée de ton œil.',
      body: Object.freeze(['Un écho ne se lit qu’une seule fois, par une seule personne — jamais toi.', 'Puis le vide.']),
    }),
    Object.freeze({
      name: 'L’ÉCRAN',
      line: 'Trois endroits à connaître.',
      body: Object.freeze([
        'EN HAUT — le son, les Ondes, l’impact, la carte du ciel.',
        'AU PIED — ÉCRIRE : formuler un écho, semer une constellation.',
        'À GAUCHE — ton nœud d’origine : ce que tu as donné.',
      ]),
      places: true,
    }),
  ]),
  next: 'TOUCHE POUR CONTINUER',
  enter: 'TOUCHE POUR ENTRER',
  skip: 'PASSER',
  again: 'REVOIR LE TUTORIEL',
});

const TUTORIAL_EN: TutorialWords = Object.freeze({
  title: 'THE FIRST SKY',
  veils: Object.freeze([
    Object.freeze({
      name: 'TRAVEL',
      line: 'Drag the sky: you drift.',
      body: Object.freeze(['Spread two fingers to come closer to the stars, pinch them to pull back.']),
      bodyDesk: Object.freeze(['The wheel comes closer to the sky — like the pinch of your fingers.']),
    }),
    Object.freeze({
      name: 'READ AN ECHO',
      line: 'Hold a star for three seconds, within your eye’s reach.',
      body: Object.freeze(['An echo is read only once, by one single stranger — never you.', 'Then the void.']),
    }),
    Object.freeze({
      name: 'THE SCREEN',
      line: 'Three places to know.',
      body: Object.freeze([
        'AT THE TOP — the sound, Ondes, Impact, the map of the sky.',
        'AT THE FOOT — WRITE: shape an echo, sow a constellation.',
        'ON THE LEFT — your origin node: what you gave.',
      ]),
      places: true,
    }),
  ]),
  next: 'TOUCH TO CONTINUE',
  enter: 'TOUCH TO ENTER',
  skip: 'SKIP',
  again: 'SEE THE TUTORIAL AGAIN',
});

export function tutorialWords(speak: Speaker = FRENCH_SPEAKER): TutorialWords {
  return speak.isEnglish ? TUTORIAL_EN : TUTORIAL_FR;
}
