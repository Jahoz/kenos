// The page's fonts travel as sliced WOFF2 (tool/subset-fonts.mjs): what the
// sheet declares is what the files carry, together they carry exactly what
// the TTF did, and the first visit stays light. Node reads the bytes —
// fontkit decodes the WOFF2 itself — nothing needs a page; the drawing
// itself is proven where it is seen (the harness's polices.mjs, the same
// page built on the TTF and on the slices, drawing by drawing).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import { describe, expect, it } from 'vitest';

interface Slice {
  readonly name: string;
  readonly file: string;
  readonly bytes: number;
  /** What the sheet declares: "U+0020-U+007E, U+00A0-U+00AC, U+0131". */
  readonly unicodeRange: string;
}

interface Face {
  readonly name: string;
  readonly family: string;
  readonly weight: number;
  readonly style: string;
  /** From the repository's root: assets/fonts/<name>.ttf, the Flutter app's own. */
  readonly source: string;
  readonly sourceBytes: number;
  readonly slices: readonly Slice[];
}

interface Coverage {
  readonly generatedBy: string;
  readonly faces: readonly Face[];
}

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const FONTS = join(REPO, 'client/src/fonts');
const coverage = JSON.parse(readFileSync(join(FONTS, 'coverage.json'), 'utf8')) as Coverage;
const sheet = readFileSync(join(REPO, 'client/src/fonts.css'), 'utf8');
const page = readFileSync(join(REPO, 'client/index.html'), 'utf8');

// Every sign the client's source speaks beyond ASCII — the scan of 30/12
// (86), and the scramble alphabet's blocks (app/hud.ts: █▓▒░). A face that
// carries one declares it; a face that does not (the blocks, the emoji)
// lets the device's font draw it, as the whole TTF did.
const CLIENT_SIGNS = [
  0xa7, 0xab, 0xb0, 0xb1, 0xb2, 0xb7, 0xbb, 0xc0, 0xc2, 0xc7, 0xc8, 0xc9, 0xca, 0xce, 0xcf,
  0xd7, 0xd9, 0xdb, 0xe0, 0xe1, 0xe2, 0xe3, 0xe4, 0xe7, 0xe8, 0xe9, 0xea, 0xeb, 0xec, 0xed, 0xee, 0xef, 0xf1, 0xf2,
  0xf3, 0xf4, 0xf5, 0xf6, 0xf9, 0xfa, 0xfb, 0xfc, 0xfd, 0xff, 0x152, 0x153, 0x394, 0x3a3, 0x3a9, 0x3b1, 0x3ba,
  0x3bc, 0x3bf, 0x3c0, 0x3c2, 0x3c3, 0x3cc, 0x2013, 0x2014, 0x2016, 0x2019, 0x201c, 0x201d, 0x2026, 0x2192, 0x2193,
  0x2197, 0x2212, 0x2219, 0x221a, 0x2248, 0x2264, 0x22c5, 0x22ee, 0x2500, 0x25a1, 0x25aa, 0x25ab, 0x25b7, 0x25cb,
  0x25cf, 0x25e6, 0x2715, 0xff0b, 0x1f312, 0x1fab6,
  0x2588, 0x2593, 0x2592, 0x2591,
];

// "U+0020-U+007E, U+00A0-U+00AC, U+0131" → the signs it names.
function signsOf(range: string): Set<number> {
  const out = new Set<number>();
  for (const part of range.split(', ')) {
    const bounds = part.split('-U+').map((bound) => Number.parseInt(bound.replace('U+', ''), 16));
    const from = bounds[0] ?? Number.NaN;
    const to = bounds[bounds.length - 1] ?? from;
    for (let cp = from; cp <= to; cp += 1) out.add(cp);
  }
  return out;
}

// A face is one TTF or one WOFF2 here — never a collection.
function faceOf(bytes: Uint8Array): fontkit.Font {
  const opened = fontkit.create(bytes);
  if ('fonts' in opened) throw new Error('a collection of fonts where one face was expected');
  return opened;
}

const sorted = (signs: Iterable<number>): number[] => [...signs].sort((a, b) => a - b);
const latinOf = (face: Face): Slice => {
  const latin = face.slices.find((slice) => slice.name === 'latin');
  if (latin === undefined) throw new Error(`${face.name}: no latin slice`);
  return latin;
};

