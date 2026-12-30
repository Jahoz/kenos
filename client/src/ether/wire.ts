// The ether's wire: the shapes the backend speaks, typed once. Sources:
// supabase/migrations — fetch_map_sector (20260901100000_lineage_map),
// launch_echo (20260927110000_seed_one_law), rebound_echo and leave_trace
// (20260904043728_observatory), fetch_receptions and burn_reception
// (0002_echo_receptions), report_echo (20260831101837_echo_reports),
// fetch_vestiges (20260917180000_vestige_freshness); the Edge
// consume-media's bundle; echo_repository.dart's KenosException.
//
// The client never touches the `echoes` table: everything goes through
// these RPCs (SECURITY DEFINER) — the law the Flutter client obeys, kept.

import { THEMES, type EchoTheme } from '../sky/tokens';
import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import type { Echo, VestigeShard } from './echo';

/** One row of `fetch_map_sector` — the map's metadata, never the text. */
export interface MapSectorRow {
  readonly id: string;
  readonly coord_x: number | null;
  readonly coord_y: number | null;
  readonly coord_z: number | null;
  readonly color_theme: string | null;
  readonly created_at: string | null;
  // V3.80 lineage — read here (the port reads what the map returns:
  // the Flutter client never did, and its comets existed in demo only).
  readonly momentum: number | null;
  readonly parent_id: string | null;
}

/** What `launch_echo` answers. */
export interface LaunchedRow {
  readonly id: string;
  readonly created_at: string | null;
}

/** What `rebound_echo` answers. */
export interface ReboundRow {
  readonly id: string;
  readonly created_at: string | null;
  readonly momentum: number | null;
}

/** One row of `fetch_receptions` — the author's signals. */
export interface ReceptionRow {
  readonly echo_id: string;
  readonly read_at: string | null;
  readonly drift_seconds: number | null;
  readonly reply_text: string | null;
}

/** One row of `fetch_vestiges` — the library's live shards for a locale, newest first: public culture, deliberately readable. */
export interface VestigeRow {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly x: number | null;
  readonly y: number | null;
  readonly created_at: string | null;
}

/** One row of `fetch_nearby_frequencies` — loose on purpose: the Symphonie re-reads it with suspicion (audio/waves-ether.ts, hearWave) before it becomes a wave. Never an author. */
export interface NearbyWaveRow {
  readonly id: unknown;
  readonly x_pos: unknown;
  readonly y_pos: unknown;
  readonly note_index: unknown;
  readonly hue_index: unknown;
  readonly created_at: unknown;
  readonly hold_ms: unknown;
  readonly path: unknown;
  readonly parent_id: unknown;
}

/** What the Edge `consume-media` hands the single reader. */
export interface ConsumedBundle {
  readonly ciphertext: string;
  readonly key?: string | null;
  readonly momentum?: number | null;
  readonly origin?: string | null;
  readonly media?: string | null;
  readonly media_kind?: string | null;
  readonly media_ref?: string | null;
}

// EchoColorTheme.fromWire: an unknown wire falls back on teal.
export function themeFromWire(wire: string | null | undefined): EchoTheme {
  for (const theme of [THEMES.TEAL, THEMES.INDIGO, THEMES.LUMEN]) {
    if (theme.wire === wire) return theme;
  }
  return THEMES.TEAL;
}

/** Echo.fromJson: a date the ether mangles reads as now, never as an error. */
export function parseMoment(value: string | null | undefined, fallbackMs: number): number {
  if (typeof value !== 'string') return fallbackMs;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? fallbackMs : parsed;
}

/** Echo.fromJson — a light on the map: no text, not one's own unless said. */
export function echoFromRow(row: MapSectorRow, isMine = false, nowMs: number = Date.now()): Echo {
  return {
    id: row.id,
    text: null,
    theme: themeFromWire(row.color_theme),
    createdAt: parseMoment(row.created_at, nowMs),
    coordX: row.coord_x ?? 0,
    coordY: row.coord_y ?? 0,
    coordZ: row.coord_z ?? 0,
    momentum: row.momentum ?? 0,
    parentId: row.parent_id ?? null,
    isMine,
    excerpt: null,
    origin: '',
    media: null,
  };
}

