// The Symphonie's ether (lib/features/frequencies, V3.2 — and the V4's
// three gestures: docs/PORT_WEB_V4.md §9). What a hand gives and what
// it hears, contentless both ways: a place, a note, a hue, a hold, a
// journey of points, the wave it joins — never a name. The ether holds
// the law of each (20261230051000_symphonie_wave); the client trusts
// nothing it hears and re-reads every row with suspicion.

import { FIELD_MAX, FIELD_MIN } from '../sky/laws';
import type { KenosClient } from '../ether/supabase';
import { etherFailure } from '../ether/wire';

// The field the ether accepts — the echo gates' own traversable void,
// one law with the rest of the client (laws.ts, dérive 7).
export const WAVE_FIELD_MIN = FIELD_MIN;
export const WAVE_FIELD_MAX = FIELD_MAX;
export const NOTE_MAX = 19;
export const TIMBRE_MAX = 3;
export const HOLD_MAX_MS = 9000;
export const WAVE_PATH_MAX = 24;
// The ether's life for a wave (sixty seconds), and how the ear treats
// an arrival (wave_controller.dart): past ten seconds it is seen and
// stays silent, past forty-five it is left to rest.
export const WAVE_LIFE_MS = 60000;
export const WAVE_FRESH_MS = 10000;
export const WAVE_REST_MS = 45000;

export interface WavePoint {
  readonly x: number;
  readonly y: number;
  readonly n: number;
}

/** What a hand gives the ether at the release. */
export interface SentWave {
  // Where the hand released, and the note it released on.
  readonly x: number;
  readonly y: number;
  readonly note: number;
  readonly timbre: number;
  readonly holdMs: number;
  // The journey from where the hand started — empty for a plain note.
  readonly path: readonly WavePoint[];
  // The ether's id of the wave it joins, when the hand touched one.
  readonly parentId: string | null;
}

/** What the ether answers: a wave born under another hand. */
export interface HeardWave {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly note: number;
  readonly timbre: number;
  readonly holdMs: number;
  readonly path: readonly WavePoint[];
  readonly parentId: string | null;
  // The wave's age at the hearing, read against our clock.
  readonly ageMs: number;
}

export interface WavesEther {
  // One call, one wave — a phrase rides the same call: the ether allows
  // three waves per five seconds per hand. Answers the wave's id on the
  // ether (null when it gives none), so a join is heard even after the
  // wave's light has left the hand's sky. Rejects with a JoinRefused
  // when the wave it answers is gone or out of reach; anything else the
  // ether says is an EtherError.
  emit(wave: SentWave): Promise<string | null>;
  // The waves within reach of a place — never the caller's own.
  hear(x: number, y: number, radius: number): Promise<HeardWave[]>;
}

