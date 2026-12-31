// The hand (app/cursor.ts), read by node. Seen 31/12 on a 360 px phone:
// every touch lit the reticle — the media query says what the screen's
// primary pointer is, not what just touched it — and it stayed painted at
// the last finger's place, above every sheet (z 50): over a vestige's, a
// ring and a dot no touch should leave. Pinned so a finger never lights it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SOURCE = readFileSync(new URL('./cursor.ts', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

describe('the hand', () => {
  it('only the mouse is the hand: every event the reticle hears comes from it, and a finger or a stylus lays it away', () => {
    expect(SOURCE).toMatch(/const hand = \(event: PointerEvent\): boolean => event\.pointerType === 'mouse';/);
    expect(SOURCE).toMatch(/window\.addEventListener\('pointermove', \(event\) => \{\s*if \(hand\(event\)\) move\(event\);\s*\}, \{ passive: true \}\);/);
    expect(SOURCE).toMatch(/window\.addEventListener\('pointerover', \(event\) => \{\s*if \(hand\(event\)\) move\(event\);\s*\}, \{ passive: true \}\);/);
    expect(SOURCE).toMatch(/window\.addEventListener\('pointerdown', \(event\) => \{\s*if \(!hand\(event\)\) \{\s*leave\(\);\s*return;\s*\}\s*down = true;/);
    expect(SOURCE).toMatch(/const up = \(event: PointerEvent\): void => \{\s*if \(!hand\(event\)\) return;\s*down = false;/);
  });

  it('the screen’s own law stays: no fine pointer, no hand at all', () => {
    expect(SOURCE).toMatch(/root\.classList\.toggle\('has-cursor', fine\.matches\);\s*if \(!fine\.matches\) leave\(\);/);
  });

  it('the reticle stands above every sheet — that is why a finger must never light it', () => {
    expect(CSS).toMatch(/#cursor \{[^}]*z-index: 50;/);
    expect(CSS).toMatch(/#cursor\.is-on \{\s*opacity: 1;\s*\}/);
  });
});
