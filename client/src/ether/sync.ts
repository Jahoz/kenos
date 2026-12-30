// The sky's sync (lib/features/cosmic_map/application/map_controller.dart:
// refreshViewport, applyPendingSky, forget; map_screen.dart:
// _scheduleSkySync). What the eye sees is asked of the ether — but only
// at a QUIET beat: the sector fetch's true cost is not the network, it is
// the landing (decode + merge + a rebuilt sky in one frame), and the
// response arrives whenever the round trip decides, mid-gesture more
// often than not (V3.84: "ça fige puis ça reprend", the live report).
//
// The law, as the product keeps it:
//  - the fetch rect is the visible rect padded by a slack and clamped to
//    the sky's storable extent — one single geometry for the first gaze
//    and every travel;
//  - a rect already seen asks nothing, unless the last answer is stale;
//  - stars that left the rect are kept (one may go back), stars the ether
//    no longer returns inside it are dropped (consumed elsewhere) — the
//    ether's truth wins, a carried echo lands with its new momentum;
//  - while the hand travels, the merged sky WAITS; it lands whole at the
//    next quiet beat, and any live write cancels the hold.
//
// One deliberate difference (docs/PORT_WEB_V4.md, dérive 3): one's own
// sealed stars are never dropped. The product took them off the map past
// a two-minute grace — and its own Aube still said they drifted.

import { FIELD_MAX, FIELD_MIN } from '../sky/laws';
import type { Echo } from './echo';

