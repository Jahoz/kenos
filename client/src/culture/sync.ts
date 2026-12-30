// The rings' sync (map_screen.dart: _loadConstellations, _skyBreath,
// didChangeAppLifecycleState): what the sky knows of the rings is asked
// of the ether — never pushed. A quiet pull every ninety seconds: a
// stranger's line appears on an OPEN ring, the states settle to the
// ether's truth; and the moment the traveller comes back to the sky, the
// ether has written meanwhile. Pull only: the cadence stays invisible.
//
// The law, as the product keeps it:
//  - one ask at a time — a breath that falls while another is in flight
//    waits for it, then asks once more;
//  - the ether's truth wins, whole: a ring the ether no longer returns
//    (purged at seven days open or a moon closed, retracted by the
//    guardian) leaves the sky — the reliquaire keeps what was kept;
//  - an unreachable ether leaves the rings standing: the sky is not
//    emptied of what it already knows, and the next breath asks again.
//
// The demo ether answers from memory; the same breath lands its ghosts.

import type { CorpseRing, RingStore } from './corpse';
import type { ConstellationRepository } from './repository';
import { FETCH_LIMIT } from './wire';

// map_screen.dart, initState: the sky breathes every 90 s.
export const SKY_BREATH_MS = 90_000;

export interface ConstellationSyncOptions {
  readonly repository: Pick<ConstellationRepository, 'fetchVisible'>;
  readonly store: RingStore;
  // After every landing, changed or not: the page tells its closures.
  readonly onLanded?: ((rings: readonly CorpseRing[]) => void) | undefined;
}

export interface ConstellationSync {
  // Asks the ether for its rings and lands them whole. Resolves to the
  // rings as they stand; to null when the ether could not be asked —
  // the list stands, nothing is thrown.
  refresh(): Promise<readonly CorpseRing[] | null>;
  // The ninety-second breath, until stopped.
  start(): void;
  stop(): void;
}

export function createConstellationSync({ repository, store, onLanded }: ConstellationSyncOptions): ConstellationSync {
  let inFlight: Promise<readonly CorpseRing[] | null> | null = null;
  let again = false;
  let running = false;
  let breath: ReturnType<typeof setTimeout> | null = null;

  async function ask(): Promise<readonly CorpseRing[] | null> {
    let metas;
    try {
      metas = await repository.fetchVisible();
    } catch {
      // The ether is unreachable: the rings stand, the next breath asks
      // again (map_screen.dart: "unreachable", a debugPrint and nothing).
      return null;
    }
    // A ring the ether no longer returns is dead — purged at seven days
    // open, gone at thirty closed, retracted by the guardian. What these
    // hands were told about it goes with it (PORT_WEB_V4 §10.3, S10 — the
    // Dart never pruned it). A kept object stays: the reliquaire is the
    // memory that outlives the ring. Only a whole answer may say "dead":
    // past the ether's hundred, an absent ring may merely sit beyond the
    // page.
    if (metas.length < FETCH_LIMIT) {
      const alive = new Set(metas.map((meta) => meta.id));
      for (const ring of store.rings) {
        if (!alive.has(ring.id)) store.memory?.forget(ring.id);
      }
    }
    store.land(metas);
    onLanded?.(store.rings);
    return store.rings;
  }

  // One breath, then the next once its ask has settled — never two asks
  // in flight from the breath alone.
  function breathe(): void {
    breath = setTimeout(() => {
      breath = null;
      void sync.refresh().finally(() => {
        if (running) breathe();
      });
    }, SKY_BREATH_MS);
  }

  const sync: ConstellationSync = {
    refresh(): Promise<readonly CorpseRing[] | null> {
      if (inFlight !== null) {
        again = true;
        return inFlight;
      }
      inFlight = ask().finally(() => {
        inFlight = null;
        if (again) {
          again = false;
          void sync.refresh();
        }
      });
      return inFlight;
    },

    start(): void {
      sync.stop();
      running = true;
      breathe();
    },

    stop(): void {
      running = false;
      if (breath !== null) clearTimeout(breath);
      breath = null;
    },
  };

  return sync;
}
