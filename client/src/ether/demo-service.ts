// The offline ether (lib/features/echo/data/local_echo_repository.dart):
// without credentials the page keeps the product's whole loop, with the
// backend's exact semantics (ADR-005) — the same latency, the same
// atomic read, the same culling, the same one-shot trace, the same
// reception simulation. The demo's confidences are sealed at the seed
// and opened at the interception, as the product's demo does: the key
// is exchanged at the read, and only the single winner decrypts.

import { clamp, FIELD_MAX, FIELD_MIN, StableRandom } from '../sky/laws';
import type { EchoTheme } from '../sky/tokens';
import { randomBytes } from './bytes';
import { DEMO_TRACES, buildDemoEther, type DemoEther as DemoSky } from './demo';
import type { Echo } from './echo';
import type { ConsumedEcho, EtherRepository, Reception, ReboundInput, SendEchoInput } from './repository';
import { cull, MAX_TOTAL } from './sector-grid';
import { open, seal, type SealedEchoContent } from './seal';
import { EtherError } from './wire';

// local_echo_repository.dart: the latency the real ether pays.
export const DEMO_LATENCY_MS = 450;
// The reception simulation: not every stranger leaves a trace — silence
// is also an answer.
export const RECEPTION_MIN_S = 12;
export const RECEPTION_SPAN_S = 18;
export const RECEPTION_REPLY_CHANCE = 0.65;
// The reader's phoenix window: the lineage burns with the decision.
export const REBOUND_WINDOW_MS = 10 * 60 * 1000;
// local_echo_store.dart: the demo's receptions, kept on the device.
export const RECEPTIONS_KEY = 'kenos.receptions';

export interface DemoSkyOptions {
  readonly nowMs?: () => number;
  readonly latencyMs?: number;
  // Where the receptions are kept; null or absent keeps them in memory.
  readonly storage?: Storage | null;
  readonly seed?: number;
  readonly scenery?: Parameters<typeof buildDemoEther>[2];
  readonly simulateReceptions?: boolean;
  // A signal just landed for one of the author's echoes.
  readonly onReception?: (reception: Reception) => void;
}

interface Lineage {
  readonly momentum: number;
  readonly theme: EchoTheme;
  readonly text: string;
  readonly consumedAt: number;
}

interface KeptReception {
  readonly echo_id: string;
  readonly read_at: string;
  readonly drift_seconds: number;
  readonly reply_text: string | null;
  readonly seen: boolean;
}