describe('the page’s fonts, cut into slices', () => {
  it('are four faces, each cut in one or more slices, each slice declared with its range', () => {
    expect(coverage.faces.map((face) => face.name)).toEqual(['SpaceMono-Regular', 'SpaceMono-Bold', 'PlayfairDisplay', 'PlayfairDisplay-Italic']);
    for (const face of coverage.faces) {
      expect(face.slices.length, face.name).toBeGreaterThanOrEqual(2);
      for (const slice of face.slices) expect(slice.unicodeRange, `${face.name} ${slice.name}`).toMatch(/^U\+[0-9A-F]{4}(-U\+[0-9A-F]{4})?(, U\+[0-9A-F]{4}(-U\+[0-9A-F]{4})?)*$/);
    }
  });

  it('together, declare exactly the whole face — nothing lost, nothing gained, nothing declared twice', () => {
    for (const face of coverage.faces) {
      const whole = new Set(faceOf(readFileSync(join(REPO, face.source))).characterSet);
      const declared = new Set<number>();
      for (const slice of face.slices) {
        for (const cp of signsOf(slice.unicodeRange)) {
          // Nothing declared twice: a sign two slices would declare is read from one of them by the sheet's order alone.
          expect(declared.has(cp), `${face.name}: U+${cp.toString(16).toUpperCase()} declared by two slices`).toBe(false);
          declared.add(cp);
        }
      }
      expect(sorted(declared), face.name).toEqual(sorted(whole));
    }
  });

  it('declare every sign the client speaks that the face carries', () => {
    for (const face of coverage.faces) {
      const whole = new Set(faceOf(readFileSync(join(REPO, face.source))).characterSet);
      const declared = new Set(face.slices.flatMap((slice) => [...signsOf(slice.unicodeRange)]));
      const spoken = CLIENT_SIGNS.filter((cp) => whole.has(cp));
      // A sanity floor: the scan read the client, not an empty walk.
      expect(spoken.length, face.name).toBeGreaterThanOrEqual(60);
      expect(spoken.filter((cp) => !declared.has(cp)).map((cp) => `U+${cp.toString(16).toUpperCase()}`), face.name).toEqual([]);
    }
  });

  it('each slice is a file that weighs what coverage.json says, less than its TTF, and carries every sign it declares', () => {
    for (const face of coverage.faces) {
      const source = readFileSync(join(REPO, face.source));
      expect(source.byteLength, face.source).toBe(face.sourceBytes);
      for (const slice of face.slices) {
        const bytes = readFileSync(join(FONTS, slice.file));
        expect(bytes.byteLength, slice.file).toBe(slice.bytes);
        expect(bytes.byteLength, slice.file).toBeLessThan(source.byteLength);
        // The WOFF2 header, as the browser reads it: "wOF2".
        expect(bytes.subarray(0, 4).toString('latin1'), slice.file).toBe('wOF2');
        const carried = new Set(faceOf(bytes).characterSet);
        expect([...signsOf(slice.unicodeRange)].filter((cp) => !carried.has(cp)).map((cp) => `U+${cp.toString(16).toUpperCase()}`), slice.file).toEqual([]);
      }
    }
  });

  it('the latin slices stay under 160 000 bytes together — the first visit’s guard', () => {
    const firstVisit = coverage.faces.reduce((sum, face) => sum + latinOf(face).bytes, 0);
    expect(firstVisit).toBeLessThan(160_000);
    expect(firstVisit).toBeGreaterThan(100_000);
  });

  it('the sheet declares what coverage.json holds — each slice a file, latin last, no TTF, nothing inlined', () => {
    const flat = sheet.replace(/\s+/g, ' ');
    expect(flat.match(/@font-face/g)?.length).toBe(coverage.faces.reduce((sum, face) => sum + face.slices.length, 0));
    expect(flat).not.toMatch(/\.ttf|data:font/);
    for (const face of coverage.faces) {
      // The latin slice is awaited (block): a word never changes face; an on-demand slice swaps.
      for (const slice of face.slices) {
        const family = `font-family: "${face.family}"; font-style: ${face.style}; font-weight: ${face.weight}; font-display: ${slice.name === 'latin' ? 'block' : 'swap'};`;
        expect(flat, `${face.name} ${slice.name}`).toContain(`${family} src: url("./fonts/${slice.file}?no-inline") format("woff2"); unicode-range: ${slice.unicodeRange};`);
      }
      // Latin is declared last: a sign two slices carry is read from the one already on the wire.
      const lastOfFace = flat.lastIndexOf(`src: url("./fonts/${latinOf(face).file}?no-inline")`);
      for (const slice of face.slices) expect(flat.indexOf(`src: url("./fonts/${slice.file}?no-inline")`), `${face.name} ${slice.name}`).toBeLessThanOrEqual(lastOfFace);
    }
  });

  it('the page preloads the three latin slices the Seuil speaks in — WOFF2, cross-origin — and no TTF', () => {
    const preloads = page.match(/<link rel="preload"[^>]*>/g) ?? [];
    const fonts = preloads.filter((tag) => tag.includes('as="font"'));
    expect(preloads).toHaveLength(fonts.length);
    expect(fonts).toHaveLength(3);
    for (const tag of fonts) {
      expect(tag).toMatch(/href="\/src\/fonts\/[A-Za-z]+(-[A-Za-z]+)?-latin\.woff2" as="font" type="font\/woff2" crossorigin/);
    }
    expect(fonts.map((tag) => /href="\/src\/fonts\/(.+)-latin\.woff2"/.exec(tag)?.[1]).sort()).toEqual(['PlayfairDisplay-Italic', 'PlayfairDisplay', 'SpaceMono-Regular'].sort());
    expect(page).not.toMatch(/\.ttf/);
  });

  it('leave no TTF beside them, and no slice the coverage does not know', () => {
    const files = readdirSync(FONTS).filter((name) => name !== 'coverage.json' && name !== 'slices.test.ts');
    expect(files.filter((name) => !name.endsWith('.woff2'))).toEqual([]);
    expect(files.sort()).toEqual(coverage.faces.flatMap((face) => face.slices.map((slice) => slice.file)).sort());
  });
});
