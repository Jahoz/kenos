// The click a touch makes of itself (app/ghost-click.ts), read by node.
// Seen 31/12 on a 360 px phone, traced event by event: the tap on a shard
// is resolved on the release, the sheet opens at once under the finger,
// and the click the browser makes of that touch lands on the sheet — its
// own door — which closes in the same gesture. A mouse's click goes to
// what was pressed (the canvas) and leaves it open. Pinned so the sheet
// stays.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GHOST_CLICK_MS, GHOST_CLICK_PX, isGhostClick } from './ghost-click';

const SOURCE = readFileSync(new URL('./ghost-click.ts', import.meta.url), 'utf8');
const MAIN = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');

describe('the click a touch makes of itself', () => {
  it('a click at the press, or within the finger’s shift, is the touch’s own — further, it is another gesture', () => {
    expect(isGhostClick(180, 400, 180, 400)).toBe(true);
    expect(isGhostClick(180 + GHOST_CLICK_PX, 400, 180, 400)).toBe(true);
    expect(isGhostClick(180, 400 - GHOST_CLICK_PX, 180, 400)).toBe(true);
    expect(isGhostClick(180 + GHOST_CLICK_PX + 1, 400, 180, 400)).toBe(false);
    expect(isGhostClick(60, 120, 180, 400)).toBe(false);
    // The finger's own shift, the press's breath.
    expect(GHOST_CLICK_PX).toBe(48);
    expect(GHOST_CLICK_MS).toBe(700);
  });

  it('the click is taken at the window, in capture, once — then the guard stands down, or with its breath', () => {
    expect(SOURCE).toMatch(/if \(pressed === null \|\| !isGhostClick\(event\.clientX, event\.clientY, pressed\.x, pressed\.y\)\) return;\s*event\.stopPropagation\(\);\s*event\.preventDefault\(\);\s*standDown\(\);/);
    expect(SOURCE).toMatch(/window\.removeEventListener\('click', take, true\);/);
    expect(SOURCE).toMatch(/window\.addEventListener\('click', take, true\);\s*timer = window\.setTimeout\(standDown, GHOST_CLICK_MS\);/);
    // Arming again never stacks a second ear.
    expect(SOURCE).toMatch(/arm\(x, y\) \{\s*standDown\(\);\s*pressed = \{ x, y \};/);
  });

  it('only a gesture of the sky that opened something, under a touch, arms it — the mouse arms nothing', () => {
    expect(MAIN).toMatch(/window\.addEventListener\('pointerdown', \(event\) => \{\s*if \(event\.pointerType === 'touch'\) touchPress = \{ x: event\.clientX, y: event\.clientY \};\s*\}, true\);/);
    expect(MAIN).toMatch(/const gestureOfTheSky = \(gesture: \(\) => void\): void => \{\s*const before = ritual\.phase;\s*gesture\(\);\s*if \(ritual\.phase !== before && touchPress !== null\) ghostClick\.arm\(touchPress\.x, touchPress\.y\);\s*\};/);
    // Both roads of a release: the tap, and the end of a hold.
    expect(MAIN).toMatch(/tap\(x: number, y: number\): void \{\s*gestureOfTheSky\(\(\) => ritual\.tap\(x, y\)\);\s*\},/);
    expect(MAIN).toMatch(/holdEnd\(\): void \{\s*handOnSky = false;\s*gestureOfTheSky\(\(\) => ritual\.holdEnd\(\)\);\s*\},/);
  });
});
