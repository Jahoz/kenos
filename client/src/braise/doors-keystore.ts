// LA BRAISE — the doors over the keystore, PROVISIONAL.
//
// salon_anchor_store.dart's own memory: `kenos.salon_anchors`, holding
// `{ "anchors": [ { id, token, seedX, seedY, kind, target, heldSince } ] }`
// — the door keys in the clear (local-only by contract), no content.
// Reads prune the dead-by-age (the door's seven-day horizon), `remember`
// upserts by id.
//
// This adapter exists so the Braise has a door to knock at while the
// salons' chantier builds the real store. It is NOT that store: the
// integration re-plugs the page on the salons' own, and deletes this
// file. Kept minimal on purpose.

import { SALON_ANCHORS_KEY } from '../stats/keys';
import { anchorFromJson, anchorToJson, isLivingAnchor, type BraiseDoors, type SalonAnchor } from './anchor';

export interface DoorsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function createKeystoreDoors(storage: DoorsStorage, now: () => number = Date.now): BraiseDoors {
  // Loads and prunes (dead-by-age anchors die quietly). A page that does
  // not read starts fresh — as the product's store does.
  function read(): SalonAnchor[] {
    try {
      const raw = storage.getItem(SALON_ANCHORS_KEY);
      if (raw === null || raw === '') return [];
      const data: unknown = JSON.parse(raw);
      if (typeof data !== 'object' || data === null) return [];
      const rows = (data as { anchors?: unknown }).anchors;
      if (!Array.isArray(rows)) return [];
      const living: SalonAnchor[] = [];
      for (const row of rows) {
        const anchor = anchorFromJson(row);
        if (isLivingAnchor(anchor, now())) living.push(anchor);
      }
      return living;
    } catch {
      return [];
    }
  }

  // The doors this device still holds, oldest first (the store's own order).
  function open(): SalonAnchor[] {
    return read().sort((a, b) => a.heldSince - b.heldSince);
  }

  function persist(anchors: readonly SalonAnchor[]): void {
    try {
      storage.setItem(SALON_ANCHORS_KEY, JSON.stringify({ anchors: anchors.map(anchorToJson) }));
    } catch {
      // Not kept — the doors live for this page.
    }
  }

  return {
    list: open,
    // Remembers (or refreshes) a door this device holds.
    remember(anchor: SalonAnchor): void {
      const held = new Map(open().map((door: SalonAnchor) => [door.id, door] as const));
      held.set(anchor.id, anchor);
      persist([...held.values()]);
    },
  };
}
