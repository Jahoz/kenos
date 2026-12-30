// The traveller's memory of artifacts (artifact_memory.dart), in the
// Flutter app's own format (D5): read markers that fade after a week, the
// reliquaire — a handful of objects kept in ONE's own sky longer than the
// moon — and what these hands were told about the rings they wrote in.
//
// Device-local by contract: never a byte to the network, never an
// identity. The kept culture is PUBLIC text (a closed artifact is
// readable by all; a vestige is curated domain culture) — the « sealed
// echoes carry no text locally » law is about private thoughts, and
// artifacts are not confessions.
//
// The key is the product's own, `kenos.artifact_memory`, holding the
// JSON the Dart writes: `{ read: { id: ms }, kept: [KeptArtifact…],
// contributed: [id…], closureTold: [id…] }`. A traveller who crosses
// keeps their reliquaire and their markers, with no migration at all;
// what the page writes, the Flutter app reads back.

/** artifact_memory.dart: a read marker is a memory, not a burn — after a week the artifact is a discovery again. */
export const READ_TTL_MS = 7 * 24 * 3600 * 1000;
/** The reliquaire's measure: seven objects. Keeping an eighth returns the oldest to the sky. */
export const KEEP_LIMIT = 7;
export const MEMORY_KEY = 'kenos.artifact_memory';

// Anything with the hands of a key-value store (the keystore,
// window.localStorage) — nothing here needs the window.
export interface MemoryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// What the reliquaire keeps of an artifact: everything the sky needs to
// render and re-read it locally, long after the moon takes the original
// back.
export interface KeptArtifact {
  readonly id: string;
  // 'constellation' (a closed artifact) or 'vestige'.
  readonly kind: 'vestige' | 'constellation';
  // Logical sky position in [0,1] (seed for constellations, shard
  // coordinates for vestiges) — resting resolution happens live.
  readonly x: number;
  readonly y: number;
  // The culture itself: the poem's lines in order, or the shard's
  // single text.
  readonly texts: string[];
  // The figure's station count (constellations; drives the signature).
  readonly target: number;
  readonly keptAt: number;
  // A vestige's credit and its kind, so the reliquaire can raise the
  // shard again when the rotation or the ether no longer carries it.
  readonly source?: string | null;
  readonly vestigeKind?: string | null;
  readonly curatedBy: string | null;
}

export interface ArtifactMemory {
  /** Whether THIS device read the artifact within the week. */
  isRead(id: string): boolean;
  markRead(id: string): void;
  /** One line per stranger per corpse: the sky never again OFFERS composition to hands that already gave. */
  contributedTo(id: string): boolean;
  markContributed(id: string): void;
  /** Closures already TOLD: a corpse these hands helped write is whispered ONCE. */
  closureTold(id: string): boolean;
  markClosureTold(id: string): void;
  isKept(id: string): boolean;
  keptById(id: string): KeptArtifact | null;
  kept(): KeptArtifact[];
  /** Keeps an artifact in this sky. Over the limit, the oldest returns to the sky — it is returned (null when nothing had to go). */
  keep(artifact: KeptArtifact): KeptArtifact | null;
  /**
   * A ring died — the purge, a retraction: what these hands were told
   * about it goes with it (PORT_WEB_V4 §10.3, S10). A kept object stays:
   * the reliquaire is the memory that outlives the ring.
   */
  forget(id: string): void;
}

// What the memory holds: the Dart's four sets.
export interface ArtifactMemoryState {
  readAt: Record<string, number>;
  kept: KeptArtifact[];
  contributed: string[];
  closureTold: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function listOfStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id: unknown): id is string => typeof id === 'string') : [];
}

/** KeptArtifact.fromJson — a kept object as the Dart writes it; null for what does not read as one. */
export function keptFromJson(json: unknown): KeptArtifact | null {
  if (!isRecord(json) || typeof json.id !== 'string') return null;
  // `texts` is required: a kept object without its culture is not one.
  if (!Array.isArray(json.texts)) return null;
  if (json.kind !== 'vestige' && json.kind !== 'constellation') return null;
  if (typeof json.x !== 'number' || typeof json.y !== 'number') return null;
  return {
    id: json.id,
    kind: json.kind,
    x: json.x,
    y: json.y,
    texts: json.texts.filter((text: unknown): text is string => typeof text === 'string'),
    target: typeof json.target === 'number' ? Math.trunc(json.target) : 0,
    keptAt: typeof json.keptAt === 'number' ? Math.trunc(json.keptAt) : 0,
    source: typeof json.source === 'string' ? json.source : null,
    vestigeKind: typeof json.vestigeKind === 'string' ? json.vestigeKind : null,
    curatedBy: typeof json.curatedBy === 'string' ? json.curatedBy : null,
  };
}

