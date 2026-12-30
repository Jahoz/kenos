#!/usr/bin/env node
// KENOS — the page's fonts, cut into slices.
//
// The product carries four faces (assets/fonts — the Flutter app's own,
// declared in pubspec.yaml). A French or English page reads a few hundred
// of their glyphs, yet the whole TTF travelled with every first visit:
// 362 Ko, more than all the code. This tool cuts each face into the slices
// a reader can call for, as WOFF2 (docs/PORT_WEB_V4.md, the PWA):
//
//   latin       Google Fonts' "latin" block plus the symbols the client's
//               own voice speaks (rules, arrows, mathematics, shapes): the
//               only slice a French or English page ever downloads;
//   latin-ext   Google Fonts' "latin-ext" (Polish, Czech, Turkish,
//               Vietnamese…) and every other sign the font carries outside
//               latin and cyrillic — the few Greek signs included: too few
//               to stand alone (a slice of a handful of glyphs draws its
//               small sizes differently from the whole face, measured
//               30/12) — on demand, when a text holds such a sign;
//   cyrillic    on demand too.
//
//   pnpm fonts:build   writes the slices (src/fonts/*.woff2), the coverage
//                      they declare (src/fonts/coverage.json) and the sheet
//                      that declares it (src/fonts.css);
//   pnpm fonts:check   rebuilds all of it in memory and compares it, byte
//                      for byte, with what the repository holds — non-zero
//                      on any difference.
//
// Nothing is copied by hand: the sheet reads coverage.json, so does the
// test (src/fonts/slices.test.ts). The sources stay where they are — a
// slice is derived from the TTF, never edited, and the union of a face's
// slices is proven here to be the face's whole character set. The drawing
// itself is proven where it is seen: the same page built on the TTF and on
// the slices renders every sample identically (the harness's polices.mjs).
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';

const CLIENT = fileURLToPath(new URL('../', import.meta.url));
const SOURCES = fileURLToPath(new URL('../../assets/fonts/', import.meta.url));
const SLICES_DIR = 'src/fonts';
const COVERAGE = `${SLICES_DIR}/coverage.json`;
const SHEET = 'src/fonts.css';

const [command] = process.argv.slice(2);
if (command !== 'build' && command !== 'check') {
  console.error('usage: node tool/subset-fonts.mjs <build|check>');
  process.exit(2);
}

// The four faces the page speaks in (styles.css: --mono, --serif), in the
// order the sheet declares them.
const FACES = [
  { name: 'SpaceMono-Regular', family: 'Space Mono', weight: 400, style: 'normal' },
  { name: 'SpaceMono-Bold', family: 'Space Mono', weight: 700, style: 'normal' },
  { name: 'PlayfairDisplay', family: 'Playfair Display', weight: 400, style: 'normal' },
  { name: 'PlayfairDisplay-Italic', family: 'Playfair Display', weight: 400, style: 'italic' },
];

