// The Impact's cards (impact_screen.dart, _StatCard): each counter wears
// the Dart's own glyph beside its number — auto_awesome, mark_email_unread,
// edit, visibility. The visual audit of 30/12 found the four cards bare.
// The page carries the glyphs as inline symbols — markup, no script, no
// dependency — and the ledger poses them by reference. Node reads both.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CLIENT = fileURLToPath(new URL('../../', import.meta.url));
const page = readFileSync(join(CLIENT, 'index.html'), 'utf8');
const hud = readFileSync(join(CLIENT, 'src/app/hud.ts'), 'utf8');
// The Dart's order (impact_screen.dart): created, received, left, read.
const DART_GLYPHS = ['sparks', 'mail', 'pen', 'eye'] as const;
const SYMBOL = /<symbol id="impact-icon-([a-z-]+)" viewBox="0 0 24 24"><path d="([^"]+)"><\/path><\/symbol>/g;

describe('the Impact’s four glyphs', () => {
  it('live in the page as inline symbols, in the Dart’s order — each one drawn, none fetched', () => {
    const symbols = [...page.matchAll(SYMBOL)];
    expect(symbols.map((match) => match[1] ?? '')).toEqual(DART_GLYPHS);
    for (const symbol of symbols) expect((symbol[2] ?? '').length).toBeGreaterThan(40);
    // No image is asked of anyone: the glyphs are the page's own markup.
    expect(page.match(/<img\b[^>]*impact-icon/gi) ?? []).toEqual([]);
  });

  it('are posed by the ledger, one per card in that order, by reference to those symbols — never a string of markup', () => {
    expect([...hud.matchAll(/icon: '([a-z-]+)'/g)].map((match) => match[1] ?? '')).toEqual(DART_GLYPHS);
    expect(hud).toMatch(/createElementNS\('http:\/\/www\.w3\.org\/2000\/svg', 'svg'\)/);
    expect(hud).toMatch(/setAttribute\('href', `#impact-icon-\$\{card\.icon\}`\)/);
  });
});
