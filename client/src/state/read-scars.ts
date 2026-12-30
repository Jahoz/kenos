// READING SCARS (read_scar.dart, read_scar_controller.dart): where THIS
// device held a light and it dissolved — a contentless memory of the
// reading, local only. The content is gone forever; only the place remains:
// the journey of readings paints the sky, faint scar by faint scar.
//
// Nothing here ever leaves the device, nothing here has content: a
// position in the sky's square and a date.
//
// The key is the product's own, `kenos.read_scars`, holding the JSON the
// Dart writes: a bare array of `{ echoId, worldX, worldY, readAt }`, newest
// first, eighty at most. On the web the Dart keeps it in
// flutter_secure_storage — an encrypted localStorage; the page reads it
// through the keystore and writes it back in the same shape (D5): a
// traveller who crosses keeps their trail, in both directions.

/** local_echo_store.dart, _kScars: the key of the reader's trail. */
export const READ_SCAR_KEY = 'kenos.read_scars';
/** local_echo_store.dart, _maxScars: the trail keeps eighty marks — past it, the oldest go. */
export const SCAR_CAP = 80;
/**
 * read_scar.dart, `_ageInDays`: `milliseconds / 87.6e6` — the Dart's own
 * day, as written (a hair longer than 24 h; the fade follows it).
 */
export const SCAR_DAY_MS = 87600000;
/** read_scar.dart: "The ether forgets at 30 days; so does the scar." */
export const SCAR_FADE_DAYS = 30;
/** read_scar.dart: a fresh scar's opacity. */
export const SCAR_PEAK_OPACITY = 0.16;
/** scar_field_painter.dart: under this, the mark is not painted. */
export const SCAR_MIN_OPACITY = 0.01;
/** local_echo_store.dart, readScars: a scar thirty whole days old is dropped at load. */
export const SCAR_PRUNE_MS = 30 * 86400000;
/** scar_field_painter.dart: the hollow point's radius, in pixels. */
export const SCAR_POINT_PX = 1.6;
/** scar_field_painter.dart: the hairline tick, from and to, in pixels. */
export const SCAR_TICK_FROM_PX = 3;
export const SCAR_TICK_TO_PX = 5.5;
/** scar_field_painter.dart: a mark further than this off-screen is not painted. */
export const SCAR_CULL_MARGIN_PX = 8;

// Anything with the hands of a key-value store (the keystore,
// window.localStorage) — nothing here needs the window.
export interface ScarStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** One mark of the trail: where a light dissolved. No content — never a word of what was read. */
export interface ReadScar {
  readonly echoId: string;
  // Position in the sky's square, [0, 1].
  readonly worldX: number;
  readonly worldY: number;
  // Epoch ms — when the reading happened.
  readonly readAt: number;
}

export interface ReadScars {
  /** The trail as it stands, newest first. */
  all(): ReadScar[];
  /** The reading leaves its mark: pinned where the star stood, replacing any older mark of the same echo. */
  record(scar: ReadScar): void;
  // LA BRAISE (V3.60a) — the body's death takes the trail with it.
  eraseAll(): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/** ReadScar.fromJson — a scar as the Dart writes it; null for what does not read as one. */
export function scarFromJson(json: unknown): ReadScar | null {
  if (!isRecord(json)) return null;
  const id = json.echoId;
  if (typeof id !== 'string') return null;
  const x = typeof json.worldX === 'number' ? json.worldX : Number.NaN;
  const y = typeof json.worldY === 'number' ? json.worldY : Number.NaN;
  // DateTime.tryParse: an unreadable date is null.
  const readAt = typeof json.readAt === 'string' ? Date.parse(json.readAt) : Number.NaN;
  if (Number.isNaN(x) || Number.isNaN(y) || Number.isNaN(readAt)) return null;
  return { echoId: id, worldX: clamp01(x), worldY: clamp01(y), readAt };
}

/** ReadScar.toJson — the four keys, as the Dart writes them (readAt in ISO-8601). */
export function scarToJson(scar: ReadScar): Record<string, unknown> {
  return {
    echoId: scar.echoId,
    worldX: scar.worldX,
    worldY: scar.worldY,
    readAt: new Date(scar.readAt).toISOString(),
  };
}

/**
 * local_echo_store.dart, readScars — the Dart's own reading: a section
 * that does not parse is empty, an entry that does not read is skipped,
 * a scar thirty whole days old is forgotten; nothing here ever throws.
 */
export function parseReadScars(raw: string | null, nowMs: number): ReadScar[] {
  if (raw === null || raw === '') return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    // Corrupted: starting fresh.
    return [];
  }
  if (!Array.isArray(data)) return [];
  const scars: ReadScar[] = [];
  for (const entry of data) {
    const scar = scarFromJson(entry);
    if (scar !== null && nowMs - scar.readAt < SCAR_PRUNE_MS) scars.push(scar);
  }
  return scars;
}

