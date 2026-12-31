// LA CARTE DU CIEL on a short screen (31/12 — seen at 360×687, Hugo's
// phone: the card ran 90 px past its sheet, REFERMER and the way back to
// the tutorial under the fold, while the product's card held whole). Pinned
// so it stays read: the card keeps to the room the shell's bar leaves
// (--kenos-bar-h, app/shell.ts), its square yields first, its seven bodies
// fold four and three on a phone, and its foot — the two doors — stays
// pinned to the card's bottom edge when the card scrolls.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const CSS = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

// A rule's body, the one that opens a line under its selector alone.
const body = (selector: string): string => CSS.match(new RegExp(`^${selector.replace(/[#.]/g, '\\$&')} \\{([^}]*)\\}`, 'm'))?.[1] ?? '';

describe('LA CARTE DU CIEL on a short screen', () => {
  it('the card keeps to the room the shell’s bar leaves — centred in it at a desk, sixteen above it on a phone', () => {
    expect(body('#skymap')).toMatch(/top: calc\(\(100vh - var\(--kenos-bar-h, 0px\)\) \/ 2\);/);
    expect(body('#skymap')).toMatch(/max-height: calc\(100vh - 32px - var\(--kenos-bar-h, 0px\)\);/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{[\s\S]*?#skymap \{\s*top: auto;\s*bottom: calc\(16px \+ var\(--kenos-bar-h, 0px\)\);\s*max-height: calc\(100dvh - 32px - var\(--kenos-bar-h, 0px\)\);\s*transform: translate\(-50%, 0\);\s*\}/);
    // A card that overflows scrolls — it never spills over the sky.
    expect(body('#skymap')).toMatch(/overflow-y: auto;/);
  });

  it('the square yields first — never under two hundred — and stays centred', () => {
    const canvas = body('#skymap-canvas');
    expect(canvas).toMatch(/width: min\(100%, max\(200px, calc\(100dvh - 420px - var\(--kenos-bar-h, 0px\)\)\)\);/);
    // The room the rest of the card needs, at its most on a phone: title
    // and hint, two rows of bodies, the legend's five lines, the foot.
    expect(canvas).toMatch(/aspect-ratio: 1;/);
    expect(canvas).toMatch(/margin: 16px auto 0;/);
  });

  it('on a phone the seven bodies fold four and three — their rows stay at forty-four', () => {
    expect(body('.skymap-body')).toMatch(/min-height: 44px;/);
    expect(body('.skymap-body')).toMatch(/font: 400 11px\/44px var\(--mono\);/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{[\s\S]*?\.skymap-body \{\s*padding: 0 4px;\s*\}/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{[\s\S]*?#skymap-legend \{\s*line-height: 1\.7;\s*\}/);
  });

  it('the foot is pinned to the card’s bottom edge, wearing the card’s void — REFERMER first', () => {
    expect(body('#skymap-foot')).toMatch(/position: sticky;\s*bottom: -20px;\s*display: flex;\s*flex-wrap: wrap;\s*justify-content: center;\s*margin: 4px -20px -20px;\s*padding: 0 20px 20px;\s*background: var\(--void\);/);
    expect(body('#skymap')).toMatch(/background: var\(--void\);/);
    // The foot is the card's last child, inside the sheet that scrolls.
    const sheet = HTML.slice(HTML.indexOf('<section id="skymap"'), HTML.indexOf('</section>', HTML.indexOf('<section id="skymap"')));
    expect(sheet.lastIndexOf('<div id="skymap-foot">')).toBeGreaterThan(sheet.lastIndexOf('<p id="skymap-legend"'));
    expect(sheet.indexOf('<div id="skymap-foot">')).toBeGreaterThan(sheet.indexOf('<div id="skymap-bodies"'));
    expect(HTML).toMatch(/<div id="skymap-foot">\s*<button type="button" id="skymap-close">REFERMER<\/button>\s*<button type="button" id="skymap-tutorial"><\/button>/);
    expect(body('#skymap-foot #skymap-close').trim()).toBe('margin: 0;');
  });
});
