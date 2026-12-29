// The sealed echoes' memory (local_echo_store.dart — `kenos.sealed_echoes`,
// echo.dart's JSON): what the device keeps of its own launches. Never a
// text: a sealed thought stays sealed, even here. The ether never hands
// the author their own echoes back — `fetch_map_sector` excludes them in
// real life, and the demo's `sendEcho` files them nowhere — so without
// this list the traveller's stars vanish at every start. The product
// loses them again at its first sync past two minutes (drift 3 of the
// plan); here they stay.

import { THEMES } from './tokens.js';

export const SEALED_KEY = 'kenos.sealed_echoes';
export const SEALED_CAP = 50;

// The media that travelled with a launch does not survive the page: only
// its kind is remembered, as the product does.
const MEDIA_KINDS = new Set(['image', 'audio']);

function mediaKindOf(echo) {
  const kind = echo.media !== null && echo.media !== undefined ? echo.media.kind : null;
  return MEDIA_KINDS.has(kind) ? kind : null;
}

// The product's row: {id, coord_x, coord_y, coord_z, color_theme,
// created_at (ISO-8601), media_kind?}.
function toRow(echo) {
  const row = {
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

function isRow(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof value.id === 'string' &&
    Number.isFinite(value.coord_x) &&
    Number.isFinite(value.coord_y) &&
    Number.isFinite(Date.parse(value.created_at)) &&
    Object.hasOwn(THEMES, value.color_theme)
  );
}

// The echo the sky draws again: the author's own star, hollow-ringed,
// unreadable — `isMine` is forced true on the way out, as in the store.
export function sealedToEcho(row) {
  return {
    id: row.id,
    text: null,
    theme: THEMES[row.color_theme],
    createdAt: Date.parse(row.created_at),
    coordX: row.coord_x,
    coordY: row.coord_y,
    coordZ: Number.isFinite(row.coord_z) ? row.coord_z : 1,
    momentum: 0,
    parentId: null,
    isMine: true,
    excerpt: null,
    origin: '',
    media: null,
  };
}

export function createSealedStore(storage) {
  function read() {
    try {
      const raw = storage.getItem(SEALED_KEY);
      const list = raw === null ? [] : JSON.parse(raw);
      return Array.isArray(list) ? list.filter(isRow) : [];
    } catch {
      // Unreadable: the memory starts over rather than breaking the sky.
      return [];
    }
  }

  let rows = read();

  function write() {
    try {
      storage.setItem(SEALED_KEY, JSON.stringify(rows));
    } catch {
      // Not kept (full, or refused): the stars live for the session.
    }
  }

  return {
    // Newest first, as stored.
    all() {
      return rows.slice();
    },

    has(id) {
      return rows.some((row) => row.id === id);
    },

    // `addSealed`: the new one on top, fifty at most.
    add(echo) {
      rows = [toRow(echo), ...rows.filter((row) => row.id !== echo.id)].slice(0, SEALED_CAP);
      write();
    },

    erase() {
      rows = [];
      try {
        storage.removeItem(SEALED_KEY);
      } catch {
        // Already gone, or refused: nothing left in memory either way.
      }
    },
  };
}
