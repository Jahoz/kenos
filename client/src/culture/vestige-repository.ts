// The Vestiges — culture drifting in the void (vestige.dart,
// vestige_repository.dart, assets/vestiges.json, fetch_vestiges): a
// quote, an etymology, a haiku, a micro-history. NEVER a fake confession:
// a star is a real human thought; a vestige is culture, re-readable,
// carrying no author, no reception, no stardust — for the traveller who
// drifts alone.
//
// Two repositories, one contract — the ether's library (the Curator
// feeds it without a release, locale-aware) and the bundled JSON (the
// honest offline fallback, so the demo ether keeps its shards). The daily
// rotation is decided by the caller: the repository carries no clock.

import type { KenosClient } from '../ether/supabase';
import { VESTIGES } from '../ether/demo';
import type { VestigeShard } from '../ether/echo';
import { vestigeFromRow } from '../ether/wire';

export interface VestigeRepository {
  /** The WHOLE curated library, in the ether's order (newest first). */
  fetchAll(): Promise<VestigeShard[]>;
  /**
   * The library rides the session, not the clock (V3.58c): when the
   * anonymous session settles, whatever came back empty reloads for
   * real. The bundled library has no session to wait for.
   */
  onSessionSettled(callback: () => void): void;
}

// ── The domain (vestige.dart) ──────────────────────────────────────────

const DAY_MS = 24 * 3600 * 1000;
// The moon of favour: a shard born less than thirty days ago is ALWAYS
// adrift, and LOOKS the part — publishing must not only exist, it must
// be SEEN.
export const FRESH_DAYS = 30;

/** The kind's word in the interface — an unknown kind reads VESTIGE. */
export function kindLabel(kind: string): string {
  switch (kind) {
    case 'quote':
      return 'CITATION';
    case 'etymology':
      return 'ÉTYMOLOGIE';
    case 'haiku':
      return 'HAÏKU';
    case 'history':
      return 'HISTOIRE';
    case 'fact':
      return 'FAIT';
    default:
      return 'VESTIGE';
  }
}

// The bundled shards wear their label already (ether/demo.ts); the
// wire's word is what the domain and the reliquaire keep.
const KIND_OF_LABEL: Readonly<Record<string, string>> = Object.freeze({
  CITATION: 'quote',
  'ÉTYMOLOGIE': 'etymology',
  HAÏKU: 'haiku',
  HISTOIRE: 'history',
  FAIT: 'fact',
});

/** The wire's word behind a label — what the reliquaire keeps of a shard's kind (KeptArtifact.vestigeKind). */
export function kindOfLabel(label: string): string {
  return KIND_OF_LABEL[label] ?? label;
}

/** V3.58b — `isFresh`: born within the moon of favour. Null (the bundled canon) is timeless. Days are counted as Dart's `inDays` — truncated. */
export function isFresh(createdAt: number | null | undefined, nowMs: number): boolean {
  return createdAt !== null && createdAt !== undefined && Math.trunc((nowMs - createdAt) / DAY_MS) < FRESH_DAYS;
}

// Local midnight, as the Dart counts its days (DateTime(2026, 1, 1)).
function rotationEpochMs(): number {
  return new Date(2026, 0, 1).getTime();
}

/**
 * The daily rotation, one pure truth (V3.58): ~2/3 of the OLD library is
 * adrift on any given day, deterministically — every device sees the same
 * drifting set, and tomorrow's sky holds shards today's doesn't. But a
 * shard YOUNGER THAN A MOON is always adrift: publishing must appear the
 * same day, everywhere — the rotation curates the old library, never
 * against its publisher.
 */
export function dailyRotation(all: readonly VestigeShard[], nowMs: number): VestigeShard[] {
  const day = Math.trunc((nowMs - rotationEpochMs()) / DAY_MS);
  const visible: VestigeShard[] = [];
  for (let i = 0; i < all.length; i += 1) {
    const shard = all[i];
    if (shard === undefined) continue;
    const slot = (i + day * 5) % all.length;
    if (isFresh(shard.createdAt, nowMs) || slot < (all.length * 2) / 3) visible.push(shard);
  }
  return visible;
}

// ── The bundled library (BundledVestigeRepository) ─────────────────────

// assets/vestiges.json — the twelve shards the app bundles, timeless by
// definition (no createdAt: the offline canon).
export const BUNDLED_VESTIGES: readonly VestigeShard[] = Object.freeze(
  VESTIGES.map((shard) => Object.freeze({ id: shard.id, kind: kindOfLabel(shard.kind), text: shard.text, source: shard.source, x: shard.x, y: shard.y, createdAt: null })),
);

export class BundledVestigeRepository implements VestigeRepository {
  // The ether works without its library: the app never blocks — the
  // bundle is here, whole.
  async fetchAll(): Promise<VestigeShard[]> {
    return [...BUNDLED_VESTIGES];
  }

  onSessionSettled(): void {
    // Nothing to wait for.
  }
}

// ── The ether's library (SupabaseVestigeRepository) ────────────────────

// The slice of the production client the library speaks through —
// supabase.ts's KenosClient satisfies it (vestigeClientOf proves it at
// compile time); a fake satisfies it in the tests.
export interface VestigeClient {
  auth: {
    getSession(): PromiseLike<{ data: { session: unknown } }>;
    onAuthStateChange(callback: (event: string) => void): unknown;
  };
  rpc(fn: 'fetch_vestiges', args: { p_locale?: string }): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

/** The production client, narrowed to what the library reads of it. */
export function vestigeClientOf(client: KenosClient): VestigeClient {
  return client;
}

/** What the traveller's platform speaks, tag-shaped ('fr-FR') — the server normalizes and falls back to the French canon. */
export function platformLocale(): string {
  if (typeof navigator === 'undefined') return 'fr';
  return navigator.language.length > 0 ? navigator.language : 'fr';
}

export class SupabaseVestigeRepository implements VestigeRepository {
  readonly client: VestigeClient;

  constructor(client: VestigeClient, readonly fallback: VestigeRepository = new BundledVestigeRepository()) {
    this.client = client;
  }

  async fetchAll(): Promise<VestigeShard[]> {
    // 1. The ether's library (when a session lives).
    try {
      const { data } = await this.client.auth.getSession();
      if (data.session !== null) {
        // V3.16: the shard meets the traveler in their language (device
        // locale, e.g. 'en' or 'fr-FR'); the server falls back to the
        // French canon — the library is never empty.
        const answer = await this.client.rpc('fetch_vestiges', { p_locale: platformLocale() });
        if (answer.error === null && Array.isArray(answer.data)) {
          const shards: VestigeShard[] = [];
          for (const row of answer.data) {
            const shard = vestigeFromRow(row);
            if (shard !== null) shards.push(shard);
          }
          if (shards.length > 0) return shards;
        }
      }
    } catch {
      // The ether's library is a guest: if it is unreachable, the bundle
      // carries the culture — silently.
    }
    // 2. The bundled library (offline, no session, always honest).
    return this.fallback.fetchAll();
  }

  onSessionSettled(callback: () => void): void {
    this.client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') callback();
    });
  }
}

/** Supabase when configured, the bundled canon otherwise (vestigeRepositoryProvider). */
export function createVestigeRepository(client: VestigeClient | null): VestigeRepository {
  return client === null ? new BundledVestigeRepository() : new SupabaseVestigeRepository(client);
}
