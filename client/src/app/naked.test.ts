// The signs neither of the page's fonts carries (app/naked.ts): a browser
// that meets one under a web font asks for that font's whole family before
// falling back — measured in Chrome on the 30/12. Three guards, read by
// node: the runs are cut where the signs are; the list holds only signs a
// font truly lacks (coverage.json says what their slices declare); and
// every such sign in the product's own words is in the list — a new naked
// sign cannot arrive undressed. Content is apart: a vestige's Greek, a
// parity fixture's emoji are the ether's, not the page's.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { clothe, isNaked, NAKED_SIGNS } from './naked';

const CLIENT = fileURLToPath(new URL('../../', import.meta.url));
const SRC = join(CLIENT, 'src');
const THIS_FILE = fileURLToPath(import.meta.url);

// The files whose words are the ether's — a server's, a bundle's, a
// fixture's — not the page's own.
const CONTENT: readonly RegExp[] = [/[\\/]observatory[\\/]demo-repository\.ts$/, /\.fixture\.ts$/];

// Carried by the voice that shows them, naked under the other: the mono
// voice names the notes of the pad and of the desk, and Space Mono declares
// these (its latin-ext slice, asked for on demand) — no sign to dress. The
// last guard holds them to it: a font that let one go is heard of.
const CARRIED_ELSEWHERE = '₀₁₂₃₄₅₆₇₈₉';

interface Range {
  readonly low: number;
  readonly high: number;
}

interface Coverage {
  readonly faces: readonly { readonly family: string; readonly slices: readonly { readonly unicodeRange: string }[] }[];
}

function declared(): Map<string, Range[]> {
  const coverage = JSON.parse(readFileSync(join(SRC, 'fonts', 'coverage.json'), 'utf8')) as Coverage;
  const ranges = new Map<string, Range[]>();
  for (const face of coverage.faces) {
    const own = ranges.get(face.family) ?? [];
    for (const slice of face.slices) {
      for (const token of slice.unicodeRange.split(',')) {
        const bounds = token.trim().match(/^U\+([0-9A-F]+)(?:-U\+([0-9A-F]+))?$/i);
        if (bounds === null) continue;
        own.push({ low: Number.parseInt(bounds[1]!, 16), high: Number.parseInt(bounds[2] ?? bounds[1]!, 16) });
      }
    }
    ranges.set(face.family, own);
  }
  return ranges;
}

/** The families in which the sign finds no slice that declares it. */
function nakedIn(code: number, ranges: Map<string, Range[]>): string[] {
  return [...ranges].filter(([, own]) => !own.some((range) => code >= range.low && code <= range.high)).map(([family]) => family);
}

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === '.mimosa' ? [] : sources(path);
    // The product's code — a test runs in node and feeds no page; and this
    // file names the signs to dress them.
    if (!entry.name.endsWith('.ts') || entry.name.endsWith('.test.ts') || path === THIS_FILE || CONTENT.some((apart) => apart.test(path))) return [];
    return [path];
  });
}

/** The string literals of a line of TypeScript, their escapes resolved —
 *  comments skipped: they speak of the signs without showing them. */
