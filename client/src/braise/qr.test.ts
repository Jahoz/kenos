// LA BRAISE — the pastille's ceiling (braise_forge_sheet.dart, V3.60b):
// `qrFits = link.length <= 2900`. Past it, the text link stays the honest
// road — the chip simply does not burn. The size is the port's decision
// (PORT_WEB_V4 §3): the Dart drew 176 px, the port draws 240.
import { describe, expect, it } from 'vitest';
import { qrFits, QR_LINK_CEILING, QR_SIZE_PX } from './qr';

describe('the pastille', () => {
  it('the ceiling is the Dart\'s own', () => {
    expect(QR_LINK_CEILING).toBe(2900);
    expect(QR_SIZE_PX).toBe(240);
  });

  it('a link at the ceiling burns, one character more does not', () => {
    expect(qrFits('')).toBe(true);
    expect(qrFits('x'.repeat(2900))).toBe(true);
    expect(qrFits('x'.repeat(2901))).toBe(false);
  });

  it('a link of eight doors is well within the ceiling', () => {
    // A passage link: the origin, the route, forty hex characters.
    const link = `https://kenos.example/#/pass/${'0f1e2d3c4b5a69788796a5b4c3d2e1f0'.repeat(1)}`;
    expect(link.length).toBeLessThan(QR_LINK_CEILING);
    expect(qrFits(link)).toBe(true);
  });
});
