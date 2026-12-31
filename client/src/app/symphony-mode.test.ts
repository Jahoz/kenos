// The Symphonie reads as a mode (frequencies_screen.dart: a screen of its
// own — the way back, the count, the field, one line). Read by node,
// 31/12 — the phone's report: the instrument open, nothing on the sky
// said how to leave it, nor what to do in it. Pinned so it stays read.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const CSS = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const HUD = readFileSync(new URL('./hud.ts', import.meta.url), 'utf8');
const MAIN = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');

const row = HTML.slice(HTML.indexOf('<nav id="hud-doors"'), HTML.indexOf('</nav>', HTML.indexOf('<nav id="hud-doors"')));

describe('the Symphonie reads as a mode', () => {
  it('the way back is the product’s own word, first of the header’s row, hidden until the instrument opens', () => {
    expect(row.match(/<!--[\s\S]*?-->\s*<button[^>]*>([^<]*)<\/button>/)![1]).toBe('← LA CARTE');
    expect(row).toMatch(/<button[^>]*id="symphony-leave"[^>]*data-gate="leave"[^>]*hidden/);
    expect(HUD).toMatch(/symphonyLeave\.hidden = !open;/);
    expect(MAIN).toMatch(/gate === 'leave'[\s\S]{0,400}?if \(symphony\.open\) router\.replace\(SPACE\);/);
  });

  it('while open, the header keeps the way back, the sound and the instrument’s own door', () => {
    expect(CSS).toMatch(
      /body\.is-symphony #headline,\s*body\.is-symphony #silence,\s*body\.is-symphony #hud-doors \[data-gate="impact"\],\s*body\.is-symphony #hud-doors \[data-gate="map"\],\s*body\.is-symphony #recenter,\s*body\.is-symphony #origin \{\s*display: none;\s*\}/,
    );
    expect(CSS).not.toMatch(/body\.is-symphony #hud-doors \[data-gate="(sound|waves)"\]/);
    // A hidden way back never shifts the row's start.
    expect(CSS).toMatch(/#hud-doors > \[hidden\] \+ button \{\s*margin-left: -8px;\s*\}/);
  });

  it('the sky’s invitation stands under the sky’s furniture and never takes the touch', () => {
    const rule = CSS.match(/#symphony-invite \{([^}]*)\}/)![1]!;
    expect(rule).toMatch(/pointer-events:\s*none/);
    expect(rule).toMatch(/z-index:\s*2;/);
    // Empty in the page: one source for its words (audio/symphony-conduct.ts).
    expect(HTML).toMatch(/<p id="symphony-invite" hidden><\/p>/);
  });

  it('closing the instrument takes the first-time veil and the invitation down — neither marked understood', () => {
    expect(HUD).toMatch(/if \(!open\) \{\s*symphonyGuide\.hidden = true;\s*symphonyGuide\.onclick = null;\s*\}/);
    expect(HUD).toMatch(/symphonyInvite\.hidden = !symphonyShown \|\| step !== 'first';/);
    // The veil is still marked by its own touch alone.
    expect(HUD).toMatch(/symphonyGuide\.onclick = \(\) => \{[\s\S]{0,160}?onUnderstood\(\);/);
  });

  it('the desk’s line is the conduct — the recap until the hand has learned', () => {
    expect(HTML).toMatch(/<p class="symphony-hand" id="symphony-conduct">TOUCHE · TIENS · GLISSE · REJOINS UNE ONDE<\/p>/);
    expect(HUD).toMatch(/symphonyConductLine\.dataset\.step = step;/);
  });

  it('the instrument takes the whole sky: a press is a note, never a reading', () => {
    expect(MAIN).toMatch(/holdStart\(x: number, y: number\): boolean \{\s*if \(symphony\.open\) return false;/);
  });

  it('the instrument opening, a hand on the sky, or Échap, fold the pebble’s doors back', () => {
    expect(MAIN).toMatch(/function openSymphony\(\): void \{[\s\S]{0,300}?gatePinned = false;/);
    expect(MAIN).toMatch(/if \(symphony\.open\) return false;\s*gatePinned = false;/);
    expect(MAIN).toMatch(/else if \(gatePinned && ritual\.phase === 'idle'\) gatePinned = false;\s*else ritual\.leave\(\);/);
  });
});
