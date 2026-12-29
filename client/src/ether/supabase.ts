// Production ether (lib/features/echo/data/supabase_echo_repository.dart).
//
// Principle: the client NEVER touches the `echoes` table directly.
//  - map    → `fetch_map_sector` RPC (metadata, sector-culled);
//  - read   → the Edge `consume-media` (atomic: lock + delete + one-shot
//             key exchange — the text is AES-256-GCM sealed, the ether
//             never sees the plaintext; the Edge joins the media and
//             deletes it — the client never calls `consume_echo` itself);
//  - launch → `launch_echo` RPC (sealed payload + anti-spam).
//
// The session is anonymous, one attempt at boot, kept by supabase-js
// under `sb-<reference>-auth-token` — the very key the Flutter plugin
// wrote: a traveller crossing keeps the same anonymous self (D5).

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { clamp } from '../sky/laws';
import { THEMES, type EchoTheme } from '../sky/tokens';
import type { ReportReason } from '../guards/report';
import { base64ToBytes, bytesToBase64, randomBytes } from './bytes';
import type { Echo, EchoMedia } from './echo';
import { excerptFromRef, excerptRef, type Excerpt } from './excerpt';
import { openBytes, openOrNull, seal, sealBytesWithKey } from './seal';
import { EtherError, echoFromRow, etherFailure, parseMoment, type ConsumedBundle, type LaunchedRow, type MapSectorRow, type ReceptionRow, type ReboundRow } from './wire';

// The slice of the backend this ether speaks, in supabase-js's own
// shape — hand-written from the migrations, so every rpc below is typed
// at the call instead of cast at the answer. Later phases add their own
// functions here (constellations, Braise, the Observatoire).
export interface KenosDatabase {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: {
      fetch_map_sector: {
        Args: { p_min_x: number; p_min_y: number; p_max_x: number; p_max_y: number; p_max_per_sector: number; p_max_total: number };
        Returns: MapSectorRow[];
      };
      launch_echo: {
        Args: {
          p_ciphertext: string;
          p_key: string;
          p_x: number;
          p_y: number;
          p_z: number;
          p_theme: string;
          p_media_kind?: string | null;
          p_media_path?: string | null;
          p_origin?: string;
        };
        Returns: LaunchedRow[];
      };
      rebound_echo: {
        Args: {
          p_source_id: string;
          p_parent_momentum: number;
          p_x: number;
          p_y: number;
          p_z: number;
          p_ciphertext: string;
          p_key: string;
        };
        Returns: ReboundRow[];
      };
      leave_trace: { Args: { p_echo_id: string; p_text: string }; Returns: boolean };
      report_echo: { Args: { p_echo_id: string; p_reason_code: ReportReason }; Returns: boolean };
      fetch_receptions: { Args: Record<never, never>; Returns: ReceptionRow[] };
      burn_reception: { Args: { p_echo_id: string }; Returns: undefined };
    };
    Enums: Record<string, string>;
    CompositeTypes: Record<string, never>;
  };
}

export type KenosClient = SupabaseClient<KenosDatabase>;

export interface EtherConfig {
  readonly url: string;
  readonly publishableKey: string;
}

// echo_media.dart: EchoMediaKind — limits deliberately conservative so
// the ether stays light, and no media turns KENOS into a file-sharing
// service. A door carries a sealed reference, never bytes.
export const MEDIA_LIMITS = Object.freeze({ image: 1024 * 1024, audio: 512 * 1024 });

/** Result of an atomic interception. Nothing here appears on the map. */
export interface ConsumedEcho {
  readonly text: string;
  readonly media: EchoMedia | null;
  readonly excerpt: Excerpt | null;
  // The lineage's rebound count: the reader may re-seal the text as a
  // phoenix carrying momentum + 1.
  readonly momentum: number;
  // The shore the author chose to name (V3.26): the winner alone learns
  // where the light was born. Null = an unnamed light.
  readonly origin: string | null;
}

