import { describe, expect, it } from 'vitest';

import { SKY_LAW_STAMP } from './stamp.js';

// map_screen.dart, `_readableSilent`: the stamp closes the HUD's second
// line, after a breath mark.
describe('the law stamp', () => {
  it('is one token, no space inside', () => {
    expect(SKY_LAW_STAMP).toMatch(/^\S+$/);
  });

  it('closes the quiet line', () => {
    const line = ['DÉRIVE 0.00 A.L.', 'LE GOUFFRE', SKY_LAW_STAMP].join(' · ');
    expect(line.endsWith(` · ${SKY_LAW_STAMP}`)).toBe(true);
  });
});
