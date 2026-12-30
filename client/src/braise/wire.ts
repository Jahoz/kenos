// LA BRAISE on the ether (braise_repository.dart, SupabaseBraiseRepository
// and LocalBraiseRepository): two gestures, one law on both ethers.
//
// `forge` mints a one-shot ember on the old body: the ether returns the
// 16-byte hex passage key, in the clear, exactly once (the salon's
// grammar) — it keeps only the sha256 fingerprint, for ten minutes.
// `claim` hands the identity over to the calling body: the remap is the
// ether's own transaction (20260919100000_braise_passage.sql), and it
// answers nothing. Wrong and expired look alike — the ember says nothing
// about which body held it: KENOS_PASSAGE_UNKNOWN, KENOS_BRAISE_PASSED.
//
// The two gestures live on the ether's contract (ether/repository.ts):
// SupabaseEther and DemoEther each carry them. The production path is
// written here, over a thin typed door, so a test can hand it plain
// functions that keep the SQL's law (braise/parity.test.ts) — the
// supabase-js client itself is only the page's to build.

import type { KenosClient } from '../ether/supabase';
import { EtherError, etherFailure } from '../ether/wire';

/** What a call answers: the data, or the ether's error — a plain object carrying the server's message, never an Error instance (seen live on the local stack, 30/12). */
export interface Answer<T> {
  readonly data: T | null;
  readonly error: { readonly message: string } | null;
}

/** The Braise's door into the ether: one method per RPC, awaited. */
export interface BraiseWire {
  forgePassage(): PromiseLike<Answer<string>>;
  // A void function: PostgREST answers nothing (undefined), never a row.
  claimPassage(args: { p_key: string }): PromiseLike<Answer<undefined>>;
}

/** The production door: supabase-js's client, typed by KenosDatabase at every call. */
export function braiseWireOf(client: KenosClient): BraiseWire {
  return {
    forgePassage: () => client.rpc('forge_passage'),
    claimPassage: (args) => client.rpc('claim_passage', args),
  };
}

// braise_link.dart: the ember's shape — the ether's answer must wear it.
const KEY_SHAPE = /^[0-9a-f]{32}$/;

/** `forge`: the 16-byte hex passage key, once. KENOS_BRAISE_PASSED on a body that already transmitted. */
export async function forgePassageOn(wire: BraiseWire): Promise<string> {
  const answer = await wire.forgePassage();
  if (answer.error !== null) throw etherFailure(answer.error);
  const key = answer.data;
  // An answer that is not an ember is not a link any body could claim.
  if (key === null || !KEY_SHAPE.test(key)) throw new EtherError('unreachable');
  return key;
}

/** `claim`: consumes the passage — the calling session inherits what the old body had addressed to it. KENOS_PASSAGE_UNKNOWN when the ember is missing, wrong, expired or already claimed — all alike. */
export async function claimPassageOn(wire: BraiseWire, key: string): Promise<void> {
  const answer = await wire.claimPassage({ p_key: key });
  if (answer.error !== null) throw etherFailure(answer.error);
}
