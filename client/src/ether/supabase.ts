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
//
// This module is loaded only when the page has an ether to reach: the
// demo never pays for it.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { clamp, FIELD_MAX, FIELD_MIN } from '../sky/laws';
import { THEMES } from '../sky/tokens';
import type { WavePoint } from '../audio/waves-ether';
import { claimPassageOn, braiseWireOf, forgePassageOn } from '../braise/wire';
import type { ReportReason } from '../guards/report';
import { base64ToBytes, bytesToBase64, randomBytes } from './bytes';
import type { Echo, EchoMedia } from './echo';
import { excerptFromRef, excerptRef, type Excerpt } from './excerpt';
import type { ConsumedEcho, EtherRepository, ReboundInput, Reception, SendEchoInput } from './repository';
import { MAX_PER_SECTOR, MAX_TOTAL } from './sector-grid';
import { openBytes, openOrNull, seal, sealBytesWithKey, sealMediaBytes } from './seal';
import { EtherError, echoFromRow, etherFailure, parseMoment, type ConsumedBundle, type LaunchedRow, type MapSectorRow, type NearbyWaveRow, type ReceptionRow, type ReboundRow, type VestigeRow } from './wire';
import type {
  ContributeBundle,
  ConstellationLineTableRow,
  ConstellationReportTableRow,
  ConstellationReadTableRow,
  ConstellationRow,
  ConstellationTableRow,
  InvitedRow,
  ReadBundle,
  SealedLine,
  SeededRow,
} from '../culture/wire';