export interface SendEchoInput {
  readonly text: string;
  readonly coordX: number;
  readonly coordY: number;
  readonly coordZ: number;
  readonly theme: EchoTheme;
  // At most ONE attachment: a media fragment OR a cultural door — the
  // ether's media slot is single.
  readonly media: EchoMedia | null;
  readonly excerpt: Excerpt | null;
  readonly origin: string;
}

export interface ReboundInput {
  readonly sourceId: string;
  readonly parentMomentum: number;
  readonly text: string;
  readonly coordX: number;
  readonly coordY: number;
  readonly coordZ: number;
}

/** The author's signal: one of their echoes was read (reception.dart). */
export interface Reception {
  readonly echoId: string;
  readonly readAt: number;
  readonly driftSeconds: number;
  readonly reply: string | null;
}

export interface EtherRepository {
  /** Anonymous session: silent sign-in, one attempt; a kept one is reused. */
  ensureSession(): Promise<void>;
  /** The map's lights, never the text. Normalized rect, sector-culled server-side. */
  fetchStarMapInSector(minX: number, minY: number, maxX: number, maxY: number, maxTotal?: number): Promise<Echo[]>;
  /** Atomic consumption: the content to the winner, null if the echo was intercepted elsewhere or its seal is dead. */
  consumeEcho(id: string): Promise<ConsumedEcho | null>;
  /** Seals and launches an echo. Returns the echo — without text: even its author never reads it again. */
  sendEcho(input: SendEchoInput): Promise<Echo>;
  /** The Sling-Shot: re-seal the just-read text for ONE new reader, momentum + 1. */
  reboundEcho(input: ReboundInput): Promise<Echo>;
  /** The reader's one-line trace. False if a trace was already left. */
  leaveTrace(echoId: string, text: string): Promise<boolean>;
  /** One contentless moderation report. */
  reportEcho(echoId: string, reason: ReportReason): Promise<boolean>;
  /** The author's unseen receptions. */
  fetchReceptions(): Promise<Reception[]>;
  /** Marks a reception as seen — the signal itself burns. */
  burnReception(echoId: string): Promise<void>;
}

// sector_grid.dart: the map's budget — 8×8, newest per sector, capped total.
const MAX_PER_SECTOR = 24;
const MAX_TOTAL = 400;

// echo_media.dart: playbackAudioMime — web recordings arrive as
// webm/opus (EBML magic 0x1A45DFA3), native ones as mp4 (ftyp box at
// offset 4). Anything unrecognized falls back to the wire kind's mp4.
// The wire carries a KIND, not a container — mislabelling webm bytes
// as mp4 makes browsers refuse to play them.
export function playbackAudioMime(bytes: Uint8Array): string {
  if (bytes.length > 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return 'audio/webm';
  }
  if (bytes.length > 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return 'audio/mp4';
  }
  return 'audio/mp4';
}

/** The fragment as the page shows and plays it — clear bytes exist only in the winner's window. */
export function mediaDataUrl(kind: 'image' | 'audio', bytes: Uint8Array<ArrayBuffer>): string {
  const mime = kind === 'image' ? 'image/jpeg' : playbackAudioMime(bytes);
  return `data:${mime};base64,${bytesToBase64(bytes)}`;
}

/** The bytes of a data URL the page drew (an image re-encoded, a voice recorded). */
export function bytesFromDataUrl(dataUrl: string): Uint8Array<ArrayBuffer> {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return new Uint8Array(0);
  return base64ToBytes(dataUrl.slice(comma + 1));
}

// DateTime.now().microsecondsSinceEpoch, as the product names its media:
// the millisecond stamp, then three digits drawn from the page's own
// cryptographic source — two uploads in one millisecond never share a path.
function microsNow(): number {
  const [hi, lo] = randomBytes(2);
  return Date.now() * 1000 + (((hi ?? 0) << 8) | (lo ?? 0)) % 1000;
}

