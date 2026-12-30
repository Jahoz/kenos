// Production constellations (constellation_repository.dart,
// SupabaseConstellationRepository). The client never touches the
// constellation tables — everything goes through the RPCs, and a line is
// sealed on the device before it leaves (Ether Seal): the ether keeps the
// ciphertext and the key sealed under its own, and unseals the key
// exactly once, inside the transaction, for the one hand that continues
// the line or reads the finished artifact.
//
// The wire is a thin typed door over the client's rpc (KenosDatabase,
// ether/supabase.ts): the page hands the real client, a test hands plain
// functions.

import type { KenosClient } from '../ether/supabase';
import { openOrNull, seal } from '../ether/seal';
import { EtherError } from '../ether/wire';
import type { ReportReason } from '../guards/report';
import { clamp } from '../sky/laws';
import { GENRES } from './corpse';
import type { ContributeInput, ContributeResult, ConstellationRepository, CorpseLine, SeededConstellation, SeedInput } from './repository';
import { FETCH_LIMIT, SEED_EXTENT, corpseFailure, invitedMeta, isCorpseRefusal, metaFromRow } from './wire';
import type { ContributeBundle, ConstellationMeta, ConstellationRow, InvitedRow, ReadBundle, SealedLine, SeededRow } from './wire';

/** What a call answers: the data, or the ether's error — a plain object carrying the server's message, never an Error instance (seen live on the local stack, 30/12). */
export interface Answer<T> {
  readonly data: T | null;
  readonly error: { readonly message: string } | null;
}

/** The constellations' door into the ether: one method per RPC, awaited. */
export interface ConstellationWire {
  seed(args: { p_seed_x: number; p_seed_y: number; p_kind: string; p_invited: boolean }): PromiseLike<Answer<SeededRow[]>>;
  contribute(args: { p_constellation_id: string; p_ciphertext: string; p_key: string; p_invite_token?: string | null }): PromiseLike<Answer<ContributeBundle>>;
  peek(args: { p_constellation_id: string; p_invite_token?: string | null }): PromiseLike<Answer<SealedLine>>;
  visible(args: { p_min_x: number; p_min_y: number; p_max_x: number; p_max_y: number }): PromiseLike<Answer<ConstellationRow[]>>;
  read(args: { p_constellation_id: string }): PromiseLike<Answer<ReadBundle>>;
  hasContributed(args: { p_constellation_id: string }): PromiseLike<Answer<boolean>>;
  report(args: { p_constellation_id: string; p_reason_code: ReportReason }): PromiseLike<Answer<boolean>>;
  // LE SALON: the key resolves its ring, and an untouched door may be cut again.
  invited(args: { p_token: string }): PromiseLike<Answer<InvitedRow>>;
  reseed(args: { p_constellation_id: string }): PromiseLike<Answer<string>>;
}

/** The production door: supabase-js's client, typed by KenosDatabase at every call. */
export function wireOf(client: KenosClient): ConstellationWire {
  return {
    seed: (args) => client.rpc('seed_constellation', args),
    contribute: (args) => client.rpc('contribute_line', args),
    peek: (args) => client.rpc('peek_previous_line', args),
    visible: (args) => client.rpc('fetch_constellations', args),
    read: (args) => client.rpc('read_constellation', args),
    hasContributed: (args) => client.rpc('has_contributed', args),
    report: (args) => client.rpc('report_constellation', args),
    invited: (args) => client.rpc('fetch_invited_constellation', args),
    reseed: (args) => client.rpc('reseed_salon_key', args),
  };
}

// A row the page can trust enough to read: an id, above all.
function rowsOf(data: readonly ConstellationRow[] | null): ConstellationRow[] {
  return (data ?? []).filter((row) => row !== null && typeof row === 'object' && typeof row.id === 'string');
}

// A line as the ether hands it, opened HERE, on this device: a legacy
// clear line (no key) passes through, a sealed one opens — or reads as
// silence, never an error (EchoCipher.openOrNull).
async function openLine(line: SealedLine | null): Promise<string | null> {
  if (line === null || typeof line.text !== 'string') return null;
  const key = line.key;
  if (key === null || key === '') return line.text;
  return openOrNull(key, line.text);
}

// The ether's answer: a refusal with its word, the sky far, or the data.
function answered<T>(answer: Answer<T>): T {
  if (answer.error !== null) throw corpseFailure(answer.error);
  if (answer.data === null) throw new EtherError('unreachable');
  return answer.data;
}

export class SupabaseConstellations implements ConstellationRepository {
  constructor(private readonly wire: ConstellationWire) {}

  // The sky is a guest here: never block the tap (hasContributed's
  // catch-all in the Dart). A refusal, a far ether: null — the caller
  // falls back on the device's memory.
  async hasContributed(id: string): Promise<boolean | null> {
    try {
      const { data, error } = await this.wire.hasContributed({ p_constellation_id: id });
      if (error !== null) return null;
      return data === true;
    } catch {
      return null;
    }
  }

