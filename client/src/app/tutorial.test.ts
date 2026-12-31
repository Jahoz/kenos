// LE PREMIER CIEL — the first sky's tutorial, read by node (31/12). Hugo,
// on his phone: "tutorial screens are missing". Three veils in one,
// between the pact and the first sky; the page hears "entered" only once
// they lift, so the install bar never lands over the teaching; LA CARTE
// carries the way back. Pinned so it stays.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const HUD = readFileSync(new URL('./hud.ts', import.meta.url), 'utf8');
const MAIN = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

const veil = HTML.slice(HTML.indexOf('<section id="tutorial"'), HTML.indexOf('</section>', HTML.indexOf('<section id="tutorial"')));

describe('LE PREMIER CIEL — the first sky’s tutorial', () => {
  it('stands in the page between the Aube and the rings’ guide — empty: the HUD dresses it in the speaker’s tongue', () => {
    expect(HTML.indexOf('id="aube"')).toBeLessThan(HTML.indexOf('id="tutorial"'));
    expect(HTML.indexOf('id="tutorial"')).toBeLessThan(HTML.indexOf('<section id="guide"'));
    expect(veil).toMatch(/<section id="tutorial" role="dialog" aria-label="Le premier ciel" hidden>/);
    for (const id of ['tutorial-name', 'tutorial-step', 'tutorial-line', 'tutorial-body', 'tutorial-enter', 'tutorial-skip']) {
      expect(veil, id).toContain(`id="${id}"`);
    }
    // A door the keyboard reaches first, PASSER under it.
    expect(veil.indexOf('id="tutorial-enter"')).toBeLessThan(veil.indexOf('id="tutorial-skip"'));
    expect(veil).toMatch(/<button type="button" id="tutorial-enter" class="door"><\/button>/);
    expect(veil).toMatch(/<button type="button" id="tutorial-skip" class="quiet small"><\/button>/);
  });

  it('the sky’s furniture waits under it, as under the rings’ guide', () => {
    expect(CSS).toMatch(/#guide,\s*#symphony-guide,\s*#tutorial \{[\s\S]{0,120}?z-index: 11;/);
  });

  it('a touch anywhere but on PASSER steps; a door counts a pointer once — the keyboard’s click alone', () => {
    expect(HUD).toMatch(/tutorialVeil\.onpointerdown = \(event\) => \{[\s\S]{0,260}?event\.target\.closest\('#tutorial-skip'\) !== null\) return;\s*advance\(\);/);
    expect(HUD).toMatch(/const fromKeyboard = \(event: MouseEvent\): void => \{\s*if \(event\.detail === 0\) advance\(\);/);
    expect(HUD).toMatch(/tutorialEnter\.onclick = fromKeyboard;/);
    expect(HUD).toMatch(/tutorialSkip\.onclick = close;/);
  });

  it('a mouse’s eye is taught the wheel, a finger’s the pinch; the last veil is the plan; the last door is the sky', () => {
    expect(HUD).toMatch(/const lines = coarse \? veil\.body : \(veil\.bodyDesk \?\? veil\.body\);/);
    expect(HUD).toMatch(/node\.className = veil\.places === true \? 'guide-body tutorial-place' : 'guide-body';/);
    expect(HUD).toMatch(/tutorialEnter\.textContent = last \? words\.enter : words\.next;/);
    expect(HUD).toMatch(/tutorialStep\.textContent = `\$\{at \+ 1\} \/ \$\{total\}`;/);
  });

  it('it comes and goes with the page’s breath — inert under it, the furniture back when it lifts', () => {
    expect(HUD).toMatch(/tutorialVeil\.hidden = true;\s*\/\/ The furniture comes back with the traveller\.\s*root\.classList\.remove\('is-aube'\);\s*resolve\(\);/);
    expect(HUD).toMatch(/root\.classList\.add\('is-aube'\);\s*tutorialVeil\.hidden = false;/);
  });

  it('the page hears "entered" only when the tutorial lifts — the install bar never lands over the teaching', () => {
    expect(MAIN).toMatch(/if \(pactPending\) tellShell\('kenos-accord-waiting'\);\s*else if \(tutorial\.seen\(\)\) tellShell\('kenos-entered'\);/);
    expect(MAIN).toMatch(/if \(!tutorial\.seen\(\)\) \{\s*void hud\.showTutorial\(\)\.then\(\(\) => \{\s*tutorial\.markSeen\(\);\s*tellShell\('kenos-entered'\);\s*if \(!corpse\.hasSeenGuide\(\)\) void corpse\.showGuide\(\);/);
  });

  it('LA CARTE carries the way back — REFERMER keeps its place, the other door beside it', () => {
    const foot = HTML.slice(HTML.indexOf('<div id="skymap-foot">'), HTML.indexOf('</div>', HTML.indexOf('<div id="skymap-foot">')));
    expect(foot).toContain('<button type="button" id="skymap-close">REFERMER</button>');
    expect(foot).toMatch(/<button type="button" id="skymap-tutorial"><\/button>/);
    expect(HUD).toMatch(/byId<HTMLButtonElement>\('skymap-tutorial'\)\.textContent = tutorial\.again;/);
    expect(HUD).toMatch(/tutorialVeil\.setAttribute\('aria-label', tutorial\.title\);/);
    expect(MAIN).toMatch(/hud\.onTutorialReplay\(\(\) => \{\s*setMapVisible\(false\);\s*void hud\.showTutorial\(\);/);
    expect(CSS).toMatch(/#skymap-foot #skymap-close \{\s*margin: 0;\s*\}/);
  });
});