function isRow(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export class SupabaseEther implements EtherRepository {
  readonly client: KenosClient;

  constructor(readonly config: EtherConfig) {
    this.client = createClient<KenosDatabase>(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }

  async ensureSession(): Promise<void> {
    try {
      const { data } = await this.client.auth.getSession();
      if (data.session !== null) return;
      const { error } = await this.client.auth.signInAnonymously();
      if (error !== null) throw error;
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async fetchStarMapInSector(minX: number, minY: number, maxX: number, maxY: number, maxTotal = MAX_TOTAL): Promise<Echo[]> {
    try {
      const { data, error } = await this.client.rpc('fetch_map_sector', {
        p_min_x: clamp(minX, 0, 1),
        p_min_y: clamp(minY, 0, 1),
        p_max_x: clamp(maxX, 0, 1),
        p_max_y: clamp(maxY, 0, 1),
        p_max_per_sector: MAX_PER_SECTOR,
        p_max_total: maxTotal,
      });
      if (error !== null) throw error;
      return (data ?? []).filter(isRow).map((row) => echoFromRow(row as MapSectorRow, false));
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async consumeEcho(id: string): Promise<ConsumedEcho | null> {
    try {
      const { data, error } = await this.client.functions.invoke<ConsumedBundle | null>('consume-media', { body: { echoId: id } });
      if (error !== null) throw error;
      const bundle = data;
      // Lost the race: dissolved elsewhere.
      if (bundle === null || typeof bundle !== 'object') return null;
      const key = bundle.key ?? null;
      const momentum = bundle.momentum ?? 0;
      // Legacy echo (pre-encryption migration): plaintext passthrough.
      if (key === null || key.length === 0) {
        return { text: bundle.ciphertext, media: null, excerpt: null, momentum, origin: bundle.origin ?? null };
      }
      // A seal that fails to open (tampered or corrupted in transit) is a
      // dead echo: null, i.e. dissolved — never a transport error.
      const text = await openOrNull(key, bundle.ciphertext);
      if (text === null) return null;

      let media: EchoMedia | null = null;
      if (bundle.media != null && bundle.media_kind != null) {
        const kind = bundle.media_kind === 'IMAGE' ? 'image' : 'audio';
        const bytes = await openBytes(key, base64ToBytes(bundle.media));
        media = { kind, dataUrl: mediaDataUrl(kind, bytes), bytes: bytes.byteLength, name: '' };
      }

      // The cultural door: a reference sealed under the same echo key,
      // handed only to the winner. Unparsable (forged by a modified
      // client) simply means no door — never an error, never a raw URL.
      let excerpt: Excerpt | null = null;
      if (bundle.media_ref != null && bundle.media_kind != null) {
        const ref = new TextDecoder().decode(await openBytes(key, base64ToBytes(bundle.media_ref)));
        excerpt = excerptFromRef(ref);
      }
      return { text, media, excerpt, momentum, origin: bundle.origin ?? null };
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async sendEcho(input: SendEchoInput): Promise<Echo> {
    try {
      // The ether's media slot is single: fragment XOR door.
      if (input.media !== null && input.excerpt !== null) throw new EtherError('invalid');
      // Ether Seal: the text is encrypted on-device, under a fresh
      // ephemeral key, before it ever leaves for the ether.
      const sealed = await seal(input.text);
      let mediaPath: string | null = null;
      let mediaKindWire: string | null = null;
      if (input.media !== null) {
        if (input.media.bytes > MEDIA_LIMITS[input.media.kind]) throw new EtherError('invalid');
        const { data: userData } = await this.client.auth.getUser();
        const userId = userData.user?.id;
        if (userId === undefined) throw new EtherError('unauthenticated');
        const sealedMedia = await sealBytesWithKey(bytesFromDataUrl(input.media.dataUrl), sealed.keyB64);
        mediaKindWire = input.media.kind === 'image' ? 'IMAGE' : 'AUDIO';
        mediaPath = `${userId}/${microsNow()}-${mediaKindWire}.bin`;
        const { error } = await this.client.storage.from('echo-media').upload(mediaPath, new Blob([sealedMedia]), { upsert: false });
        if (error !== null) throw error;
      } else if (input.excerpt !== null) {
        // The door travels sealed under the same ephemeral key as the
        // text: a dump reveals neither the confidence nor the taste.
        mediaKindWire = input.excerpt.kind === 'song' ? 'SONG' : 'EXCERPT';
        mediaPath = await sealBytesWithKey(new TextEncoder().encode(excerptRef(input.excerpt)), sealed.keyB64);
      }
      const { data, error } = await this.client.rpc('launch_echo', {
        p_ciphertext: sealed.payloadB64,
        p_key: sealed.keyB64,
        p_x: clamp(input.coordX, 0, 1),
        p_y: clamp(input.coordY, 0, 1),
        p_z: clamp(input.coordZ, 0.05, 1),
        p_theme: input.theme.wire,
        p_media_kind: mediaKindWire,
        p_media_path: mediaPath,
        p_origin: input.origin,
      });
      if (error !== null) throw error;
      const row = data?.[0];
      if (row === undefined || !isRow(row)) throw new EtherError('unreachable');
      return {
        id: row.id,
        text: null,
        theme: input.theme,
        createdAt: parseMoment(row.created_at, Date.now()),
        coordX: input.coordX,
        coordY: input.coordY,
        coordZ: input.coordZ,
        momentum: 0,
        parentId: null,
        isMine: true,
        // The author loses the door with the text: it exists solely for
        // the future single reader.
        excerpt: null,
        origin: '',
        media: null,
      };
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async reboundEcho(input: ReboundInput): Promise<Echo> {
    try {
      // The phoenix is sealed FRESH by the reader's device: a new
      // ephemeral key, for one new receiver — never a re-used seal.
      const sealed = await seal(input.text);
      const { data, error } = await this.client.rpc('rebound_echo', {
        p_source_id: input.sourceId,
        p_parent_momentum: input.parentMomentum,
        p_x: clamp(input.coordX, 0, 1),
        p_y: clamp(input.coordY, 0, 1),
        p_z: clamp(input.coordZ, 0.05, 1),
        p_ciphertext: sealed.payloadB64,
        p_key: sealed.keyB64,
      });
      if (error !== null) throw error;
      const row = data?.[0];
      if (row === undefined || !isRow(row)) throw new EtherError('unreachable');
      return {
        id: row.id,
        text: null,
        // Replaced by the inherited theme on refresh.
        theme: THEMES.TEAL,
        createdAt: parseMoment(row.created_at, Date.now()),
        coordX: input.coordX,
        coordY: input.coordY,
        coordZ: input.coordZ,
        momentum: row.momentum ?? 0,
        parentId: null,
        isMine: true,
        excerpt: null,
        origin: '',
        media: null,
      };
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async leaveTrace(echoId: string, text: string): Promise<boolean> {
    try {
      const { data, error } = await this.client.rpc('leave_trace', { p_echo_id: echoId, p_text: text });
      if (error !== null) throw error;
      return data ?? false;
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async reportEcho(echoId: string, reason: ReportReason): Promise<boolean> {
    try {
      const { data, error } = await this.client.rpc('report_echo', { p_echo_id: echoId, p_reason_code: reason });
      if (error !== null) throw error;
      return data ?? false;
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async fetchReceptions(): Promise<Reception[]> {
    try {
      const { data, error } = await this.client.rpc('fetch_receptions');
      if (error !== null) throw error;
      const now = Date.now();
      return (data ?? []).map((row) => ({
        echoId: row.echo_id,
        readAt: parseMoment(row.read_at, now),
        driftSeconds: row.drift_seconds ?? 0,
        reply: row.reply_text,
      }));
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  async burnReception(echoId: string): Promise<void> {
    try {
      const { error } = await this.client.rpc('burn_reception', { p_echo_id: echoId });
      if (error !== null) throw error;
    } catch (cause) {
      throw etherFailure(cause);
    }
  }
}

export function createSupabaseEther(config: EtherConfig): SupabaseEther {
  return new SupabaseEther(config);
}
