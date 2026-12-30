// LA BRAISE — the pastille (braise_forge_sheet.dart, V3.60b): the link as
// a QR code the new device's camera reads from across the table.
//
// A standard-contrast chip: a pureLight ground, voidBlack modules and
// square eyes, error correction L, the version the encoder picks to fit.
// Past the QR's ceiling the text link stays the honest road — the chip
// simply does not burn. The Dart drew it at 176 px; at 176, a link of
// eight doors gives about one pixel per module (unreadable) — the port
// draws 240 (decision of the plan, PORT_WEB_V4 §3 « Impact et Braise »).
//
// The encoder is a dependency with no dependency of its own (qr-creator,
// MIT, 12 kB minified), loaded as a LAZY CHUNK: the page never pays for
// it before a forge. It draws into a canvas — no CSP line to move.

import { PALETTE } from '../sky/tokens';

// braise_forge_sheet.dart: `qrFits = link.length <= 2900` (a QR code at
// level L carries 2 953 bytes at its largest).
export const QR_LINK_CEILING = 2900;
// The pastille's size, in CSS pixels (the Dart: 176).
export const QR_SIZE_PX = 240;

const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
const VOID_BLACK = hex(PALETTE.voidBlack);
const PURE_LIGHT = hex(PALETTE.pureLight);

/** Whether the link fits a QR code at all — past the ceiling, the text stays the way. */
export function qrFits(link: string): boolean {
  return link.length <= QR_LINK_CEILING;
}

/**
 * Paints the link into the canvas. `ratio` is the device's pixel ratio
 * (the backing store grows, the pastille stays 240 px): the encoder
 * rounds every module to whole pixels, so a code stays crisp.
 */
export async function paintQr(canvas: HTMLCanvasElement, link: string, ratio = 1): Promise<void> {
  // The chunk is asked for here, and only here.
  const { default: QrCreator } = await import('qr-creator');
  QrCreator.render({ text: link, ecLevel: 'L', radius: 0, size: Math.round(QR_SIZE_PX * ratio), fill: VOID_BLACK, background: PURE_LIGHT, quiet: 0 }, canvas);
}
