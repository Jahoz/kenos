// The two guards of the Mirror (pii_guard.dart, care_guard.dart): the
// author's last quiet look before the seal. Sealed on the device, a
// thought is blind to the ether — no distant moderation can warn its
// author any more. The only honest place is here, in clear, before the
// seal: pure lexicon, zero network, WARN never block. The guard answers
// with themes and help lines, never with a quote — what the author wrote
// is theirs alone. Ported regex for regex.

import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';

// Whether the text seems to carry the author's own identity — a phone
// number or an email address about to drift in clear.
const PHONE_FR = /(?:\+33|0033|0)\s*[1-9](?:[\s.-]*\d{2}){4}/;
const PHONE_INTL = /\+(?:[\s().-]*\d){8,}/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

export function carriesIdentity(text: string): boolean {
  return PHONE_FR.test(text) || PHONE_INTL.test(text) || EMAIL.test(text);
}

export const CARE_THEMES: readonly string[] = Object.freeze(['detresse', 'violences', 'agression', 'enfance']);

// Accents folded: French is written fast, accents are the first
// casualty — "deprimée" must find "déprimée" for the guard to be honest
// about how people actually write at 2 a.m.
const FOLDS: Readonly<Record<string, string>> = Object.freeze({
  'á': 'a', 'à': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a',
  'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
  'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
  'ó': 'o', 'ò': 'o', 'ô': 'o', 'ö': 'o', 'õ': 'o',
  'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u',
  'ý': 'y', 'ÿ': 'y', 'ç': 'c', 'ñ': 'n',
});
const FOLD_PATTERN = new RegExp([...Object.keys(FOLDS)].join('|'), 'g');

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(FOLD_PATTERN, (letter) => FOLDS[letter]!)
    // Typographic apostrophes fold to the plain one.
    .replace(/’/g, "'");
}

// Suicidal and self-harm language — strong phrases only: "tuer" alone
// also kills time, and a guard that cries wolf at every shadow teaches
// everyone to dismiss it.
const DETRESSE = /suicid|\bme tuer\b|\bme tue\b|vais me tue|veux me tue|envie d'en finir|j'en finir|en finir avec|envie de mourir|veux mourir|envie de disparaitre|veux disparaitre|plus envie de vivre|plus envie de rien|\bme coup\w*\b|\bme bruler\b|me faire du mal|me faire mal|automutil|deprim|depress|kill myself|killing myself|suicidal|end my life|end it all|want to die|wanna die|wanted to die|better off dead|hurt myself|self.?harm|cut myself|no reason to live|dont want to live|don?t want to live/;

// Violence lived — conjugales, familiales. "violent" alone stays out.
const VIOLENCES = /me frappe|me frappait|me frapper|\bme bat\b|\bme bats\b|me battait|me battre|batterie de coups|violences? conjugales?|conjoint violent|mari violent|pere violent|mere violente|violent avec moi|violente avec moi|violence a la maison|a menace de me|menace de me frapper|domestic violence|beats me|beat me|hits me|hitting me|abusive/;

// Sexual aggression. The "violon" and "violent" families are carved
// out — a cello's cousin and rough weather must never summon a care
// moment; the blows belong to the phrases above.
const AGRESSION = /\bviol(?!on|en)\w*\b|\babus\w*\b|agression|agresse|sans mon consentement|non consentie|sans consentement|harcel|\brape[ds]?\b|raping|molest\w*|sexual assault|without my consent/;

// Childhood in danger — the theme where the reader may be a child
// writing at night, and 119 exists for exactly that.
const ENFANCE = /incest|pedophil|pedocriminel|pedophile|attouchements|when i was a (child|kid|little)/;

const LEXICON: readonly { readonly theme: string; readonly pattern: RegExp }[] = Object.freeze([
  Object.freeze({ theme: 'detresse', pattern: DETRESSE }),
  Object.freeze({ theme: 'violences', pattern: VIOLENCES }),
  Object.freeze({ theme: 'agression', pattern: AGRESSION }),
  Object.freeze({ theme: 'enfance', pattern: ENFANCE }),
]);

// The themes this text seems to carry — empty means no care to offer.
export function careThemes(text: string): string[] {
  if (text.trim().length < 3) return [];
  const t = normalize(text);
  return LEXICON.filter(({ pattern }) => pattern.test(t)).map(({ theme }) => theme);
}

// care_moment.dart — the lines that listen, and the two voices. French
// stays canonical (the frozen tables); the speaker's English is the
// Dart's own (care_moment.dart, _doorsFor), first journey only.
export const HELP_LINES: readonly string[] = Object.freeze([
  '3114 — prévention du suicide, 24h/24, gratuit',
  '15 ou 112 — en urgence, tout de suite',
  '3919 — violences conjugales et familiales, écoute nationale',
  '0 800 05 123 4 — SOS Viols, écoute et accompagnement',
  '119 — enfance en danger, 24h/24',
]);