  async seed({ x, y, kind = GENRES.POEM, invited = false }: SeedInput): Promise<SeededConstellation> {
    const rows = answered(await this.wire.seed({
      p_seed_x: clamp(x, SEED_EXTENT.min, SEED_EXTENT.max),
      p_seed_y: clamp(y, SEED_EXTENT.min, SEED_EXTENT.max),
      p_kind: kind,
      p_invited: invited,
    }));
    const row = rows[0];
    if (row === undefined) throw new EtherError('unreachable');
    const token = row.invite_token ?? null;
    // An open salon never shows in the sky — its exact truth (the server
    // picks a random target) comes back through the door itself, with the
    // key that just crossed the wire (SupabaseConstellationRepository.seed).
    if (token !== null) return { meta: await this.fetchInvited(token), inviteToken: token };
    // The server picks a random target, four to seven: the whole truth
    // comes back with the landing that follows the drop. Until then the
    // seeder's wish stands (the Dart's orElse).
    const meta: ConstellationMeta = {
      id: row.id,
      seed: { x, y },
      state: 'OPEN',
      lineCount: 0,
      target: 5,
      kind,
      curatedBy: null,
      createdAt: Date.now(),
    };
    return { meta, inviteToken: null };
  }

  async contribute({ id, text, inviteToken }: ContributeInput): Promise<ContributeResult> {
    // The line is sealed on-device like an echo — the ether never sees
    // what it carries.
    const sealed = await seal(text);
    const args = inviteToken === undefined
      ? { p_constellation_id: id, p_ciphertext: sealed.payloadB64, p_key: sealed.keyB64 }
      : { p_constellation_id: id, p_ciphertext: sealed.payloadB64, p_key: sealed.keyB64, p_invite_token: inviteToken };
    const bundle = answered(await this.wire.contribute(args));
    const count = typeof bundle.count === 'number' ? bundle.count : 0;
    // The preceding line opens HERE, on the contributor's device — the
    // server passed its key exactly once, for this one line.
    const clear = await openLine(bundle.previous);
    return { count, previous: clear === null ? null : { number: count - 1, text: clear } };
  }

  // The ether's refusals cross untouched (KENOS_NOT_FOUND, CLOSED,
  // INVITE_UNKNOWN): the panel learns the ring's truth BEFORE a line is
  // ever typed. Null is the poem not started — the peeker opens it.
  async peekPrevious(id: string, inviteToken?: string | undefined): Promise<CorpseLine | null> {
    const { data, error } = await this.wire.peek(inviteToken === undefined ? { p_constellation_id: id } : { p_constellation_id: id, p_invite_token: inviteToken });
    if (error !== null) throw corpseFailure(error);
    if (data === null) return null;
    const clear = await openLine(data);
    return clear === null ? null : { number: 0, text: clear };
  }

  // LE SALON: the link's key resolves the ring's metadata — enough for the
  // claim screen to speak, blind as the map. The door's refusals cross
  // untouched: KENOS_INVITE_UNKNOWN is the dead key (wrong or expired
  // alike), anything else is a refusal too; only the sky being far is
  // anything else.
  async fetchInvited(token: string): Promise<ConstellationMeta> {
    const row = answered(await this.wire.invited({ p_token: token }));
    if (typeof row !== 'object' || row === null) throw new EtherError('unreachable');
    return invitedMeta(row);
  }

  // V3.53 — the second key: the sower cuts a fresh key for an untouched
  // door; the previous one dies in the same transaction. The plaintext
  // crosses the wire exactly once, here.
  async reseedKey(id: string): Promise<string> {
    const token = answered(await this.wire.reseed({ p_constellation_id: id }));
    if (typeof token !== 'string' || token === '') throw new EtherError('unreachable');
    return token;
  }

  async fetchVisible(): Promise<readonly ConstellationMeta[]> {
    // The Dart asks for the old square; the field a seed may fall in is
    // wider (V3.77) — a ring sown past the walls would be invisible
    // (docs/PORT_WEB_V4.md, dérive 7). The whole field is asked.
    const data = answered(await this.wire.visible({
      p_min_x: SEED_EXTENT.min,
      p_min_y: SEED_EXTENT.min,
      p_max_x: SEED_EXTENT.max,
      p_max_y: SEED_EXTENT.max,
    }));
    const nowMs = Date.now();
    return rowsOf(data).slice(0, FETCH_LIMIT).map((row) => metaFromRow(row, nowMs));
  }

  // An artifact: finished poems are read whole, by anyone, as many times
  // as the sky passes by — nothing is consumed. Null when the ring is not
  // finished, is gone with the ether's horizon, or the day's measure is
  // spent: the Dart swallows every refusal here, and so does the port.
  // Only the sky being far throws.
  async read(id: string): Promise<readonly CorpseLine[] | null> {
    const { data, error } = await this.wire.read({ p_constellation_id: id });
    if (error !== null) {
      const failure = corpseFailure(error);
      if (isCorpseRefusal(failure)) return null;
      throw failure;
    }
    if (data === null || data.lines === null) return null;
    const lines: CorpseLine[] = [];
    for (const line of data.lines) {
      const clear = await openLine(line);
      // A line that fails to open reads as silence — never an error,
      // never a re-read (assembleFromBundle).
      lines.push({ number: typeof line.line_number === 'number' ? line.line_number : lines.length + 1, text: clear ?? '' });
    }
    return lines;
  }

  async report(id: string, reason: ReportReason): Promise<boolean> {
    const data = answered(await this.wire.report({ p_constellation_id: id, p_reason_code: reason }));
    return data === true;
  }
}

export function createSupabaseConstellations(client: KenosClient): SupabaseConstellations {
  return new SupabaseConstellations(wireOf(client));
}
