// Demo path: the Observatory, offline, with the exact backend semantics
// (lib/features/observatory/data/local_admin_repository.dart). Any
// non-empty pair of credentials opens the threshold — there is nothing
// real to guard — and the shapes shown are a deterministic, plausible
// sky.
//
// The port's demo is iso-semantic all the way (docs/PORT_WEB_V4.md,
// S13). The Dart left five counters at zero by omission — the series'
// salons_seeded, corpses_reported, corpses_retracted and
// vestiges_published, and the live vestige_proposals_pending — while its
// own shelves held two proposals, a library and two reported artifacts.
// Here each of them derives from the demo's own data, and moves with the
// guardian's gestures, as the server's would.

import { GuardianError } from './errors';
import type { AdminMetrics, ConstellationReportSummary, DailyPoint, SowResult, VestigeLibraryEntry, VestigeProposal } from './metrics';
import type { GuardianRepository } from './repository';

export interface DemoGuardianOptions {
  readonly now?: (() => number) | undefined;
  /** The one latency every call pays — absent, each call keeps the Dart's own. */
  readonly latencyMs?: number | undefined;
}

const DAY_MS = 24 * 3600 * 1000;

// Dart's num.round: away from zero when two integers are as close.
function dartRound(value: number): number {
  return value < 0 ? Math.ceil(value - 0.5) : Math.floor(value + 0.5);
}

