// The threshold's words (onboarding_screen.dart, awakening_sas.dart):
// the Seuil's motto, three rules and teach line, the ENTER door — and
// L'Aube's pact, told once to a traveller who never signed it. Static in
// index.html; the HUD reads them through the speaker at init, so an
// English platform crosses the first journey in the Dart's own English.
// French stays canonical: without a speaker these tables answer exactly
// what the page already says.

import { FRENCH_SPEAKER, type Speaker } from './voice';

// The Seuil: three rules, one door (onboarding_screen.dart).
export interface SeuilWords {
  readonly motto: string;
  readonly rules: readonly string[];
  readonly teach: string;
  readonly enter: string;
}

const SEUIL_EN: SeuilWords = Object.freeze({
  motto: 'emptying of oneself',
  rules: Object.freeze([
    'No profile, no name, no trail of you. What you release here never gets a reply — you will only know it was read.',
    'Each echo can be read only once, by one single stranger — never you.',
    'Nothing to win. No likes, no comments. We give to let go.',
  ]),
  teach: 'TO READ AN ECHO: HOLD ITS STAR FOR THREE SECONDS, WITHIN YOUR EYE\'S REACH.',
  enter: 'ENTER',
});

const SEUIL_FR: SeuilWords = Object.freeze({
  motto: 'se vider de soi-même',
  rules: Object.freeze([
    'Aucun profil, aucun nom, aucune trace de toi. Ce que tu lances ici n\'a pas de réponse — tu sauras seulement qu\'on l\'a lu.',
    'Chaque écho ne peut être lu qu\'une seule fois, par une seule personne — jamais toi.',
    'Rien à gagner. Pas de likes, pas de commentaires. On donne pour se libérer.',
  ]),
  teach: 'POUR LIRE UN ÉCHO : MAINTIEN SON ÉTOILE TROIS SECONDES, À PORTÉE DE TON ŒIL.',
  // onboarding_screen.dart: pick('ENTRER', 'ENTER'). The touch of the void
  // is the Aube's own line (awakening_sas.dart), not the Seuil's door.
  enter: 'ENTRER',
});

export function seuilWords(speak: Speaker = FRENCH_SPEAKER): SeuilWords {
  return speak.isEnglish ? SEUIL_EN : SEUIL_FR;
}

// L'Aube's pact (awakening_sas.dart): the accord a traveller who never
// signed it reads before entering. The Dart speaks it as one string with
// blank-line breaks; the page lays each paragraph as its own <p>.
export interface PactWords {
  readonly name: string;
  readonly terms: readonly string[];
  readonly accept: string;
}

const PACT_EN: PactWords = Object.freeze({
  name: 'THE PACT OF THE ETHER',
  terms: Object.freeze([
    'Here, no one has a name. What you seal leaves unreadable — even to us.',
    'One thought, one stranger, one single read. Then the void.',
    'The only clear line is guarded: the illicit burns, pain stays free.',
    'If a night weighs too much, lines listen: 3114, 3919, 0 800 05 123 4, 119 (France) — and 15 in an emergency.',
    'Be gentle with strangers. Anonymity is the contract.',
  ]),
  accept: 'I ACCEPT — I ENTER',
});

const PACT_FR: PactWords = Object.freeze({
  name: 'LE PACTE DE L\'ÉTHER',
  terms: Object.freeze([
    'Ici, personne n\'a de nom. Ce que tu scelles part illisible — même pour nous.',
    'Une pensée, un seul inconnu, une seule lecture. Puis le vide.',
    'La seule ligne en clair est gardée : l\'illicite brûle, la douleur reste libre.',
    'Si un soir ça pèse, des lignes écoutent : 3114, 3919, 0 800 05 123 4, 119 — et le 15 en urgence.',
    'Sois doux avec les inconnus. L\'anonymat est le contrat.',
  ]),
  accept: 'J\'accepte — je rentre',
});

export function pactWords(speak: Speaker = FRENCH_SPEAKER): PactWords {
  return speak.isEnglish ? PACT_EN : PACT_FR;
}
