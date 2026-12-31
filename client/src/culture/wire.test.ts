// The constellations' wire against the SQL grammar and the Dart's voices
// (constellation_refusal.dart, the migrations).
import { describe, expect, it } from 'vitest';
import { EtherError } from '../ether/wire';
import { CORPSE_REFUSAL, CorpseRefusal, contributeRefusalMessage, metaFromRow, reseedRefusalMessage, reportRefusalMessage, seedRefusalMessage } from './wire';

describe('the ether’s word, read structurally', () => {
  it('every token of the grammar becomes its code — a PostgREST error is a plain object carrying the message', () => {
    for (const [code, token] of Object.entries(CORPSE_REFUSAL)) {
      const failure = { message: token, details: '', hint: '', code: 'P0001' };
      expect(contributeRefusalMessage(failure)).not.toBe('L\'ÉTHER EST INJOIGNABLE — LA LIGNE RESTE À TOI.');
      expect(new CorpseRefusal(code as keyof typeof CORPSE_REFUSAL).message).toBe(token);
    }
    expect(contributeRefusalMessage({ message: 'KENOS_CLOSED', code: 'P0001' })).toBe('LE POÈME S\'EST REFERMÉ AILLEURS.');
    expect(contributeRefusalMessage(new Error('KENOS_ALREADY_CONTRIBUTED'))).toBe('TA PHRASE EST DÉJÀ DANS CE CORPS.');
  });

  it('a KENOS_* the grammar never learned is still an answer — the generic word, never « unreachable »', () => {
    expect(contributeRefusalMessage({ message: 'KENOS_SOMETHING_NEW' })).toBe('L\'ÉTHER A REFUSÉ LA LIGNE.');
    expect(seedRefusalMessage({ message: 'KENOS_SOMETHING_NEW' })).toBe('L\'ÉTHER A REFUSÉ LA CONSTELLATION.');
    expect(reportRefusalMessage({ message: 'KENOS_SOMETHING_NEW' })).toBe('L\'ÉTHER A REFUSÉ LE SIGNALEMENT.');
  });

  it('anything else is the sky being far — nothing was refused, and what was written stays', () => {
    expect(contributeRefusalMessage(new TypeError('fetch failed'))).toBe('L\'ÉTHER EST INJOIGNABLE — LA LIGNE RESTE À TOI.');
    expect(seedRefusalMessage({ message: 'permission denied for function seed_constellation', code: '42501' })).toBe('L\'ÉTHER EST INJOIGNABLE.');
    expect(reportRefusalMessage(new EtherError('unreachable'))).toBe('L\'ÉTHER EST INJOIGNABLE — LE CIEL GARDERA.');
  });

  it('the four codes the SQL raises and the Dart never named keep the Dart’s generic word', () => {
    expect(contributeRefusalMessage({ message: 'KENOS_INVALID_KIND' })).toBe('L\'ÉTHER A REFUSÉ LA LIGNE.');
    expect(seedRefusalMessage({ message: 'KENOS_INVALID_COORDS' })).toBe('L\'ÉTHER A REFUSÉ LA CONSTELLATION.');
  });
});

describe('the voices of a refused line', () => {
  const cases: readonly [string, string][] = [
    ['KENOS_RATE_LIMIT', 'LE CIEL SOUFFLE — REVIENS DANS DEUX MINUTES.'],
    ['KENOS_NOT_FOUND', 'CET ANNEAU A RETOURNÉ AU VIDE.'],
    ['KENOS_INVALID_LENGTH', 'LA PHRASE EST TROP LONGUE POUR LE CIEL.'],
    ['KENOS_INVITE_UNKNOWN', 'LE SALON N\'A PAS RECONNU TA CLÉ.'],
    ['KENOS_UNAUTHENTICATED', 'L\'ÉTHER NE TE RECONNAÎT PLUS.'],
  ];
  it('each has its word', () => {
    for (const [token, word] of cases) expect(contributeRefusalMessage({ message: token })).toBe(word);
  });
});