/** The trail as the Dart persists it. */
export function serializeReadScars(scars: readonly ReadScar[]): string {
  return JSON.stringify(scars.map(scarToJson));
}

/** read_scar.dart, `opacity`: the ether forgets at thirty days — the scar fades to nothing with it. */
export function scarOpacity(scar: ReadScar, nowMs: number): number {
  const ageDays = (nowMs - scar.readAt) / SCAR_DAY_MS;
  return Math.max(0, Math.min(1, 1 - ageDays / SCAR_FADE_DAYS)) * SCAR_PEAK_OPACITY;
}

/** Whether the painter draws this scar: a mark too faint to see is not painted. */
export function scarIsVisible(scar: ReadScar, nowMs: number): boolean {
  return scarOpacity(scar, nowMs) > SCAR_MIN_OPACITY;
}

/**
 * scar_field_painter.dart: the tick's angle, stable per echo —
 * `echoId.hashCode % 360` degrees. The Dart's hash changes with the
 * process; the client's is the stable one (D6), so the mark is the same on
 * every device.
 */
export function scarTickAngle(echoId: string, hash: (text: string) => number): number {
  return ((hash(echoId) % 360) * Math.PI) / 180;
}

/**
 * Opens the device's trail over a storage — the keystore's (the product's
 * own format), or anything with its two hands. Loaded and pruned at first
 * use, written through at every mark; a full or forbidden storage never
 * stops the page — the trail lives on for the session.
 */
export function openReadScars(storage: ScarStorage, now: () => number = Date.now): ReadScars {
  let scars: ReadScar[] | null = null;

  // First thing in a session, any hand is the load: no mark may be
  // overwritten by an empty list.
  function load(): ReadScar[] {
    if (scars !== null) return scars;
    let raw: string | null = null;
    try {
      raw = storage.getItem(READ_SCAR_KEY);
    } catch {
      // Forbidden: nothing held.
    }
    scars = parseReadScars(raw, now());
    return scars;
  }

  function persist(): void {
    if (scars === null) return;
    try {
      storage.setItem(READ_SCAR_KEY, serializeReadScars(scars));
    } catch {
      // Not kept — the page keeps the trail for the session.
    }
  }

  return {
    // The list as it stands in memory (the Dart prunes at its reads).
    all(): ReadScar[] {
      return [...load()];
    },

    // ReadScarController.record → LocalEchoStore.addReadScar: the place is
    // clamped to the square, the mark goes newest first, one per echo,
    // eighty at most — and a scar the store has since forgotten goes.
    record(scar: ReadScar): void {
      const at = now();
      const mark: ReadScar = { ...scar, worldX: clamp01(scar.worldX), worldY: clamp01(scar.worldY) };
      const held = load().filter((known) => at - known.readAt < SCAR_PRUNE_MS);
      const next = [mark, ...held.filter((known) => known.echoId !== mark.echoId)];
      if (next.length > SCAR_CAP) next.length = SCAR_CAP;
      scars = next;
      persist();
    },

    eraseAll(): void {
      const held = load();
      if (held.length === 0) return;
      scars = [];
      persist();
    },
  };
}