function dayStamp(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Calendar days, as the Dart's Duration subtracts them on a local clock.
function daysAgo(nowMs: number, days: number): Date {
  const now = new Date(nowMs);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
}

function startOfDay(nowMs: number): number {
  const now = new Date(nowMs);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** A `YYYY-MM-DD` stamp as a local date; null when it is not one. */
function parseDay(stamp: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(stamp);
  if (match === null) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime();
}

/** How many whole days `at` lies before `now` (negative when it does not). */
function dayDistance(nowMs: number, at: number): number {
  return Math.round((startOfDay(nowMs) - startOfDay(at)) / DAY_MS);
}

export class DemoGuardianRepository implements GuardianRepository {
  private signedIn = false;
  private readonly now: () => number;
  private readonly latencyMs: number | undefined;
  // The Shard Sower's demo shelves.
  private readonly proposals: VestigeProposal[] = [];
  private readonly library: VestigeLibraryEntry[] = [];
  private readonly reports: ConstellationReportSummary[] = [];
  // S13 — corpses_reported: every hand the demo's artifacts carry, on
  // the day it reported (a snapshot: a retraction takes the artifact
  // and its reports away, not the count the register kept).
  private readonly reportedByDay: number[] = [];
  // S13 — corpses_retracted: the retraction is the guardian's gesture,
  // and the server counts it on the day it happens.
  private retractionsToday = 0;
  private sowCount = 0;

  constructor(options: DemoGuardianOptions = {}) {
    this.now = options.now ?? Date.now;
    this.latencyMs = options.latencyMs;
    const now = this.now();
    const today = dayStamp(new Date(now));
    this.proposals.push(
      {
        id: 'demo-proposal-1',
        kind: 'fact',
        text: "La lumière du Soleil met huit minutes pour nous atteindre — distance appelée unité astronomique.",
        source: 'astronomie',
        theme: 'astronomie',
        proposedAt: `${today} 08:12`,
      },
      {
        id: 'demo-proposal-2',
        kind: 'etymology',
        text: "COSMOS — du grec κόσμος, « ordre, parure ». L'univers n'est pas chaos : un tissu où chaque poussière chante l'harmonie.",
        source: 'grec ancien',
        theme: 'astronomie',
        proposedAt: `${today} 08:12`,
      },
    );
    // Two shards in the library, one retired — each dated from today,
    // so the series' vestiges_published can be read off the shelf.
    this.library.push(
      {
        id: 'demo-vestige-1',
        kind: 'haiku',
        text: "Poussière d'étoile / un grain sur l'aile d'une nuit / et le temps s'efface.",
        source: 'kenos',
        live: true,
        createdOn: dayStamp(daysAgo(now, 12)),
      },
      {
        id: 'demo-vestige-2',
        kind: 'fact',
        text: "Nuage de Magellan : galaxie naine visible à l'œil nu, mais sa lumière met 163 000 ans à nous parvenir.",
        source: 'astronomie',
        live: false,
        createdOn: dayStamp(daysAgo(now, 27)),
      },
    );
    // A deterministic pair of flagged artifacts, shaped like the
    // ether's answer (metadata only, never a text): three hands three
    // hours ago, one hand two days ago. Retraction really removes: the
    // demo keeps the gesture honest.
    this.reports.push(
      {
        constellationId: 'demo-report-1',
        reportCount: 3,
        latestReason: 'INAPPROPRIATE',
        kind: 'POEM',
        isCurated: false,
        seedX: 0.42,
        seedY: 0.37,
        moonDaysLeft: 24,
        latestReportedAt: now - 3 * 3600 * 1000,
      },
      {
        constellationId: 'demo-report-2',
        reportCount: 1,
        latestReason: 'OTHER',
        kind: 'MELODY',
        isCurated: true,
        seedX: 0.68,
        seedY: 0.61,
        moonDaysLeft: 11,
        latestReportedAt: now - 2 * DAY_MS,
      },
    );
    for (const report of this.reports) {
      if (report.latestReportedAt === null) continue;
      const index = dayDistance(now, report.latestReportedAt);
      if (index < 0) continue;
      this.reportedByDay[index] = (this.reportedByDay[index] ?? 0) + report.reportCount;
    }
  }

  get isSignedIn(): boolean {
    return this.signedIn;
  }

  // The Dart's own latency per call (Future.delayed), or the one the
  // page asked for — zero in the tests.
  private pause(ms: number): Promise<void> {
    const wait = this.latencyMs ?? ms;
    if (wait <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      setTimeout(resolve, wait);
    });
  }

  async signIn(email: string, password: string): Promise<void> {
    if (email.trim().length === 0 || password.length === 0) throw new GuardianError('invalidCredentials');
    await this.pause(350);
    this.signedIn = true;
  }

  async signOut(): Promise<void> {
    this.signedIn = false;
  }

  async fetchConstellationReports(): Promise<ConstellationReportSummary[]> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(300);
    return [...this.reports];
  }

  // An unknown artifact says « introuvable », as the server's
  // KENOS_NOT_FOUND does — never « interdit » (the Dart's demo confused
  // the two).
  async retractConstellation(constellationId: string): Promise<void> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(300);
    const index = this.reports.findIndex((report) => report.constellationId === constellationId);
    if (index < 0) throw new GuardianError('notFound');
    this.reports.splice(index, 1);
    this.retractionsToday += 1;
  }

  async fetchVestigeProposals(): Promise<VestigeProposal[]> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(200);
    return [...this.proposals];
  }

  // Publishing moves the shard into the library under its own id,
  // stamped today — as admin_decide_vestige_proposal inserts it with
  // created_at = now(); the decision consumes the proposal, and deciding
  // again is KENOS_NOT_FOUND.
  async decideVestigeProposal(proposalId: string, approve: boolean): Promise<boolean> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(250);
    const index = this.proposals.findIndex((proposal) => proposal.id === proposalId);
    if (index < 0) throw new GuardianError('notFound');
    const [proposal] = this.proposals.splice(index, 1);
    if (approve && proposal !== undefined) {
      this.library.unshift({ id: proposal.id, kind: proposal.kind, text: proposal.text, source: proposal.source, live: true, createdOn: dayStamp(new Date(this.now())) });
    }
    return true;
  }

  async fetchVestigeLibrary(): Promise<VestigeLibraryEntry[]> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(200);
    return [...this.library];
  }

  async setVestigeLive(id: string, live: boolean): Promise<void> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(200);
    const index = this.library.findIndex((entry) => entry.id === id);
    if (index < 0) throw new GuardianError('notFound');
    const entry = this.library[index];
    if (entry !== undefined) this.library[index] = { ...entry, live };
  }

  // The demo sows a canned shard per pass — the loop is real (the
  // proposal awaits taste), the engine is not: nothing vouches for it.
  async sowVestiges(count: number, theme: string): Promise<SowResult> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(900);
    this.sowCount += 1;
    this.proposals.unshift({
      id: `demo-sow-${this.sowCount}`,
      kind: 'haiku',
      text: 'Une lumière passe / elle ne demande personne / le vide la regarde.',
      source: 'kenos',
      theme,
      proposedAt: dayStamp(new Date(this.now())),
    });
    return { sown: 1, generated: count, reason: 'demo', detail: null, verified: false };
  }

  // S13 — vestiges_published: one count on the day each shard of the
  // shelf was published, the ones the guardian just published included.
  private publishedByDay(nowMs: number): number[] {
    const out: number[] = [];
    for (const entry of this.library) {
      const at = parseDay(entry.createdOn);
      if (at === null) continue;
      const index = dayDistance(nowMs, at);
      if (index < 0) continue;
      out[index] = (out[index] ?? 0) + 1;
    }
    return out;
  }

  async fetchMetrics(days = 30): Promise<AdminMetrics> {
    if (!this.signedIn) throw new GuardianError('noSession');
    await this.pause(500);
    const now = this.now();
    const published = this.publishedByDay(now);

    const series: DailyPoint[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const date = daysAgo(now, i);
      // Deterministic pseudo-sky: gentle growth, weekend lulls, a
      // spike last Thursday — the same sky on every demo run.
      const noise = Math.sin(i * 1.7) * 3 + Math.sin(i * 0.31) * 2;
      const weekday = date.getDay();
      const lull = weekday === 0 || weekday === 6 ? -4 : 0;
      const spike = i === 4 ? 9 : 0;
      const launched = Math.max(0, dartRound(18 + (days - i) * 0.4 + noise + lull + spike));
      const consumed = Math.max(0, launched - 2 - dartRound(noise / 2));
      const corpsesSeeded = Math.max(0, Math.trunc(dartRound(3 + noise / 2) / 2));
      series.push({
        day: dayStamp(date),
        launched,
        consumed,
        rebound: Math.max(0, dartRound(consumed * 0.14)),
        traces: Math.max(0, dartRound(consumed * 0.27)),
        reports: i % 9 === 0 ? 1 : 0,
        corpsesSeeded,
        corpsesClosed: Math.max(0, Math.trunc(dartRound(2 + noise / 3) / 2)),
        lines: 9 + Math.trunc(dartRound(noise) / 2),
        newUsers: 4 + ((i * 7) % 5),
        activeReaders: 6 + ((i * 13) % 7),
        // S13 — a salon counts twice by design (seed_one_law.sql:
        // corpse_seeded AND salon_seeded), so a salon never exceeds
        // the rings its day sowed.
        salonsSeeded: corpsesSeeded >= 2 && i % 3 === 0 ? 1 : 0,
        corpsesReported: this.reportedByDay[i] ?? 0,
        corpsesRetracted: i === 0 ? this.retractionsToday : 0,
        vestigesPublished: published[i] ?? 0,
        // A hand-over now and then — never on the last two days, so
        // the live pending count stays honest to the demo's story.
        braisesPassed: i > 1 && i % 6 === 2 ? 1 : 0,
      });
    }

    // Demo sector pressure: a deterministic scatter (tiny LCG), not an
    // arithmetic lattice — the sky never draws visible grid lines. The
    // product's integers are 64 bits wide: imul keeps the low 31 bits
    // exact where a double would lose them.
    let seed = 42;
    const draw = (): number => {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      return seed;
    };

    // The census: the same drifting sky, split with deterministic
    // honesty — the ages, the kinds and the themes each sum to the
    // drift, exactly the server's shapes.
    const last = series[series.length - 1];
    const drifting = (last === undefined ? 0 : last.launched) * 7;
    const fresh = Math.round(drifting * 0.55);
    const week = Math.round(drifting * 0.3);
    const tealShare = Math.round(drifting * 0.55);
    const indigoShare = Math.round(drifting * 0.3);

    return {
      series,
      live: {
        echoesDrifting: drifting,
        usersTotal: 412,
        constellationsOpen: 14,
        constellationsClosed: 26,
        // S13 — the shelves' own counts: two proposals await, and the
        // living shards are the library's (one of two at the opening —
        // the other is retired), never a number the shelf contradicts.
        salonsOpen: 2,
        vestigesLive: this.library.filter((entry) => entry.live).length,
        vestigeProposalsPending: this.proposals.length,
        reportsOpen: 3,
        constellationReportsOpen: this.reports.length,
        // One ember mid-hand-over — the demo sky has its travellers
        // changing bodies too (V3.60c).
        braisesPending: 1,
      },
      sectors: Array.from({ length: 22 }, () => ({ x: draw() % 8, y: draw() % 8, count: 2 + (draw() % 22) })),
      derived: { medianDriftSeconds: 3842, traceRate: 0.27, reboundRate: 0.14 },
      census: {
        fresh,
        week,
        ancient: drifting - fresh - week,
        mediaKinds: { TEXT: drifting - 9, IMAGE: 4, AUDIO: 1, SONG: 3, EXCERPT: 1 },
        themes: { TEAL: tealShare, INDIGO: indigoShare, LUMEN: drifting - tealShare - indigoShare },
      },
    };
  }
}
