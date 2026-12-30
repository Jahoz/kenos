// The Exquisite Corpse — « les constellations » of the product
// (constellation_figure.dart, note_phrase.dart, artifact_memory.dart):
// rings sown in the void that strangers fill one blind line at a time,
// each seeing only the line before, and that close by themselves into
// artifacts — readable by all, again and again. The ether behind them is
// a repository (repository.ts) — the production one or the demo, same
// law — and the page holds what the sync lands (sync.ts). Here: the
// figure, the note phrase, the traveller's memory, and the rings as the
// sky reads them.

import { PENTATONIC } from '../audio/audio';
import { resolveResting, type Vec2 } from '../sky/laws';
import type { ConstellationMeta } from './wire';

export type Genre = 'POEM' | 'MELODY';

export const GENRES: Readonly<Record<Genre, Genre>> = Object.freeze({
  POEM: 'POEM',
  MELODY: 'MELODY',
});
// constellation_sheets.dart, _maxLength: a line's measure.
export const LINE_MAX = 140;
// artifact_memory.dart: a read marker fades after a week; the reliquaire
// holds seven objects — the eighth returns the oldest to the sky.
export const READ_TTL_MS = 7 * 24 * 3600 * 1000;
export const KEEP_LIMIT = 7;
export const MEMORY_KEY = 'kenos.artifact_memory';
// local_echo_store.dart: the guide to the rings, shown once.
export const GUIDE_KEY = 'kenos.corpse_guide';

// ── The figure (constellation_figure.dart) ─────────────────────────────
// Every line is a star at the next golden-angle station around the seed:
// the constellation draws itself as strangers write. The id signs the
// figure — FNV-1a over its code units, in a 31-bit domain so the web's
// doubles stay exact — into a rotation, a spin and an inner radius.

export const GOLDEN_ANGLE = 2 * Math.PI * 0.38196601125010515;

export function figureSignature(id: string): number {
  let h = 186522613; // FNV offset basis, 31-bit domain
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    const xl = h & 0xffff;
    const xh = h >> 16;
    h = (((xh * 0x01000193) & 0x7fffffff) * 65536 + xl * 0x01000193) & 0x7fffffff;
  }
  return h;
}

// Star k's place in unit-figure space (centre 0,0; radius ≤ 1). k = 0 is
// the innermost station; the figure grows outward as it fills.
export function starAt(k: number, target: number, id: string): Vec2 {
  const t = Math.max(target, 2);
  const kk = Math.max(0, Math.min(k, t - 1));
  const h = figureSignature(id);
  const rotation = (2 * Math.PI * (h % 10007)) / 10007;
  const spin = h % 2 === 0 ? 1 : -1;
  const inner = 0.36 + 0.16 * ((h >> 8) % 1000) / 999;
  const radius = inner + ((1 - inner) * kk) / (t - 1);
  const angle = rotation + spin * kk * GOLDEN_ANGLE;
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

// ── The note phrase (note_phrase.dart) ─────────────────────────────────
// One line of a SONG: 1..8 indices into the pentatonic scale, each held
// as long as the stranger held it. Wordless by construction.

export const PHRASE_MAX_NOTES = 8;
export const HOLD_MIN_MS = 120;
export const HOLD_MAX_MS = 4000;
export const HOLD_DEFAULT_MS = 1400;
const NOTE_COUNT = PENTATONIC.length;

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

// kenos_wave.dart — the height is the note: bottom low, top crystalline.
export function noteForY(normalizedY: number): number {
  return clamp(Math.floor((1 - normalizedY) * NOTE_COUNT), 0, NOTE_COUNT - 1);
}

// NotePhrase.holds: a sane, bounded value per note whatever the payload
// says — a missing hold is the default, an invalid one a flutter; never
// silence.
export function phraseHolds(count: number, raw: unknown[] = []): number[] {
  const holds: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const given = i < raw.length;
    const value = raw[i];
    const number = given && typeof value === 'number' && Number.isFinite(value);
    const held = !given ? HOLD_DEFAULT_MS : number ? Math.trunc(value) : -1;
    holds.push(clamp(held, HOLD_MIN_MS, HOLD_MAX_MS));
  }
  return holds;
}

// The sealed payload: as small as the thought, rhythm included.
export function encodePhrase(notes: number[], holds: number[]): string {
  return JSON.stringify({ n: notes, d: holds });
}

// What a parsed phrase carries: the notes of the scale and their holds.
export interface ParsedPhrase {
  readonly notes: number[];
  readonly holds: number[];
}

