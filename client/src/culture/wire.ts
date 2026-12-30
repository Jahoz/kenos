// The constellations' wire: the shapes the backend speaks, typed once,
// and the grammar of its refusals. Sources — supabase/migrations:
// seed_constellation (20260927110000_seed_one_law), contribute_line,
// peek_previous_line, fetch_constellations and fetch_invited_constellation
// (20260905_constellation_salon), reseed_salon_key
// (20260917090000_salon_reseed), read_constellation
// (20260907100000_daily_read_quotas), has_contributed
// (20260904103000), report_constellation (20260916120000_artifact_reports),
// the seed guard trigger (20260906100000); and
// constellation_refusal.dart — the interpreter and its voice functions.
//
// The client never touches the constellation tables: everything goes
// through these RPCs (SECURITY DEFINER). A line is sealed on the device
// before it leaves, and comes back sealed with its key — exactly one
// line to the one who continues it, the whole to whoever reads the
// finished artifact. The ether never sees a line in clear.

import { EtherError, parseMoment } from '../ether/wire';
import type { Vec2 } from '../sky/laws';
import type { Genre, RingState } from './corpse';

// ── The bounds the ether keeps (the SQL, read literally) ───────────────

// kenos_purge (20260903001537): an open ring the ether forgets after a
// week, a closed one thirty days after it closed.
export const OPEN_TTL_MS = 7 * 24 * 3600 * 1000;
export const CLOSED_TTL_MS = 30 * 24 * 3600 * 1000;
// fetch_constellations: the map is asked about rings created within
// thirty days — and never more than a hundred, newest first.
export const FETCH_WINDOW_MS = 30 * 24 * 3600 * 1000;
export const FETCH_LIMIT = 100;
// The seed guard (kenos_seed_guard): one seed every two minutes per
// hand, five open rings sown by one hand at once.
export const SEED_COOLDOWN_MS = 2 * 60 * 1000;
export const SEED_CAP = 5;
// seed_constellation: a target of four to seven lines; the field a seed
// may fall in (V3.77, beyond the square).
export const TARGET_MIN = 4;
export const TARGET_MAX = 7;
export const SEED_EXTENT = Object.freeze({ min: -0.6, max: 1.6 });
// contribute_line: the SEALED payload's bounds on the wire.
export const SEALED_MIN_CHARS = 1;
export const SEALED_MAX_CHARS = 2000;
// read_constellation (V3.22): a hand reads a hundred and fifty
// distinct rings a day — re-reads are free.
export const READ_DAY_QUOTA = 150;
// report_constellation: ten flags a day per hand.
export const REPORT_DAY_CAP = 10;

// ── The rows ───────────────────────────────────────────────────────────

/** One row of `fetch_constellations` — the map's metadata, never a line. */
export interface ConstellationRow {
  readonly id: string;
  readonly seed_x: number | null;
  readonly seed_y: number | null;
  readonly state: string | null;
  readonly line_count: number | null;
  readonly target: number | null;
  readonly created_at: string | null;
  readonly kind: string | null;
  readonly curated_by: string | null;
}

/** What `seed_constellation` answers: the ring, and a salon's key — once, to the seeder only. */
export interface SeededRow {
  readonly id: string;
  readonly invite_token: string | null;
}

/** A line as the ether carries it: sealed on a device, with the key the RPC unseals from escrow — for this hand only. A null key is a legacy clear line. */
export interface SealedLine {
  readonly text: string;
  readonly key: string | null;
}

/** What `contribute_line` answers: the count so far, and the line these hands continue — never the whole. */
export interface ContributeBundle {
  readonly count: number | null;
  readonly previous: SealedLine | null;
}

/** One line of `read_constellation`'s bundle. */
export interface ReadLine extends SealedLine {
  readonly line_number: number | null;
}

/** What `read_constellation` answers: the finished artifact, line by line. */
export interface ReadBundle {
  readonly lines: readonly ReadLine[] | null;
}

