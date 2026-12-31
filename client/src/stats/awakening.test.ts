// The Aube opens only for the non-seen (PORT_WEB_V4 §10.3, S2). The
// product's hasAwakeningToTell (user_stats_store.dart) opened the sas at
// every launch once the stardust reached three or a line had ever been
// given — against its own promise: silence when there is nothing to
// say. The port's law (stats.ts): receptions since the visit, lines
// given since the visit, a first send never told. Nothing else.
import { describe, expect, it } from 'vitest';
import { awakeningLines, emptyStats, hasAwakeningToTell, signalsLine, type UserStats } from './stats';

const withStats = (patch: Partial<UserStats>): UserStats => ({ ...emptyStats(), ...patch });

const VISITED = '2026-12-29T20:00:00.000Z';

describe('the Aube opens only for the non-seen (S2)', () => {
  it('a fresh body hears nothing — the void needs no announcement', () => {
    expect(hasAwakeningToTell(withStats({}))).toBe(false);
    expect(hasAwakeningToTell(withStats({ lastVisitAt: VISITED }))).toBe(false);
  });

  it('stardust alone never opens it — three grains, thirty, a hundred', () => {
    // The product opened it here (stardust >= 3): the drift S2 closes.
    for (const stardust of [3, 30, 100]) {
      expect(hasAwakeningToTell(withStats({ lastVisitAt: VISITED, stardust }))).toBe(false);
    }
  });

  it('a line given once, ever, and already seen, never opens it again', () => {
    // The product opened it here (constellationsTouched > 0, for life).
    const seen = withStats({ lastVisitAt: VISITED, constellationsTouched: 7, seenConstellations: 7 });
    expect(hasAwakeningToTell(seen)).toBe(false);
    // A line given since the visit does.
    const unseen = withStats({ lastVisitAt: VISITED, constellationsTouched: 7, seenConstellations: 6 });
    expect(hasAwakeningToTell(unseen)).toBe(true);
    expect(awakeningLines(unseen)[0]).toBe('Ta main porte des poèmes d\'étrangers.');
  });

  it('a reception since the visit opens it', () => {
    expect(hasAwakeningToTell(withStats({ lastVisitAt: VISITED, totalReceptionsReceived: 2, seenReceptions: 1 }))).toBe(true);
    expect(hasAwakeningToTell(withStats({ lastVisitAt: VISITED, totalReceptionsReceived: 2, seenReceptions: 2 }))).toBe(false);
  });

  it('a first send never told opens it once — the visit recorded, it is told', () => {
    const firstSend = withStats({ totalEchosSent: 1 });
    expect(hasAwakeningToTell(firstSend)).toBe(true);
    expect(awakeningLines(firstSend)[0]).toBe('Tes échos dérivent encore, quelque part, intacts.');
    expect(hasAwakeningToTell({ ...firstSend, lastVisitAt: VISITED })).toBe(false);
  });
});

describe('the Aube\'s lines and the waiting signals (awakening_sas.dart)', () => {
  it('the signals are counted where they wait — none, one, several', () => {
    expect(signalsLine(0)).toBe('');
    expect(signalsLine(-1)).toBe('');
    expect(signalsLine(1)).toBe('UN SIGNAL ATTEND — TOUCHE TON ÉTOILE QUI PULSE');
    expect(signalsLine(3)).toBe('3 SIGNAUX ATTENDENT — TOUCHE TES ÉTOILES QUI PULSENT');
  });

  it('one echo touched a stranger, then several — and the calm says so', () => {
    const one = withStats({ lastVisitAt: VISITED, totalReceptionsReceived: 1, seenReceptions: 0 });
    expect(awakeningLines(one)).toEqual(['Pendant ton absence, un de tes échos a touché un inconnu.', 'Le silence a porté tes mots plus loin que tu ne sais.']);
    const many = withStats({ lastVisitAt: VISITED, totalReceptionsReceived: 3, seenReceptions: 0 });
    expect(awakeningLines(many)[0]).toBe('Pendant ton absence, 3 de tes échos ont touché un inconnu.');
    expect(signalsLine(3)).toBe('3 SIGNAUX ATTENDENT — TOUCHE TES ÉTOILES QUI PULSENT');
    expect(awakeningLines(withStats({ lastVisitAt: VISITED }))).toEqual(['L\'éther est calme. Commence doucement.']);
  });
});
