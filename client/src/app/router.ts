// The hash router (lib/app/router.dart, decision D3): the links in
// circulation keep their shape — `/#/c/<key>`, `/#/pass/<payload>`,
// `/#/ciel/<x>/<y>`. A fresh visitor on any door meets the rules first,
// and the door opens back after ENTRER. The salon and the passage carry
// their own threshold: the redirect never touches them.

import { FIELD_MAX, FIELD_MIN } from '../sky/laws';

export type Route =
  | { readonly kind: 'space' }
  | { readonly kind: 'seuil'; readonly returnTo: string }
  | { readonly kind: 'mirror' }
  | { readonly kind: 'cadavre' }
  | { readonly kind: 'salon'; readonly token: string }
  | { readonly kind: 'passage'; readonly payload: string }
  // A forged or malformed link opens the sky at its heart: `at` null,
  // never an error page (sky_link.dart).
  | { readonly kind: 'ciel'; readonly at: { readonly x: number; readonly y: number } | null }
  | { readonly kind: 'impact' }
  | { readonly kind: 'observatoire' }
  | { readonly kind: 'eclats' }
  | { readonly kind: 'frequencies' };

export type RouteKind = Route['kind'];
export type RouteOf<K extends RouteKind> = Extract<Route, { kind: K }>;

export const SPACE: Route = Object.freeze({ kind: 'space' }) as Route;
export const HASH_SPACE = '#/space';

// The traversable void (travel_camera.dart: the eye rides well past the
// known ether). A link carries the ether's own domain — the Dart refused
// everything outside the square, and « PARTAGER CE LIEU » broke for
// Polaris, often for Vénus (dérive 7). The field's law is laws.ts's.
export const LINK_MIN = FIELD_MIN;
export const LINK_MAX = FIELD_MAX;

// The salon's key, as the link carries it: thirty-two hexals.
const SALON_KEY = /^[0-9a-f]{32}$/i;
// The Braise's passage: `<key>.<ballot>`. The router keeps only the
// segment's SAFE shape — the exact one (thirty-two hexals, a ballot or
// none) is the Braise module's (braise/link.ts, a port of BraiseLink.parse):
// a payload out of shape lands on the claim, which mourns it like an
// expired passage, as the Dart's route did — never on the sky. The
// stricter shape this replaces refused two links the Dart accepts: a
// naked key, and a ballot of seven or eight doors (past 2048).
const PASSAGE = /^[A-Za-z0-9_.-]{1,8192}$/;
const DECIMAL = /^[+-]?\d{1,4}(\.\d{1,6})?$/;