/** What `fetch_invited_constellation` answers — a salon door's ring, resolved by its key (20260905_constellation_salon.sql): metadata only, never a line, never the fingerprint. No creation date and no curator cross this door. */
export interface InvitedRow {
  readonly id: string | null;
  readonly seed_x: number | null;
  readonly seed_y: number | null;
  readonly kind: string | null;
  readonly state: string | null;
  readonly line_count: number | null;
  readonly target: number | null;
}

// ── The tables (typed, never touched) ──────────────────────────────────
// kenos_constellations, kenos_constellation_lines (20260901110000),
// kenos_constellation_reads (20260907100000), kenos_constellation_reports
// (20260916120000). Revoked from anon and authenticated: the page reads
// and writes nothing of them directly, only the RPCs above. Typed so
// the day a guardian's tool reads a row, it is not a guess. Object
// types, not interfaces: supabase-js's generic schema wants a row
// assignable to a string-keyed record, and an interface is not.

export type ConstellationTableRow = {
  readonly id: string;
  readonly seed_x: number;
  readonly seed_y: number;
  readonly target_lines: number;
  readonly state: string;
  readonly kind: string;
  readonly curated_by: string | null;
  readonly seeder_id: string | null;
  readonly invite_token_hash: string | null;
  readonly created_at: string;
  readonly closed_at: string | null;
};

export type ConstellationLineTableRow = {
  readonly constellation_id: string;
  readonly contributor_id: string;
  readonly line_number: number;
  // The sealed payload — and the key, sealed again under the ether's own.
  readonly encrypted_text: string;
  readonly key_seal: string;
  readonly created_at: string;
};

export type ConstellationReadTableRow = {
  readonly reader_id: string;
  readonly constellation_id: string;
  readonly read_at: string;
};

export type ConstellationReportTableRow = {
  readonly constellation_id: string;
  readonly reporter_id: string;
  readonly reason_code: string;
  readonly reported_at: string;
};

// ── The metadata, as the Dart's ConstellationMeta ──────────────────────

/** A constellation on the map: metadata only (seed, state, counts). */
export interface ConstellationMeta {
  readonly id: string;
  readonly seed: Vec2;
  readonly state: RingState;
  readonly lineCount: number;
  readonly target: number;
  readonly kind: Genre;
  // The Curator's attribution (V3.14b): a curated ring is REAL
  // public-domain poetry and the reading NAMES the poet. Null = strangers'.
  readonly curatedBy: string | null;
  // When the ring was seeded (V3.30): an open ring carries its own
  // countdown. Null = unknown, and the door stays silent.
  readonly createdAt: number | null;
}

function whole(value: number | null | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
}

/** ConstellationMeta.fromJson: a row becomes a ring's truth. The ether's third state, CONSUMED, is a legacy no client writes anymore — it reads as closed, and a closed ring without lines is gone. */
export function metaFromRow(row: ConstellationRow, nowMs: number = Date.now()): ConstellationMeta {
  return {
    id: row.id,
    seed: { x: row.seed_x ?? 0.5, y: row.seed_y ?? 0.5 },
    state: row.state === 'OPEN' ? 'OPEN' : 'CLOSED',
    lineCount: Math.max(0, whole(row.line_count, 0)),
    target: whole(row.target, 5),
    kind: row.kind === 'MELODY' ? 'MELODY' : 'POEM',
    curatedBy: typeof row.curated_by === 'string' && row.curated_by.length > 0 ? row.curated_by : null,
    createdAt: row.created_at === null ? null : parseMoment(row.created_at, nowMs),
  };
}

