// LA BRAISE — the words (braise_claim_screen.dart, braise_forge_sheet.dart,
// braise_extinguish_sheet.dart, impact_screen.dart's forge line).
//
// French only, canonical, at the character — apostrophe typographique
// comprise. The Dart never voiced the Braise in English (KenosVoice has
// no call in any braise file): the port invents no translation, no
// haptic, no sound. The line breaks are the Dart's own.

export interface ClaimWord {
  readonly title: string;
  readonly body: string;
  readonly action: string;
}

/** The claim's landing, state by state — `resolving` has no word (an ember ring alone), `threshold` is the Seuil's own. */
export const CLAIM_WORDS = Object.freeze({
  name: 'LA BRAISE',
  void: 'LE VIDE',
  dead: Object.freeze({
    title: 'La braise s’est éteinte',
    body: 'Elle n’attend que dix minutes —\ndéjà consumée, ou jamais forgée.\nL’ancien appareil peut en porter une neuve.',
    action: 'RETOURNER AU VIDE',
  }) satisfies ClaimWord,
  extinct: Object.freeze({
    title: 'Ce corps a déjà transmis',
    body: 'Une braise ne se transmet pas deux fois.\nCelui-ci a donné la sienne —\nil ne peut plus en porter une autre.',
    action: 'RETOURNER AU VIDE',
  }) satisfies ClaimWord,
  arrived: Object.freeze({
    title: 'La braise a passé',
    body: 'Ce que ce corps était t’appartient encore :\nles bouteilles en attente, les portes tenues,\nles mains données aux anneaux.\nL’ancien appareil s’est éteint à son tour.',
    action: 'ENTRER DANS LE VIDE',
  }) satisfies ClaimWord,
  unreachable: Object.freeze({
    title: 'L’éther est injoignable',
    body: 'La braise attend encore — dix minutes\ncoulent, mais le vide, parfois, est loin de tout.',
    action: 'RÉESSAYER',
  }) satisfies ClaimWord,
});

export const FORGE_WORDS = Object.freeze({
  // impact_screen.dart: the discreet line at the ledger's bottom.
  forge: 'TRANSMETTRE LA BRAISE',
  name: 'LA BRAISE',
  title: 'Ce lien est ton corps',
  body: 'Ouvre-le sur ton autre appareil.\nCe que ce corps était l’y attendra :\nles bouteilles, les portes, les anneaux.',
  warning: 'CE LIEN NE SERA PLUS MONTRE ICI.\nIL MEURT DANS DIX MINUTES — OUVERT OU NON.',
  // Without a known origin, the panel says the truth instead of sharing
  // a broken link.
  warningLinkless: 'CET APPAREIL NE CONNAÎT PAS L’ORIGINE DU LIEN —\nLA CLÉ EST LÀ, COPIABLE, MAIS LE LIEN COMPLET\nVIT SUR LE WEB.',
  share: 'PARTAGER LE LIEN',
  // braise_forge_sheet.dart: the system sheet's title.
  shareTitle: 'La braise — KENOS',
  copy: 'COPIER',
  copied: 'LIEN COPIÉ.',
  sent: 'J’AI TRANSMIS',
});

export const EXTINGUISH_WORDS = Object.freeze({
  name: 'LA BRAISE',
  title: 'Ce corps a déjà transmis',
  body: 'Sa braise vit sur un autre appareil.\nCe qu’il garde encore ici — souvenirs,\nportes, cicatrices — ne sert plus personne.\nIl peut s’éteindre, doucement.',
  extinguish: 'ÉTEINDRE CE CORPS',
  stay: 'RESTER ENCORE',
});