// sky_link.dart: two decimals carry the ether's own precision — a
// screen's worth at the resting eye.
export function skyLinkPath(x: number, y: number): string {
  return `${x.toFixed(2)}/${y.toFixed(2)}`;
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** Reads a link's two coordinates; null when malformed or outside the void. */
export function parseSkyLink(path: string | undefined): { x: number; y: number } | null {
  if (path === undefined) return null;
  const parts = path.split('/');
  const [rawX, rawY] = parts;
  if (parts.length !== 2 || rawX === undefined || rawY === undefined) return null;
  if (!DECIMAL.test(rawX) || !DECIMAL.test(rawY)) return null;
  const x = Number(rawX);
  const y = Number(rawY);
  if (x < LINK_MIN || x > LINK_MAX || y < LINK_MIN || y > LINK_MAX) return null;
  return { x, y };
}

/** The route a hash names. Anything unknown is the sky: fail-open, never an error page. */
export function parseHash(hash: string): Route {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const queryAt = raw.indexOf('?');
  const query = new URLSearchParams(queryAt < 0 ? '' : raw.slice(queryAt + 1));
  const segments = (queryAt < 0 ? raw : raw.slice(0, queryAt))
    .split('/')
    .filter((segment) => segment.length > 0)
    .map(safeDecode);
  const [head, second, third] = segments;
  if (head === undefined || head === 'space') return SPACE;
  switch (head) {
    case 'onboarding':
      return { kind: 'seuil', returnTo: query.get('vers') ?? HASH_SPACE };
    case 'mirror':
      return { kind: 'mirror' };
    case 'cadavre':
      return { kind: 'cadavre' };
    case 'c':
      // The claim screen judges the key and says so: seven states, a
      // malformed link among them.
      return { kind: 'salon', token: second !== undefined && second.length <= 64 ? second : '' };
    case 'pass':
      return { kind: 'passage', payload: second !== undefined && PASSAGE.test(second) ? second : '' };
    case 'ciel':
      return { kind: 'ciel', at: parseSkyLink(second !== undefined && third !== undefined ? `${second}/${third}` : undefined) };
    case 'impact':
      return { kind: 'impact' };
    case 'observatoire':
      return second === 'eclats' ? { kind: 'eclats' } : second === undefined ? { kind: 'observatoire' } : SPACE;
    case 'frequencies':
      return { kind: 'frequencies' };
    default:
      return SPACE;
  }
}

/** The hash a route writes in the address bar. */
export function hashOf(route: Route): string {
  switch (route.kind) {
    case 'space':
      return HASH_SPACE;
    case 'seuil':
      return route.returnTo === HASH_SPACE ? '#/onboarding' : `#/onboarding?vers=${encodeURIComponent(route.returnTo)}`;
    case 'mirror':
      return '#/mirror';
    case 'cadavre':
      return '#/cadavre';
    case 'salon':
      return `#/c/${route.token}`;
    case 'passage':
      return `#/pass/${route.payload}`;
    case 'ciel':
      return route.at === null ? HASH_SPACE : `#/ciel/${skyLinkPath(route.at.x, route.at.y)}`;
    case 'impact':
      return '#/impact';
    case 'observatoire':
      return '#/observatoire';
    case 'eclats':
      return '#/observatoire/eclats';
    case 'frequencies':
      return '#/frequencies';
  }
}

/** Where links point (sky_link.dart, salon_share_sheet.dart): the current origin speaks. */
export function shareLink(origin: string, route: Route): string {
  return `${origin}/${hashOf(route)}`;
}

// The doors that carry their own threshold: the rules are told inside
// the salon's claim, and the Braise's ballot can vouch for them.
const OWN_THRESHOLD: ReadonlySet<RouteKind> = new Set<RouteKind>(['seuil', 'salon', 'passage']);

/** The global redirect, read at each navigation (router.dart). */
export function redirect(route: Route, onboarded: boolean): Route {
  if (!onboarded && !OWN_THRESHOLD.has(route.kind)) return { kind: 'seuil', returnTo: hashOf(route) };
  if (onboarded && route.kind === 'seuil') return SPACE;
  return route;
}

export interface RouterHost {
  hash(): string;
  /** Walks to a hash: a history entry, and the browser's own event. */
  push(hash: string): void;
  /** Rewrites the current entry in place: no event, no extra entry. */
  rewrite(hash: string): void;
  /** Calls back when the traveller walks (back, forward, a pasted link). Returns the unsubscribe. */
  listen(callback: () => void): () => void;
}

export interface RouterOptions {
  onboarded(): boolean;
  resolve(route: Route): void;
}

export interface HashRouter {
  current(): Route;
  go(route: Route): void;
  replace(route: Route): void;
  start(): void;
}

export function createHashRouter(options: RouterOptions, host: RouterHost): HashRouter {
  let current: Route = SPACE;
  // The redirect is read at each landing — the Seuil crossed since the
  // page opened is known here, never snapshotted (router.dart: a watched
  // threshold rebuilt the router mid-session and threw the sky back).
  function land(route: Route, rewrite: boolean): void {
    const target = redirect(route, options.onboarded());
    if (target !== route && rewrite) host.rewrite(hashOf(target));
    current = target;
    options.resolve(target);
  }
  const arrive = (): void => land(parseHash(host.hash()), true);
  return {
    current: () => current,
    go(route: Route): void {
      const hash = hashOf(redirect(route, options.onboarded()));
      if (host.hash() === hash) {
        land(route, false);
        return;
      }
      host.push(hash);
    },
    replace(route: Route): void {
      host.rewrite(hashOf(redirect(route, options.onboarded())));
      land(route, false);
    },
    start(): void {
      arrive();
      host.listen(arrive);
    },
  };
}

export function windowHost(): RouterHost {
  return {
    hash: () => window.location.hash,
    push: (hash) => {
      window.location.hash = hash;
    },
    rewrite: (hash) => {
      window.history.replaceState(window.history.state, '', hash);
    },
    listen: (callback) => {
      window.addEventListener('hashchange', callback);
      return () => window.removeEventListener('hashchange', callback);
    },
  };
}

/** Whether a link's key has the salon's shape (thirty-two hexals). */
export function isSalonKey(token: string): boolean {
  return SALON_KEY.test(token);
}