// Google Fonts' "latin" slice for the Latin reader (fonts.googleapis.com).
const GOOGLE_LATIN = [
  [0x0000, 0x00ff], [0x0131, 0x0131], [0x0152, 0x0153], [0x02bb, 0x02bc],
  [0x02c6, 0x02c6], [0x02da, 0x02da], [0x02dc, 0x02dc], [0x0304, 0x0304],
  [0x0308, 0x0308], [0x0329, 0x0329], [0x2000, 0x206f], [0x20ac, 0x20ac],
  [0x2122, 0x2122], [0x2191, 0x2191], [0x2193, 0x2193], [0x2212, 0x2212],
  [0x2215, 0x2215], [0xfeff, 0xfeff], [0xfffd, 0xfffd],
];
// The client's own symbols: the double bar, arrows, mathematics, box
// drawing, blocks and geometric shapes (the light rule — thousands of times
// in styles.css — and the scramble alphabet's blocks █▓▒░, app/hud.ts), the
// dingbats (the cross), the fullwidth plus — read from the client's source.
// A sign the fonts do not carry today (the blocks are among those) falls to
// the device's font, as it did with the whole TTF.
const SYMBOLS = [
  [0x2016, 0x2016], [0x2190, 0x21ff], [0x2200, 0x22ff], [0x2500, 0x25ff],
  [0x2700, 0x27bf], [0xff0b, 0xff0b],
];
const CYRILLIC = [[0x0400, 0x052f], [0x2de0, 0x2dff], [0xa640, 0xa69f]];
// The basic Latin block stands in every on-demand slice, UNDECLARED: the
// sheet declares only the signs routed to the slice — latin, declared last,
// still serves the block. Measured 30/12: a slice that holds no character
// of U+0020–U+007F draws its small sizes (12 and 16 px) differently from
// the whole face — every sign of latin-ext did — and draws them again as
// the face does as soon as the block stands in it; no single character of
// it is enough, the block is. The first visit pays nothing (latin holds
// the block already); an on-demand slice grows: 5 Ko on Space Mono's
// latin-ext, 27 to 29 Ko on Playfair's latin-ext and cyrillic — a reader
// of Polish or Russian downloads 60 Ko instead of 31, once, and reads the
// small sizes exactly as the whole face draws them.
const FOOTING = [[0x0020, 0x007f]];

// The slice a codepoint belongs to: the one a reader of French or English
// calls for first, then the on-demand ones. Every other sign the font
// carries goes to latin-ext, so latin stays the first load alone.
const LATIN = [...GOOGLE_LATIN, ...SYMBOLS];
const SLICE_NAMES = ['latin', 'latin-ext', 'cyrillic'];
const inRanges = (cp, ranges) => ranges.some(([from, to]) => cp >= from && cp <= to);
function route(cp) {
  if (inRanges(cp, LATIN)) return 'latin';
  if (inRanges(cp, CYRILLIC)) return 'cyrillic';
  return 'latin-ext';
}

