import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLAIM_WORDS, EXTINGUISH_WORDS, FORGE_WORDS } from './words';

// The Dart itself, read from the repository: the words are pinned against
// the source, not against a copy of themselves.
const read = (path: string): string => readFileSync(new URL(`../../../lib/${path}`, import.meta.url), 'utf8');
const CLAIM_SCREEN = read('features/braise/presentation/braise_claim_screen.dart');
const FORGE_SHEET = read('features/braise/presentation/braise_forge_sheet.dart');
const EXTINGUISH_SHEET = read('features/braise/presentation/braise_extinguish_sheet.dart');
const IMPACT_SCREEN = read('features/cosmic_map/presentation/impact_screen.dart');

const lines = (text: string): string[] => text.split('\n');

// Whether the Dart writes these exact words: single lines as the source
// spells them between quotes, a multi-line block as it spells it (every
// line but the last closed after a literal \n).
function dartSays(source: string, ...words: string[]): boolean {
  return words.every((word) => {
    const rows = lines(word);
    return rows.every((row, at) => source.includes(at === rows.length - 1 ? `'${row}'` : `'${row}\\n'`));
  });
}

describe('LA BRAISE speaks the Dart’s French — at the character, apostrophe typographique comprise', () => {
  it('the claim’s dead ember', () => {
    const word = CLAIM_WORDS.dead;
    expect(word.title).toBe('La braise s’est éteinte');
    expect(lines(word.body)).toEqual(['Elle n’attend que dix minutes —', 'déjà consumée, ou jamais forgée.', 'L’ancien appareil peut en porter une neuve.']);
    expect(word.action).toBe('RETOURNER AU VIDE');
    expect(dartSays(CLAIM_SCREEN, word.title, word.body, word.action)).toBe(true);
  });

  it('the claim’s body that already gave its own', () => {
    const word = CLAIM_WORDS.extinct;
    expect(word.title).toBe('Ce corps a déjà transmis');
    expect(lines(word.body)).toEqual(['Une braise ne se transmet pas deux fois.', 'Celui-ci a donné la sienne —', 'il ne peut plus en porter une autre.']);
    expect(word.action).toBe('RETOURNER AU VIDE');
    expect(dartSays(CLAIM_SCREEN, word.title, word.body, word.action)).toBe(true);
  });

  it('the claim’s arrival', () => {
    const word = CLAIM_WORDS.arrived;
    expect(word.title).toBe('La braise a passé');
    expect(lines(word.body)).toEqual(['Ce que ce corps était t’appartient encore :', 'les bouteilles en attente, les portes tenues,', 'les mains données aux anneaux.', 'L’ancien appareil s’est éteint à son tour.']);
    expect(word.action).toBe('ENTRER DANS LE VIDE');
    expect(dartSays(CLAIM_SCREEN, word.title, word.body, word.action)).toBe(true);
  });

  it('the claim’s ether too far — and the way back, the way out', () => {
    const word = CLAIM_WORDS.unreachable;
    expect(word.title).toBe('L’éther est injoignable');
    expect(lines(word.body)).toEqual(['La braise attend encore — dix minutes', 'coulent, mais le vide, parfois, est loin de tout.']);
    expect(word.action).toBe('RÉESSAYER');
    expect(dartSays(CLAIM_SCREEN, word.title, word.body, word.action)).toBe(true);
    expect(CLAIM_WORDS.name).toBe('LA BRAISE');
    expect(CLAIM_WORDS.void).toBe('LE VIDE');
    expect(dartSays(CLAIM_SCREEN, 'LA BRAISE', 'LE VIDE')).toBe(true);
  });

  it('the forge sheet: the link shown once, its warning, its three ways', () => {
    expect(FORGE_WORDS.title).toBe('Ce lien est ton corps');
    expect(lines(FORGE_WORDS.body)).toEqual(['Ouvre-le sur ton autre appareil.', 'Ce que ce corps était l’y attendra :', 'les bouteilles, les portes, les anneaux.']);
    expect(lines(FORGE_WORDS.warning)).toEqual(['CE LIEN NE SERA PLUS MONTRE ICI.', 'IL MEURT DANS DIX MINUTES — OUVERT OU NON.']);
    expect(lines(FORGE_WORDS.warningLinkless)).toEqual(['CET APPAREIL NE CONNAÎT PAS L’ORIGINE DU LIEN —', 'LA CLÉ EST LÀ, COPIABLE, MAIS LE LIEN COMPLET', 'VIT SUR LE WEB.']);
    expect(FORGE_WORDS.share).toBe('PARTAGER LE LIEN');
    expect(FORGE_WORDS.copy).toBe('COPIER');
    expect(FORGE_WORDS.copied).toBe('LIEN COPIÉ.');
    expect(FORGE_WORDS.sent).toBe('J’AI TRANSMIS');
    expect(FORGE_WORDS.shareTitle).toBe('La braise — KENOS');
    expect(FORGE_WORDS.name).toBe('LA BRAISE');
    expect(dartSays(FORGE_SHEET, FORGE_WORDS.title, FORGE_WORDS.body)).toBe(true);
    expect(dartSays(FORGE_SHEET, FORGE_WORDS.warning)).toBe(true);
    expect(dartSays(FORGE_SHEET, FORGE_WORDS.warningLinkless)).toBe(true);
    expect(dartSays(FORGE_SHEET, FORGE_WORDS.share, FORGE_WORDS.copy, FORGE_WORDS.copied, FORGE_WORDS.sent, FORGE_WORDS.shareTitle, FORGE_WORDS.name)).toBe(true);
  });

  it('the discreet line of the Impact', () => {
    expect(FORGE_WORDS.forge).toBe('TRANSMETTRE LA BRAISE');
    expect(dartSays(IMPACT_SCREEN, FORGE_WORDS.forge)).toBe(true);
  });

  it('the extinguishing — ROSE: the Dart’s words, not the proof’s', () => {
    expect(EXTINGUISH_WORDS.name).toBe('LA BRAISE');
    expect(EXTINGUISH_WORDS.title).toBe('Ce corps a déjà transmis');
    expect(lines(EXTINGUISH_WORDS.body)).toEqual(['Sa braise vit sur un autre appareil.', 'Ce qu’il garde encore ici — souvenirs,', 'portes, cicatrices — ne sert plus personne.', 'Il peut s’éteindre, doucement.']);
    expect(EXTINGUISH_WORDS.extinguish).toBe('ÉTEINDRE CE CORPS');
    expect(EXTINGUISH_WORDS.stay).toBe('RESTER ENCORE');
    expect(dartSays(EXTINGUISH_SHEET, EXTINGUISH_WORDS.title, EXTINGUISH_WORDS.body, EXTINGUISH_WORDS.extinguish, EXTINGUISH_WORDS.stay, EXTINGUISH_WORDS.name)).toBe(true);
  });

  it('no straight apostrophe anywhere — and nothing of the proof’s own words', () => {
    const said = JSON.stringify([CLAIM_WORDS, FORGE_WORDS, EXTINGUISH_WORDS]);
    expect(said.includes("'")).toBe(false);
    // The proof's inline confirmation of the extinction, gone.
    expect(said.includes("s'efface")).toBe(false);
    expect(said.includes('passage du Seuil')).toBe(false);
  });
});
