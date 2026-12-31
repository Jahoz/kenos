import { describe, expect, it } from 'vitest';
import { THEMES } from '../sky/tokens';
import { ETHER_VOICES, EtherError, echoFromRow, etherFailure, launchFailureMessage, parseMoment, themeFromWire } from './wire';

const ROW = {
  id: '11111111-2222-4333-8444-555555555555',
  coord_x: 0.42,
  coord_y: 0.7,
  coord_z: 0.5,
  color_theme: 'INDIGO',
  created_at: '2026-12-01T10:00:00.000Z',
  momentum: 2,
  parent_id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
};

describe('a light on the map', () => {
  it('carries what the ether returns, and never a text', () => {
    const echo = echoFromRow(ROW, false, 0);
    expect(echo).toMatchObject({
      id: ROW.id,
      theme: THEMES.INDIGO,
      createdAt: Date.parse('2026-12-01T10:00:00.000Z'),
      coordX: 0.42,
      coordY: 0.7,
      coordZ: 0.5,
      momentum: 2,
      parentId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      isMine: false,
      text: null,
      excerpt: null,
      media: null,
    });
  });

  it('falls back as the product does: teal for an unknown theme, now for a mangled date', () => {
    expect(themeFromWire('LUMEN')).toBe(THEMES.LUMEN);
    expect(themeFromWire('ROSE')).toBe(THEMES.TEAL);
    expect(themeFromWire(null)).toBe(THEMES.TEAL);
    expect(parseMoment('pas une date', 42)).toBe(42);
    expect(parseMoment(null, 42)).toBe(42);
    const bare = echoFromRow({ id: 'x', coord_x: null, coord_y: null, coord_z: null, color_theme: null, created_at: null, momentum: null, parent_id: null }, true, 7);
    expect(bare).toMatchObject({ theme: THEMES.TEAL, createdAt: 7, coordX: 0, momentum: 0, parentId: null, isMine: true });
  });
});

describe('the ether’s refusals, each with its voice', () => {
  it('the product’s five', () => {
    expect(etherFailure(new Error('KENOS_RATE_LIMIT')).code).toBe('rateLimit');
    expect(etherFailure(new Error('KENOS_BRAISE_PASSED')).code).toBe('braisePassed');
    expect(etherFailure(new Error('KENOS_INVALID_LENGTH')).code).toBe('invalid');
    expect(etherFailure(new Error('KENOS_UNAUTHENTICATED')).code).toBe('unauthenticated');
    expect(etherFailure(new TypeError('Failed to fetch')).code).toBe('unreachable');
    expect(etherFailure('boom').code).toBe('unreachable');
  });

  it('the four once lost in « injoignable », and the rest of the server’s words', () => {
    expect(etherFailure(new Error('KENOS_PASSAGE_UNKNOWN')).code).toBe('passageUnknown');
    expect(etherFailure(new Error('KENOS_DAILY_QUOTA')).code).toBe('dailyQuota');
    expect(etherFailure(new Error('KENOS_REBOUND_DENIED')).code).toBe('reboundDenied');
    expect(etherFailure(new Error('KENOS_STILL_OPEN')).code).toBe('stillOpen');
    expect(etherFailure(new Error('KENOS_FORBIDDEN')).code).toBe('forbidden');
    expect(etherFailure(new Error('KENOS_NOT_FOUND')).code).toBe('notFound');
    expect(etherFailure(new Error('KENOS_CLOSED')).code).toBe('closed');
    expect(etherFailure(new Error('KENOS_ALREADY_CONTRIBUTED')).code).toBe('alreadyContributed');
  });

  it('an EtherError passes through unchanged', () => {
    const first = new EtherError('forbidden');
    expect(etherFailure(first)).toBe(first);
    expect(first.message).toBe('KenosException(forbidden)');
  });

  it('as PostgREST really answers — a plain object carrying the message', () => {
    // Seen live on the local stack (30/12): the launch cadence refused a
    // thought right after a phoenix, and the page said « injoignable ».
    expect(etherFailure({ message: 'KENOS_RATE_LIMIT', code: 'P0001', details: null, hint: null }).code).toBe('rateLimit');
    expect(etherFailure({ message: 'KENOS_DAILY_QUOTA', code: 'P0001', details: null, hint: null }).code).toBe('dailyQuota');
    expect(etherFailure({ message: 'duplicate key value violates unique constraint', code: '23505' }).code).toBe('unreachable');
    expect(etherFailure({ message: 42 }).code).toBe('unreachable');
    expect(etherFailure({}).code).toBe('unreachable');
    expect(etherFailure(null).code).toBe('unreachable');
  });

  it('every code has one voice, and no two share one', () => {
    const voices = Object.values(ETHER_VOICES);
    expect(new Set(voices).size).toBe(voices.length);
    expect(ETHER_VOICES.unreachable).toBe("L'ÉTHER EST INJOIGNABLE.");
    for (const voice of voices) expect(voice).toMatch(/[.!…]$/);
  });

  it('the Mirror’s answer to a refused thought', () => {
    expect(launchFailureMessage(new EtherError('rateLimit'))).toBe('REVIENS DANS 20 SECONDES.\nFRICTION COMME VERTU.');
    expect(launchFailureMessage(new EtherError('dailyQuota'))).toBe('LE CIEL A ASSEZ REÇU POUR AUJOURD’HUI.');
    expect(launchFailureMessage(new TypeError('nope'))).toBe("L'ÉTHER A REFUSÉ L'ÉCHO.");
  });
});
