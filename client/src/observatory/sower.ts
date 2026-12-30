// LE SEMEUR D'ÉCLATS (lib/features/observatory/presentation/
// vestige_module_screen.dart) as a pure machine: the shards to re-read,
// the library and its lever, the harvest — behind the Observatory's own
// session. The gate stays human; the machine only carries the ether's
// answers to the screen's words.

import { GuardianError, type GuardianCode } from './errors';
import type { SowResult, VestigeLibraryEntry, VestigeProposal } from './metrics';
import type { GuardianRepository } from './repository';
import { SOW_WORDS, SOWER_WORDS } from './words';

export type SowerPhase = 'loading' | 'ready' | 'error';

export interface SowerState {
  readonly phase: SowerPhase;
  readonly proposals: readonly VestigeProposal[];
  readonly library: readonly VestigeLibraryEntry[];
  readonly busy: boolean;
  /** The sowing pass's word — the engine's reason, its detail riding along. */
  readonly word: string | null;
  /** Whether every shard listed is known to have passed the sower's fact-check — the « verified twice » promise is spoken only then. */
  readonly verified: boolean;
}

export interface Sower {
  readonly state: SowerState;
  subscribe(listener: (state: SowerState) => void): () => void;
  /** Lands on the sower: a session is required (the page sends a guardian without one back to the gate); shelves already read stand. */
  enter(): Promise<void>;
  /** RAFRAÎCHIR. */
  load(): Promise<void>;
  /** PUBLIER DANS LE CIEL (true) or ÉCARTER (false) — always explicit. */
  decide(proposalId: string, approve: boolean): Promise<void>;
  /** TOUT PUBLIER: one call per shard, one after the other. */
  publishAll(): Promise<void>;
  /** RETIRER DU CIEL / REMETTRE AU CIEL: the lever sends the opposite of what stands. */
  toggleLive(entry: VestigeLibraryEntry): Promise<void>;
  /** SEMER N ÉCLATS; an empty theme hands the engine the Dart's default. */
  sow(count: number, theme: string): Promise<void>;
  /** The session changed under the sower (the gate closed or crossed again): the shelves are forgotten. */
  reset(): void;
}

export interface SowerOptions {
  // The rank or the session was withdrawn: the machine has signed out;
  // the page closes the sower and sends the guardian to the gate, which
  // says why.
  readonly onWithdrawn: (code: GuardianCode) => void;
}

const INITIAL: SowerState = Object.freeze({ phase: 'loading', proposals: [], library: [], busy: false, word: null, verified: false });

// A withdrawn rank, a lost session, a call without one: the same door.
function withdrawalOf(cause: unknown): GuardianCode | null {
  if (!(cause instanceof GuardianError)) return null;
  return cause.code === 'forbidden' || cause.code === 'unauthenticated' || cause.code === 'noSession' ? cause.code : null;
}

/**
 * What a sowing pass came back with, in the screen's words
 * (vestige_module_screen.dart, _sow): every reason the engine can raise
 * has its word, and an unknown one meets the sky's refusal.
 */
export function sowWord(result: SowResult): string {
  switch (result.reason) {
    case null:
      return SOW_WORDS.sown(result.sown);
    case 'unconfigured':
      return SOW_WORDS.unconfigured;
    case 'forbidden':
      return SOW_WORDS.forbidden;
    case 'empty':
      return SOW_WORDS.empty;
    case 'demo':
      return SOW_WORDS.demo;
    case 'ai':
      return SOW_WORDS.ai;
    case 'rpc':
      return SOW_WORDS.rpc;
    default:
      return SOW_WORDS.refused;
  }
}

/** The word, the engine's detail under it (V3.57b): the guardian debugs in the sky, not in the dark. */
export function sowLine(result: SowResult): string {
  const base = sowWord(result);
  const detail = result.detail?.trim();
  return detail === undefined || detail.length === 0 ? base : `${base}\n${detail}`;
}