describe('the voices of a refused seed', () => {
  it('the two guards have their remedy', () => {
    expect(seedRefusalMessage({ message: 'KENOS_RATE_LIMIT' })).toBe('LE CIEL SOUFFLE — DEUX MINUTES ENTRE DEUX ANNEAUX.');
    expect(seedRefusalMessage({ message: 'KENOS_SEED_CAP' })).toBe('TA MAIN TIENT DÉJÀ CINQ POÈMES OUVERTS.');
    expect(seedRefusalMessage({ message: 'KENOS_UNAUTHENTICATED' })).toBe('L\'ÉTHER NE TE RECONNAÎT PLUS.');
  });
});

describe('the voices of a refused report', () => {
  it('the reader who judges a poem deserves the reason (V3.51)', () => {
    expect(reportRefusalMessage({ message: 'KENOS_INVALID_STATE' })).toBe('RIEN N\'EST LISIBLE DANS CET ANNEAU.');
    expect(reportRefusalMessage({ message: 'KENOS_NOT_FOUND' })).toBe('CET ARTEFACT A RETOURNÉ AU VIDE.');
    expect(reportRefusalMessage({ message: 'KENOS_RATE_LIMIT' })).toBe('LE CIEL SOUFFLE — REVIENS DEMAIN.');
    expect(reportRefusalMessage({ message: 'KENOS_INVALID_REPORT_REASON' })).toBe('L\'ÉTHER NE CONNAÎT PAS CE MOTIF.');
    expect(reportRefusalMessage({ message: 'KENOS_UNAUTHENTICATED' })).toBe('L\'ÉTHER NE TE RECONNAÎT PLUS.');
  });
});

describe('the voice of a refused key cut', () => {
  it('the grammar has no code without its word', () => {
    expect(reseedRefusalMessage({ message: 'KENOS_LINES_EXIST' })).toBe('LA PORTE A DÉJÀ ÉTÉ TOUCHÉE.');
    expect(reseedRefusalMessage({ message: 'KENOS_CLOSED' })).toBe('LE POÈME S\'EST REFERMÉ.');
    expect(reseedRefusalMessage({ message: 'KENOS_NOT_FOUND' })).toBe('AUCUNE PORTE À RESEMER.');
  });
});

describe('a row of fetch_constellations', () => {
  it('becomes a ring’s truth — the Dart’s ConstellationMeta.fromJson', () => {
    const meta = metaFromRow({
      id: 'c0ffee00-0000-4000-8000-000000000001',
      seed_x: 0.25,
      seed_y: 0.75,
      state: 'OPEN',
      line_count: 3,
      target: 6,
      created_at: '2026-12-30T10:00:00.000Z',
      kind: 'MELODY',
      curated_by: null,
    });
    expect(meta).toEqual({
      id: 'c0ffee00-0000-4000-8000-000000000001',
      seed: { x: 0.25, y: 0.75 },
      state: 'OPEN',
      lineCount: 3,
      target: 6,
      kind: 'MELODY',
      curatedBy: null,
      createdAt: Date.parse('2026-12-30T10:00:00.000Z'),
    });
  });

  it('a curated ring names its poet, a mangled date reads as now, the legacy CONSUMED state as closed', () => {
    const meta = metaFromRow({ id: 'x', seed_x: null, seed_y: null, state: 'CONSUMED', line_count: null, target: null, created_at: 'pas-une-date', kind: 'POEM', curated_by: 'VICTOR HUGO' }, 5000);
    expect(meta.curatedBy).toBe('VICTOR HUGO');
    expect(meta.createdAt).toBe(5000);
    expect(meta.state).toBe('CLOSED');
    expect(meta.seed).toEqual({ x: 0.5, y: 0.5 });
    expect(meta.lineCount).toBe(0);
    expect(meta.target).toBe(5);
    expect(meta.kind).toBe('POEM');
  });
});
