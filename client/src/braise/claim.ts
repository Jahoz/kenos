// LA BRAISE — the claim (braise_claim_screen.dart, _resolve and
// _transplant): the passage's landing, as a pure machine.
//
// A link is a body: `/#/pass/<key>.<ballot>` opens here. The key knocks
// at `claim_passage` (once — the ember dies at the claim), the sealed
// ballot replants the local memories on this device. What the traveller
// meets first depends on what the link itself vouches for: a ballot that
// says the rules were crossed elsewhere spares a seasoned traveller the
// threshold; a naked link on a fresh device tells the rules first, like
// every door.
//
// States, each told honestly, in the Dart's order: resolving · the
// threshold · a dead ember (wrong, expired or already claimed — alike,
// by design) · a body that already gave its own · the arrival · the
// ether unreachable. One drift the port does not copy: a session that
// fails to open leads to `unreachable` — the Dart waited on it outside
// its try, and stayed `resolving` for ever.

import type { EtherRepository } from '../ether/repository';
import { etherFailure } from '../ether/wire';
import { mergeStats, type GuideVeil, type UserStats } from '../stats/stats';
import type { BraiseDoors } from './anchor';
import type { BraiseBallot } from './ballot';
import { parsePassage } from './link';

export type ClaimPhase = 'resolving' | 'threshold' | 'dead' | 'extinct' | 'arrived' | 'unreachable';

/** What a body remembers — narrow on purpose: the ledger's whole write, the crossing of the Seuil, the three veils. */
export interface BraiseMemory {
  readonly stats: UserStats;
  /** The transplant only (local_echo_store.dart: writeStats). */
  writeStats(stats: UserStats): void;
  hasOnboarded(): boolean;
  recordOnboarded(): void;
  hasSeenGuide(veil: GuideVeil): boolean;
  markGuideSeen(veil: GuideVeil): void;
}

export interface ClaimPorts {
  readonly ether: Pick<EtherRepository, 'ensureSession' | 'claimPassage'>;
  readonly memory: BraiseMemory;
  readonly doors: BraiseDoors;
  // The unpacking (pack.ts) — handed in, so a test may read or refuse.
  open(packed: string, key: string): Promise<BraiseBallot | null>;
}

export interface Claim {
  readonly phase: ClaimPhase;
  /** The Dart's `_resolve`: starts from the payload — the Seuil's return trip and RÉESSAYER run it again. */
  resolve(payload: string): Promise<void>;
}

/** The ether's refusal, read as a state: a dead link, an extinguished body, or an ether too far. */
export function claimFailure(cause: unknown): Exclude<ClaimPhase, 'resolving' | 'threshold' | 'arrived'> {
  const code = etherFailure(cause).code;
  if (code === 'passageUnknown') return 'dead';
  if (code === 'braisePassed') return 'extinct';
  return 'unreachable';
}

/**
 * Replants the sealed memories. A failed souvenir never breaks a
 * successful claim — the identity lives server-side now; the souvenirs
 * were only ever a courtesy.
 */
export async function transplant(ballot: BraiseBallot | null, memory: BraiseMemory, doors: BraiseDoors): Promise<void> {
  try {
    if (ballot === null) return;
    memory.writeStats(mergeStats(memory.stats, ballot.stats));
    if (ballot.freqGuideSeen) memory.markGuideSeen('freq');
    if (ballot.corpseGuideSeen) memory.markGuideSeen('corpse');
    if (ballot.eyeGuideSeen) memory.markGuideSeen('eye');
    if (ballot.onboarded) memory.recordOnboarded();
    // The doors come back — an upsert by id: a door this device already
    // held is refreshed, never doubled.
    for (const anchor of ballot.anchors) await doors.remember(anchor);
  } catch {
    // The claim holds; the souvenirs were only ever a courtesy.
  }
}

export function createClaim(ports: ClaimPorts, tell: (phase: ClaimPhase) => void = () => undefined): Claim {
  let phase: ClaimPhase = 'resolving';
  // A resolution started later outranks the one in flight (the Seuil's
  // return trip, RÉESSAYER, a link pasted twice): its answer is the one told.
  let run = 0;

  function set(next: ClaimPhase): void {
    phase = next;
    tell(next);
  }

  async function resolve(payload: string): Promise<void> {
    const mine = ++run;
    set('resolving');
    // The link's shape first: anything that does not wear the ember's
    // shape mourns exactly like an expired passage.
    const parsed = parsePassage(payload);
    if (parsed === null) {
      set('dead');
      return;
    }
    const ballot = parsed.ballot === null ? null : await ports.open(parsed.ballot, parsed.key);
    if (mine !== run) return;

    // The threshold: a fresh device learns the rules — unless the sealed
    // ballot vouches this traveller already crossed them on another body.
    const onboarded = ports.memory.hasOnboarded() || (ballot?.onboarded ?? false);
    if (!onboarded) {
      set('threshold');
      return;
    }

    // The anonymous session must exist before the ember is claimed — and
    // an ether that cannot be reached is said, not waited for for ever.
    try {
      await ports.ether.ensureSession();
      await ports.ether.claimPassage(parsed.key);
    } catch (cause) {
      if (mine === run) set(claimFailure(cause));
      return;
    }
    await transplant(ballot, ports.memory, ports.doors);
    if (mine === run) set('arrived');
  }

  return {
    get phase(): ClaimPhase {
      return phase;
    },
    resolve,
  };
}