export interface SkyRect {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface FetchRect {
  readonly loX: number;
  readonly loY: number;
  readonly hiX: number;
  readonly hiY: number;
}

/** Asks the ether for a rect, under the viewport's budget. */
export type SectorFetch = (rect: FetchRect) => Promise<Echo[]>;

export interface MapSyncOptions {
  // The live list the sky reads every frame — rewritten in place, never
  // replaced: what holds it keeps seeing it.
  readonly echoes: Echo[];
  readonly fetch: SectorFetch;
  // Whether the traveller's hand is at rest. Absent: always quiet.
  readonly isQuiet?: () => boolean;
  readonly clock?: () => number;
}

export interface MapSync {
  /** Asks the ether for this window, unless it was already seen. */
  refreshViewport(rect: SkyRect): Promise<void>;
  /** Lands a sky held back while the hand travelled. */
  applyPendingSky(): void;
  /** Forgets an echo — after its reading dissolved it, or its interception elsewhere. */
  forget(id: string): void;
  /** Forgets what was seen: the next refresh asks the ether again — a passage's arrival remapped the sky's own stars. */
  invalidate(): void;
  /** Arms the quiet beat for a rect: 350 ms without a camera pulse, then the held sky lands and the ether is asked. */
  schedule(rect: SkyRect): void;
  /** Disarms the beat (the page goes away). */
  cancel(): void;
}

// map_controller.dart: _travelSlack — the fetch believes the render, not
// the launch: a bound echo lives up to 0.91 from its stored coordinates.
export const TRAVEL_SLACK = 0.95;
// V3.77: the sky's storable extent, beyond the old square's walls — one
// law with every other coordinate (laws.ts, FIELD).
export const SKY_EXTENT = Object.freeze({ min: FIELD_MIN, max: FIELD_MAX });
// The viewport's budget: a screen paints stars, not a catalogue.
export const VIEW_BUDGET = 180;
// A TTL re-asks the ether on a slow heartbeat: containment alone eats
// the per-pan refetch storm, the TTL still learns what the ether lost.
export const SYNC_TTL_MS = 5 * 60 * 1000;
// map_screen.dart: _scheduleSkySync — 350 ms without a camera pulse.
export const QUIET_BEAT_MS = 350;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function contains(outer: FetchRect, inner: FetchRect): boolean {
  return outer.loX <= inner.loX && outer.loY <= inner.loY && outer.hiX >= inner.hiX && outer.hiY >= inner.hiY;
}

function inRect(echo: Echo, rect: FetchRect): boolean {
  return echo.coordX >= rect.loX && echo.coordX <= rect.hiX && echo.coordY >= rect.loY && echo.coordY <= rect.hiY;
}

/** The visible rect, slacked and clamped — the geometry of every ask. */
export function slackRect(rect: SkyRect): FetchRect {
  return {
    loX: clamp(rect.minX - TRAVEL_SLACK, SKY_EXTENT.min, SKY_EXTENT.max),
    loY: clamp(rect.minY - TRAVEL_SLACK, SKY_EXTENT.min, SKY_EXTENT.max),
    hiX: clamp(rect.maxX + TRAVEL_SLACK, SKY_EXTENT.min, SKY_EXTENT.max),
    hiY: clamp(rect.maxY + TRAVEL_SLACK, SKY_EXTENT.min, SKY_EXTENT.max),
  };
}

/** The merge, pure: the sky as it stands, the ether's answer, the rect asked. */
export function mergeSky(current: readonly Echo[], fresh: readonly Echo[], rect: FetchRect): Echo[] {
  const freshIds = new Set(fresh.map((echo) => echo.id));
  const kept: Echo[] = [];
  for (const echo of current) {
    if (!inRect(echo, rect) || freshIds.has(echo.id) || echo.isMine) kept.push(echo);
  }
  for (const echo of fresh) {
    const index = kept.findIndex((mine) => mine.id === echo.id);
    if (index === -1) kept.push(echo);
    else kept[index] = echo;
  }
  return kept;
}

export function createMapSync({ echoes, fetch, isQuiet, clock = () => Date.now() }: MapSyncOptions): MapSync {
  let lastRect: FetchRect | null = null;
  let lastAt: number | null = null;
  let pending: Echo[] | null = null;
  let asked = 0;
  let landed = 0;
  let beat: ReturnType<typeof setTimeout> | null = null;

  const land = (sky: readonly Echo[]): void => {
    echoes.length = 0;
    for (const echo of sky) echoes.push(echo);
  };

  const sync: MapSync = {
    async refreshViewport(rect: SkyRect): Promise<void> {
      const ask = slackRect(rect);
      if (ask.hiX - ask.loX <= 0 || ask.hiY - ask.loY <= 0) return;
      const stale = lastAt === null || clock() - lastAt > SYNC_TTL_MS;
      // Already seen: nothing new beyond the last sync.
      if (!stale && lastRect !== null && contains(lastRect, ask)) return;
      lastRect = ask;
      lastAt = clock();
      const ticket = ++asked;
      let fresh: Echo[];
      try {
        fresh = await fetch(ask);
      } catch {
        // The ether refused or could not be reached — at a cold start the
        // first ask runs before the session is born, and takes a 401.
        // The sky stands, and the failed ask leaves no mark: the next
        // quiet beat asks again, not in five minutes (seen live on the
        // local ether, 30/12: an empty sky until the TTL had passed).
        lastRect = null;
        lastAt = null;
        return;
      }
      // A slower answer never lands over a faster one.
      if (ticket < landed) return;
      landed = ticket;
      const sky = mergeSky(echoes, fresh, ask);
      // The hand outranks the ether: hold the write while the traveller
      // still moves; it lands whole at the next quiet beat — which the
      // sync arms itself: a sky that stopped moving pulses nothing, and
      // the held answer must not wait for a journey (seen live on the
      // local ether, 30/12: a cold start's sky stayed empty).
      if (isQuiet !== undefined && !isQuiet()) {
        pending = sky;
        sync.schedule(rect);
        return;
      }
      pending = null;
      land(sky);
    },

    applyPendingSky(): void {
      if (pending === null) return;
      const sky = pending;
      pending = null;
      land(sky);
    },

    forget(id: string): void {
      pending = null; // a live write cancels any held sky
      land(echoes.filter((echo) => echo.id !== id));
    },
    invalidate(): void {
      lastRect = null;
      lastAt = null;
    },

    schedule(rect: SkyRect): void {
      if (beat !== null) clearTimeout(beat);
      beat = setTimeout(() => {
        beat = null;
        // The hand still moves at the beat: the beat comes back, the
        // write waits.
        if (isQuiet !== undefined && !isQuiet()) {
          sync.schedule(rect);
          return;
        }
        sync.applyPendingSky();
        void sync.refreshViewport(rect);
      }, QUIET_BEAT_MS);
    },

    cancel(): void {
      if (beat !== null) clearTimeout(beat);
      beat = null;
    },
  };

  return sync;
}
