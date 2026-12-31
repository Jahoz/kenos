// L'Observatoire's screen (lib/features/observatory/presentation/
// observatory_screen.dart) as a pure machine: the threshold, the
// loading, the ledger, the withdrawn sky, the silent ether — and the
// guardian's one gesture. The DOM (sheets.ts) only draws what this
// decides; the tests (gate.test.ts) drive it with a fake repository.
//
// The session's life follows the Dart's code, not its comment: it
// stays as long as the tab does. Only FERMER LE SEUIL, a withdrawn rank
// or a lost session close it here; nothing else in this module calls
// signOut. Leaving the address bar is not a gesture of this machine.

import { GuardianError, type GuardianCode } from './errors';
import { isSilent, LEDGER_DAYS, type AdminMetrics, type ConstellationReportSummary } from './metrics';
import type { GuardianRepository } from './repository';
import { LEDGER_WORDS, OBSERVATORY_WORDS, PORT_WORDS } from './words';

export type GatePhase = 'threshold' | 'busy' | 'data' | 'error' | 'silent';

export interface GateState {
  readonly phase: GatePhase;
  readonly gateBusy: boolean;
  /** The threshold's own word, in ember — never in rose. */
  readonly gateError: string | null;
  readonly metrics: AdminMetrics | null;
  readonly reports: readonly ConstellationReportSummary[];
  readonly retractBusy: boolean;
  readonly retractError: string | null;
}

export interface Gate {
  readonly state: GateState;
  subscribe(listener: (state: GateState) => void): () => void;
  /** Lands on the Observatory: a guardian who returns never re-signs, and a ledger already read is not asked for again. */
  enter(): Promise<void>;
  /** FRANCHIR LE SEUIL. On refused words the threshold stays and says so; the fields are the sheet's to keep. */
  cross(email: string, password: string): Promise<void>;
  /** RAFRAÎCHIR, RECHERCHER, FRANCHIR À NOUVEAU — the one way the numbers move (no timer, no stream). */
  load(): Promise<void>;
  /** FERMER LE SEUIL: the session dies, the threshold waits. */
  closeThreshold(): Promise<void>;
  /** RETRANCHER: the ether's consequence is the whole of it, then the ledger is read again. */
  retract(constellationId: string): Promise<void>;
  /** The rank or the session was withdrawn elsewhere (the sower): the door closes here too, and says why. */
  withdraw(code: GuardianCode): Promise<void>;
}

const INITIAL: GateState = Object.freeze({
  phase: 'threshold',
  gateBusy: false,
  gateError: null,
  metrics: null,
  reports: [],
  retractBusy: false,
  retractError: null,
});

// A withdrawn rank, a lost session, a call without one: the same door.
function isWithdrawal(cause: unknown): cause is GuardianError {
  if (!(cause instanceof GuardianError)) return false;
  return cause.code === 'forbidden' || cause.code === 'unauthenticated' || cause.code === 'noSession';
}

export function createGate(repository: GuardianRepository): Gate {
  let state = INITIAL;
  const listeners = new Set<(state: GateState) => void>();

  function set(patch: Partial<GateState>): void {
    state = Object.freeze({ ...state, ...patch });
    for (const listener of listeners) listener(state);
  }

  async function withdraw(code: GuardianCode): Promise<void> {
    await repository.signOut();
    set({
      metrics: null,
      reports: [],
      gateBusy: false,
      retractBusy: false,
      retractError: null,
      phase: 'threshold',
      gateError: code === 'forbidden' ? PORT_WORDS.revoked : PORT_WORDS.sessionLost,
    });
  }

  // What the ether said when it said nothing usable.
  async function withdrawn(cause: unknown): Promise<void> {
    if (isWithdrawal(cause)) {
      await withdraw(cause.code);
      return;
    }
    set({ phase: 'error' });
  }

  async function load(): Promise<void> {
    set({ phase: 'busy' });
    try {
      // Both answers or none: a moderation list the guardian cannot
      // trust is worse than a sky that says it withdrew. The ledger
      // always asks the ether for its widest sky (three moons, the
      // RPC's ceiling); the window only chooses what the eye sees.
      const [metrics, reports] = await Promise.all([repository.fetchMetrics(LEDGER_DAYS), repository.fetchConstellationReports()]);
      set({ metrics, reports, retractError: null, phase: isSilent(metrics) ? 'silent' : 'data' });
    } catch (cause) {
      await withdrawn(cause);
    }
  }

  return {
    get state(): GateState {
      return state;
    },

    subscribe(listener: (state: GateState) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async enter(): Promise<void> {
      // A guardian who returns never re-signs (initState).
      if (repository.isSignedIn) {
        // A ledger already read stands: coming back from the sower is
        // not RAFRAÎCHIR.
        if (state.phase === 'data' || state.phase === 'silent' || state.phase === 'busy') return;
        await load();
        return;
      }
      set({ phase: 'threshold' });
    },

    async cross(email: string, password: string): Promise<void> {
      if (state.gateBusy) return;
      set({ gateBusy: true, gateError: null });
      try {
        await repository.signIn(email, password);
      } catch (cause) {
        // The threshold stays; the fields are not emptied. A dead road
        // is not a refusal: each has the Dart's own word.
        set({ gateBusy: false, gateError: cause instanceof GuardianError && cause.code === 'unreachable' ? OBSERVATORY_WORDS.unreachable : OBSERVATORY_WORDS.refused });
        return;
      }
      set({ gateBusy: false });
      await load();
    },

    load,

    async closeThreshold(): Promise<void> {
      await repository.signOut();
      set({ metrics: null, gateError: null, reports: [], retractError: null, phase: 'threshold' });
    },

    async retract(constellationId: string): Promise<void> {
      if (state.retractBusy) return;
      set({ retractBusy: true, retractError: null });
      try {
        await repository.retractConstellation(constellationId);
        // The consequence is the server's alone — no local store is
        // touched; the whole ledger is read again.
        await load();
      } catch (cause) {
        if (isWithdrawal(cause)) {
          await withdrawn(cause);
        } else {
          // KENOS_NOT_FOUND — the moon or another hand took it first —
          // and anything else: the same word, and the ledger still stands.
          set({ retractError: LEDGER_WORDS.retractFailed });
        }
      } finally {
        set({ retractBusy: false });
      }
    },

    withdraw,
  };
}