// The doors a theme opens, in English (care_moment.dart, _doorsFor) —
// same order as the French lines above.
const HELP_LINES_EN: readonly string[] = Object.freeze([
  '3114 — suicide prevention (France), 24/7, free',
  '15 or 112 — emergency, right now',
  '3919 — domestic & family violence (France), national line',
  '0 800 05 123 4 — SOS Viols, support line (France)',
  '119 — childhood in danger (France), 24/7',
]);

/** The lines that listen, as the speaker says them (French without one). */
export function helpLines(speak: Speaker = FRENCH_SPEAKER): readonly string[] {
  return speak.isEnglish ? HELP_LINES_EN : HELP_LINES;
}

export const CARE_MOMENT = Object.freeze({
  title: 'AVANT QUE ÇA DÉRIVE',
  authorBody: 'Ce que tu écris semble porter une vraie douleur.\n\nTu n\'es pas obligé·e de la porter seul·e — ces lignes écoutent :',
  lineBody: 'Cette ligne semble porter une vraie douleur.\n\nTu n\'es pas obligé·e de la porter seul·e — ces lignes écoutent :',
  // care_moment.dart: one title for the author's moment and the reader's.
  readerTitle: 'AVANT QUE ÇA DÉRIVE',
  readerBody: 'Ce que tu viens de recevoir peut peser lourd.\n\nSi ces mots résonnent, tu n\'es pas obligé·e de les porter seul·e — ces lignes écoutent :',
});

// The moment's two voiced voices (care_moment.dart): `lineBody` is the
// corpse line's own — the Dart speaks it plain French, so it never
// translates.
export function careMoment(speak: Speaker = FRENCH_SPEAKER): { readonly title: string; readonly authorBody: string; readonly readerBody: string } {
  return speak.isEnglish
    ? Object.freeze({
        title: 'BEFORE IT DRIFTS',
        authorBody: 'What you are writing seems to carry real pain.\n\nYou don\'t have to carry it alone — these lines listen:',
        readerBody: 'What you just received may weigh heavy.\n\nIf these words resonate, you don\'t have to carry them alone — these lines listen:',
      })
    : Object.freeze({
        title: CARE_MOMENT.title,
        authorBody: CARE_MOMENT.authorBody,
        readerBody: CARE_MOMENT.readerBody,
      });
}

// The reader's care door (reveal_sheet.dart, _offerReaderCare): one
// quiet way back, both labels — the sheet has no take-back.
export function readerCare(speak: Speaker = FRENCH_SPEAKER): { readonly confirmLabel: string; readonly takeBackLabel: string } {
  const confirmLabel = speak.pick('Revenir au vide', 'BACK TO THE VOID');
  return { confirmLabel, takeBackLabel: confirmLabel };
}

// anonymity_warning.dart — one shared grammar everywhere a thought that
// seems to carry personal data is about to drift: the Mirror's seal, the
// reader's trace, a corpse's line. WARN, never block.
export const PII_WARNING = Object.freeze({
  title: 'TON ANONYMAT EST LE CONTRAT',
  mirrorBody: 'Ce que tu t\'apprêtes à sceller semble porter des données personnelles.\n\nUn seul inconnu les lira — mais il suffit : l\'anonymat, lui, ne revient pas.',
  // reveal_sheet.dart, _warnAnonymity: the reader's trace.
  traceBody: 'Ce que tu t\'apprêtes à laisser semble porter des données personnelles.\n\nElles dériveront avec ta trace, lisibles par un inconnu — et l\'anonymat, lui, ne revient pas.',
  lineBody: 'Cette ligne semble porter des données personnelles.\n\nElle dérivera scellée avec le poème — lisible, un jour, par ses auteurs. L\'anonymat, lui, ne revient pas.',
  confirm: 'Laisser quand même',
});

// The warning as the speaker says it (anonymity_warning.dart): `lineBody`
// is the corpse's own — plain French in the Dart, never translated.
export function piiWarning(speak: Speaker = FRENCH_SPEAKER): { readonly title: string; readonly mirrorBody: string; readonly traceBody: string; readonly confirm: string } {
  return speak.isEnglish
    ? Object.freeze({
        title: 'YOUR ANONYMITY IS THE CONTRACT',
        mirrorBody: 'What you are about to seal seems to carry personal data.\n\nOne single stranger will read it — but that is enough: anonymity never comes back.',
        traceBody: 'What you are about to leave seems to carry personal data.\n\nThey will drift with your trace, readable by one stranger — and anonymity never comes back.',
        confirm: 'LET IT DRIFT ANYWAY',
      })
    : Object.freeze({
        title: PII_WARNING.title,
        mirrorBody: PII_WARNING.mirrorBody,
        traceBody: PII_WARNING.traceBody,
        confirm: PII_WARNING.confirm,
      });
}
