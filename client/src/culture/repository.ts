// The Exquisite Corpse's contract (constellation_repository.dart): two
// implementations, one law — the production ether (supabase.ts) and the
// offline demo (demo.ts), identical in semantics (ADR-005). The sheets
// speak to this interface alone; the sky learns the rings through the
// sync (sync.ts).
//
// LE SALON (V3.19) has its place here: a seed may be born behind a door
// (`invited`, and the key crosses the wire once, to the seeder), and a
// line or a peek may present that key. The door itself — resolving a
// key into a ring (`fetch_invited_constellation`), cutting a fresh one
// (`reseed_salon_key`), the claim screen, the anchor — is the next
// chantier's: it adds two methods here and nothing else moves.

import type { ReportReason } from '../guards/report';
import type { Genre } from './corpse';
import type { ConstellationMeta } from './wire';

/** One assembled line of a ring: numbered from one in a reading; the tail shown to the one who continues it carries 0 — its rank is the map's to know. */
export interface CorpseLine {
  readonly number: number;
  readonly text: string;
}

/** A seed's landing wish (corpse_screen.dart, _drop): serene real estate, already resolved by the page. */
export interface SeedInput {
  readonly x: number;
  readonly y: number;
  readonly kind?: Genre | undefined;
  // LE SALON: the ring is born hidden, behind a key — the next chantier's door.
  readonly invited?: boolean | undefined;
}

/** What a drop returns (SeededConstellation): the ring's truth, and the door's key when it was born behind one — null in the void. */
export interface SeededConstellation {
  readonly meta: ConstellationMeta;
  readonly inviteToken: string | null;
}

export interface ContributeInput {
  readonly id: string;
  // The clear line (or the sealed note phrase's JSON): it is sealed on
  // the device by the repository, as the ether never sees it.
  readonly text: string;
  readonly inviteToken?: string | undefined;
}

/** What a contribution answers (ContributeResult): the count so far, and the line these hands continued — null when they opened the poem. */
export interface ContributeResult {
  readonly count: number;
  readonly previous: CorpseLine | null;
}

export interface ConstellationRepository {
  /** Whether THIS stranger already gave a line to the corpse — the ether's truth, across devices and sessions, asked at the tap. Null = unreachable (fail-open: the caller falls back on the device's memory). */
  hasContributed(id: string): Promise<boolean | null>;
  /** Sows a new open ring at the given position — a poem or a song, chosen at the drop, never mixed. Refuses with KENOS_RATE_LIMIT (one seed every two minutes), KENOS_SEED_CAP (five open rings sown by one hand). */
  seed(input: SeedInput): Promise<SeededConstellation>;
  /** Gives ONE sealed line, continuing the preceding one. Refuses with KENOS_NOT_FOUND, KENOS_CLOSED, KENOS_INVITE_UNKNOWN, KENOS_INVALID_LENGTH, KENOS_ALREADY_CONTRIBUTED. */
  contribute(input: ContributeInput): Promise<ContributeResult>;
  /** The tail of an OPEN poem — exactly ONE line (the last), opened on this device; null when the poem has not started. The peek is the door's truth: a KENOS_* refusal propagates — the caller must never offer to write into a ring the ether will refuse. */
  peekPrevious(id: string, inviteToken?: string | undefined): Promise<CorpseLine | null>;
  /** The map's rings — metadata only. */
  fetchVisible(): Promise<readonly ConstellationMeta[]>;
  /** Reads a CLOSED ring whole — an artifact: no destruction, readable again and again. Null when the ring is not finished or is gone with the ether's thirty-day horizon. An unreachable ether throws. */
  read(id: string): Promise<readonly CorpseLine[] | null>;
  /** Flags a public artifact for the guardian's eye (V3.51) — a reason code, never a text, one report per hand. False when this hand already flagged it. Refuses with KENOS_NOT_FOUND, KENOS_INVALID_STATE, KENOS_RATE_LIMIT (ten a day), KENOS_INVALID_REPORT_REASON. */
  report(id: string, reason: ReportReason): Promise<boolean>;
}