function uuid(): string {
  const bytes = randomBytes(16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export class DemoEther implements EtherRepository {
  readonly sky: DemoSky;
  private readonly nowMs: () => number;
  private readonly latencyMs: number;
  private readonly storage: Storage | null;
  private readonly simulateReceptions: boolean;
  private readonly onReception: ((reception: Reception) => void) | undefined;
  private readonly rng: StableRandom;
  private readonly sealed = new Map<string, SealedEchoContent>();
  private readonly consumed = new Set<string>();
  private readonly lineages = new Map<string, Lineage>();
  private readonly origins = new Map<string, string>();
  private readonly reported = new Set<string>();
  private readonly seen = new Set<string>();
  private receptions: KeptReception[] = [];
  // LA BRAISE: the demo's one live ember, in this page's memory — null
  // when none is forged, and again once it is claimed.
  private ember: string | null = null;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(options: DemoSkyOptions, sky: DemoSky) {
    this.sky = sky;
    this.nowMs = options.nowMs ?? (() => Date.now());
    this.latencyMs = options.latencyMs ?? DEMO_LATENCY_MS;
    this.storage = options.storage ?? null;
    this.simulateReceptions = options.simulateReceptions ?? true;
    this.onReception = options.onReception;
    this.rng = new StableRandom(options.seed ?? 7);
  }

  /** The demo ether's confidences are sealed before the first gaze. */
  static async open(options: DemoSkyOptions = {}): Promise<DemoEther> {
    const nowMs = options.nowMs ?? (() => Date.now());
    const sky = buildDemoEther(nowMs(), options.seed ?? 7, options.scenery);
    const ether = new DemoEther(options, sky);
    await Promise.all(
      sky.echoes.map(async (echo) => {
        if (echo.text !== null) ether.sealed.set(echo.id, await seal(echo.text));
        if (echo.origin.length > 0) ether.origins.set(echo.id, echo.origin);
      }),
    );
    // Sealed, the confidences leave the map's objects for good: what the
    // sky reads carries no text, as on the real ether.
    sky.echoes.splice(0, sky.echoes.length, ...sky.echoes.map((echo) => ({ ...echo, text: null })));
    ether.loadReceptions();
    return ether;
  }

  private loadReceptions(): void {
    if (this.storage === null) return;
    try {
      const raw = this.storage.getItem(RECEPTIONS_KEY);
      if (raw === null) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      this.receptions = parsed.filter(
        (row): row is KeptReception =>
          typeof row === 'object' && row !== null && typeof (row as KeptReception).echo_id === 'string',
      );
      for (const row of this.receptions) {
        if (row.seen) this.seen.add(row.echo_id);
      }
    } catch {
      // A corrupt page starts over — the demo's signals are scenery.
    }
  }

  private persist(): void {
    if (this.storage === null) return;
    try {
      this.storage.setItem(RECEPTIONS_KEY, JSON.stringify(this.receptions));
    } catch {
      // A full or forbidden storage: the signals live in memory for this page.
    }
  }

  private wait(): Promise<void> {
    if (this.latencyMs <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      const handle = setTimeout(() => {
        this.timers.delete(handle);
        resolve();
      }, this.latencyMs);
      this.timers.add(handle);
    });
  }

  // The demo has no session to open: the page is already home.
  async ensureSession(): Promise<void> {}

  async fetchStarMapInSector(minX: number, minY: number, maxX: number, maxY: number, maxTotal = MAX_TOTAL): Promise<Echo[]> {
    await this.wait();
    const visible = this.sky.echoes.filter(
      (echo) =>
        !this.consumed.has(echo.id) && echo.coordX >= minX && echo.coordX <= maxX && echo.coordY >= minY && echo.coordY <= maxY,
    );
    // Same culling as the backend RPC: the demo ether stays a galaxy,
    // never a scrollable feed.
    return cull(visible, maxTotal);
  }

  async consumeEcho(id: string): Promise<ConsumedEcho | null> {
    const echo = this.sky.echoes.find((light) => light.id === id);
    const sealedEcho = this.sealed.get(id);
    if (echo === undefined || sealedEcho === undefined || this.consumed.has(id)) {
      await this.wait();
      return null;
    }
    // Latency BEFORE the lock: two simultaneous consumers cannot both
    // win — the second one finds the row already destroyed.
    await this.wait();
    if (this.consumed.has(id)) return null;
    this.consumed.add(id);
    // The key is exchanged at interception: decryption happens here,
    // only for the single winner.
    const text = await open(sealedEcho.keyB64, sealedEcho.payloadB64);
    this.lineages.set(id, { momentum: echo.momentum, theme: echo.theme, text, consumedAt: this.nowMs() });
    return {
      text,
      media: echo.media,
      excerpt: echo.excerpt,
      momentum: echo.momentum,
      origin: this.origins.get(id) ?? null,
    };
  }

  async sendEcho(input: SendEchoInput): Promise<Echo> {
    await this.wait();
    // The ether's media slot is single: fragment XOR door.
    if (input.media !== null && input.excerpt !== null) throw new EtherError('invalid');
    const id = uuid();
    if (input.origin.length > 0) this.origins.set(id, input.origin);
    const echo: Echo = {
      id,
      text: null,
      coordX: clamp(input.coordX, FIELD_MIN, FIELD_MAX),
      coordY: clamp(input.coordY, FIELD_MIN, FIELD_MAX),
      coordZ: clamp(input.coordZ, 0.05, 1),
      theme: input.theme,
      createdAt: this.nowMs(),
      momentum: 0,
      parentId: null,
      // The sealed echo carries the attachment's KIND (metadata for the
      // map) but never the attachment itself — the author loses it too.
      isMine: true,
      excerpt: null,
      origin: '',
      media: null,
    };
    if (this.simulateReceptions) this.scheduleReception(id);
    return echo;
  }

  private scheduleReception(echoId: string): void {
    const delayS = RECEPTION_MIN_S + Math.floor(this.rng.next() * RECEPTION_SPAN_S);
    const reply = this.rng.next() < RECEPTION_REPLY_CHANCE ? (DEMO_TRACES[Math.floor(this.rng.next() * DEMO_TRACES.length)] ?? null) : null;
    const handle = setTimeout(() => {
      this.timers.delete(handle);
      void this.deliverReception(echoId, reply);
    }, delayS * 1000);
    this.timers.add(handle);
  }

  /** Test and demo hook: deliver a reception at once. */
  async deliverReception(echoId: string, reply: string | null = null): Promise<void> {
    const driftSeconds = 2 * 3600 + Math.floor(this.rng.next() * 70 * 3600);
    const readAt = this.nowMs();
    const kept: KeptReception = { echo_id: echoId, read_at: new Date(readAt).toISOString(), drift_seconds: driftSeconds, reply_text: reply, seen: false };
    this.receptions.unshift(kept);
    this.persist();
    this.onReception?.({ echoId, readAt, driftSeconds, reply });
  }

  async reboundEcho(input: ReboundInput): Promise<Echo> {
    await this.wait();
    const lineage = this.lineages.get(input.sourceId);
    // Only the reader, within the ten-minute window, once.
    if (lineage === undefined || lineage.momentum !== input.parentMomentum || lineage.consumedAt < this.nowMs() - REBOUND_WINDOW_MS) {
      throw new EtherError('invalid');
    }
    // The phoenix is sealed fresh: a new ephemeral key, for one new receiver.
    const id = uuid();
    this.sealed.set(id, await seal(input.text));
    const origin = this.origins.get(input.sourceId);
    if (origin !== undefined) this.origins.set(id, origin);
    const echo: Echo = {
      id,
      text: null,
      coordX: clamp(input.coordX, FIELD_MIN, FIELD_MAX),
      coordY: clamp(input.coordY, FIELD_MIN, FIELD_MAX),
      coordZ: clamp(input.coordZ, 0.05, 1),
      // The phoenix inherits its parent's color: the comet keeps its hue.
      theme: lineage.theme,
      createdAt: this.nowMs(),
      momentum: lineage.momentum + 1,
      parentId: input.sourceId,
      isMine: true,
      excerpt: null,
      origin: '',
      media: null,
    };
    // In the demo the reborn echo joins the sky: a stranger may read it.
    this.sky.echoes.push(echo);
    // One rebound, once: the lineage burns with the decision.
    this.lineages.delete(input.sourceId);
    return echo;
  }

  async leaveTrace(echoId: string, text: string): Promise<boolean> {
    await this.wait();
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > 140) throw new EtherError('invalid');
    // In demo mode, traces left on the seeded ether vanish into the void.
    return true;
  }

  async reportEcho(echoId: string): Promise<boolean> {
    await this.wait();
    if (!this.consumed.has(echoId)) throw new EtherError('rateLimit');
    if (this.reported.has(echoId)) return false;
    this.reported.add(echoId);
    return true;
  }

  async fetchReceptions(): Promise<Reception[]> {
    await this.wait();
    // Mirror the server: only unseen receptions come back.
    return this.receptions
      .filter((row) => !this.seen.has(row.echo_id))
      .map((row) => ({ echoId: row.echo_id, readAt: Date.parse(row.read_at), driftSeconds: row.drift_seconds, reply: row.reply_text }));
  }

  async burnReception(echoId: string): Promise<void> {
    const index = this.receptions.findIndex((row) => row.echo_id === echoId);
    if (index === -1) return;
    this.seen.add(echoId);
    const row = this.receptions[index];
    if (row !== undefined) this.receptions[index] = { ...row, seen: true };
    this.persist();
  }

  // The demo ether lends no voice: a song keeps its door alone.
  async fetchDoorPreview(): Promise<string | null> {
    await this.wait();
    return null;
  }

  // The demo has no session: an extinguished body leaves nothing open.
  async closeSession(): Promise<void> {}

  // ── LA BRAISE (LocalBraiseRepository) ──────────────────────────────
  // The ember lives in this page's memory: same grammar, same silences
  // as the ether's. Forged once, claimed once, replay refused; forging
  // again kills the previous link. No TTL and no remap — there is no
  // ether here to remap, and the product's demo keeps none either.
  async forgePassage(): Promise<string> {
    const key = [...randomBytes(16)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    this.ember = key;
    return key;
  }

  // Wrong and expired look alike — the ember says nothing about which
  // body held it: the server's own silence, KENOS_PASSAGE_UNKNOWN.
  async claimPassage(key: string): Promise<void> {
    if (this.ember === null || key !== this.ember) throw new EtherError('passageUnknown');
    this.ember = null;
  }

  /** The page goes away: the simulation's timers go with it. */
  dispose(): void {
    for (const handle of this.timers) clearTimeout(handle);
    this.timers.clear();
  }
}

export async function createDemoEther(options: DemoSkyOptions = {}): Promise<DemoEther> {
  return DemoEther.open(options);
}
