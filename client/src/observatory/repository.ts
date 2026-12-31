// Guardian access to the Observatory (lib/features/observatory/data/
// admin_repository.dart): the contract shared by the production path and
// the demo path — sign in, sign out, read the contentless aggregates,
// the guardian's one gesture, the Shard Sower's levers. The credentials
// belong to the ONE guardian account (supabase/snippets/
// create_guardian.sql). The session lives in memory only: nothing
// persists on the device, ever.
//
// The session's life is the Dart's own, written true here (its comment
// said it « closes with the screen » — it never did): it stays as long
// as the tab does. FERMER LE SEUIL closes it, a KENOS_FORBIDDEN closes
// it, the tab's death closes it; leaving by the address bar or by VOIR
// DANS LE CIEL closes nothing. There is nothing on disk to purge.

import type { EtherEnv } from '../ether/service';
import { DemoGuardianRepository, type DemoGuardianOptions } from './demo-repository';
import { GuardianError, authFailure, fieldOf, guardianFailure, httpStatusOf, roadFailed } from './errors';
import {
  libraryFromJson,
  metricsFromJson,
  proposalsFromJson,
  reportsFromJson,
  sowResultFromJson,
  type AdminMetrics,
  type ConstellationReportSummary,
  type SowResult,
  type VestigeLibraryEntry,
  type VestigeProposal,
} from './metrics';

export interface GuardianRepository {
  /** True while a guardian session is held in memory. */
  readonly isSignedIn: boolean;
  /** Throws GuardianError('invalidCredentials') on refused words, ('unreachable') on a dead road. */
  signIn(email: string, password: string): Promise<void>;
  /** Closes the session — the anonymous celestial session, if any, is a different client and is never touched. */
  signOut(): Promise<void>;
  /** Throws GuardianError('forbidden') if the session lost its rank. */
  fetchMetrics(days?: number): Promise<AdminMetrics>;
  /** The artifact guard: the reported public artifacts, metadata only — never a text. */
  fetchConstellationReports(): Promise<ConstellationReportSummary[]>;
  /** Sends an artifact back to the void: lines and reports leave with it (cascade). The guardian's only moderation gesture — never automatic, never a threshold. */
  retractConstellation(constellationId: string): Promise<void>;
  /** The Shard Sower: the shards awaiting taste, newest first. */
  fetchVestigeProposals(): Promise<VestigeProposal[]>;
  /** True when the proposal existed and was decided. Publishing moves the shard into the library. `approve` is always explicit — the typing refuses null, which the SQL would read as a discard. */
  decideVestigeProposal(proposalId: string, approve: boolean): Promise<boolean>;
  fetchVestigeLibrary(): Promise<VestigeLibraryEntry[]>;
  setVestigeLive(id: string, live: boolean): Promise<void>;
  /** The sowing pass: the AI's two passes live server-side; the survivors land as proposals for the human gate. */
  sowVestiges(count: number, theme: string): Promise<SowResult>;
}

// ── The door ────────────────────────────────────────────────────────────

/**
 * The narrow door the repository speaks through — supabase-js's client
 * satisfies it (guardian-client.ts proves it at compile time); a fake
 * satisfies it in the tests. Every answer is `unknown` here: the
 * repository re-reads each one (metrics.ts).
 */
export interface GuardianDoor {
  readonly auth: {
    getSession(): PromiseLike<{ data: { session: unknown } }>;
    signInWithPassword(credentials: { email: string; password: string }): PromiseLike<{ data: unknown; error: unknown }>;
    signOut(): PromiseLike<{ error: unknown }>;
  };
  fetchMetrics(days: number): PromiseLike<{ data: unknown; error: unknown }>;
  listConstellationReports(): PromiseLike<{ data: unknown; error: unknown }>;
  retractConstellation(id: string): PromiseLike<{ data: unknown; error: unknown }>;
  listVestigeProposals(): PromiseLike<{ data: unknown; error: unknown }>;
  decideVestigeProposal(id: string, approve: boolean): PromiseLike<{ data: unknown; error: unknown }>;
  fetchVestiges(): PromiseLike<{ data: unknown; error: unknown }>;
  setVestigeLive(id: string, live: boolean): PromiseLike<{ data: unknown; error: unknown }>;
  sowVestiges(count: number, theme: string): PromiseLike<{ data: unknown; error: unknown }>;
}

type Answer = PromiseLike<{ data: unknown; error: unknown }>;