/** A door's ring as `fetch_invited_constellation` answers it (ConstellationMeta.fromJson over the door's JSON): blind as the map — no date, no curator. */
export function invitedMeta(row: InvitedRow): ConstellationMeta {
  return {
    id: row.id ?? '',
    seed: { x: row.seed_x ?? 0.5, y: row.seed_y ?? 0.5 },
    state: row.state === 'OPEN' ? 'OPEN' : 'CLOSED',
    lineCount: Math.max(0, whole(row.line_count, 0)),
    target: whole(row.target, 5),
    kind: row.kind === 'MELODY' ? 'MELODY' : 'POEM',
    curatedBy: null,
    createdAt: null,
  };
}

// ── The refusals ───────────────────────────────────────────────────────

// Every refusal the constellation RPC grammar can raise (constellation_
// refusal.dart): the token is the SQLERRMC the server puts in the
// PostgREST message. Exhaustive on purpose — a new server code becomes
// a new value here, never a silent fallthrough. The Dart's eleven, and
// the four the SQL raises that its enum never learned: a seed outside
// the field or of no kind (seed_constellation), a ring still open or a
// day of readings spent (read_constellation) — the Dart let them fall
// into the generic word; the port names them.
const REFUSAL_CODES = [
  'alreadyContributed',
  'rateLimit',
  'closed',
  'notFound',
  'invalidLength',
  'inviteUnknown',
  'unauthenticated',
  'seedCap',
  'invalidState',
  'invalidReportReason',
  'linesExist',
  'invalidCoords',
  'invalidKind',
  'stillOpen',
  'dailyQuota',
] as const;
export type CorpseRefusalCode = (typeof REFUSAL_CODES)[number];

export const CORPSE_REFUSAL: Readonly<Record<CorpseRefusalCode, string>> = Object.freeze({
  alreadyContributed: 'KENOS_ALREADY_CONTRIBUTED',
  rateLimit: 'KENOS_RATE_LIMIT',
  closed: 'KENOS_CLOSED',
  notFound: 'KENOS_NOT_FOUND',
  invalidLength: 'KENOS_INVALID_LENGTH',
  inviteUnknown: 'KENOS_INVITE_UNKNOWN',
  unauthenticated: 'KENOS_UNAUTHENTICATED',
  seedCap: 'KENOS_SEED_CAP',
  invalidState: 'KENOS_INVALID_STATE',
  invalidReportReason: 'KENOS_INVALID_REPORT_REASON',
  linesExist: 'KENOS_LINES_EXIST',
  invalidCoords: 'KENOS_INVALID_COORDS',
  invalidKind: 'KENOS_INVALID_KIND',
  stillOpen: 'KENOS_STILL_OPEN',
  dailyQuota: 'KENOS_DAILY_QUOTA',
});

/** The ether answered, and refused. The code is null when its word is not in the grammar — still an answer, never « unreachable ». */
export class CorpseRefusal extends Error {
  constructor(readonly code: CorpseRefusalCode | null) {
    super(code === null ? 'KENOS_REFUSED' : CORPSE_REFUSAL[code]);
    this.name = 'CorpseRefusal';
  }
}

export function isCorpseRefusal(error: unknown): error is CorpseRefusal {
  return error instanceof CorpseRefusal;
}

function wordOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return String(error);
}

/** The structural interpreter of the ether's refusals (refusalOf): a KENOS_* in the message is a typed answer — a PostgREST error is a plain object carrying `message`, not an Error (seen live on the local stack, 30/12); anything else is the sky being far, and nothing was refused. */
export function corpseFailure(cause: unknown): CorpseRefusal | EtherError {
  if (cause instanceof CorpseRefusal || cause instanceof EtherError) return cause;
  const message = wordOf(cause);
  if (!message.includes('KENOS_')) return new EtherError('unreachable');
  for (const code of REFUSAL_CODES) {
    if (message.includes(CORPSE_REFUSAL[code])) return new CorpseRefusal(code);
  }
  return new CorpseRefusal(null);
}

// ── The voices (constellation_refusal.dart) ────────────────────────────
// The writer deserves the ether's actual reason, never a shrug: every
// KENOS_* the SQL grammar can raise has its word; a refusal without a
// known code is a true refusal; the sky being far says so — nothing was
// refused, and what was written stays with its author. Machine
// typography, French — the sheets of the rings were never voiced.

