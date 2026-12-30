// The ether's contract (lib/features/echo/data/echo_repository.dart): two
// implementations, one law — the production ether (supabase.ts) and the
// offline demo (demo-service.ts), identical in semantics (ADR-005).

import type { EchoTheme } from '../sky/tokens';
import type { ReportReason } from '../guards/report';
import type { Echo, EchoMedia } from './echo';
import type { Excerpt } from './excerpt';

/** Result of an atomic interception. Neither value appears on the map. */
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
  // At most ONE attachment: a binary media fragment OR a cultural excerpt
  // door — the ether's media slot is single.
  readonly media: EchoMedia | null;
  readonly excerpt: Excerpt | null;
  // The shore's name the author chose to attach, revealed only to the
  // single reader — '' keeps the light unnamed.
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

/** A signal: one of the author's echoes was read (reception.dart). */
export interface Reception {
  readonly echoId: string;
  readonly readAt: number;
  readonly driftSeconds: number;
  readonly reply: string | null;
}

export interface EtherRepository {
  // The production ether's anonymous session: silent sign-in, one
  // attempt at boot, a kept one reused. The demo has none to open.
  ensureSession(): Promise<void>;
  /** Stellar map metadata — never the text — for a normalized rect, sector-culled (8×8 grid, newest per sector, capped total). */
  fetchStarMapInSector(minX: number, minY: number, maxX: number, maxY: number, maxTotal?: number): Promise<Echo[]>;
  /** Atomic consumption: the content to the winner, null if the echo was just intercepted elsewhere — or if its seal is dead. */
  consumeEcho(id: string): Promise<ConsumedEcho | null>;
  /** Seals and launches an echo into the ether. Returns the created echo — without text: even its author never reads it again. */
  sendEcho(input: SendEchoInput): Promise<Echo>;
  /** The Sling-Shot (phoenix): re-seal the just-read text and give it velocity — only the reader, within the ten-minute window. */
  reboundEcho(input: ReboundInput): Promise<Echo>;
  /** The reader's one-line trace. False if a trace was already left (one shot, no edit). */
  leaveTrace(echoId: string, text: string): Promise<boolean>;
  /** One contentless moderation report for an echo. */
  reportEcho(echoId: string, reason: ReportReason): Promise<boolean>;
  /** The author's unseen receptions (view = burn). */
  fetchReceptions(): Promise<Reception[]>;
  /** Marks a reception as seen — the signal itself burns. */
  burnReception(echoId: string): Promise<void>;
  /** A song door's borrowed voice: the URL of a thirty-second preview when the ether lends one. Null — never an error — keeps the voice outside the void. */
  fetchDoorPreview(trackId: string): Promise<string | null>;
  /** « ÉTEINDRE CE CORPS » (PORT_WEB_V4 S11): the anonymous session dies with the body. Optional — the demo has none to close. */
  closeSession?(): Promise<void>;
  // ── LA BRAISE (braise_repository.dart) ─────────────────────────────
  /** The old body mints its one-shot ember: the 16-byte hex passage key, in the clear, once. Refuses with KENOS_BRAISE_PASSED on a body that already transmitted. */
  forgePassage(): Promise<string>;
  /** The new body receives the ember — the claim IS the remap, and answers nothing. Refuses with KENOS_PASSAGE_UNKNOWN (missing, wrong, expired or self-addressed — alike, by design) or KENOS_BRAISE_PASSED. */
  claimPassage(key: string): Promise<void>;
}
