// The Observatory's domain (lib/features/observatory/domain/
// admin_metrics.dart): pure aggregates — shapes and counts. The guardian
// reads no text, no identifier: every field below mirrors the
// contentless answers of the seven guardian RPCs
// (supabase/migrations/20260919140000_braise_census.sql,
// 20260916120000_artifact_reports.sql, 20260917140000_vestige_sower.sql,
// 20260924140000_vestige_spread.sql). The ether is trusted the way the
// rest of the client trusts it — not at all: every answer is re-read
// here before a screen shows it.

import { PALETTE, THEMES, type EchoTheme } from '../sky/tokens';

// ── The shapes ─────────────────────────────────────────────────────────

/** One day of `kenos_metrics_daily` — `day` in the server's clock (UTC), then the fifteen counters, in the wire's own names. */
export interface DailyPoint {
  readonly day: string;
  /** echoes_launched */
  readonly launched: number;
  /** echoes_consumed */
  readonly consumed: number;
  /** echoes_rebound */
  readonly rebound: number;
  /** traces_left */
  readonly traces: number;
  /** reports_filed */
  readonly reports: number;
  /** corpses_seeded */
  readonly corpsesSeeded: number;
  /** corpses_closed */
  readonly corpsesClosed: number;
  /** lines_contributed */
  readonly lines: number;
  /** new_users */
  readonly newUsers: number;
  /** active_readers */
  readonly activeReaders: number;
  /** salons_seeded — a salon counts twice, by design: seeded and salon. */
  readonly salonsSeeded: number;
  /** corpses_reported */
  readonly corpsesReported: number;
  /** corpses_retracted */
  readonly corpsesRetracted: number;
  /** vestiges_published — V3.57, the shards the guardian published into the library. */
  readonly vestigesPublished: number;
  /** braises_passed — V3.60c, anonymous hand-overs: bodies that passed their ember. */
  readonly braisesPassed: number;
}

/** The ten live counts (`live`): what the ether holds right now. */
export interface LiveCounts {
  readonly echoesDrifting: number;
  // The whole population of `auth.users`.
  readonly usersTotal: number;
  readonly constellationsOpen: number;
  readonly constellationsClosed: number;
  // Open rings carrying an invite: the salons.
  readonly salonsOpen: number;
  readonly vestigesLive: number;
  readonly vestigeProposalsPending: number;
  // A number of rows — one per hand per echo, never a number of echoes.
  readonly reportsOpen: number;
  // A number of rows — one per hand per artifact, never a number of
  // artifacts.
  readonly constellationReportsOpen: number;
  // Every fingerprint in `kenos_passages`, expired ones included until
  // the hourly purge sweeps them.
  readonly braisesPending: number;
}

export interface SectorCell {
  readonly x: number;
  readonly y: number;
  readonly count: number;
}

/** The census (V3.56): what the drifting sky carries, as shapes. */
export interface AdminCensus {
  /** Younger than a day. */
  readonly fresh: number;
  /** Between one and seven days. */
  readonly week: number;
  /** Older than seven days — drifting toward the thirty-day purge. */
  readonly ancient: number;
  /** Counts by kind: TEXT (media-less), IMAGE, AUDIO, SONG, EXCERPT. */
  readonly mediaKinds: Readonly<Record<string, number>>;
  /** Counts by the sky's three themes. */
  readonly themes: Readonly<Record<string, number>>;
}

export interface DerivedMetrics {
  readonly medianDriftSeconds: number | null;
  readonly traceRate: number | null;
  readonly reboundRate: number | null;
}

export interface AdminMetrics {
  readonly series: readonly DailyPoint[];
  readonly live: LiveCounts;
  readonly sectors: readonly SectorCell[];
  readonly derived: DerivedMetrics;
  readonly census: AdminCensus;
}

/** One REPORTED public artifact, as the guardian sees it (V3.51): shapes only. The poem itself is read in the public sky, never here. */
export interface ConstellationReportSummary {
  readonly constellationId: string;
  readonly reportCount: number;
  /** The wire's code — INAPPROPRIATE | SPAM | DANGER | OTHER. */
  readonly latestReason: string;
  /** POEM or MELODY — what the ring is, not what it says. */
  readonly kind: string;
  // True = the Curator's own (a rights or taste problem); false =
  // strangers' hands (a moderation problem).
  readonly isCurated: boolean;
  readonly seedX: number;
  readonly seedY: number;
  /** Null for an open ring: it has no moon yet. */
  readonly moonDaysLeft: number | null;
  readonly latestReportedAt: number | null;
}