// Null for a poem's text (or a malformed payload — it then reads as
// silence, never an error).
export function parsePhrase(raw: unknown): ParsedPhrase | null {
  if (typeof raw !== 'string' || !raw.startsWith('{')) return null;
  let decoded: unknown;
  try {
    decoded = JSON.parse(raw);
  } catch {
    return null;
  }
  if (decoded === null || typeof decoded !== 'object') return null;
  const payload = decoded as Record<string, unknown>;
  if (!Array.isArray(payload.n)) return null;
  const rawNotes: unknown[] = payload.n;
  const notes = rawNotes.map((n) => (typeof n === 'number' ? Math.trunc(n) : -1));
  const valid = notes.length > 0 && notes.length <= PHRASE_MAX_NOTES && notes.every((n) => n >= 0 && n < NOTE_COUNT);
  if (!valid) return null;
  const rawHolds: unknown[] = Array.isArray(payload.d) ? payload.d : [];
  return { notes, holds: phraseHolds(notes.length, rawHolds) };
}

// ── The traveller's memory (artifact_memory.dart) ──────────────────────
// Device-local by contract: never a byte to the network. The read markers
// fade after a week; the reliquaire keeps seven objects, oldest first.

// What the reliquaire keeps of an artifact: everything the sky needs to
// render and re-read it locally, long after the moon takes the original.
export interface KeptArtifact {
  readonly id: string;
  readonly kind: 'vestige' | 'constellation';
  readonly x: number;
  readonly y: number;
  readonly texts: string[];
  readonly target: number;
  readonly keptAt: number;
  readonly curatedBy: string | null;
}

export interface ArtifactMemory {
  isRead(id: string): boolean;
  markRead(id: string): void;
  contributedTo(id: string): boolean;
  markContributed(id: string): void;
  closureTold(id: string): boolean;
  markClosureTold(id: string): void;
  isKept(id: string): boolean;
  keptById(id: string): KeptArtifact | null;
  kept(): KeptArtifact[];
  keep(artifact: KeptArtifact): KeptArtifact | null;
}