/** KeptArtifact.toJson — the ten keys, as the Dart writes them. */
export function keptToJson(artifact: KeptArtifact): Record<string, unknown> {
  return {
    id: artifact.id,
    kind: artifact.kind,
    x: artifact.x,
    y: artifact.y,
    texts: artifact.texts,
    target: artifact.target,
    keptAt: artifact.keptAt,
    source: artifact.source ?? null,
    vestigeKind: artifact.vestigeKind ?? null,
    curatedBy: artifact.curatedBy,
  };
}

function copyOf(artifact: KeptArtifact): KeptArtifact {
  return { ...artifact, texts: [...artifact.texts] };
}

function emptyState(): ArtifactMemoryState {
  return { readAt: {}, kept: [], contributed: [], closureTold: [] };
}

/**
 * ArtifactMemory.load — the Dart's own reading, pruning as it goes:
 * expired read markers die quietly, a section that does not read is
 * empty, and nothing here ever throws.
 */
export function parseArtifactMemory(raw: string | null, nowMs: number): ArtifactMemoryState {
  const state = emptyState();
  if (raw === null || raw === '') return state;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    // Corrupted: starting fresh.
    return state;
  }
  if (!isRecord(data)) return state;
  if (isRecord(data.read)) {
    for (const id of Object.keys(data.read)) {
      const at = data.read[id];
      if (typeof at === 'number' && nowMs - at < READ_TTL_MS) state.readAt[id] = Math.trunc(at);
    }
  }
  if (Array.isArray(data.kept)) {
    state.kept = data.kept.map(keptFromJson).filter((item): item is KeptArtifact => item !== null);
  }
  state.contributed = listOfStrings(data.contributed);
  state.closureTold = listOfStrings(data.closureTold);
  return state;
}

/** The memory as the Dart persists it. */
export function serializeArtifactMemory(state: ArtifactMemoryState): string {
  return JSON.stringify({
    read: state.readAt,
    kept: state.kept.map(keptToJson),
    contributed: state.contributed,
    closureTold: state.closureTold,
  });
}

/**
 * Opens the device's memory over a storage — the keystore's (the
 * product's own format), or anything with its two hands. Read at first
 * use, written through at every change; a full or forbidden storage
 * never stops the page — the memory lives on for the session.
 */
export function openArtifactMemory(storage: MemoryStorage, now: () => number = Date.now): ArtifactMemory {
  let state: ArtifactMemoryState | null = null;

  // First thing in a session, any hand is the load: nothing kept may be
  // overwritten by an empty one.
  function load(): ArtifactMemoryState {
    if (state !== null) return state;
    let raw: string | null = null;
    try {
      raw = storage.getItem(MEMORY_KEY);
    } catch {
      // Forbidden: nothing kept.
    }
    state = parseArtifactMemory(raw, now());
    return state;
  }

  function persist(): void {
    if (state === null) return;
    try {
      storage.setItem(MEMORY_KEY, serializeArtifactMemory(state));
    } catch {
      // Not kept — the page keeps remembering for the session.
    }
  }

  return {
    isRead(id: string): boolean {
      return Object.prototype.hasOwnProperty.call(load().readAt, id);
    },
    markRead(id: string): void {
      load().readAt[id] = now();
      persist();
    },
    contributedTo(id: string): boolean {
      return load().contributed.includes(id);
    },
    markContributed(id: string): void {
      const current = load();
      if (current.contributed.includes(id)) return;
      current.contributed.push(id);
      persist();
    },
    closureTold(id: string): boolean {
      return load().closureTold.includes(id);
    },
    markClosureTold(id: string): void {
      const current = load();
      if (current.closureTold.includes(id)) return;
      current.closureTold.push(id);
      persist();
    },
    isKept(id: string): boolean {
      return load().kept.some((item) => item.id === id);
    },
    keptById(id: string): KeptArtifact | null {
      const found = load().kept.find((item) => item.id === id);
      return found === undefined ? null : copyOf(found);
    },
    kept(): KeptArtifact[] {
      return load().kept.map(copyOf);
    },
    // Keeps an artifact in this sky — forever local, no expiry. Over
    // the limit, the oldest kept returns to the sky.
    keep(artifact: KeptArtifact): KeptArtifact | null {
      const current = load();
      current.kept = current.kept.filter((item) => item.id !== artifact.id);
      let released: KeptArtifact | null = null;
      while (current.kept.length >= KEEP_LIMIT) released = current.kept.shift() ?? null;
      current.kept.push(copyOf(artifact));
      persist();
      return released;
    },
    // The ring is gone: its told stories go with it. The read marker
    // fades on its own; what is kept stays.
    forget(id: string): void {
      const current = load();
      const contributed = current.contributed.filter((item) => item !== id);
      const closureTold = current.closureTold.filter((item) => item !== id);
      if (contributed.length === current.contributed.length && closureTold.length === current.closureTold.length) return;
      current.contributed = contributed;
      current.closureTold = closureTold;
      persist();
    },
  };
}
