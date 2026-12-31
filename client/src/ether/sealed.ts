// The sealed echoes' memory (local_echo_store.dart — `kenos.sealed_echoes`,
// echo.dart's JSON): what the device keeps of its own launches. Never a
// text: a sealed thought stays sealed, even here. The ether never hands
// the author their own echoes back — `fetch_map_sector` excludes them in
// real life, and the demo's `sendEcho` files them nowhere — so without
// this list the traveller's stars vanish at every start. The product
// loses them again at its first sync past two minutes (drift 3 of the
// plan); here they stay.

import { THEMES, type ThemeWire } from '../sky/tokens';
import type { Echo } from './echo';

export const SEALED_KEY = 'kenos.sealed_echoes';
export const SEALED_CAP = 50;

// Anything with the three hands of a key-value store (window.localStorage
// does) — nothing here needs the window.
export interface SealedStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

// The product's row: {id, coord_x, coord_y, coord_z, color_theme,
// created_at (ISO-8601), media_kind?}.
export interface SealedRow {
  id: string;
  coord_x: number;
  coord_y: number;
  coord_z?: number;
  color_theme: ThemeWire;
  created_at: string;
  media_kind?: 'image' | 'audio';
}

// The media that travelled with a launch does not survive the page: only
// its kind is remembered, as the product does.
const MEDIA_KINDS: ReadonlySet<string | null> = new Set(['image', 'audio']);

function mediaKindOf(echo: Echo): 'image' | 'audio' | null {
  const kind = echo.media !== null && echo.media !== undefined ? echo.media.kind : null;
  return MEDIA_KINDS.has(kind) ? kind : null;
}

function toRow(echo: Echo): SealedRow {
  const row: SealedRow = {
    id: echo.id,
    coord_x: echo.coordX,
    coord_y: echo.coordY,
    coord_z: echo.coordZ,
    color_theme: echo.theme.wire,
    created_at: new Date(echo.createdAt).toISOString(),
  };
  const kind = mediaKindOf(echo);
  if (kind !== null) row.media_kind = kind;
  return row;
}

function isRow(value: unknown): value is SealedRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    Number.isFinite(row.coord_x) &&
    Number.isFinite(row.coord_y) &&
    typeof row.created_at === 'string' &&
    Number.isFinite(Date.parse(row.created_at)) &&
    typeof row.color_theme === 'string' &&
    Object.hasOwn(THEMES, row.color_theme)
  );
}

// The echo the sky draws again: the author's own star, hollow-ringed,
// unreadable — `isMine` is forced true on the way out, as in the store.
// Its text is null (the seal holds even here), so it is Echo minus the
// text Echo declares.
export interface SealedEcho extends Omit<Echo, 'text'> {
  readonly text: null;
}

export function sealedToEcho(row: SealedRow): SealedEcho {
  return {
    id: row.id,
    text: null,
    theme: THEMES[row.color_theme],
    createdAt: Date.parse(row.created_at),
    coordX: row.coord_x,
    coordY: row.coord_y,
    coordZ: row.coord_z !== undefined && Number.isFinite(row.coord_z) ? row.coord_z : 1,
    momentum: 0,
    parentId: null,
    isMine: true,
    excerpt: null,
    origin: '',
    media: null,
  };
}

// The store the page keeps: newest first, fifty at most, erasable whole.
export interface SealedStore {
  /** Newest first, as stored. */
  all(): SealedRow[];
  has(id: string): boolean;
  /** `addSealed`: the new one on top, fifty at most. */
  add(echo: Echo): void;
  erase(): void;
}

export function createSealedStore(storage: SealedStorage): SealedStore {
  function read(): SealedRow[] {
    try {
      const raw = storage.getItem(SEALED_KEY);
      const list: unknown = raw === null ? [] : JSON.parse(raw);
      return Array.isArray(list) ? list.filter(isRow) : [];
    } catch {
      // Unreadable: the memory starts over rather than breaking the sky.
      return [];
    }
  }

  let rows = read();

  function write(): void {
    try {
      storage.setItem(SEALED_KEY, JSON.stringify(rows));
    } catch {
      // Not kept (full, or refused): the stars live for the session.
    }
  }

  return {
    // Newest first, as stored.
    all(): SealedRow[] {
      return rows.slice();
    },

    has(id: string): boolean {
      return rows.some((row) => row.id === id);
    },

    // `addSealed`: the new one on top, fifty at most.
    add(echo: Echo): void {
      rows = [toRow(echo), ...rows.filter((row) => row.id !== echo.id)].slice(0, SEALED_CAP);
      write();
    },

    erase(): void {
      rows = [];
      try {
        storage.removeItem(SEALED_KEY);
      } catch {
        // Already gone, or refused: nothing left in memory either way.
      }
    },
  };
}
