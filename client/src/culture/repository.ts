// The Exquisite Corpse's contract (constellation_repository.dart): two
// implementations, one law — the production ether (supabase.ts) and the
// offline demo (demo.ts), identical in semantics (ADR-005). The sheets
// speak to this interface alone; the sky learns the rings through the
// sync (sync.ts).
//
// LE SALON (V3.19) lives here: a seed may be born behind a door (`invited`,
// and the key crosses the wire once, to the seeder), a line or a peek may
// present that key, a key resolves its ring (`fetchInvited`) and an
// untouched door may be cut again (`reseedKey`). The claim screen and the
// anchor (salon-claim.ts, salon-share.ts, salons.ts, state/salon-anchors.ts)
// speak to this interface alone.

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
  // LE SALON: the ring is born hidden, behind a key.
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
  /** LE SALON: the link's key resolves the ring's metadata — enough for the claim screen to speak, blind as the map. Refuses with KENOS_INVITE_UNKNOWN when the key opens nothing (wrong or expired — alike, by design). An unreachable ether throws. */
  fetchInvited(token: string): Promise<ConstellationMeta>;
  /** V3.53 — the second key: the sower cuts a fresh key for an OPEN, UNTOUCHED salon ring (zero lines — nobody is replaced). The previous key dies in the same transaction; the new one crosses the wire exactly once, like the drop. Refuses with KENOS_NOT_FOUND (absent, public, or not this hand's — the door's silence), KENOS_CLOSED, KENOS_LINES_EXIST. */
  reseedKey(id: string): Promise<string>;
  /** The map's rings — metadata only. An open salon does not exist on the map (fetch_constellations hides it); closed, it joins the sky like any artifact. */
  fetchVisible(): Promise<readonly ConstellationMeta[]>;
  /** Reads a CLOSED ring whole — an artifact: no destruction, readable again and again. Null when the ring is not finished or is gone with the ether's thirty-day horizon. An unreachable ether throws. */
  read(id: string): Promise<readonly CorpseLine[] | null>;
  /** Flags a public artifact for the guardian's eye (V3.51) — a reason code, never a text, one report per hand. False when this hand already flagged it. Refuses with KENOS_NOT_FOUND, KENOS_INVALID_STATE, KENOS_RATE_LIMIT (ten a day), KENOS_INVALID_REPORT_REASON. */
  report(id: string, reason: ReportReason): Promise<boolean>;
}