function hasSession(data: unknown): boolean {
  return fieldOf(data, 'session') !== null && fieldOf(data, 'session') !== undefined;
}

/**
 * The production path: a SECOND, dedicated Supabase client's door. The
 * repository keeps one fact of its own — whether a session is held —
 * and reads everything else through the door, with suspicion.
 */
export class SupabaseGuardianRepository implements GuardianRepository {
  private signedIn = false;

  constructor(readonly door: GuardianDoor) {}

  get isSignedIn(): boolean {
    return this.signedIn;
  }

  async signIn(email: string, password: string): Promise<void> {
    try {
      const { data, error } = await this.door.auth.signInWithPassword({ email, password });
      if (error !== null) throw error;
      // gotrue answers a session or an error; a neither is a road that lied.
      if (!hasSession(data)) throw new Error('The threshold answered no session.');
      this.signedIn = true;
    } catch (cause) {
      throw authFailure(cause);
    }
  }

  async signOut(): Promise<void> {
    // The session leaves this client before the ether is asked: a dead
    // session is closed all the same, and an unreachable one never
    // keeps the threshold waiting.
    this.signedIn = false;
    try {
      await this.door.auth.signOut();
    } catch {
      // Nothing to insist on (supabase_admin_repository.dart).
    }
  }

  // No session, no call. Then one call, its error read by its code and
  // its message — never by the HTTP status.
  private async call(run: () => Answer): Promise<unknown> {
    if (!this.signedIn) throw new GuardianError('noSession');
    try {
      const { data, error } = await run();
      if (error !== null) throw error;
      return data;
    } catch (cause) {
      throw guardianFailure(cause);
    }
  }

  async fetchMetrics(days = 30): Promise<AdminMetrics> {
    return metricsFromJson(await this.call(() => this.door.fetchMetrics(days)));
  }

  async fetchConstellationReports(): Promise<ConstellationReportSummary[]> {
    return reportsFromJson(await this.call(() => this.door.listConstellationReports()));
  }

  async retractConstellation(constellationId: string): Promise<void> {
    await this.call(() => this.door.retractConstellation(constellationId));
  }

  async fetchVestigeProposals(): Promise<VestigeProposal[]> {
    return proposalsFromJson(await this.call(() => this.door.listVestigeProposals()));
  }

  async decideVestigeProposal(proposalId: string, approve: boolean): Promise<boolean> {
    const decided = await this.call(() => this.door.decideVestigeProposal(proposalId, approve));
    return decided === true;
  }

  async fetchVestigeLibrary(): Promise<VestigeLibraryEntry[]> {
    // The French canon, as the Dart asked it (admin_fetch_vestiges'
    // own default locale).
    return libraryFromJson(await this.call(() => this.door.fetchVestiges()));
  }

  async setVestigeLive(id: string, live: boolean): Promise<void> {
    await this.call(() => this.door.setVestigeLive(id, live));
  }

  // The sowing pass never throws the engine's refusal: the Edge answers
  // honestly even failing, and each reason has its word on the screen.
  // Only a dead road and a lost session throw — they are not the
  // engine's to say.
  async sowVestiges(count: number, theme: string): Promise<SowResult> {
    if (!this.signedIn) throw new GuardianError('noSession');
    try {
      const { data, error } = await this.door.sowVestiges(count, theme);
      if (error === null) return sowResultFromJson(data);
      if (roadFailed(error)) throw new GuardianError('unreachable');
      const status = httpStatusOf(error);
      // The Edge's own door (withSupabase, auth: "user"): without a
      // session it answers 401; a 403, the ether sees no guardian.
      if (status === 401) throw new GuardianError('unauthenticated');
      if (status === 403) throw new GuardianError('forbidden');
      return sowResultFromJson(null);
    } catch (cause) {
      throw guardianFailure(cause);
    }
  }
}

/**
 * The guardian's repository follows the ether's own branch
 * (admin_providers.dart): the production one when the page has an
 * ether, the demo's otherwise. The module the ether needs is the module
 * it loads — the demo never pays for the client library (ether/
 * service.ts's own rule).
 */
export async function openGuardianRepository(config: EtherEnv | null, demo: DemoGuardianOptions = {}): Promise<GuardianRepository> {
  if (config !== null) {
    const { createGuardianRepository } = await import('./guardian-client');
    return createGuardianRepository(config);
  }
  return new DemoGuardianRepository(demo);
}
