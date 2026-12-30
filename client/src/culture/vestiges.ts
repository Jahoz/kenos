// The page's hand over the vestiges (map_screen.dart: _loadVestiges,
// _layRestingBodies, _skyBreath and the second line of the HUD). The day's
// drift comes from the library; the reliquaire merges in — local forever,
// ember-marked, raised again from what it kept when the rotation or the
// ether no longer carries the shard; everything is laid at rest in id
// order, clear of the hole, the lanes, the beacon and one another; and
// the device's marks travel with each shard for the sky to paint.

import { resolveResting, stableHash, type Vec2 } from '../sky/laws';
import { MEMORY_KEY, parseArtifactMemory, type ArtifactMemory, type KeptArtifact, type MemoryStorage } from '../state/artifact-memory';
import type { Vestige, VestigeShard } from '../ether/echo';
import { BUNDLED_VESTIGES, dailyRotation, isFresh, kindLabel, type VestigeRepository } from './vestige-repository';

// map_screen.dart, _skyBreath: the sky breathes — a quiet pull every
// 90 s. V3.58c: the shards ride the same breath, so the daily rotation
// and the guardian's harvests reach a sitting traveller too.
export const VESTIGE_BREATH_MS = 90 * 1000;

// What the page asks of the device's memory, shard by shard.
export interface VestigeMarks {
  isRead(id: string): boolean;
  isKept(id: string): boolean;
}

// The day's drift (map_screen.dart's _vestiges — what the library shows
// and the HUD counts), and what the sky paints: the drift and the reliquaire.
export interface LaidVestiges {
  readonly drifting: readonly Vestige[];
  readonly sky: readonly Vestige[];
}

/** A kept vestige raised again (_layRestingBodies): everything the reliquaire kept of it — its kind, its text, its credit, its place. */
export function shardOfKept(kept: KeptArtifact): VestigeShard {
  return {
    id: kept.id,
    kind: kept.vestigeKind ?? 'quote',
    text: kept.texts[0] ?? '',
    source: kept.source ?? 'kenos',
    x: kept.x,
    y: kept.y,
    // Raised from the reliquaire: timeless, as the bundled canon.
    createdAt: null,
  };
}

// The carving's angle in the library, static: deterministic from the id
// (VestigePainter's library diamonds, every hexagon its own way).
export function libraryAngle(id: string): number {
  return ((stableHash(id) & 0x7fffffff) % 60) / 60 * Math.PI;
}

/**
 * One day of the sky's culture: the rotation of the library, the reliquaire
 * merged in, everything laid at rest in id order (V3.78 — the cascade
 * reads the same sequence whatever the wire brought), the marks carried.
 */
export function layTheDay(library: readonly VestigeShard[], kept: readonly KeptArtifact[], marks: VestigeMarks, nowMs: number): LaidVestiges {
  const drifting = dailyRotation(library, nowMs);
  // The reliquaire merges in, local forever, ember-marked.
  const relics = kept.filter((item) => item.kind === 'vestige' && !drifting.some((shard) => shard.id === item.id)).map(shardOfKept);
  const shown: VestigeShard[] = [...drifting, ...relics];
  const places = new Map<string, Vec2>();
  const occupied: Vec2[] = [];
  const inIdOrder = [...shown].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const shard of inIdOrder) {
    const at = resolveResting({ x: shard.x, y: shard.y }, occupied);
    places.set(shard.id, at);
    occupied.push(at);
  }
  // Painted once: the library and the sky share the very shards.
  const painted = new Map<string, Vestige>();
  for (const shard of shown) {
    painted.set(shard.id, {
      id: shard.id,
      kind: kindLabel(shard.kind),
      text: shard.text,
      source: shard.source,
      x: shard.x,
      y: shard.y,
      at: places.get(shard.id) ?? { x: shard.x, y: shard.y },
      createdAt: shard.createdAt,
      read: marks.isRead(shard.id),
      kept: marks.isKept(shard.id),
      fresh: isFresh(shard.createdAt, nowMs),
    });
  }
  return { drifting: drifting.map((shard) => painted.get(shard.id)!), sky: shown.map((shard) => painted.get(shard.id)!) };
}