export function createSower(repository: GuardianRepository, options: SowerOptions): Sower {
  let state = INITIAL;
  const listeners = new Set<(state: SowerState) => void>();
  // The shards a verified harvest brought — known by their ids, so
  // the promise covers a list only when it covers every shard in it.
  const verifiedIds = new Set<string>();

  function set(patch: Partial<SowerState>): void {
    state = Object.freeze({ ...state, ...patch });
    for (const listener of listeners) listener(state);
  }

  function list(proposals: readonly VestigeProposal[], library: readonly VestigeLibraryEntry[]): void {
    set({ proposals, library, phase: 'ready', verified: proposals.length > 0 && proposals.every((proposal) => verifiedIds.has(proposal.id)) });
  }

  // Both answers or none — as the Observatory's own loading.
  async function load(harvested: ReadonlySet<string> | null = null): Promise<void> {
    set({ phase: 'loading' });
    try {
      const [proposals, library] = await Promise.all([repository.fetchVestigeProposals(), repository.fetchVestigeLibrary()]);
      if (harvested !== null) {
        for (const proposal of proposals) {
          if (!harvested.has(proposal.id)) verifiedIds.add(proposal.id);
        }
      }
      list(proposals, library);
    } catch (cause) {
      await withdrawn(cause);
    }
  }

  async function withdrawn(cause: unknown): Promise<void> {
    const code = withdrawalOf(cause);
    if (code === null) {
      set({ phase: 'error' });
      return;
    }
    // The interdict is handled as _decide does — a sign-out and a
    // word, never a silence (the Dart's TOUT PUBLIER swallowed it).
    await repository.signOut();
    set({ phase: 'error' });
    options.onWithdrawn(code);
  }

  return {
    get state(): SowerState {
      return state;
    },

    subscribe(listener: (state: SowerState) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async enter(): Promise<void> {
      if (!repository.isSignedIn) {
        // The page decides where a guardian without a session goes —
        // to the gate (the Dart left them on a withdrawn sky).
        set({ phase: 'loading' });
        return;
      }
      if (state.phase === 'ready') return;
      await load();
    },

    load: () => load(),

    async decide(proposalId: string, approve: boolean): Promise<void> {
      if (state.busy) return;
      set({ busy: true });
      try {
        await repository.decideVestigeProposal(proposalId, approve);
        await load();
      } catch (cause) {
        if (withdrawalOf(cause) !== null) {
          await withdrawn(cause);
        } else {
          // KENOS_NOT_FOUND — decided by another hand, taken first — and
          // anything else: the shard still waits.
          set({ word: SOWER_WORDS.eclatFailed });
        }
      } finally {
        set({ busy: false });
      }
    },

    async publishAll(): Promise<void> {
      if (state.busy || state.proposals.length === 0) return;
      set({ busy: true });
      try {
        // One call per shard, one after the other. A shard another hand
        // decided meanwhile is already decided: the loop steps over it
        // (KENOS_NOT_FOUND), the others still publish.
        for (const proposal of state.proposals) {
          try {
            await repository.decideVestigeProposal(proposal.id, true);
          } catch (cause) {
            if (!(cause instanceof GuardianError) || cause.code !== 'notFound') throw cause;
          }
        }
        await load();
      } catch (cause) {
        if (withdrawalOf(cause) !== null) {
          await withdrawn(cause);
        } else {
          set({ word: SOWER_WORDS.skyWithdraws });
        }
      } finally {
        set({ busy: false });
      }
    },

    async toggleLive(entry: VestigeLibraryEntry): Promise<void> {
      if (state.busy) return;
      set({ busy: true });
      try {
        await repository.setVestigeLive(entry.id, !entry.live);
        await load();
      } catch (cause) {
        if (withdrawalOf(cause) !== null) {
          await withdrawn(cause);
        } else {
          // KENOS_NOT_FOUND — the shard left the shelf under the hand —
          // and anything else: the withdrawn sky's word.
          set({ word: SOWER_WORDS.skyWithdraws });
        }
      } finally {
        set({ busy: false });
      }
    },

    async sow(count: number, theme: string): Promise<void> {
      if (state.busy) return;
      set({ busy: true, word: SOW_WORDS.passing });
      // The shards known before the pass: the ones the harvest adds
      // are the ones its `verified` vouches for.
      const before = new Set(state.proposals.map((proposal) => proposal.id));
      try {
        const asked = theme.trim();
        const result = await repository.sowVestiges(count, asked.length === 0 ? SOWER_WORDS.defaultTheme : asked);
        set({ word: sowLine(result) });
        // Re-read only when something landed.
        if (result.sown > 0) await load(result.verified ? before : null);
      } catch (cause) {
        if (withdrawalOf(cause) !== null) {
          await withdrawn(cause);
        } else {
          set({ word: SOWER_WORDS.skyWithdraws });
        }
      } finally {
        set({ busy: false });
      }
    },

    reset(): void {
      verifiedIds.clear();
      state = INITIAL;
      for (const listener of listeners) listener(state);
    },
  };
}
