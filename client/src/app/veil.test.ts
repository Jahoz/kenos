// The veils of the first journey (app/veil.ts): the page behind a veil is
// inert, and the touch that lifts the last veil ends on the veil. Read by
// node, 31/12 — measured at 412 px: the rings' guide lifts on the press,
// the release's click fell on the pebble under the door, and the doors of
// writing opened alone. Pinned so the click never falls under again.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { watchVeils } from './veil';

const SOURCE = readFileSync(new URL('./veil.ts', import.meta.url), 'utf8');
const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

describe('the veils of the first journey', () => {
  it('the page watches its veils', () => {
    expect(typeof watchVeils).toBe('function');
  });

  it('the five veils, in the order a traveller meets them, are the page’s own', () => {
    const ids = [...SOURCE.match(/const VEILS = \[([^\]]*)\]/)![1]!.matchAll(/'([a-z-]+)'/g)].map((found) => found[1]);
    expect(ids).toEqual(['seuil', 'aube', 'tutorial', 'guide', 'symphony-guide']);
    for (const id of ids) expect(HTML, id).toContain(`id="${id}"`);
  });

  it('a veil lifted under a pressed pointer takes the click of its release — once, and no longer than the press could last', () => {
    expect(SOURCE).toMatch(/if \(underVeil && veil === null && pressed > 0\) \{\s*endGuard\(\);\s*window\.addEventListener\('click', take, true\);/);
    // Taken at the window, before anything under the veil could hear it.
    expect(SOURCE).toMatch(/const take = \(event: Event\): void => \{\s*event\.stopPropagation\(\);\s*event\.preventDefault\(\);\s*endGuard\(\);/);
    // The guard ends with the click, with the release's breath, or with the press.
    expect(SOURCE).toMatch(/const LIFT_GUARD_MS = 3000;/);
    expect(SOURCE).toMatch(/const RELEASE_GUARD_MS = 150;/);
    expect(SOURCE).toMatch(/guard = window\.setTimeout\(endGuard, RELEASE_GUARD_MS\);/);
  });

  it('a veil lifted from the keyboard arms nothing — no pointer was pressed', () => {
    // The counters: every press counted on the way down, released on the way up.
    expect(SOURCE).toMatch(/window\.addEventListener\('pointerdown', \(\) => \{ pressed \+= 1; \}, true\);/);
    expect(SOURCE).toMatch(/window\.addEventListener\('pointerup', releasePointer, true\);\s*window\.addEventListener\('pointercancel', releasePointer, true\);/);
  });

  it('the page behind a veil is still inert — keyboard and screen reader stay on the veil', () => {
    expect(SOURCE).toMatch(/node\.inert = veil !== null;/);
    expect(SOURCE).toMatch(/veil\?\.querySelector<HTMLElement>\('button:not\(\[hidden\]\)'\)\?\.focus\(\{ preventScroll: true \}\);/);
  });
});