function isRow(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Vestige.fromJson (vestige.dart) — a shard as `fetch_vestiges` answers
 * it. A row that does not read is null: the Dart would let the whole
 * library fall to the bundle on one bad row; the port keeps the others.
 */
export function vestigeFromRow(row: unknown): VestigeShard | null {
  if (!isRow(row)) return null;
  const { id, kind, text, source, x, y, created_at } = row;
  if (typeof id !== 'string' || typeof kind !== 'string' || typeof text !== 'string') return null;
  // DateTime.tryParse: a date the ether mangles reads as timeless —
  // never as an error.
  const parsed = typeof created_at === 'string' ? Date.parse(created_at) : Number.NaN;
  return {
    id,
    kind,
    text,
    source: typeof source === 'string' ? source : '',
    x: typeof x === 'number' ? x : 0.5,
    y: typeof y === 'number' ? y : 0.5,
    createdAt: Number.isNaN(parsed) ? null : parsed,
  };
}

// echo_repository.dart: KenosErrorCode — exhaustive on purpose: a new
// server code must become a value here, never a silent fallthrough.
// The port adds the four codes the product let fall into « injoignable »
// (docs/PORT_WEB_V4.md, dérive 5): each has its voice.
export type EtherCode =
  | 'rateLimit'
  | 'invalid'
  | 'unauthenticated'
  | 'unreachable'
  // V3.60 — la Braise: this body has transmitted its ember; it may still
  // wander and read, but it creates no new addressing.
  | 'braisePassed'
  // V3.60 — the ember's silence (claim_passage): missing, wrong, expired
  // and self-addressed keys all answer alike — a dead link. The product's
  // claim screen reads the raw token; the port names it, as every code.
  | 'passageUnknown'
  | 'dailyQuota'
  | 'reboundDenied'
  | 'stillOpen'
  | 'forbidden'
  | 'notFound'
  | 'closed'
  | 'alreadyContributed';

export class EtherError extends Error {
  constructor(readonly code: EtherCode) {
    super(`KenosException(${code})`);
    this.name = 'EtherError';
  }
}

// Typed origin: PostgREST carries the server's `raise exception` token in
// the error's message; anything else (network, serialization) is
// genuinely unreachable.
// What the ether said, whatever shape it came in: a PostgREST or Edge
// failure is a plain object carrying `message` — not an Error instance
// (seen live on the local stack, 30/12: the launch cadence answered
// KENOS_RATE_LIMIT and was read as « injoignable »).
function messageOf(cause: unknown): string {
  if (typeof cause === 'object' && cause !== null && 'message' in cause) {
    const message = (cause as { message: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return String(cause);
}

export function etherFailure(cause: unknown): EtherError {
  if (cause instanceof EtherError) return cause;
  const message = cause instanceof Error ? cause.message : messageOf(cause);
  if (message.includes('KENOS_RATE_LIMIT')) return new EtherError('rateLimit');
  if (message.includes('KENOS_BRAISE_PASSED')) return new EtherError('braisePassed');
  if (message.includes('KENOS_PASSAGE_UNKNOWN')) return new EtherError('passageUnknown');
  if (message.includes('KENOS_DAILY_QUOTA')) return new EtherError('dailyQuota');
  if (message.includes('KENOS_REBOUND_DENIED')) return new EtherError('reboundDenied');
  if (message.includes('KENOS_STILL_OPEN')) return new EtherError('stillOpen');
  if (message.includes('KENOS_FORBIDDEN')) return new EtherError('forbidden');
  if (message.includes('KENOS_NOT_FOUND')) return new EtherError('notFound');
  if (message.includes('KENOS_CLOSED')) return new EtherError('closed');
  if (message.includes('KENOS_ALREADY_CONTRIBUTED')) return new EtherError('alreadyContributed');
  if (message.includes('KENOS_INVALID')) return new EtherError('invalid');
  if (message.includes('KENOS_UNAUTHENTICATED')) return new EtherError('unauthenticated');
  return new EtherError('unreachable');
}

// The HUD's answer to each code — machine typography, French (the
// product's UI language). The first five are the product's own; the
// rest are the port's, one per code once lost in « injoignable ».
export const ETHER_VOICES: Readonly<Record<EtherCode, string>> = Object.freeze({
  rateLimit: 'TROP RAPIDE. RESPIRE, PUIS RECOMMENCE.',
  invalid: 'CET ÉCHO EST MALFORMÉ.',
  unauthenticated: "L'ÉTHER NE TE RECONNAÎT PAS.",
  unreachable: "L'ÉTHER EST INJOIGNABLE.",
  braisePassed: 'CE CORPS A TRANSMIS SA BRAISE — UN AUTRE LA PORTE DÉSORMAIS.',
  // The claim screen's own title (braise_claim_screen.dart), in the
  // machine's typography: the page never whispers it — the screen speaks.
  passageUnknown: 'LA BRAISE S’EST ÉTEINTE.',
  dailyQuota: 'LE CIEL A ASSEZ REÇU POUR AUJOURD’HUI.',
  reboundDenied: 'CET ÉCHO A DÉJÀ PRIS SON ENVOL AILLEURS.',
  stillOpen: 'CET ANNEAU EST ENCORE OUVERT.',
  forbidden: 'CE GESTE N’EST PAS À TOI.',
  notFound: 'CET ÉCHO S’EST DISSOUS AILLEURS.',
  closed: 'CET ANNEAU EST REFERMÉ.',
  alreadyContributed: 'TU AS DÉJÀ DONNÉ TA LIGNE À CET ANNEAU.',
});

// seal_echo.dart: launchFailureMessage — the Mirror's answer when the
// ether refuses a thought (SealEcho.launchFailureMessage: the rate
// limit keeps its own remedy; every other refusal is the ether's word).
// The rate limit and the nameless failure are the Dart's only voiced
// lines here — `speak` dresses them, French without one; a KenosException
// keeps its French hudMessage in both tongues.
export function launchFailureMessage(error: unknown, speak: Speaker = FRENCH_SPEAKER): string {
  if (error instanceof EtherError && error.code === 'rateLimit') {
    return speak.pick('REVIENS DANS 20 SECONDES.\nFRICTION COMME VERTU.', 'COME BACK IN 20 SECONDS.\nFRICTION AS A VIRTUE.');
  }
  if (!(error instanceof EtherError)) return speak.pick("L'ÉTHER A REFUSÉ L'ÉCHO.", 'THE ETHER REFUSED THE ECHO.');
  return ETHER_VOICES[error.code];
}