// The ether refused the join (KENOS_INVALID_PARENT): the wave itself is
// sound — it crosses without its thread.
export class JoinRefused extends Error {
  constructor() {
    super('KenosException(invalidParent)');
    this.name = 'JoinRefused';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function wholeBetween(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null;
}

function placeBetween(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : null;
}

// A journey: at most twenty-four points of {x, y, n} — and nothing
// else: a point carrying another key is not a point. One bad point is
// no journey — the wave is still heard, its phrase is not.
export function readWavePath(value: unknown): WavePoint[] {
  if (!Array.isArray(value) || value.length > WAVE_PATH_MAX) return [];
  const points: WavePoint[] = [];
  for (const item of value) {
    if (!isRecord(item) || Object.keys(item).length !== 3) return [];
    const x = placeBetween(item.x, WAVE_FIELD_MIN, WAVE_FIELD_MAX);
    const y = placeBetween(item.y, WAVE_FIELD_MIN, WAVE_FIELD_MAX);
    const n = wholeBetween(item.n, 0, NOTE_MAX);
    if (x === null || y === null || n === null) return [];
    points.push({ x, y, n });
  }
  return points;
}

// One heard row, or nothing: a row that is not a wave (a place outside
// the field, a note off the scale, a birth that cannot be read, a wave
// past its life) is silence. Whatever else the row carries is dropped —
// the hearing never keeps a field it did not ask for.
export function hearWave(row: unknown, nowMs: number): HeardWave | null {
  if (!isRecord(row)) return null;
  const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
  const x = placeBetween(row.x_pos, WAVE_FIELD_MIN, WAVE_FIELD_MAX);
  const y = placeBetween(row.y_pos, WAVE_FIELD_MIN, WAVE_FIELD_MAX);
  const note = wholeBetween(row.note_index, 0, NOTE_MAX);
  const timbre = wholeBetween(row.hue_index, 0, TIMBRE_MAX);
  const holdMs = wholeBetween(row.hold_ms, 0, HOLD_MAX_MS);
  const bornMs = typeof row.created_at === 'string' ? Date.parse(row.created_at) : Number.NaN;
  if (id === null || x === null || y === null || note === null || timbre === null || holdMs === null) return null;
  if (!Number.isFinite(bornMs)) return null;
  const ageMs = Math.max(0, nowMs - bornMs);
  if (ageMs > WAVE_LIFE_MS) return null;
  return {
    id,
    x,
    y,
    note,
    timbre,
    holdMs,
    path: readWavePath(row.path),
    parentId: typeof row.parent_id === 'string' && row.parent_id.length > 0 ? row.parent_id : null,
    ageMs,
  };
}

// The rows the ether answered, re-read one by one.
export function hearWaves(rows: unknown, nowMs: number): HeardWave[] {
  if (!Array.isArray(rows)) return [];
  const heard: HeardWave[] = [];
  for (const row of rows) {
    const wave = hearWave(row, nowMs);
    if (wave !== null) heard.push(wave);
  }
  return heard;
}

// What the ether said, whatever shape it came in: a PostgREST failure is
// a plain object carrying `message`, not an Error instance.
function messageOf(cause: unknown): string {
  if (typeof cause === 'object' && cause !== null && 'message' in cause) {
    const message = cause.message;
    if (typeof message === 'string') return message;
  }
  return String(cause);
}

// A refused emission: the join's refusal keeps its name, everything
// else becomes the ether's own code.
export function wavesFailure(cause: unknown): Error {
  if (messageOf(cause).includes('KENOS_INVALID_PARENT')) return new JoinRefused();
  return etherFailure(cause);
}

/** What a hand gives, in the ether's own argument names. */
export interface EmitArgs {
  readonly p_x: number;
  readonly p_y: number;
  readonly p_note_index: number;
  readonly p_hue_index: number;
  readonly p_hold_ms: number;
  readonly p_path: readonly WavePoint[] | null;
  readonly p_parent_id: string | null;
}

// Four decimals: a place on the ether is a place, not a float's noise
// (a note's row is a fraction the sky computes — 0.5349999999999999).
function tidy(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}

// A plain note carries no journey: null, not an empty array — the ether
// hears « nothing » where the hand drew nothing.
export function toEmitArgs(wave: SentWave): EmitArgs {
  return {
    p_x: tidy(wave.x),
    p_y: tidy(wave.y),
    p_note_index: wave.note,
    p_hue_index: wave.timbre,
    p_hold_ms: wave.holdMs,
    p_path: wave.path.length === 0 ? null : wave.path.map((point) => ({ x: tidy(point.x), y: tidy(point.y), n: point.n })),
    p_parent_id: wave.parentId,
  };
}

// Whether a repository carries the production client's rpc door — the
// demo's does not. A structural read: the page never imports the
// production module for a type guard.
export function carriesRpc(value: unknown): value is Pick<KenosClient, 'rpc'> {
  if (!isRecord(value) || !('rpc' in value)) return false;
  return typeof value.rpc === 'function';
}

// The production ether's Symphonie: two RPCs through the client the
// page already holds — the demo never builds it, and never pays.
export function createSupabaseWaves(client: Pick<KenosClient, 'rpc'>): WavesEther {
  return {
    async emit(wave) {
      const { p_path, ...rest } = toEmitArgs(wave);
      const { data, error } = await client.rpc('emit_frequency', { ...rest, p_path: p_path === null ? null : [...p_path] });
      if (error !== null) throw wavesFailure(error);
      return typeof data === 'string' && data.length > 0 ? data : null;
    },
    async hear(x, y, radius) {
      const { data, error } = await client.rpc('fetch_nearby_frequencies', { p_x: x, p_y: y, p_radius: radius });
      if (error !== null) throw wavesFailure(error);
      return hearWaves(data, Date.now());
    },
  };
}
