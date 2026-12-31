// LA BRAISE — the doors the ballot carries (salon_anchor_store.dart's
// SalonAnchor, braise_ballot.dart's anchors).
//
// An anchor is a door this device holds: where the ring sleeps, how to
// knock — the door key (16 bytes hex, local-only by contract; the ether
// keeps only its sha256), never a line, never a poem. It dies with its
// door: an open ring is reaped at seven days, so an anchor older than
// that is a memory of a dead key.
//
// The Braise does not own the store: it asks through a narrow port
// (BraiseDoors). The page hands over the salons' own
// (state/salon-anchors.ts) — one memory for the sky's ember marks and
// for the doors the ballot carries. The readers here stay apart on
// purpose: a door that does not read MOURNS a ballot (it throws), where
// the store's own reader skips it and keeps the others.

import type { Genre } from '../culture/corpse';
import type { SalonAnchors } from '../state/salon-anchors';

// salon_anchor_store.dart: anchorTtl — the door's horizon.
export const ANCHOR_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// braise_ballot.dart: maxAnchors — capped so the link stays a link.
export const MAX_ANCHORS = 8;

/** One door held on this device: where the ring sleeps, how to knock. No content — never a line, never a poem. */
export interface SalonAnchor {
  readonly id: string;
  // The door key (16 bytes hex). Local-only by contract.
  readonly token: string;
  // Logical sky position in [0,1] — where the seeder planted the ring.
  readonly seedX: number;
  readonly seedY: number;
  // 'POEM' | 'MELODY' (ConstellationKind wire grammar).
  readonly kind: Genre;
  readonly target: number;
  // Epoch ms — when this device started holding the door.
  readonly heldSince: number;
}

export function anchorToJson(anchor: SalonAnchor): Record<string, string | number> {
  return {
    id: anchor.id,
    token: anchor.token,
    seedX: anchor.seedX,
    seedY: anchor.seedY,
    kind: anchor.kind,
    target: anchor.target,
    heldSince: anchor.heldSince,
  };
}

/**
 * SalonAnchor.fromJson — as strict as the product's: a door without an
 * id, a token or a place cannot be read, and THROWS (the caller mourns
 * the whole ballot, as tryUnpack does). The rest is tolerant: a missing
 * kind is a poem, a missing target or date is zero.
 */
export function anchorFromJson(json: unknown): SalonAnchor {
  if (typeof json !== 'object' || json === null) throw new Error('a door that does not read');
  const { id, token, seedX, seedY, kind, target, heldSince } = json as Record<string, unknown>;
  if (typeof id !== 'string' || typeof token !== 'string' || typeof seedX !== 'number' || typeof seedY !== 'number') {
    throw new Error('a door that does not read');
  }
  return {
    id,
    token,
    seedX,
    seedY,
    kind: kind === 'MELODY' ? 'MELODY' : 'POEM',
    target: typeof target === 'number' ? Math.trunc(target) : 0,
    heldSince: typeof heldSince === 'number' ? Math.trunc(heldSince) : 0,
  };
}

/** salon_anchor_store.dart: an anchor older than the door's horizon is a memory of a dead key. */
export function isLivingAnchor(anchor: SalonAnchor, nowMs: number): boolean {
  return nowMs - anchor.heldSince < ANCHOR_TTL_MS;
}

/**
 * The doors that travel: alive at the forge (the seven-day TTL, read at
 * the moment the link is cut — the store only prunes at its load), the
 * oldest first (the store's own order), eight at most.
 */
export function travellingAnchors(held: readonly SalonAnchor[], nowMs: number): SalonAnchor[] {
  return held
    .filter((anchor) => isLivingAnchor(anchor, nowMs))
    .sort((a, b) => a.heldSince - b.heldSince)
    .slice(0, MAX_ANCHORS);
}

/** The salons' store as the Braise sees it — narrow on purpose: the doors this device holds, and the hand that replants one. */
export interface BraiseDoors {
  /** The doors this device still holds. */
  list(): readonly SalonAnchor[];
  /** Remembers or refreshes a door — an upsert by id (a traveller already holding it keeps one door, refreshed). */
  remember(anchor: SalonAnchor): void;
}

/**
 * The port over the salons' own store: ONE memory. A door the claim
 * replants is on the sky at once, and the sky's next door never
 * overwrites it with a list that had not heard of it.
 */
export function doorsOver(store: SalonAnchors): BraiseDoors {
  return {
    list: () => store.open(),
    remember: (anchor) => store.remember(anchor),
  };
}