export function contributeRefusalMessage(error: unknown): string {
  const refusal = corpseFailure(error);
  if (refusal instanceof EtherError) return 'L\'ÉTHER EST INJOIGNABLE — LA LIGNE RESTE À TOI.';
  switch (refusal.code) {
    case 'alreadyContributed':
      return 'TA PHRASE EST DÉJÀ DANS CE CORPS.';
    case 'rateLimit':
      return 'LE CIEL SOUFFLE — REVIENS DANS DEUX MINUTES.';
    case 'closed':
      return 'LE POÈME S\'EST REFERMÉ AILLEURS.';
    case 'notFound':
      return 'CET ANNEAU A RETOURNÉ AU VIDE.';
    case 'invalidLength':
      return 'LA PHRASE EST TROP LONGUE POUR LE CIEL.';
    case 'inviteUnknown':
      return 'LE SALON N\'A PAS RECONNU TA CLÉ.';
    case 'unauthenticated':
      return 'L\'ÉTHER NE TE RECONNAÎT PLUS.';
    default:
      return 'L\'ÉTHER A REFUSÉ LA LIGNE.';
  }
}

export function seedRefusalMessage(error: unknown): string {
  const refusal = corpseFailure(error);
  if (refusal instanceof EtherError) return 'L\'ÉTHER EST INJOIGNABLE.';
  switch (refusal.code) {
    case 'rateLimit':
      return 'LE CIEL SOUFFLE — DEUX MINUTES ENTRE DEUX ANNEAUX.';
    case 'seedCap':
      return 'TA MAIN TIENT DÉJÀ CINQ POÈMES OUVERTS.';
    case 'unauthenticated':
      return 'L\'ÉTHER NE TE RECONNAÎT PLUS.';
    default:
      return 'L\'ÉTHER A REFUSÉ LA CONSTELLATION.';
  }
}

// The closed poem is the only user content the ether shows in clear to
// everyone; the reader who judges it worthy of the guardian's eye
// deserves the reason of every refusal (V3.51).
export function reportRefusalMessage(error: unknown): string {
  const refusal = corpseFailure(error);
  if (refusal instanceof EtherError) return 'L\'ÉTHER EST INJOIGNABLE — LE CIEL GARDERA.';
  switch (refusal.code) {
    case 'invalidState':
      return 'RIEN N\'EST LISIBLE DANS CET ANNEAU.';
    case 'notFound':
      return 'CET ARTEFACT A RETOURNÉ AU VIDE.';
    case 'rateLimit':
      return 'LE CIEL SOUFFLE — REVIENS DEMAIN.';
    case 'invalidReportReason':
      return 'L\'ÉTHER NE CONNAÎT PAS CE MOTIF.';
    case 'unauthenticated':
      return 'L\'ÉTHER NE TE RECONNAÎT PLUS.';
    default:
      return 'L\'ÉTHER A REFUSÉ LE SIGNALEMENT.';
  }
}

// A refused key cut (V3.53) — the seeder who replaces a silent guest
// deserves the door's reason, never silence.
export function reseedRefusalMessage(error: unknown): string {
  const refusal = corpseFailure(error);
  if (refusal instanceof EtherError) return 'L\'ÉTHER EST INJOIGNABLE.';
  switch (refusal.code) {
    case 'linesExist':
      return 'LA PORTE A DÉJÀ ÉTÉ TOUCHÉE.';
    case 'closed':
      return 'LE POÈME S\'EST REFERMÉ.';
    case 'notFound':
      return 'AUCUNE PORTE À RESEMER.';
    case 'unauthenticated':
      return 'L\'ÉTHER NE TE RECONNAÎT PLUS.';
    default:
      return 'L\'ÉTHER A REFUSÉ LA CLÉ.';
  }
}
