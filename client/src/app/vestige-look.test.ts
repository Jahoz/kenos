// The shards of culture, read by node (31/12 — Hugo: « graphiquement on a
// du mal à les distinguer dans l'univers »). Seen on a phone: a dull
// diamond of seven CSS px, no aura, read as dust among the lights. The V4
// wears them as engraved diamonds in their own aura, each catching the
// light at its own hour — an improvement of the port, not the Dart's
// painter — and still under « reduce animations ». Pinned so they stay
// legible, and never a star's round glow.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHAPE } from '../sky/shapes';

const SKY = readFileSync(new URL('../sky/sky.ts', import.meta.url), 'utf8');
const SHADER = readFileSync(new URL('../sky/billboards.ts', import.meta.url), 'utf8');
const MAP = readFileSync(new URL('./skymap.ts', import.meta.url), 'utf8');

describe('a shard of culture in the sky', () => {
  it('its own glyphs: still, and glinting at its own hour', () => {
    expect(SHAPE.shard).toBe(12);
    expect(SHAPE.shardGlint).toBe(13);
    // The scar’s codes end below 11: nothing of the shard may overlap them.
    expect(SHAPE.scar).toBe(10);
  });

  it('an engraved diamond — an edge, a veiled face, a heart, an aura of the same cut — never a round glow', () => {
    expect(SHADER).toMatch(/float phase = vShape < 12\.5 \? -1\.0 : fract\(vShape - 13\.0\);/);
    expect(SHADER).toMatch(/float cut = abs\(vQuad\.x\) \+ abs\(vQuad\.y\);/);
    expect(SHADER).toMatch(/float aura = pow\(max\(0\.0, 1\.0 - cut\), 2\.4\) \* 0\.2;/);
    expect(SHADER).toMatch(/float edge = smoothstep\(1\.8 \* unit, 0\.2 \* unit, abs\(cut - 0\.74\)\);/);
    expect(SHADER).toMatch(/float heart = smoothstep\(2\.0 \* unit, 0\.0, cut\);/);
    // The glint is slow — a five-second hour — and short.
    expect(SHADER).toMatch(/pow\(max\(0\.0, sin\(uTime \* 0\.0011 \+ phase \* 6\.2831853\)\), 28\.0\)/);
    // The scar keeps its own branch.
    expect(SHADER).toMatch(/\} else if \(vShape < 11\.5\) \{\s*\/\/ The reading scar/);
  });

  it('the three states keep their law — the newborn in the pure light, the kept ember and larger, the read a ghost', () => {
    expect(SKY).toMatch(/const VESTIGE_QUAD_PX = 10;\s*const VESTIGE_KEPT_GROWTH = 1\.15;\s*const VESTIGE_LIGHT_NEW = 0\.72;\s*const VESTIGE_LIGHT_KEPT = 1;\s*const VESTIGE_LIGHT_READ = 0\.32;/);
    expect(SKY).toMatch(/this\.glow\.push\(x, 0, z, size \* \(kept \? VESTIGE_KEPT_GROWTH : 1\), kept \? COLOR\.ember : COLOR\.light, kept \? VESTIGE_LIGHT_KEPT : read \? VESTIGE_LIGHT_READ : VESTIGE_LIGHT_NEW, ctx\.reducedMotion \? SHAPE\.shard : SHAPE\.shardGlint \+ phase\);/);
    // The newborn's hollow ring — the sky's grammar — stays.
    expect(SKY).toMatch(/if \(vestige\.fresh === true && !read && !kept\) this\.glow\.push\(x, 0, z, size \* 1\.6, COLOR\.light, 0\.2, SHAPE\.ring\);/);
    // The phase comes from where the shard rests: stable on every device.
    expect(SKY).toMatch(/const phase = \(\(vestige\.at\.x \* 97\.13 \+ vestige\.at\.y \* 61\.71\) % 1 \+ 1\) % 1;/);
  });

  it('the old dull diamond is gone from the sky', () => {
    expect(SKY).not.toMatch(/SHAPE\.diamond/);
    expect(SKY).toMatch(/const size = VESTIGE_QUAD_PX \* dScale \* perspectiveAt\(x, z\);/);
  });

  it('LA CARTE wears the same shard: a hairline edge and a heart — ember when kept, a ghost when read', () => {
    expect(MAP).toMatch(/const ink = fade\(kept \? INK\.ember : INK\.light, kept \? 1 : read \? 0\.4 : 0\.85\);/);
    expect(MAP).toMatch(/context\.moveTo\(mx, my - 3\.4\);[\s\S]*?context\.strokeStyle = ink;\s*context\.lineWidth = 1;\s*context\.stroke\(\);\s*circle\(mx, my, 0\.7, null, ink\);/);
  });

  it('the shard’s quiet door is a finger’s forty-four on touch — « LE GARDER DANS MON CIEL » measured thirty-nine', () => {
    const CSS = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
    expect(CSS).toMatch(/@media \(pointer: coarse\) \{\s*\.quiet \{\s*padding-top: 16px;\s*padding-bottom: 16px;\s*\}\s*\}/);
  });
});
