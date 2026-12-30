// The DOM is a surface the Flutter app never had: every user content —
// a revelation, a trace, a poem line, a vestige, a whisper — goes
// through textContent, never an HTML sink (docs/PORT_WEB_V4.md, §5.3),
// and the page carries no inline script — its CSP would refuse it.
// The lint (no-unsanitized) holds the DYNAMIC hand-offs today, alone;
// it lets a literal through. This test holds the sinks themselves shut,
// literal or not, on the product's own text — node reads it, nothing
// needs a page.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The sinks, by name: an HTML parser fed by code, or code fed by a string.
const SINKS: readonly { readonly word: RegExp; readonly what: string }[] = [
  { word: /\binnerHTML\b/, what: 'innerHTML' },
  { word: /\bouterHTML\b/, what: 'outerHTML' },
  { word: /\binsertAdjacentHTML\b/, what: 'insertAdjacentHTML' },
  { word: /\bdocument\.write(?:ln)?\b/, what: 'document.write' },
  { word: /\beval\s*\(/, what: 'eval(' },
];

const CLIENT = fileURLToPath(new URL('../../', import.meta.url));
const SRC = join(CLIENT, 'src');
const THIS_FILE = fileURLToPath(import.meta.url);

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    // The product's code — a test runs in node and feeds no page; and
    // this file names the sinks to forbid them.
    if (!entry.name.endsWith('.ts') || entry.name.endsWith('.test.ts') || path === THIS_FILE) return [];
    return [path];
  });
}

describe('no HTML sink in the client', () => {
  it('reads the product’s own text — every sheet builder, none of its tests', () => {
    const files = sources(SRC);
    // A sanity floor: the scan must read the product, not an empty walk.
    expect(files.length).toBeGreaterThan(80);
    expect(files.map((path) => path.slice(CLIENT.length))).toContain('src/app/hud.ts');
    expect(files.map((path) => path.slice(CLIENT.length))).toContain('src/main.ts');
  });

  it('never hands HTML to the page — innerHTML, outerHTML, insertAdjacentHTML, document.write, eval, literal or not', () => {
    const offenders = sources(SRC).flatMap((path) =>
      SINKS.filter((sink) => sink.word.test(readFileSync(path, 'utf8'))).map(
        (sink) => `${path.slice(CLIENT.length)}: ${sink.what}`,
      ),
    );
    expect(offenders).toEqual([]);
  });

  it('the page carries no inline script — every script is a file, no handler rides an attribute, no javascript: URL', () => {
    const html = readFileSync(join(CLIENT, 'index.html'), 'utf8');
    const scripts = html.match(/<script\b[^>]*>/gi) ?? [];
    expect(scripts.length).toBeGreaterThanOrEqual(1);
    const inline = scripts.filter((tag) => !/\bsrc\s*=\s*["'][^"']+["']/i.test(tag));
    expect(inline).toEqual([]);
    // An inline handler is inline script under another name.
    const handlers = html.match(/<[a-z][^>]*\son[a-z]+\s*=\s*["'][^"']*["']/gi) ?? [];
    expect(handlers).toEqual([]);
    expect(html.match(/\bjavascript\s*:/gi) ?? []).toEqual([]);
  });
});