// The slice of the backend this ether speaks, in supabase-js's own
// shape — hand-written from the migrations, so every rpc below is typed
// at the call instead of cast at the answer. Later phases add their own
// functions here (the Observatoire).
export interface KenosDatabase {
  public: {
    Tables: {
      // ── The constellations' tables (culture/wire.ts) — RPC-only: revoked
      //    from anon and authenticated, never read nor written by the page.
      //    Insert and Update stay closed.
      kenos_constellations: { Row: ConstellationTableRow; Insert: never; Update: never; Relationships: [] };
      kenos_constellation_lines: { Row: ConstellationLineTableRow; Insert: never; Update: never; Relationships: [] };
      kenos_constellation_reads: { Row: ConstellationReadTableRow; Insert: never; Update: never; Relationships: [] };
      kenos_constellation_reports: { Row: ConstellationReportTableRow; Insert: never; Update: never; Relationships: [] };
    };
    Views: Record<string, never>;
    Functions: {
      fetch_map_sector: {
        Args: { p_min_x: number; p_min_y: number; p_max_x: number; p_max_y: number; p_max_per_sector: number; p_max_total: number };
        Returns: MapSectorRow[];
      };
      // The curated library, locale-first with the French canon as the
      // honest fallback (20260917180000_vestige_freshness.sql). Read
      // through the VestigeRepository (culture/vestige-repository.ts).
      fetch_vestiges: { Args: { p_locale?: string }; Returns: VestigeRow[] };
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
      // The Symphonie (20261230051000): one door each, the three new
      // arguments defaulting to silence — the Flutter call still crosses.
      emit_frequency: {
        Args: {
          p_x: number;
          p_y: number;
          p_note_index: number;
          p_hue_index: number;
          p_hold_ms?: number;
          p_path?: WavePoint[] | null;
          p_parent_id?: string | null;
        };
        // The wave's id — the hand learns which wave is its own.
        Returns: string;
      };
      fetch_nearby_frequencies: {
        Args: { p_x?: number; p_y?: number; p_radius?: number; p_limit?: number };
        Returns: NearbyWaveRow[];
      };
      // ── LA BRAISE (20260919100000_braise_passage.sql, 20260919140000_
      //    braise_census.sql): the forge returns the plaintext key once;
      //    the claim is the remap and answers nothing. Both are the
      //    ether's contract (braise/wire.ts).
      forge_passage: { Args: Record<never, never>; Returns: string };
      claim_passage: { Args: { p_key: string }; Returns: undefined };
      // ── The constellations (culture/supabase.ts) — 20260905_constellation_
      //    salon.sql, 20260927110000_seed_one_law.sql, 20260907100000_daily_
      //    read_quotas.sql, 20260904103000_has_contributed.sql, 20260916120000_
      //    artifact_reports.sql, 20260917090000_salon_reseed.sql. The salons'
      //    two doors are typed with the rest: the next chantier calls them.
      seed_constellation: {
        Args: { p_seed_x: number; p_seed_y: number; p_kind?: string; p_invited?: boolean };
        Returns: SeededRow[];
      };
      contribute_line: {
        Args: { p_constellation_id: string; p_ciphertext: string; p_key: string; p_invite_token?: string | null };
        Returns: ContributeBundle | null;
      };
      peek_previous_line: { Args: { p_constellation_id: string; p_invite_token?: string | null }; Returns: SealedLine | null };
      fetch_constellations: { Args: { p_min_x: number; p_min_y: number; p_max_x: number; p_max_y: number }; Returns: ConstellationRow[] };
      read_constellation: { Args: { p_constellation_id: string }; Returns: ReadBundle | null };
      has_contributed: { Args: { p_constellation_id: string }; Returns: boolean };
      report_constellation: { Args: { p_constellation_id: string; p_reason_code: ReportReason }; Returns: boolean };
      fetch_invited_constellation: { Args: { p_token: string }; Returns: InvitedRow };
      reseed_salon_key: { Args: { p_constellation_id: string }; Returns: string };
      // ── Observatoire ── The guardian's seven RPCs
      // (lib/features/observatory), hand-written from the SQL — the args
      // as the signatures declare them, the defaults optional. The
      // answers are jsonb, void or boolean and stay `unknown`/bare: the
      // Observatory re-reads every row with suspicion
      // (observatory/metrics.ts). 20260919140000_braise_census.sql,
      // 20260916120000_artifact_reports.sql,
      // 20260917140000_vestige_sower.sql, 20260924140000_vestige_spread.sql.
      admin_fetch_metrics: { Args: { p_days?: number }; Returns: unknown };
      admin_list_constellation_reports: { Args: Record<never, never>; Returns: unknown };
      admin_retract_constellation: { Args: { p_constellation_id: string }; Returns: undefined };
      admin_list_vestige_proposals: { Args: Record<never, never>; Returns: unknown };
      // p_approve is a boolean and nothing else: the SQL reads null as a
      // discard, the typing refuses it.
      admin_decide_vestige_proposal: { Args: { p_proposal_id: string; p_approve: boolean }; Returns: boolean };
      admin_fetch_vestiges: { Args: { p_locale?: string }; Returns: unknown };
      admin_set_vestige_live: { Args: { p_id: string; p_locale?: string; p_live?: boolean }; Returns: undefined };
      // ── End of the observatoire ──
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

/** Whether the ether keeps a fragment: consume-media dissolves an object over the limit, once the read is spent. */
export function fragmentFits(sealedBytes: number, kind: 'image' | 'audio'): boolean {
  return sealedBytes <= MEDIA_LIMITS[kind];
}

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

/** What the ether lends a song door (door-preview): only an https address is a voice — a refused call, a null, anything else is silence. */
export function doorVoice(data: unknown, refused: boolean): string | null {
  if (refused || !isRow(data)) return null;
  const url = data.url;
  return typeof url === 'string' && url.startsWith('https://') ? url : null;
}

export class SupabaseEther implements EtherRepository {
  readonly client: KenosClient;

  constructor(readonly config: EtherConfig) {
    this.client = createClient<KenosDatabase>(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }

  // The attempt in flight: two hands asking at once would sign in twice —
  // two anonymous bodies for one device. The boot's reach and a landing
  // ask together, whether a salon's or a passage's (the passage lands
  // before the first gaze resolves: the claim would carry the ember to
  // the body the page then loses). One attempt at a time.
  private sessionAttempt: Promise<void> | null = null;

  /** Anonymous session: silent sign-in, one attempt; a kept one is reused. A second ask while one is in flight waits for it. */
  ensureSession(): Promise<void> {
    if (this.sessionAttempt !== null) return this.sessionAttempt;
    this.sessionAttempt = this.openSession().finally(() => {
      this.sessionAttempt = null;
    });
    return this.sessionAttempt;
  }

  private async openSession(): Promise<void> {
    try {
      const { data } = await this.client.auth.getSession();
      if (data.session !== null) return;
      const { error } = await this.client.auth.signInAnonymously();
      if (error !== null) throw error;
    } catch (cause) {
      throw etherFailure(cause);
    }
  }

  // « ÉTEINDRE CE CORPS » (PORT_WEB_V4 S11): the anonymous session dies
  // with the body. The ether is asked to revoke it; unreachable, the
  // session still leaves this device (local scope) — the newborn opens
  // another at the next start, and may launch.
  async closeSession(): Promise<void> {
    const { error } = await this.client.auth.signOut({ scope: 'global' });
    if (error !== null) await this.client.auth.signOut({ scope: 'local' });
  }

  // ── LA BRAISE (braise_repository.dart) ─────────────────────────────
  // The old body mints its ember: the 16-byte hex key, in the clear,
  // once — the ether keeps only the fingerprint, for ten minutes.
  async forgePassage(): Promise<string> {
    return forgePassageOn(braiseWireOf(this.client));
  }

  // The new body receives it: the claim IS the remap, and answers
  // nothing. Missing, wrong, expired, already claimed — all alike.
  async claimPassage(key: string): Promise<void> {
    await claimPassageOn(braiseWireOf(this.client), key);
  }

  async fetchStarMapInSector(minX: number, minY: number, maxX: number, maxY: number, maxTotal = MAX_TOTAL): Promise<Echo[]> {
    try {
      const { data, error } = await this.client.rpc('fetch_map_sector', {
        // The ether's field, not the old square (dérive 7): a thought
        // sown in the void is fetched where it stands.
        p_min_x: clamp(minX, FIELD_MIN, FIELD_MAX),
        p_min_y: clamp(minY, FIELD_MIN, FIELD_MAX),
        p_max_x: clamp(maxX, FIELD_MIN, FIELD_MAX),
        p_max_y: clamp(maxY, FIELD_MIN, FIELD_MAX),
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

      // A fragment that will not open — a broken object, a seal forged by a
      // modified client — never takes the words down with it: the read is
      // already spent (consume-media's own law). The fragment alone
      // dissolves.
      let media: EchoMedia | null = null;
      if (bundle.media != null && bundle.media_kind != null) {
        try {
          const kind = bundle.media_kind === 'IMAGE' ? 'image' : 'audio';
          const bytes = await openBytes(key, base64ToBytes(bundle.media));
          media = { kind, dataUrl: mediaDataUrl(kind, bytes), bytes: bytes.byteLength, name: '' };
        } catch {
          media = null;
        }
      }

      // The cultural door: a reference sealed under the same echo key,
      // handed only to the winner. Unparsable (forged by a modified
      // client) simply means no door — never an error, never a raw URL.
      let excerpt: Excerpt | null = null;
      if (bundle.media_ref != null && bundle.media_kind != null) {
        try {
          excerpt = excerptFromRef(new TextDecoder().decode(await openBytes(key, base64ToBytes(bundle.media_ref))));
        } catch {
          excerpt = null;
        }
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
      // The object in the bucket, when one was laid there.
      let uploadedPath: string | null = null;
      if (input.media !== null) {
        const { data: userData } = await this.client.auth.getUser();
        const userId = userData.user?.id;
        if (userId === undefined) throw new EtherError('unauthenticated');
        // The bucket holds the sealed BYTES, never their base64 text:
        // consume-media downloads the object as it lies and hands it back
        // in base64 — seen live on the local stack (30/12): a text blob
        // was stored, and no key could ever open it.
        const sealedMedia = await sealMediaBytes(bytesFromDataUrl(input.media.dataUrl), sealed.keyB64);
        // The ether weighs what it stores: the Edge dissolves a fragment
        // whose object lies over the limit — once the read is spent. The
        // seal adds twenty-eight bytes (nonce and tag): they count.
        if (!fragmentFits(sealedMedia.byteLength, input.media.kind)) throw new EtherError('invalid');
        mediaKindWire = input.media.kind === 'image' ? 'IMAGE' : 'AUDIO';
        mediaPath = `${userId}/${microsNow()}-${mediaKindWire}.bin`;
        const { error } = await this.client.storage.from('echo-media').upload(mediaPath, new Blob([sealedMedia], { type: 'application/octet-stream' }), { upsert: false });
        if (error !== null) throw error;
        uploadedPath = mediaPath;
      } else if (input.excerpt !== null) {
        // The door travels sealed under the same ephemeral key as the
        // text: a dump reveals neither the confidence nor the taste. It
        // rides in the media slot as text — consume-media hands it back
        // untouched, as `media_ref`.
        mediaKindWire = input.excerpt.kind === 'song' ? 'SONG' : 'EXCERPT';
        mediaPath = await sealBytesWithKey(new TextEncoder().encode(excerptRef(input.excerpt)), sealed.keyB64);
      }
      const launched = await this.client.rpc('launch_echo', {
        p_ciphertext: sealed.payloadB64,
        p_key: sealed.keyB64,
        p_x: clamp(input.coordX, FIELD_MIN, FIELD_MAX),
        p_y: clamp(input.coordY, FIELD_MIN, FIELD_MAX),
        p_z: clamp(input.coordZ, 0.05, 1),
        p_theme: input.theme.wire,
        p_media_kind: mediaKindWire,
        p_media_path: mediaPath,
        p_origin: input.origin,
      });
      // A refused launch leaves no sealed fragment behind: the orphan is
      // taken back at once (best effort — kenos_purge sweeps the rest).
      if (launched.error !== null && uploadedPath !== null) {
        await this.client.storage.from('echo-media').remove([uploadedPath]);
      }
      const { data, error } = launched;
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
        p_x: clamp(input.coordX, FIELD_MIN, FIELD_MAX),
        p_y: clamp(input.coordY, FIELD_MIN, FIELD_MAX),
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

  // Best-effort by contract (supabase_echo_repository.dart,
  // excerptPreviewUrl): an unconfigured ether, a cold token or a catalog
  // without a preview all keep the voice outside the void — never an
  // error surface, never a blocked reading.
  async fetchDoorPreview(trackId: string): Promise<string | null> {
    try {
      const { data, error } = await this.client.functions.invoke<unknown>('door-preview', { body: { trackId } });
      return doorVoice(data, error !== null);
    } catch {
      return null;
    }
  }
}

export function createSupabaseEther(config: EtherConfig): SupabaseEther {
  return new SupabaseEther(config);
}
