// The install bar on a held phone (31/12 — seen at 360 px: four lines,
// 91 px, standing over the stances and the origin node). Pinned so it
// stays read: the bar keeps to two lines on a phone, and whatever stands
// at the foot of the sky rises by the height the bar declares
// (--kenos-bar-h, app/shell.ts) — a desk's furniture too.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const CSS = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

// A rule's body, among those that start a line — the one that places
// its subject (a list of selectors leaves its last one alone on a line).
const body = (selector: string): string => {
  const escaped = selector.replace(/[#.]/g, '\\$&');
  const match = [...CSS.matchAll(new RegExp(`^${escaped} \\{([^}]*)\\}`, 'gm'))].map((found) => found[1]!).find((text) => text.includes('bottom:'));
  return match ?? '';
};

describe('the install bar on a held phone', () => {
  it('keeps to two lines: the word at ten, the path at eight and a half, the button and the cross tightened', () => {
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{\s*\.shell-bar \{\s*gap: 8px;\s*padding: 9px 12px calc\(9px \+ env\(safe-area-inset-bottom\)\);\s*\}/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{[\s\S]{0,260}?\.shell-bar-text \{\s*font-size: 10px;/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{[\s\S]{0,400}?\.shell-bar-hint \{\s*font-size: 8\.5px;/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{[\s\S]{0,600}?\.shell-bar-go \{\s*padding: 8px 10px;\s*font-size: 9\.5px;/);
  });

  it('a desk keeps the bar it had — the tightening lives in the phone’s query alone', () => {
    const plain = (selector: string): string => CSS.match(new RegExp(`^${selector.replace(/[#.]/g, '\\$&')} \\{([^}]*)\\}`, 'm'))?.[1] ?? '';
    expect(plain('.shell-bar')).toMatch(/padding: 12px 18px calc\(12px \+ env\(safe-area-inset-bottom\)\);/);
    expect(plain('.shell-bar-text')).toMatch(/font-size: 11px;/);
  });

  it('the sky’s furniture rises by the height the bar declares — at a desk', () => {
    expect(body('#hint')).toMatch(/bottom: calc\(18px \+ var\(--kenos-bar-h, 0px\)\);/);
    expect(body('#fold')).toMatch(/bottom: calc\(52px \+ var\(--kenos-bar-h, 0px\)\);/);
    expect(body('#origin')).toMatch(/bottom: calc\(44px \+ var\(--kenos-bar-h, 0px\)\);/);
  });

  it('— and on a phone, the stances above all, which the bar stood over', () => {
    expect(CSS).toMatch(/#stances \{\s*top: auto;\s*right: 0;\s*bottom: calc\(80px \+ var\(--kenos-bar-h, 0px\)\);/);
    expect(CSS).toMatch(/#fold \{\s*bottom: calc\(160px \+ var\(--kenos-bar-h, 0px\)\);/);
    expect(CSS).toMatch(/#origin \{\s*left: 12px;\s*bottom: calc\(80px \+ var\(--kenos-bar-h, 0px\)\);/);
  });
});