function literals(line: string): string[] {
  if (/^\s*(\/\/|\*|\/\*)/.test(line)) return [];
  return [...line.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((match) =>
    match[2]!.replace(/\\u\{([0-9A-F]+)\}|\\u([0-9A-F]{4})|\\x([0-9A-F]{2})/gi, (whole, braced, short, hex) => {
      const code = Number.parseInt(braced ?? short ?? hex!, 16);
      return Number.isNaN(code) ? whole : String.fromCodePoint(code);
    }),
  );
}

/** Every sign of the page's own words that a font lacks, with where it stands. */
function nakedSigns(ranges: Map<string, Range[]>): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const note = (sign: string, where: string): void => {
    const code = sign.codePointAt(0)!;
    // An ASCII letter or digit, a line break, a plain space: of no font's concern.
    if (code < 0x80 || code === 0xa0 || code === 0x2028 || code === 0x2029) return;
    if (nakedIn(code, ranges).length === 0) return;
    const places = found.get(sign) ?? [];
    if (places.length < 3) places.push(where);
    found.set(sign, places);
  };
  for (const path of sources(SRC)) {
    readFileSync(path, 'utf8').split('\n').forEach((line, index) => {
      for (const literal of literals(line)) for (const sign of literal) note(sign, `${path.slice(CLIENT.length)}:${index + 1}`);
    });
  }
  // The page's own text, and what its attributes say — a label, a placeholder.
  const html = readFileSync(join(CLIENT, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const tags = html.match(/<[^>]*>/g) ?? [];
  for (const sign of html.replace(/<[^>]*>/g, '\u0000')) note(sign, 'index.html');
  for (const value of tags.flatMap((tag) => [...tag.matchAll(/=\s*"([^"]*)"/g)].map((match) => match[1]!))) {
    for (const sign of value) note(sign, 'index.html');
  }
  return found;
}

describe('the signs neither font carries', () => {
  const ranges = declared();

  it('two families, each declaring slices — the read is not an empty one', () => {
    expect([...ranges.keys()].sort()).toEqual(['Playfair Display', 'Space Mono']);
    for (const own of ranges.values()) expect(own.length).toBeGreaterThan(10);
  });

  it('are cut in runs — the naked signs apart, the rest as written, and the text comes back whole', () => {
    expect(clothe('Son ─ on')).toEqual([
      { text: 'Son ', naked: false },
      { text: '─', naked: true },
      { text: ' on', naked: false },
    ]);
    expect(clothe('██▓x')).toEqual([
      { text: '██▓', naked: true },
      { text: 'x', naked: false },
    ]);
    expect(clothe('4\u202F213 KM')).toEqual([
      { text: '4', naked: false },
      { text: '\u202F', naked: true },
      { text: '213 KM', naked: false },
    ]);
    expect(clothe('rien à habiller')).toEqual([{ text: 'rien à habiller', naked: false }]);
    expect(clothe('')).toEqual([]);
    expect('Son ─ on ▷ 4\u202F213'.split('').map((sign) => (isNaked(sign) ? `[${sign}]` : sign)).join('')).toBe('Son [─] on [▷] 4[\u202F]213');
    expect(isNaked('ab')).toBe(false);
    expect(isNaked('a')).toBe(false);
    for (const text of ['Son ─ off', 'MENU ⋮ → « INSTALLER »', '█▓▒░CONFIER']) {
      expect(clothe(text).map((part) => part.text).join('')).toBe(text);
    }
  });

  it('the list holds only signs a font truly lacks — none that a slice declares, none twice', () => {
    expect(new Set(NAKED_SIGNS).size).toBe(NAKED_SIGNS.length);
    for (const sign of NAKED_SIGNS) {
      expect(nakedIn(sign.codePointAt(0)!, ranges).length, `« ${sign} »`).toBeGreaterThan(0);
    }
  });

  it('every such sign in the product’s own words is in the list — a new one cannot arrive undressed', () => {
    expect(sources(SRC).length).toBeGreaterThan(80);
    const forgotten = [...nakedSigns(ranges)]
      .filter(([sign]) => !NAKED_SIGNS.includes(sign) && !CARRIED_ELSEWHERE.includes(sign))
      .map(([sign, places]) => `« ${sign} » U+${sign.codePointAt(0)!.toString(16).toUpperCase()} — ${places.join(', ')}`);
    expect(forgotten).toEqual([]);
  });

  it('the signs left to the mono voice are carried by it — at least one slice of Space Mono declares each', () => {
    const mono = ranges.get('Space Mono')!;
    for (const sign of CARRIED_ELSEWHERE) {
      const code = sign.codePointAt(0)!;
      expect(mono.some((range) => code >= range.low && code <= range.high), `« ${sign} »`).toBe(true);
    }
  });

  it('the page’s own static text wears no naked sign bare — a span of the device’s font, or a button the sheet dresses', () => {
    // The first layout reads the page before any code runs: a bare sign
    // there asks for a slice before the code can dress it (measured on the
    // 30/12: the Mirror's three chips, written « ＋ Image » in the HTML).
    const html = readFileSync(join(CLIENT, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const dressed = html
      .replace(/<span class="naked">[^<]*<\/span>/g, '')
      // styles.css gives these buttons a font of the device: the two bars' crosses.
      .replace(/<button\b[^>]*class="[^"]*\bshell-bar-no\b[^"]*"[^>]*>[^<]*<\/button>/g, '');
    const bare = [...dressed.replace(/<[^>]*>/g, '\u0000')].filter((sign) => NAKED_SIGNS.includes(sign));
    expect([...new Set(bare)]).toEqual([]);
    // A placeholder is text the page shows before any code speaks.
    for (const value of html.match(/\bplaceholder="[^"]*"/g) ?? []) {
      expect([...value].filter((sign) => NAKED_SIGNS.includes(sign)), value).toEqual([]);
    }
  });
});
