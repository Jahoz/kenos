// The vestiges' words and inks against widgets/vestige.dart and
// vestige_library_sheet.dart — the French of the Dart, character for
// character (the vestiges never wore the voice).
import { describe, expect, it } from 'vitest';
import { PALETTE } from '../sky/tokens';
import type { Vestige } from '../ether/echo';
import { LONG_PRESS_MS, diamondInk, letterbox, panelHeader, plaqueHeader } from './vestige-sheets';

const DAY = 24 * 3600 * 1000;
const NOW = new Date(2026, 11, 30, 12).getTime();

const shard = (marks: Partial<Vestige> = {}): Vestige => ({
  id: 'v003',
  kind: 'CITATION',
  text: 'Le silence est un ami qui ne trahit jamais.',
  source: 'Confucius',
  x: 0.777,
  y: 0.95,
  at: { x: 0.777, y: 0.95 },
  ...marks,
});

describe('the panel of a shard', () => {
  it('names the nature, then the newborn’s and the reliquaire’s marks', () => {
    expect(panelHeader(shard(), NOW)).toBe('VESTIGE — CITATION');
    expect(panelHeader(shard({ createdAt: NOW - 3 * DAY }), NOW)).toBe('VESTIGE — CITATION · TOUT NOUVEAU');
    expect(panelHeader(shard({ kept: true }), NOW)).toBe('VESTIGE — CITATION · GARDÉ');
    // Both at once: a newborn that was kept still says it is new.
    expect(panelHeader(shard({ createdAt: NOW - 3 * DAY, kept: true }), NOW)).toBe('VESTIGE — CITATION · TOUT NOUVEAU · GARDÉ');
    // A read that is not kept wears no mark in the panel.
    expect(panelHeader(shard({ read: true }), NOW)).toBe('VESTIGE — CITATION');
    // An unknown kind keeps its word.
    expect(panelHeader(shard({ kind: 'VESTIGE' }), NOW)).toBe('VESTIGE — VESTIGE');
  });
});

describe('the library’s plaque', () => {
  it('tells the three lives of a shard in one quiet line', () => {
    expect(plaqueHeader(shard(), NOW)).toBe('CITATION');
    expect(plaqueHeader(shard({ createdAt: NOW - 3 * DAY }), NOW)).toBe('CITATION · TOUT NOUVEAU');
    expect(plaqueHeader(shard({ kept: true }), NOW)).toBe('CITATION · GARDÉ DANS TON CIEL');
    expect(plaqueHeader(shard({ read: true }), NOW)).toBe('CITATION · LU');
    // Kept outranks read: a kept shard is not « LU ».
    expect(plaqueHeader(shard({ read: true, kept: true }), NOW)).toBe('CITATION · GARDÉ DANS TON CIEL');
    // A kept newborn is not « TOUT NOUVEAU » here — only kept.
    expect(plaqueHeader(shard({ createdAt: NOW - 3 * DAY, read: true, kept: true }), NOW)).toBe('CITATION · GARDÉ DANS TON CIEL');
  });

  it('the diamonds: kept burns ember, unread glows teal, read rests, the newborn a notch larger', () => {
    const ember = { color: PALETTE.ember, alpha: 0.85, radius: 3.6 };
    expect(diamondInk(shard({ kept: true }), false, NOW)).toEqual(ember);
    expect(diamondInk(shard(), false, NOW)).toEqual({ color: PALETTE.teal, alpha: 0.72, radius: 3.6 });
    expect(diamondInk(shard({ read: true }), false, NOW)).toEqual({ color: PALETTE.pureLight, alpha: 0.32, radius: 3.6 });
    expect(diamondInk(shard({ createdAt: NOW - 3 * DAY }), false, NOW)).toEqual({ color: PALETTE.teal, alpha: 0.86, radius: 4.3 });
    // The chosen one nearly full, whoever it is.
    expect(diamondInk(shard({ read: true }), true, NOW)).toEqual({ color: PALETTE.pureLight, alpha: 0.95, radius: 5.2 });
    expect(diamondInk(shard({ kept: true }), true, NOW)).toEqual({ color: PALETTE.ember, alpha: 0.95, radius: 5.2 });
  });
});

describe('the library’s field', () => {
  it('is a letterboxed square: the [0,1] sky at its true measure', () => {
    expect(letterbox(1280, 600)).toEqual({ side: 600, x: 340, y: 0 });
    expect(letterbox(390, 700)).toEqual({ side: 390, x: 0, y: 155 });
    expect(letterbox(0, 0)).toEqual({ side: 0, x: 0, y: 0 });
  });

  it('opens on a long press — Flutter’s half second', () => {
    expect(LONG_PRESS_MS).toBe(500);
  });
});