export function createArtifactMemory(storage: Storage, now: () => number = Date.now): ArtifactMemory {
  const readAt: Record<string, number> = {};
  let kept: KeptArtifact[] = [];
  let contributed: string[] = [];
  let closureTold: string[] = [];
  let loaded = false;

  function persist(): void {
    try {
      storage.setItem(
        MEMORY_KEY,
        JSON.stringify({ read: readAt, kept, contributed, closureTold }),
      );
    } catch {
      // Not kept — the page keeps remembering for the session.
    }
  }

  function load(): void {
    if (loaded) return;
    loaded = true;
    let raw: string | null = null;
    try {
      raw = storage.getItem(MEMORY_KEY);
    } catch {
      // Forbidden: nothing kept.
    }
    if (raw === null || raw === '') return;
    try {
      const data: unknown = JSON.parse(raw);
      if (data === null || typeof data !== 'object') return;
      const record = data as Record<string, unknown>;
      const nowMs = now();
      const read = record.read !== null && typeof record.read === 'object' ? (record.read as Record<string, unknown>) : {};
      for (const id of Object.keys(read)) {
        const at = read[id];
        if (typeof at === 'number' && nowMs - at < READ_TTL_MS) readAt[id] = at;
      }
      kept = keptFrom(record.kept);
      contributed = listOf(record.contributed);
      closureTold = listOf(record.closureTold);
    } catch {
      // Corrupted: starting fresh.
    }
  }

  function listOf(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((id: unknown): id is string => typeof id === 'string') : [];
  }

  function keptFrom(value: unknown): KeptArtifact[] {
    if (!Array.isArray(value)) return [];
    const out: KeptArtifact[] = [];
    for (const item of value) {
      if (item === null || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      if (typeof entry.id !== 'string' || !Array.isArray(entry.texts)) continue;
      const texts: unknown[] = entry.texts;
      out.push({
        id: entry.id,
        kind: entry.kind === 'vestige' ? 'vestige' : 'constellation',
        x: typeof entry.x === 'number' ? entry.x : 0.5,
        y: typeof entry.y === 'number' ? entry.y : 0.5,
        texts: texts.filter((text): text is string => typeof text === 'string'),
        target: typeof entry.target === 'number' ? Math.trunc(entry.target) : 0,
        keptAt: typeof entry.keptAt === 'number' ? entry.keptAt : 0,
        curatedBy: typeof entry.curatedBy === 'string' ? entry.curatedBy : null,
      });
    }
    return out;
  }

  return {
    isRead(id: string): boolean {
      load();
      return Object.prototype.hasOwnProperty.call(readAt, id);
    },
    markRead(id: string): void {
      // First thing in a session, this is the load: nothing kept may be
      // overwritten by an empty hand.
      load();
      readAt[id] = now();
      persist();
    },
    // One line per stranger per corpse: the sky never again OFFERS
    // composition to hands that already gave.
    contributedTo(id: string): boolean {
      load();
      return contributed.includes(id);
    },
    markContributed(id: string): void {
      if (contributed.includes(id)) return;
      contributed.push(id);
      persist();
    },
    // Closures already TOLD: the sky whispers a closure ONCE.
    closureTold(id: string): boolean {
      load();
      return closureTold.includes(id);
    },
    markClosureTold(id: string): void {
      if (closureTold.includes(id)) return;
      closureTold.push(id);
      persist();
    },
    isKept(id: string): boolean {
      load();
      return kept.some((item) => item.id === id);
    },
    keptById(id: string): KeptArtifact | null {
      load();
      return kept.find((item) => item.id === id) ?? null;
    },
    kept(): KeptArtifact[] {
      load();
      return kept;
    },
    // Keeps an artifact in this sky. Over the limit, the oldest returns
    // to the sky — it is returned (null when nothing had to go).
    keep(artifact: KeptArtifact): KeptArtifact | null {
      kept = kept.filter((item) => item.id !== artifact.id);
      let released: KeptArtifact | null = null;
      while (kept.length >= KEEP_LIMIT) released = kept.shift() ?? null;
      kept.push(artifact);
      persist();
      return released;
    },
  };
}

// ── The rings, as the page holds them ──────────────────────────────────

export type RingState = 'OPEN' | 'CLOSED';

// A ring of the Exquisite Corpse, as the ether's metadata and the sky
// and the sheets read it. The lines are never here while the ring is
// open — nobody sees the whole — nor for a closed artifact of the ether:
// those are read (and opened on this device) at each reading. Only a
// kept relic carries its lines, from the reliquaire.
export interface CorpseRing {
  readonly id: string;
  // The seed as it was sown.
  readonly seed: Vec2;
  // Where the ring rests: serene real estate, resolved by the page.
  readonly at: Vec2;
  readonly state: RingState;
  readonly kind: Genre;
  readonly target: number;
  readonly lineCount: number;
  readonly lines: readonly string[];
  readonly createdAt: number | null;
  readonly curatedBy: string | null;
  readonly seededByMe: boolean;
  // A kept relic whose original left the ether: the reliquaire shows it, ember-marked.
  readonly reliquary?: boolean | undefined;
}

export function ringOf(meta: ConstellationMeta, at: Vec2, seededByMe = false): CorpseRing {
  return {
    id: meta.id,
    seed: meta.seed,
    at,
    state: meta.state,
    kind: meta.kind,
    target: meta.target,
    lineCount: meta.lineCount,
    lines: [],
    createdAt: meta.createdAt,
    curatedBy: meta.curatedBy,
    seededByMe,
  };
}

// A kept song is known like a live one: every line parses as a phrase.
function phraseKind(texts: readonly string[]): Genre {
  return texts.length > 0 && texts.every((text) => parsePhrase(text) !== null) ? GENRES.MELODY : GENRES.POEM;
}

// `occupied` are the anchors already taken by what rests (vestiges,
// artifacts): a ring never stacks on another body.
export interface RingStoreOptions {
  readonly storage: Storage | null;
  readonly occupied?: readonly Vec2[] | undefined;
  readonly now?: (() => number) | undefined;
}

export interface RingStore {
  readonly memory: ArtifactMemory | null;
  // The ether's rings as the sync last landed them — rewritten in place,
  // never replaced: what holds the list keeps seeing it.
  readonly rings: CorpseRing[];
  // Bumped when the sky must redraw its rings.
  readonly version: number;
  // What the sky shows: the ether's rings, and the kept constellations
  // whose original left the ether (the reliquaire merges in, ember-marked).
  shown(): CorpseRing[];
  ringById(id: string): CorpseRing | null;
  // The demo ether's ghosts keep away from a held ring while its sheet
  // stands: the tail shown must still be the last when the line is given.
  isHeld(id: string): boolean;
  hold(id: string): void;
  release(id: string): void;
  // The ether's truth, landed whole: a ring the ether no longer returns
  // leaves the list. Says whether the sky changed.
  land(metas: readonly ConstellationMeta[]): boolean;
  // A ring this hand sowed, this session.
  markSown(id: string): void;
  // LE GARDER DANS MON CIEL: the reliquaire. Returns the object the
  // limit sent back to the sky, if any.
  keep(artifact: KeptArtifact): KeptArtifact | null;
}

function sameRing(a: CorpseRing, b: CorpseRing): boolean {
  return a.id === b.id && a.state === b.state && a.lineCount === b.lineCount && a.target === b.target && a.kind === b.kind
    && a.curatedBy === b.curatedBy && a.seededByMe === b.seededByMe && a.seed.x === b.seed.x && a.seed.y === b.seed.y;
}

// Dart's String order (UTF-16 code units): the cohorts lay in ID order,
// so a birth only displaces the collisions it actually joins (V3.78).
function byId(a: { readonly id: string }, b: { readonly id: string }): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function createRingStore({ storage, occupied = [], now = Date.now }: RingStoreOptions): RingStore {
  const memory: ArtifactMemory | null = storage === null ? null : createArtifactMemory(storage, now);
  const rings: CorpseRing[] = [];
  const anchors: Vec2[] = [...occupied];
  const held = new Set<string>();
  const sown = new Set<string>();
  let version = 0;

  let shownCache: CorpseRing[] | null = null;
  let shownVersion = -1;
  function shown(): CorpseRing[] {
    if (shownCache !== null && shownVersion === version) return shownCache;
    const keptRings: CorpseRing[] = memory === null
      ? []
      : memory
          .kept()
          .filter((item) => item.kind === 'constellation' && !rings.some((ring) => ring.id === item.id))
          .map((item): CorpseRing => {
            const at = resolveResting({ x: item.x, y: item.y }, rings.map((ring) => ring.at));
            return {
              id: item.id,
              seed: { x: item.x, y: item.y },
              at,
              state: 'CLOSED',
              kind: phraseKind(item.texts),
              target: item.texts.length,
              lineCount: item.texts.length,
              lines: [...item.texts],
              createdAt: null,
              curatedBy: item.curatedBy,
              seededByMe: false,
              reliquary: true,
            };
          });
    shownCache = [...rings, ...keptRings];
    shownVersion = version;
    return shownCache;
  }

  return {
    memory,
    rings,

    get version(): number {
      return version;
    },

    shown,

    ringById(id: string): CorpseRing | null {
      return shown().find((ring) => ring.id === id) ?? null;
    },

    isHeld(id: string): boolean {
      return held.has(id);
    },

    hold(id: string): void {
      held.add(id);
    },

    release(id: string): void {
      held.delete(id);
    },

    land(metas: readonly ConstellationMeta[]): boolean {
      // Stable real estate (V3.78): a ring that kept its seed keeps its
      // place; the new ones are laid in ID order, clear of what rests.
      const before = new Map(rings.map((ring) => [ring.id, ring]));
      const places = new Map<string, Vec2>();
      const taken: Vec2[] = [...anchors];
      for (const ring of rings) taken.push(ring.at);
      for (const meta of [...metas].sort(byId)) {
        const known = before.get(meta.id);
        if (known !== undefined && known.seed.x === meta.seed.x && known.seed.y === meta.seed.y) {
          places.set(meta.id, known.at);
          continue;
        }
        const at = resolveResting(meta.seed, taken);
        taken.push(at);
        places.set(meta.id, at);
      }
      const next = metas.map((meta) => {
        const at = places.get(meta.id) ?? meta.seed;
        return ringOf(meta, at, before.get(meta.id)?.seededByMe ?? sown.has(meta.id));
      });
      const changed = next.length !== rings.length || next.some((ring, index) => {
        const old = rings[index];
        return old === undefined || !sameRing(old, ring);
      });
      if (!changed) return false;
      rings.length = 0;
      for (const ring of next) rings.push(ring);
      version += 1;
      return true;
    },

    markSown(id: string): void {
      sown.add(id);
    },

    keep(artifact: KeptArtifact): KeptArtifact | null {
      const released = memory === null ? null : memory.keep(artifact);
      version += 1;
      return released;
    },
  };
}

// V3.45 — the closure whisper (map_screen.dart, _tellClosedPoems): a
// corpse these hands helped write, CLOSED and not yet read, is told
// ONCE. A poem already lived with (read, kept) is remembered without a
// word. One poem at a time: the next landing tells the next.
export function untoldClosure(rings: readonly CorpseRing[], memory: ArtifactMemory | null): CorpseRing | null {
  if (memory === null) return null;
  for (const ring of rings) {
    if (ring.state !== 'CLOSED' || !memory.contributedTo(ring.id) || memory.closureTold(ring.id)) continue;
    if (memory.isRead(ring.id) || memory.isKept(ring.id)) {
      memory.markClosureTold(ring.id);
      continue;
    }
    return ring;
  }
  return null;
}
