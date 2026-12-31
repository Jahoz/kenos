// The HUD's second line on a narrow phone (map_screen.dart,
// _readableSilent — V3.44): under 430 px the COUNTS fold away — sealed
// stars, rings, vestiges not yet read — and nothing else. Drift, place,
// souffle and the sky's stamp stay, and wrap as the text must: the
// Dart's Text sets no maxLines (map_screen.dart:1925-1935), the doors
// are a Wrap there (1960) and a flex-wrap here. Measured on the built
// page at 390×844 (2026-12-30): the counts folded, the line on two
// lines, RECALIBRER on a second row — the Dart's own shape. The 31/12
// (Hugo, on his phone): the header was too heavy — on a phone the five
// doors now hold one row (styles.css, the 640 px query), the row still
// wrapping as the words must on a narrower phone. Pinned so it stays
// the law.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { silentSegments } from './breath';

const CSS = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const HUD = readFileSync(new URL('./hud.ts', import.meta.url), 'utf8');

const rule = (selector: string): string => {
  const match = CSS.match(new RegExp(`^${selector.replace(/[#.]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'm'));
  return match?.[1] ?? '';
};

describe('the HUD’s second line under 430 px — the counts fold, the rest stays and wraps', () => {
  it('folds exactly the three counts — sealed stars, rings, vestiges — in the product’s order', () => {
    const segments = silentSegments({ drift: '0.42 A.L.', territory: 'LE GOUFFRE', sealed: 3, constellations: 4, vestiges: 5, breath: 'SOUFFLE VERS 3 H — 0.36 A.L.' });
    expect(segments.filter((segment) => segment.count).map((segment) => segment.text)).toEqual(['3 SCELLÉES', '4 CONSTELLATIONS', '5 VESTIGES']);
    // Drift, place, souffle and the stamp never wear the fold.
    expect(segments.filter((segment) => !segment.count).map((segment) => segment.text)).toEqual(['DÉRIVE 0.42 A.L.', 'LE GOUFFRE', 'SOUFFLE VERS 3 H — 0.36 A.L.', 'V4']);
  });

  it('gives the fold’s class to a count alone', () => {
    expect(HUD).toMatch(/if \(segment\.count\) piece\.className = 'wide-only';/);
    expect(HUD.match(/className = 'wide-only'/g)).toHaveLength(1);
  });

  it('hides that class under the Dart’s own threshold — 430 px, width < 430 there', () => {
    expect(CSS).toMatch(/@media \(max-width: 429\.98px\)\s*\{\s*\.wide-only\s*\{\s*display:\s*none;\s*\}\s*\}/);
  });

  it('lets the line wrap as the text must — never clamped, never on one forced line', () => {
    const silence = rule('#silence');
    expect(silence).not.toBe('');
    expect(silence).not.toMatch(/nowrap|text-overflow|line-clamp|overflow/);
    // The doors wrap too: a Wrap in the Dart, a flex-wrap here.
    expect(rule('#hud-doors')).toMatch(/flex-wrap:\s*wrap/);
  });

  it('on a phone the five doors hold one row — never forced: a tighter breath, and the row still wraps', () => {
    // Measured at 360×687 (31/12): 34 signs at 10 px, 1.6 between the
    // letters, 6 of padding — the row ends at 319, inside the 328 the
    // header keeps; the header stands three lines (104 → 70 px).
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{\s*\/\*[\s\S]{0,420}?#hud \{\s*max-width: calc\(100vw - 32px\);\s*padding-top: 8px;\s*gap: 3px;\s*\}/);
    expect(CSS).toMatch(/#hud-doors button \{\s*padding: 6px;\s*letter-spacing: 1\.6px;\s*\}/);
    // The row still starts where the lines above it do.
    expect(CSS).toMatch(/#hud-doors button:first-child,\s*#hud-doors > \[hidden\] \+ button \{\s*margin-left: -6px;\s*\}/);
    // Never forced onto one line.
    expect(rule('#hud-doors')).not.toMatch(/nowrap|flex-wrap:\s*nowrap/);
  });

  it('the pebble’s unfolded doors keep their height under a finger, and lose width on a phone', () => {
    // The height is the Dart's (44 px targets — sky_map_sheet.dart's law
    // holds for every door); the breadth was the Dart's too, on a wider
    // sky: 264 and 221 px across a 360 px one (31/12).
    expect(rule('.write-door')).toMatch(/min-height:\s*44px/);
    expect(rule('.write-door.is-first')).toMatch(/min-height:\s*46px/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{[\s\S]{0,2600}?\.write-door \{\s*padding: 12px 16px;\s*letter-spacing: 2\.2px;\s*\}/);
    expect(CSS).toMatch(/\.write-door\.is-first \{\s*letter-spacing: 2\.6px;\s*\}/);
  });
});