const ascending = (a, b) => a - b;
// The tightest list of [from, to] for a sorted list of codepoints.
function rangesOf(codepoints) {
  const out = [];
  for (const cp of codepoints) {
    const last = out[out.length - 1];
    if (last && cp === last[1] + 1) last[1] = cp;
    else out.push([cp, cp]);
  }
  return out;
}
function codepointsOf(ranges) {
  const out = [];
  for (const [from, to] of ranges) {
    for (let cp = from; cp <= to; cp += 1) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue; // surrogates are not characters
      out.push(cp);
    }
  }
  return out;
}
const hex = (cp) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
const cssRange = (ranges) => ranges.map(([a, b]) => (a === b ? hex(a) : `${hex(a)}-${hex(b)}`)).join(', ');
const kib = (bytes) => `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;

// A face is a TTF or a WOFF2 here — never a collection: one file, one font.
function faceOf(bytes) {
  const opened = fontkit.create(bytes);
  if ('fonts' in opened) throw new Error('a collection of fonts where one face was expected');
  return opened;
}
const characterSetOf = (bytes) => faceOf(bytes).characterSet.slice().sort(ascending);

// Everything the sources build, in memory: the client-relative path of each
// output — the slices, coverage.json, fonts.css — mapped to its bytes.
async function build() {
  const outputs = new Map();
  const faces = [];
  for (const { name, family, weight, style } of FACES) {
    const ttf = await readFile(join(SOURCES, `${name}.ttf`));
    const whole = characterSetOf(ttf);
    const slices = [];
    const carried = new Set();
    const declared = new Set();
    for (const slice of SLICE_NAMES) {
      // The signs routed to the slice, as the font carries them: what the
      // sheet will declare. The glyph names stay (glyphNames): without them
      // hb-subset writes a bare post table, and the small sizes — 12 and
      // 16 px — then draw without the hinting the TTF had (measured 30/12:
      // every glyph of the page differed there; identical at every size
      // with the names kept).
      const asked = rangesOf(whole.filter((cp) => route(cp) === slice));
      if (asked.length === 0) continue; // the face holds nothing in this block: no file
      const footing = slice === 'latin' ? [] : whole.filter((cp) => inRanges(cp, FOOTING));
      const woff2 = await subsetFont(ttf, String.fromCodePoint(...codepointsOf(asked), ...footing), { targetFormat: 'woff2', glyphNames: true });
      // An independent read of the bytes produced: fontkit decodes the WOFF2 itself.
      const held = characterSetOf(woff2);
      const lost = codepointsOf(asked).filter((cp) => !held.includes(cp));
      if (lost.length > 0) throw new Error(`${name} ${slice}: the slice lost ${lost.map(hex).join(', ')}`);
      for (const cp of held) carried.add(cp);
      for (const cp of codepointsOf(asked)) declared.add(cp);
      const file = `${name}-${slice}.woff2`;
      // What the file carries beyond its range (the footing, a ligature the
      // subsetting keeps) is not declared here: latin serves it first.
      const unicodeRange = cssRange(asked);
      outputs.set(`${SLICES_DIR}/${file}`, woff2);
      slices.push({ name: slice, file, bytes: woff2.length, unicodeRange });
    }
    // The parity line, twice: what the files carry together is the face —
    // nothing lost, nothing gained — and what the sheet declares together
    // is the face too (the footing is carried, never declared).
    const wholeSet = new Set(whole);
    const lost = whole.filter((cp) => !carried.has(cp));
    const gained = [...carried].filter((cp) => !wholeSet.has(cp));
    const undeclared = whole.filter((cp) => !declared.has(cp));
    if (lost.length > 0 || gained.length > 0 || undeclared.length > 0) {
      throw new Error(`${name}: the slices are not the face — lost ${lost.map(hex).join(', ') || 'nothing'}, gained ${gained.map(hex).join(', ') || 'nothing'}, undeclared ${undeclared.map(hex).join(', ') || 'nothing'}`);
    }
    faces.push({ name, family, weight, style, source: `assets/fonts/${name}.ttf`, sourceBytes: ttf.length, slices });
  }
  // What each slice holds, said once in coverage.json for whoever reads it.
  const roles = [
    { name: 'latin', load: 'first visit', carries: "Google Fonts' latin block and the client's own symbols" },
    { name: 'latin-ext', load: 'on demand', carries: 'every other sign the face holds outside latin and cyrillic — the Greek signs included (four at most in a face)' },
    { name: 'cyrillic', load: 'on demand', carries: "Google Fonts' cyrillic block" },
    { name: 'any on-demand slice', load: 'never declared', carries: 'also stands in it undeclared: the basic Latin block U+0020–U+007F, which latin serves — without it a slice draws its small sizes (12 and 16 px) differently from the whole face (measured 30/12)' },
  ];
  const coverage = { generatedBy: 'client/tool/subset-fonts.mjs', slices: roles, faces };
  outputs.set(COVERAGE, `${JSON.stringify(coverage, null, 2)}\n`);
  outputs.set(SHEET, sheetOf(faces));
  return { outputs, faces };
}

// The sheet: one @font-face per slice. The first-visit slice is declared
// LAST — a sign two slices carry (a ligature the subsetting keeps in both)
// is then read from the slice already on the wire, never from one asked
// for on demand. Every slice stays a file (?no-inline): the page's CSP
// admits fonts from its own origin only — never a data: URL — and an
// on-demand slice has no business inside the render-blocking sheet.
//
// font-display: the latin slice is awaited (block) — a word stays
// invisible until its own font stands there, three seconds at most, then
// the fallback; the brand screen's word never changes face (measured on
// the 30/12: swap drew it in the device's font, then again in Space Mono).
// An on-demand slice swaps: a text of another script must show at once.
function sheetOf(faces) {
  const lines = [
    '/* Generated by client/tool/subset-fonts.mjs (pnpm fonts:build) — do not edit by hand:',
    '   pnpm fonts:check rebuilds this sheet and compares it, byte for byte.',
    '   The product\'s voices (assets/fonts — Playfair Display and Space Mono, both',
    '   SIL OFL) travel as sliced WOFF2; every range below is read from the TTF',
    '   itself (src/fonts/coverage.json). The first-visit slice, latin, is declared',
    '   last: a sign two slices carry is read from the one already on the wire',
    '   — the basic Latin block stands in every on-demand slice, undeclared.',
    '   Every slice stays a file (?no-inline): the CSP admits no data: font, and an',
    '   on-demand slice has no business inside the render-blocking sheet.',
    '   latin is awaited (font-display: block) — a word never changes face;',
    '   an on-demand slice swaps. */',
    '',
  ];
  for (const face of faces) {
    lines.push(`/* ${face.family} — ${face.weight} — ${face.style} */`);
    const ordered = face.slices.slice().sort((a, b) => Number(a.name === 'latin') - Number(b.name === 'latin'));
    for (const slice of ordered) {
      lines.push(
        '@font-face {',
        `  font-family: "${face.family}";`,
        `  font-style: ${face.style};`,
        `  font-weight: ${face.weight};`,
        `  font-display: ${slice.name === 'latin' ? 'block' : 'swap'};`,
        `  src: url("./fonts/${slice.file}?no-inline") format("woff2");`,
      );
      lines.push(...wrapped(slice.unicodeRange));
      lines.push('}', '');
    }
  }
  return lines.join('\n');
}

// A unicode-range over several lines when it is long (the on-demand slices
// carry hundreds of signs): the commas are free, the reading is not.
function wrapped(range) {
  const out = [];
  let line = '  unicode-range: ';
  let fresh = true;
  for (const part of range.split(', ')) {
    if (!fresh && line.length + part.length + 2 > 100) {
      out.push(`${line},`);
      line = '    ';
      fresh = true;
    }
    line += fresh ? part : `, ${part}`;
    fresh = false;
  }
  out.push(`${line};`);
  return out;
}

async function main() {
  const { outputs, faces } = await build();
  const firstLoad = faces.flatMap((face) => face.slices).filter((slice) => slice.name === 'latin').reduce((sum, slice) => sum + slice.bytes, 0);
  if (command === 'build') {
    await mkdir(join(CLIENT, SLICES_DIR), { recursive: true });
    for (const [path, content] of outputs) await writeFile(join(CLIENT, path), content);
    for (const face of faces) {
      const row = face.slices.map((slice) => `${slice.name} ${kib(slice.bytes)}`).join(' · ');
      console.log(`${face.name}: ${kib(face.sourceBytes)} TTF → ${row}`);
    }
    console.log(`fonts: ${outputs.size - 2} slices written, ${kib(firstLoad)} on a first visit.`);
    return;
  }
  // check
  let differences = 0;
  for (const [path, expected] of outputs) {
    const onDisk = await readFile(join(CLIENT, path)).catch(() => null);
    if (onDisk !== null && onDisk.equals(Buffer.from(expected))) continue;
    differences += 1;
    console.error(`fonts: ${onDisk === null ? 'missing' : 'differs'} — ${path}`);
  }
  // A slice the sources no longer build has no business in the repository.
  const stale = (await readdir(join(CLIENT, SLICES_DIR))).filter((name) => name.endsWith('.woff2') && !outputs.has(`${SLICES_DIR}/${name}`));
  for (const name of stale) {
    differences += 1;
    console.error(`fonts: stale — ${SLICES_DIR}/${name}`);
  }
  if (differences > 0) {
    console.error(`fonts: ${differences} difference${differences > 1 ? 's' : ''} — run pnpm fonts:build.`);
    process.exit(1);
  }
  console.log(`fonts: the ${outputs.size - 2} slices, coverage.json and fonts.css are what the sources build — held (${kib(firstLoad)} on a first visit).`);
}

await main();