export interface VestigesOptions {
  readonly repository: VestigeRepository;
  // The device's keys — read once, directly, for the sky's first lay:
  // the memory's one instance is the rings' (culture/corpse.ts), and it
  // does not exist yet when the sky is laid. Null: a page without a device.
  readonly storage: MemoryStorage | null;
  // The page's one memory of artifacts, once it lives.
  readonly memory: () => ArtifactMemory | null;
  readonly now?: () => number;
}

export interface Vestiges {
  /** The list the sky paints — rewritten in place, never replaced: the sky holds this very array. */
  readonly sky: Vestige[];
  /** The day's drift alone — what the library shows. */
  drifting(): readonly Vestige[];
  /** Asks the repository for the library, rotates, lays. Never throws: the repository carries its own fallback. */
  load(): Promise<void>;
  /** Lays the day again without asking the ether — after a shard was read or kept. */
  refresh(): void;
  /** The HUD's second line (map_screen.dart, _readableSilent): the drifting shards not read within the week. */
  unread(): number;
}

export function createVestiges({ repository, storage, memory, now = Date.now }: VestigesOptions): Vestiges {
  let library: readonly VestigeShard[] = BUNDLED_VESTIGES;
  let drifting: readonly Vestige[] = [];
  const sky: Vestige[] = [];

  // What the device remembered before the page opened: its reliquaire and
  // its read markers, read once, directly — the sky's first lay is whole,
  // and asks nothing of the memory's instance (the rings', which does not
  // live yet: culture/corpse.ts is created after the sky).
  const boot = readBoot(storage, now());
  // From the first breath on, the memory's instance is the sky's truth.
  let memoryLives = false;
  const marksNow = (): VestigeMarks => (memoryLives ? (memory() ?? boot.marks) : boot.marks);
  const keptNow = (): readonly KeptArtifact[] => (memoryLives ? (memory()?.kept() ?? boot.kept) : boot.kept);

  function apply(): void {
    const laid = layTheDay(library, keptNow(), marksNow(), now());
    drifting = laid.drifting;
    sky.splice(0, sky.length, ...laid.sky);
  }

  // The first lay is the bundle's — the ether's library arrives with the session.
  apply();

  return {
    sky,
    drifting(): readonly Vestige[] {
      return drifting;
    },
    async load(): Promise<void> {
      try {
        library = await repository.fetchAll();
      } catch {
        // The repository carries its own fallback; a page never blocks on
        // culture. Past the await all the same: the memory's truth applies.
        memoryLives = true;
        apply();
        return;
      }
      memoryLives = true;
      apply();
    },
    refresh(): void {
      memoryLives = true;
      apply();
    },
    unread(): number {
      const read = marksNow();
      return drifting.reduce((count, shard) => (read.isRead(shard.id) ? count : count + 1), 0);
    },
  };
}

// The device's memory as the page found it — a reading, never a second
// instance: the one that writes is the rings' (culture/corpse.ts).
function readBoot(storage: MemoryStorage | null, nowMs: number): { kept: KeptArtifact[]; marks: VestigeMarks } {
  let raw: string | null = null;
  try {
    raw = storage?.getItem(MEMORY_KEY) ?? null;
  } catch {
    // Forbidden: nothing kept.
  }
  const state = parseArtifactMemory(raw, nowMs);
  const keptIds = new Set(state.kept.map((item) => item.id));
  return {
    kept: state.kept,
    marks: {
      isRead: (id) => Object.prototype.hasOwnProperty.call(state.readAt, id),
      isKept: (id) => keptIds.has(id),
    },
  };
}
