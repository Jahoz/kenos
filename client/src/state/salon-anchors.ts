// L'ANCRE DU SALON (salon_anchor_store.dart, V3.31): the door holder's
// local memory of the open salons this device holds — the sower from the
// drop, a guest from their first claimed line.
//
// An open salon is invisible on the sky by law, and its one link is shown
// once: without the anchor, a sower who did not copy the link was locked
// out of their own ring until it died at day seven. The anchor closes that
// hole without bending any law — DEVICE-LOCAL only (never a byte to the
// network), it carries the door key (which already lives on this device by
// contract) and NO content: no line, no poem, just where the ring sleeps
// and how to knock.
//
// The anchor dies with the door: open rings are reaped at seven days, so an
// anchor older than that prunes itself at load, network or not. When the
// ring closes, the anchor is dropped — the artifact that remains is public.
//
// The key is the product's own, `kenos.salon_anchors`, holding the JSON the
// Dart writes: `{ anchors: [SalonAnchor…] }`. On the web the Dart keeps it
// in flutter_secure_storage — an encrypted localStorage; the page writes it
// through the keystore in the same format (D5): never a key in clear in the
// raw localStorage, and a traveller who crosses keeps their doors.

/** salon_anchor_store.dart: the door's horizon — an open ring is reaped at seven days (kenos_purge), so an anchor older than this is a memory of a dead key. */
export const ANCHOR_TTL_MS = 7 * 24 * 3600 * 1000;
export const ANCHOR_KEY = 'kenos.salon_anchors';

// Anything with the hands of a key-value store (the keystore,
// window.localStorage) — nothing here needs the window.
export interface AnchorStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// 'POEM' | 'MELODY' (ConstellationKind wire grammar).
export type AnchorKind = 'POEM' | 'MELODY';

/** One door held on this device: where the ring sleeps, how to knock. No content — never a line, never a poem. */
export interface SalonAnchor {
  readonly id: string;
  // The door key (16 bytes hex). Local-only by contract; the base keeps
  // only its sha256.
  readonly token: string;
  // Logical sky position in [0, 1] — where the sower planted the ring.
  readonly seedX: number;
  readonly seedY: number;
  readonly kind: AnchorKind;
  readonly target: number;
  // Epoch ms — when this device started holding the door.
  readonly heldSince: number;
}

export interface SalonAnchors {
  /** The doors this device still holds, oldest first. */
  open(): SalonAnchor[];
  byId(id: string): SalonAnchor | null;
  /** Remembers (or refreshes) a door this device holds — sower at the drop, guest at their first claimed line. */
  remember(anchor: SalonAnchor): void;
  /** The door is gone (reaped, or the ring closed into its public artifact): the anchor goes with it. */
  forget(id: string): void;
  // LA BRAISE (V3.60a) — every held door goes dark at once: the body's
  // honest death. This device holds nothing anymore.
  eraseAll(): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function whole(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
}

/** SalonAnchor.fromJson — an anchor as the Dart writes it; null for what does not read as one. */
export function anchorFromJson(json: unknown): SalonAnchor | null {
  if (!isRecord(json) || typeof json.id !== 'string' || typeof json.token !== 'string') return null;
  return {
    id: json.id,
    token: json.token,
    seedX: typeof json.seedX === 'number' ? json.seedX : Number.NaN,
    seedY: typeof json.seedY === 'number' ? json.seedY : Number.NaN,
    kind: json.kind === 'MELODY' ? 'MELODY' : 'POEM',
    target: whole(json.target, 0),
    heldSince: whole(json.heldSince, 0),
  };
}

/** SalonAnchor.toJson — the seven keys, as the Dart writes them. */
export function anchorToJson(anchor: SalonAnchor): Record<string, unknown> {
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
 * SalonAnchorStore.load — the Dart's own reading: an anchor older than the
 * door's horizon dies quietly (dead-by-age anchors never reach the sky), a
 * section that does not read is empty, and nothing here ever throws.
 */
export function parseSalonAnchors(raw: string | null, nowMs: number): SalonAnchor[] {
  if (raw === null || raw === '') return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    // Corrupted: starting fresh.
    return [];
  }
  if (!isRecord(data) || !Array.isArray(data.anchors)) return [];
  const anchors: SalonAnchor[] = [];
  for (const entry of data.anchors) {
    const anchor = anchorFromJson(entry);
    // The prune: held less than seven days ago, still.
    if (anchor !== null && nowMs - anchor.heldSince < ANCHOR_TTL_MS) anchors.push(anchor);
  }
  return anchors;
}

/** The doors as the Dart persists them. */
export function serializeSalonAnchors(anchors: readonly SalonAnchor[]): string {
  return JSON.stringify({ anchors: anchors.map(anchorToJson) });
}

/**
 * Opens the device's doors over a storage — the keystore's (the product's
 * own format), or anything with its two hands. Loaded and pruned at first
 * use, written through at every change; a full or forbidden storage never
 * stops the page — the doors live on for the session.
 */
export function openSalonAnchors(storage: AnchorStorage, now: () => number = Date.now): SalonAnchors {
  let anchors: SalonAnchor[] | null = null;

  // First thing in a session, any hand is the load: nothing held may be
  // overwritten by an empty list.
  function load(): SalonAnchor[] {
    if (anchors !== null) return anchors;
    let raw: string | null = null;
    try {
      raw = storage.getItem(ANCHOR_KEY);
    } catch {
      // Forbidden: nothing held.
    }
    anchors = parseSalonAnchors(raw, now());
    return anchors;
  }

  function persist(): void {
    if (anchors === null) return;
    try {
      storage.setItem(ANCHOR_KEY, serializeSalonAnchors(anchors));
    } catch {
      // Not kept — the page keeps holding the doors for the session.
    }
  }

  return {
    // The doors this device still holds, oldest first.
    open(): SalonAnchor[] {
      return [...load()].sort((a, b) => a.heldSince - b.heldSince);
    },
    byId(id: string): SalonAnchor | null {
      return load().find((anchor) => anchor.id === id) ?? null;
    },
    remember(anchor: SalonAnchor): void {
      const held = load();
      const index = held.findIndex((candidate) => candidate.id === anchor.id);
      if (index === -1) held.push(anchor);
      else held[index] = anchor;
      persist();
    },
    forget(id: string): void {
      const held = load();
      const index = held.findIndex((candidate) => candidate.id === id);
      if (index === -1) return;
      held.splice(index, 1);
      persist();
    },
    eraseAll(): void {
      const held = load();
      if (held.length === 0) return;
      held.length = 0;
      persist();
    },
  };
}