/** One AI-sown shard awaiting the guardian's taste (V3.57): culture in clear — vestiges are public by nature. */
export interface VestigeProposal {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly theme: string;
  readonly proposedAt: string;
}

/** One library shard, as the gardener reads it (V3.57). */
export interface VestigeLibraryEntry {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly live: boolean;
  readonly createdOn: string;
}

export interface SowResult {
  readonly sown: number;
  readonly generated: number;
  /** Null = success; otherwise the engine's own reason: unconfigured | forbidden | ai | empty | rpc | demo. */
  readonly reason: string | null;
  /** The engine's word on a refusal — carried to the voice, never dropped. */
  readonly detail: string | null;
  /** Whether the harvest is known to have passed the fact-check (the Edge's `verified` count). */
  readonly verified: boolean;
}

// ── The reading ─────────────────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// admin_metrics.dart, _int: a number truncated, anything else zero.
function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : 0;
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

// `(json['seed_x'] as num?)?.toDouble()` — a number or nothing.
function real(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

// DateTime.tryParse: a date the ether mangles is no date.
function moment(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function countMap(value: unknown): Readonly<Record<string, number>> {
  if (!isRecord(value)) return {};
  const out: Record<string, number> = {};
  for (const key of Object.keys(value)) out[key] = count(value[key]);
  return out;
}

function rowsOf(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function pointFromRow(row: Record<string, unknown>): DailyPoint {
  return {
    day: text(row.day),
    launched: count(row.echoes_launched),
    consumed: count(row.echoes_consumed),
    rebound: count(row.echoes_rebound),
    traces: count(row.traces_left),
    reports: count(row.reports_filed),
    corpsesSeeded: count(row.corpses_seeded),
    corpsesClosed: count(row.corpses_closed),
    lines: count(row.lines_contributed),
    newUsers: count(row.new_users),
    activeReaders: count(row.active_readers),
    salonsSeeded: count(row.salons_seeded),
    corpsesReported: count(row.corpses_reported),
    corpsesRetracted: count(row.corpses_retracted),
    vestigesPublished: count(row.vestiges_published),
    braisesPassed: count(row.braises_passed),
  };
}

const EMPTY_CENSUS: AdminCensus = Object.freeze({ fresh: 0, week: 0, ancient: 0, mediaKinds: Object.freeze({}), themes: Object.freeze({}) });
const EMPTY_DERIVED: DerivedMetrics = Object.freeze({ medianDriftSeconds: null, traceRate: null, reboundRate: null });

/** `AdminMetrics.fromJson`: the five keys of `admin_fetch_metrics`, each absent one an empty sky — never an error. */
export function metricsFromJson(raw: unknown): AdminMetrics {
  if (!isRecord(raw)) return { series: [], live: liveFromRow({}), sectors: [], derived: EMPTY_DERIVED, census: EMPTY_CENSUS };
  const live = isRecord(raw.live) ? liveFromRow(raw.live) : liveFromRow({});
  let derived = EMPTY_DERIVED;
  if (isRecord(raw.derived)) {
    const median = real(raw.derived.median_drift_seconds);
    derived = {
      // `(… as num?)?.toInt()`: an integer of seconds, or nothing.
      medianDriftSeconds: median === null ? null : Math.trunc(median),
      traceRate: real(raw.derived.trace_rate_30d),
      reboundRate: real(raw.derived.rebound_rate_30d),
    };
  }
  const sectors: SectorCell[] = [];
  if (Array.isArray(raw.sectors)) {
    for (const cell of raw.sectors) {
      if (!Array.isArray(cell) || cell.length < 3) continue;
      sectors.push({ x: count(cell[0]), y: count(cell[1]), count: count(cell[2]) });
    }
  }
  return {
    series: rowsOf(raw.series).map(pointFromRow),
    live,
    sectors,
    derived,
    census: isRecord(raw.census) ? censusFromRow(raw.census) : EMPTY_CENSUS,
  };
}

function liveFromRow(row: Record<string, unknown>): LiveCounts {
  return {
    echoesDrifting: count(row.echoes_drifting),
    usersTotal: count(row.users_total),
    constellationsOpen: count(row.constellations_open),
    constellationsClosed: count(row.constellations_closed),
    salonsOpen: count(row.salons_open),
    vestigesLive: count(row.vestiges_live),
    vestigeProposalsPending: count(row.vestige_proposals_pending),
    reportsOpen: count(row.reports_open),
    constellationReportsOpen: count(row.constellation_reports_open),
    braisesPending: count(row.braises_pending),
  };
}

function censusFromRow(row: Record<string, unknown>): AdminCensus {
  const ages = isRecord(row.echo_ages) ? row.echo_ages : {};
  return { fresh: count(ages.fresh), week: count(ages.week), ancient: count(ages.ancient), mediaKinds: countMap(row.media_kinds), themes: countMap(row.themes) };
}

/** The whole drifting sky, as the three ages sum it. */
export function driftingOf(census: AdminCensus): number {
  return census.fresh + census.week + census.ancient;
}

/** True when nothing has ever resonated (a first-run sky). A reported artifact breaks the silence: something awaits the guardian's eye. */
export function isSilent(metrics: AdminMetrics): boolean {
  return metrics.live.echoesDrifting === 0 && metrics.live.constellationReportsOpen === 0 && metrics.series.every((day) => day.launched === 0 && day.consumed === 0 && day.rebound === 0);
}

/**
 * `admin_list_constellation_reports`: the reported public artifacts,
 * newest report first. A row without an id is dropped — it could be
 * neither seen nor retracted; the others stand.
 */
export function reportsFromJson(raw: unknown): ConstellationReportSummary[] {
  const out: ConstellationReportSummary[] = [];
  for (const row of rowsOf(raw)) {
    const id = text(row.constellation_id);
    if (id.length === 0) continue;
    // The SQL leaves null for an open ring: no moon to name (the Dart
    // read it as a zero-day moon).
    const moon = real(row.moon_days_left);
    out.push({
      constellationId: id,
      reportCount: count(row.report_count),
      latestReason: text(row.latest_reason, 'OTHER'),
      kind: text(row.kind, 'POEM'),
      isCurated: row.is_curated === true,
      seedX: real(row.seed_x) ?? 0.5,
      seedY: real(row.seed_y) ?? 0.5,
      moonDaysLeft: moon === null ? null : Math.trunc(moon),
      latestReportedAt: moment(row.latest_reported_at),
    });
  }
  return out;
}

/** `admin_list_vestige_proposals`: the shards awaiting taste, newest first. */
export function proposalsFromJson(raw: unknown): VestigeProposal[] {
  const out: VestigeProposal[] = [];
  for (const row of rowsOf(raw)) {
    const id = text(row.id);
    if (id.length === 0) continue;
    out.push({ id, kind: text(row.kind, 'fact'), text: text(row.text), source: text(row.source), theme: text(row.theme), proposedAt: text(row.proposed_at) });
  }
  return out;
}

/** `admin_fetch_vestiges`: the whole library of a locale, vivants and retired alike. */
export function libraryFromJson(raw: unknown): VestigeLibraryEntry[] {
  const out: VestigeLibraryEntry[] = [];
  for (const row of rowsOf(raw)) {
    const id = text(row.id);
    if (id.length === 0) continue;
    out.push({ id, kind: text(row.kind, 'fact'), text: text(row.text), source: text(row.source), live: row.live !== false, createdOn: text(row.created_on) });
  }
  return out;
}

const REFUSED_SOW: SowResult = Object.freeze({ sown: 0, generated: 0, reason: 'rpc', detail: null, verified: false });

/**
 * The Edge `vestige-sow`'s answer (supabase/functions/vestige-sow):
 * `{ sown, generated, verified }` on success, `{ sown: 0, reason,
 * detail? }` on a refusal. Anything that is not an object is a dead
 * road — the Dart's own fallback.
 */
export function sowResultFromJson(raw: unknown): SowResult {
  if (!isRecord(raw)) return REFUSED_SOW;
  const reason = text(raw.reason);
  const detail = text(raw.detail).trim();
  const verified = raw.verified;
  return {
    sown: count(raw.sown),
    generated: count(raw.generated),
    reason: reason.length === 0 ? null : reason,
    // The engine's word, blank or not at all.
    detail: detail.length === 0 ? null : detail,
    // The Edge counts the shards that survived its fact-check; the
    // Dart never read the field. A count is truth; nothing else is.
    verified: verified === true || (typeof verified === 'number' && verified > 0),
  };
}

// ── The words of the shapes ─────────────────────────────────────────────

/** The kind's word in the sower's lists (admin_metrics.dart, kindLabel) — an unknown kind reads ÉCLAT. */
export function shardKindLabel(kind: string): string {
  switch (kind) {
    case 'quote':
      return 'CITATION';
    case 'etymology':
      return 'ÉTYMOLOGIE';
    case 'haiku':
      return 'HAÏKU';
    case 'history':
      return 'HISTOIRE';
    case 'fact':
      return 'FAIT';
    default:
      return 'ÉCLAT';
  }
}

// echo_repository.dart, EchoReportReason: the shared report taxonomy
// wears words — a code on the wire, a motif on the screen.
const REPORT_MOTIFS: Readonly<Record<string, string>> = Object.freeze({
  INAPPROPRIATE: 'CONTENU INAPPROPRIÉ',
  SPAM: 'SPAM',
  DANGER: 'DANGER IMMÉDIAT',
  OTHER: 'AUTRE MOTIF',
});

/** The motif's word; an unknown code is said as it came. */
export function motifLabel(reason: string): string {
  return REPORT_MOTIFS[reason] ?? reason;
}

export function handsLabel(reportCount: number): string {
  return reportCount === 1 ? 'UNE MAIN' : `${reportCount} MAINS`;
}

/** `IL Y A N MIN | H | J`, or `À L'INSTANT`; nothing without a date (_ReportRow, _ageLabel). */
export function ageLabel(at: number | null, nowMs: number): string {
  if (at === null) return '';
  const minutes = Math.trunc(Math.max(0, nowMs - at) / 60000);
  if (minutes < 2) return "À L'INSTANT";
  if (minutes < 60) return `IL Y A ${minutes} MIN`;
  const hours = Math.trunc(minutes / 60);
  if (hours < 24) return `IL Y A ${hours} H`;
  return `IL Y A ${Math.trunc(hours / 24)} J`;
}

/**
 * The row's second line: what it is, whose, the moon it has left, the
 * age of the latest report. An open ring has no moon — the word is
 * not said for it.
 */
export function reportLine(report: ConstellationReportSummary, nowMs: number): string {
  const kind = report.kind === 'MELODY' ? 'CHANSON' : 'POÈME';
  let line = `${kind}${report.isCurated ? ' CURATÉ' : " D'ÉTRANGERS"}`;
  if (report.moonDaysLeft !== null) line += ` · LUNE : ${report.moonDaysLeft} J`;
  const age = ageLabel(report.latestReportedAt, nowMs);
  return age === '' ? line : `${line} · ${age}`;
}

const KIND_LABELS: Readonly<Record<string, string>> = Object.freeze({ TEXT: 'TEXTES', IMAGE: 'IMAGES', AUDIO: 'AUDIO', SONG: 'CHANSONS', EXCERPT: 'EXTRAITS' });

/** The drifting kinds, by descending count — a zero is not a shape (LES FORMES À LA DÉRIVE). */
export function censusKinds(census: AdminCensus): readonly { readonly kind: string; readonly label: string; readonly count: number }[] {
  return Object.keys(census.mediaKinds)
    .map((kind) => ({ kind, label: KIND_LABELS[kind] ?? kind, count: census.mediaKinds[kind] ?? 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** The sky's three themes that drift, each wearing its own core colour — the map's grammar. */
export function censusThemes(census: AdminCensus): readonly { readonly theme: EchoTheme; readonly count: number }[] {
  const out: { theme: EchoTheme; count: number }[] = [];
  for (const theme of [THEMES.TEAL, THEMES.INDIGO, THEMES.LUMEN]) {
    const count = census.themes[theme.wire] ?? 0;
    if (count > 0) out.push({ theme, count });
  }
  return out;
}

/** `N s` under ninety seconds, `N min` under ninety minutes, `N h` under thirty-six hours, then `N j`; `—` without a drift. */
export function driftLabel(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 90) return `${seconds} s`;
  if (seconds < 5400) return `${Math.round(seconds / 60)} min`;
  if (seconds < 129600) return `${Math.round(seconds / 3600)} h`;
  return `${Math.round(seconds / 86400)} j`;
}

export function rateLabel(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)} %`;
}

// ── The windows ─────────────────────────────────────────────────────────

export const SPECTRUM_WINDOWS = Object.freeze([7, 30, 90] as const);
export const SPECTRUM_DEFAULT_WINDOW = 30;
// The RPC's ceiling: the ledger always asks the ether for its widest
// sky; the window only chooses what the eye sees.
export const LEDGER_DAYS = 90;

/** The visible slice: the last `days` of what the ether gave. */
export function windowed(series: readonly DailyPoint[], days: number): readonly DailyPoint[] {
  return series.length <= days ? series : series.slice(series.length - days);
}

export interface MoonRow {
  readonly label: string;
  readonly past: number;
  readonly moon: number;
  /** `passé → présent · delta` — `—` when the past was silence. */
  readonly line: string;
}

const MOON_COUNTERS = Object.freeze([
  { label: 'ÉCHOS SEMÉS', pick: (day: DailyPoint): number => day.launched },
  { label: 'ÉCHOS LUS', pick: (day: DailyPoint): number => day.consumed },
  { label: 'LIGNES OFFERTES', pick: (day: DailyPoint): number => day.lines },
  { label: 'NAISSANCES', pick: (day: DailyPoint): number => day.newUsers },
] as const);

/**
 * The moon against the moon (V3.56): the last thirty days of the
 * ledger against the thirty before them. Null when the ether has not
 * given two moons of sky — or when both windows are empty: the ether
 * always answers ninety days of zeros, and a comparison of nothing
 * against nothing has nothing to say.
 */
export function moonAgainstMoon(series: readonly DailyPoint[]): MoonRow[] | null {
  if (series.length < 60) return null;
  const cut = series.length - 30;
  const moon = series.slice(cut);
  const past = series.slice(cut - 30, cut);
  const rows = MOON_COUNTERS.map(({ label, pick }) => {
    const moonSum = moon.reduce((sum, day) => sum + pick(day), 0);
    const pastSum = past.reduce((sum, day) => sum + pick(day), 0);
    return { label, past: pastSum, moon: moonSum, line: moonLine(pastSum, moonSum) };
  });
  return rows.every((row) => row.past === 0 && row.moon === 0) ? null : rows;
}

/** `passé → présent · delta`: the delta in percent, signed; `—` when the past was silence. */
export function moonLine(pastSum: number, moonSum: number): string {
  const delta = pastSum === 0 ? '—' : `${moonSum >= pastSum ? '+' : ''}${Math.round(((moonSum - pastSum) / pastSum) * 100)} %`;
  return `${pastSum} → ${moonSum} · ${delta}`;
}

// ── The cards ───────────────────────────────────────────────────────────

type LiveField = keyof LiveCounts;

export interface LedgerMeasure {
  readonly field: LiveField;
  readonly label: string;
  readonly color: number;
}

/**
 * L'ÉTAT DU CIEL: the Dart's eight cards, then the two live counts it
 * never showed (S7). The seventh counts reports — one per hand — never
 * artifacts: its word says so.
 */
export const LEDGER_MEASURES: readonly LedgerMeasure[] = Object.freeze([
  { field: 'echoesDrifting', label: 'Échos à la dérive', color: PALETTE.teal },
  { field: 'usersTotal', label: 'Voyageurs', color: PALETTE.indigo },
  { field: 'constellationsOpen', label: 'Anneaux ouverts', color: PALETTE.purple },
  { field: 'constellationsClosed', label: 'Poèmes achevés', color: PALETTE.indigo },
  { field: 'vestigesLive', label: 'Vestiges vivants', color: PALETTE.ember },
  { field: 'reportsOpen', label: 'Signalements', color: PALETTE.cyan },
  { field: 'constellationReportsOpen', label: "Signalements d'artefacts", color: PALETTE.cyan },
  { field: 'braisesPending', label: 'Braises en main', color: PALETTE.ember },
  { field: 'salonsOpen', label: 'Salons ouverts', color: PALETTE.purple },
  { field: 'vestigeProposalsPending', label: 'Éclats en attente', color: PALETTE.ember },
]);

/** A daily counter — never the day's own stamp. */
export type DayCounter = Exclude<keyof DailyPoint, 'day'>;

export interface SpectrumMeasure {
  readonly field: DayCounter;
  readonly label: string;
}

/**
 * The seven counters the bars never drew (S7): summed over the window
 * the eye chose, under the spectrum — measures, never a score.
 */
export const SPECTRUM_MEASURES: readonly SpectrumMeasure[] = Object.freeze([
  { field: 'reports', label: "Signalements d'échos" },
  { field: 'lines', label: 'Lignes offertes' },
  { field: 'salonsSeeded', label: 'Salons semés' },
  { field: 'corpsesReported', label: "Signalements d'artefacts" },
  { field: 'corpsesRetracted', label: 'Artefacts retranchés' },
  { field: 'vestigesPublished', label: 'Éclats publiés' },
  { field: 'braisesPassed', label: 'Braises passées' },
]);

/** The window's sum of one daily counter. */
export function windowSum(series: readonly DailyPoint[], field: DayCounter): number {
  return series.reduce((sum, day) => sum + day[field], 0);
}
