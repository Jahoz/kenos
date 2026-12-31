// LA BRAISE — the passage link's shape (braise_link.dart, V3.60).
//
// `https://<origin>/#/pass/<key>.<ballot>` — hash routing, zero server
// config, same grammar as the salon door. The fragment never reaches a
// server: the 16-byte hex key knocks at `claim_passage`, the sealed
// ballot never leaves the traveller's link. A key without a ballot is a
// naked passage (the identity moves, the souvenirs do not) — tolerated,
// told honestly.

const KEY_SHAPE = /^[0-9a-f]{32}$/;
const BALLOT_SHAPE = /^[A-Za-z0-9_-]+$/;

/** Whether a key has the ember's shape: thirty-two lowercase hexals — the ether's answer is checked against it before any link is shown. */
export function isPassageKey(keyHex: string): boolean {
  return KEY_SHAPE.test(keyHex);
}

/** Where KENOS deep links point (app_link_origin.dart): one origin for every hand-carried `/#/...` link. On the web the current origin speaks when it is http(s); anything else (a file, a native build without a known origin) answers '' — the panels then say the truth instead of sharing a broken link. */
export function linkOrigin(location: { readonly protocol: string; readonly origin: string }): string {
  return location.protocol.startsWith('http') ? location.origin : '';
}

/** The full passage URL from the forged key and the sealed ballot. Without an origin, the link stays relative — honest, copyable, but whole only on the web. */
export function forgeLink(origin: string, keyHex: string, packedBallot: string): string {
  const path = `/#/pass/${keyHex}.${packedBallot}`;
  return origin === '' ? path : `${origin}${path}`;
}

export interface Passage {
  readonly key: string;
  // Null for a naked passage: the identity moves, the souvenirs do not.
  readonly ballot: string | null;
}

/**
 * Parses a route payload (`<key>` or `<key>.<ballot>`) — cut at the
 * FIRST dot. Anything that does not wear the ember's shape is a dead
 * link: null, and the claim screen mourns it like an expired passage.
 */
export function parsePassage(payload: string): Passage | null {
  const dot = payload.indexOf('.');
  const key = dot === -1 ? payload : payload.slice(0, dot);
  const ballot = dot === -1 ? null : payload.slice(dot + 1);
  if (!isPassageKey(key)) return null;
  if (ballot !== null && !BALLOT_SHAPE.test(ballot)) return null;
  return { key, ballot };
}
