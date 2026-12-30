import { describe, expect, it, vi } from 'vitest';
import { DemoGuardianRepository } from './demo-repository';
import { isSilent, driftingOf, LEDGER_DAYS, windowSum, type DailyPoint } from './metrics';

// A fixed noon, local time: the demo sky is today's, and the tests know
// which day that is.
const NOW = new Date(2026, 11, 30, 12, 0, 0).getTime();
const TODAY = '2026-12-30';

function demo(): DemoGuardianRepository {
  return new DemoGuardianRepository({ now: () => NOW, latencyMs: 0 });
}

async function opened(): Promise<DemoGuardianRepository> {
  const repo = demo();
  await repo.signIn('gardien@kenos.local', 'le long secret');
  return repo;
}

function dayAt(series: readonly DailyPoint[], daysAgo: number): DailyPoint {
  const point = series[series.length - 1 - daysAgo];
  if (point === undefined) throw new Error('no such day');
  return point;
}

describe('the demo Observatory (local_admin_repository.dart, S13)', () => {
  it('never lets empty words cross the threshold', async () => {
    const repo = demo();
    await expect(repo.signIn('  ', 'x')).rejects.toMatchObject({ code: 'invalidCredentials' });
    await expect(repo.signIn('gardien@kenos.local', '')).rejects.toMatchObject({ code: 'invalidCredentials' });
    expect(repo.isSignedIn).toBe(false);
  });

  it('opens to any true pair — and asks nothing of a session it does not hold', async () => {
    const repo = await opened();
    expect(repo.isSignedIn).toBe(true);
    const metrics = await repo.fetchMetrics();
    expect(metrics.series).toHaveLength(30);
    expect(isSilent(metrics)).toBe(false);
    expect(metrics.live.usersTotal).toBeGreaterThan(0);
    await repo.signOut();
    expect(repo.isSignedIn).toBe(false);
    await expect(repo.fetchMetrics()).rejects.toMatchObject({ code: 'noSession' });
    await expect(repo.fetchConstellationReports()).rejects.toMatchObject({ code: 'noSession' });
    await expect(repo.retractConstellation('x')).rejects.toMatchObject({ code: 'noSession' });
    await expect(repo.fetchVestigeProposals()).rejects.toMatchObject({ code: 'noSession' });
    await expect(repo.decideVestigeProposal('x', true)).rejects.toMatchObject({ code: 'noSession' });
    await expect(repo.fetchVestigeLibrary()).rejects.toMatchObject({ code: 'noSession' });
    await expect(repo.setVestigeLive('x', true)).rejects.toMatchObject({ code: 'noSession' });
    await expect(repo.sowVestiges(6, 't')).rejects.toMatchObject({ code: 'noSession' });
  });

  it('pays the Dart’s own latency — 350 ms at the threshold — unless the page asks otherwise', async () => {
    vi.useFakeTimers();
    try {
      const repo = new DemoGuardianRepository({ now: () => NOW });
      let crossed = false;
      const crossing = repo.signIn('gardien@kenos.local', 'le long secret').then(() => {
        crossed = true;
      });
      await vi.advanceTimersByTimeAsync(349);
      expect(crossed).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await crossing;
      expect(crossed).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('is deterministic — the same sky on every run, the Dart’s formulas', async () => {
    const [a, b] = await Promise.all([opened(), opened()]);
    const [first, second] = await Promise.all([a.fetchMetrics(LEDGER_DAYS), b.fetchMetrics(LEDGER_DAYS)]);
    expect(first).toEqual(second);
    expect(first.series).toHaveLength(LEDGER_DAYS);
    expect(first.series.at(-1)?.day).toBe(TODAY);
    // The Dart's own series: gentle growth, weekend lulls, a spike four
    // days back (i = 4), a hand-over every sixth day but the last two.
    const spike = dayAt(first.series, 4);
    const before = dayAt(first.series, 5);
    expect(spike.launched - before.launched).toBeGreaterThan(3);
    expect(first.series.filter((point) => point.braisesPassed === 1).length).toBeGreaterThan(5);
    expect(dayAt(first.series, 0).braisesPassed).toBe(0);
    expect(dayAt(first.series, 1).braisesPassed).toBe(0);
    for (const point of first.series) {
      expect(point.consumed).toBeLessThanOrEqual(point.launched);
      expect(point.rebound).toBe(Math.max(0, Math.round(point.consumed * 0.14)));
    }
    expect(first.derived).toEqual({ medianDriftSeconds: 3842, traceRate: 0.27, reboundRate: 0.14 });
    expect(first.live).toMatchObject({ usersTotal: 412, constellationsOpen: 14, constellationsClosed: 26, salonsOpen: 2, reportsOpen: 3, braisesPending: 1 });
    expect(first.sectors).toHaveLength(22);
    // The LCG of seed 42: cells inside the eight-by-eight grid, counts
    // between 2 and 23.
    for (const cell of first.sectors) {
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.x).toBeLessThan(8);
      expect(cell.count).toBeGreaterThanOrEqual(2);
      expect(cell.count).toBeLessThan(24);
    }
  });

  it('censuses a drift whose ages, kinds and themes each sum to it — like the server', async () => {
    const metrics = await (await opened()).fetchMetrics();
    const census = metrics.census;
    expect(driftingOf(census)).toBe(metrics.live.echoesDrifting);
    expect(Object.values(census.mediaKinds).reduce((sum, count) => sum + count, 0)).toBe(metrics.live.echoesDrifting);
    expect(Object.values(census.themes).reduce((sum, count) => sum + count, 0)).toBe(metrics.live.echoesDrifting);
    expect(census.mediaKinds).toEqual({ TEXT: metrics.live.echoesDrifting - 9, IMAGE: 4, AUDIO: 1, SONG: 3, EXCERPT: 1 });
  });
});

describe('the demo is coherent with its own shelves (S13)', () => {
  it('counts the shards that wait — two on the shelf, two pending — and follows the sower', async () => {
    const repo = await opened();
    expect((await repo.fetchMetrics()).live.vestigeProposalsPending).toBe(2);
    expect(await repo.fetchVestigeProposals()).toHaveLength(2);
    await repo.decideVestigeProposal('demo-proposal-1', false);
    expect((await repo.fetchMetrics()).live.vestigeProposalsPending).toBe(1);
    await repo.sowVestiges(12, 'l’océan de nuit');
    expect((await repo.fetchMetrics()).live.vestigeProposalsPending).toBe(2);
  });

  it('counts the living shards off the library — and follows retire, restore and publish', async () => {
    const repo = await opened();
    expect((await repo.fetchMetrics()).live.vestigesLive).toBe(1);
    await repo.setVestigeLive('demo-vestige-1', false);
    expect((await repo.fetchMetrics()).live.vestigesLive).toBe(0);
    await repo.setVestigeLive('demo-vestige-1', true);
    await repo.decideVestigeProposal('demo-proposal-1', true);
    expect((await repo.fetchMetrics()).live.vestigesLive).toBe(2);
    await repo.decideVestigeProposal('demo-proposal-2', false);
    expect((await repo.fetchMetrics()).live.vestigesLive).toBe(2);
  });

  it('counts the reported artifacts by their hands, on the days they reported', async () => {
    const repo = await opened();
    expect(await repo.fetchConstellationReports()).toHaveLength(2);
    const metrics = await repo.fetchMetrics(LEDGER_DAYS);
    expect(dayAt(metrics.series, 0).corpsesReported).toBe(3);
    expect(dayAt(metrics.series, 2).corpsesReported).toBe(1);
    expect(windowSum(metrics.series, 'corpsesReported')).toBe(4);
    expect(metrics.live.constellationReportsOpen).toBe(2);
  });

  it('counts a retraction on the day it happens — and the artifact leaves with its reports', async () => {
    const repo = await opened();
    await repo.retractConstellation('demo-report-1');
    expect(await repo.fetchConstellationReports()).toHaveLength(1);
    const metrics = await repo.fetchMetrics(LEDGER_DAYS);
    expect(dayAt(metrics.series, 0).corpsesRetracted).toBe(1);
    expect(windowSum(metrics.series, 'corpsesRetracted')).toBe(1);
    expect(metrics.live.constellationReportsOpen).toBe(1);
  });

  it('reads vestiges_published off the shelf — twelve and twenty-seven days back', async () => {
    const metrics = await (await opened()).fetchMetrics(LEDGER_DAYS);
    expect(dayAt(metrics.series, 12).vestigesPublished).toBe(1);
    expect(dayAt(metrics.series, 27).vestigesPublished).toBe(1);
    expect(windowSum(metrics.series, 'vestigesPublished')).toBe(2);
  });

  it('counts a publication today, and dates the shard today — as the server stamps it', async () => {
    const repo = await opened();
    expect(await repo.decideVestigeProposal('demo-proposal-2', true)).toBe(true);
    expect((await repo.fetchVestigeProposals()).map((proposal) => proposal.id)).toEqual(['demo-proposal-1']);
    const library = await repo.fetchVestigeLibrary();
    expect(library[0]).toMatchObject({ id: 'demo-proposal-2', kind: 'etymology', live: true, createdOn: TODAY });
    expect(dayAt((await repo.fetchMetrics(LEDGER_DAYS)).series, 0).vestigesPublished).toBe(1);
  });

  it('never sows a salon without a ring to sow it in — the seed-one law', async () => {
    const metrics = await (await opened()).fetchMetrics(LEDGER_DAYS);
    let salons = 0;
    for (const point of metrics.series) {
      expect(point.salonsSeeded).toBeLessThanOrEqual(point.corpsesSeeded);
      salons += point.salonsSeeded;
    }
    expect(salons).toBeGreaterThan(0);
  });

  it('says introuvable for an unknown artifact or shard — never interdit', async () => {
    const repo = await opened();
    await expect(repo.retractConstellation('nope')).rejects.toMatchObject({ code: 'notFound' });
    await expect(repo.setVestigeLive('nope', false)).rejects.toMatchObject({ code: 'notFound' });
    await expect(repo.decideVestigeProposal('nope', true)).rejects.toMatchObject({ code: 'notFound' });
    // A shard decided once is gone: deciding it again is not found.
    await repo.decideVestigeProposal('demo-proposal-1', true);
    await expect(repo.decideVestigeProposal('demo-proposal-1', true)).rejects.toMatchObject({ code: 'notFound' });
    // Nothing was retracted, so nothing was counted.
    expect(windowSum((await repo.fetchMetrics(LEDGER_DAYS)).series, 'corpsesRetracted')).toBe(0);
  });

  it('retires and restores a shard — reversible, and counted nowhere', async () => {
    const repo = await opened();
    await repo.setVestigeLive('demo-vestige-1', false);
    expect((await repo.fetchVestigeLibrary())[0]?.live).toBe(false);
    await repo.setVestigeLive('demo-vestige-1', true);
    expect((await repo.fetchVestigeLibrary())[0]?.live).toBe(true);
    const metrics = await repo.fetchMetrics(LEDGER_DAYS);
    expect(windowSum(metrics.series, 'vestigesPublished')).toBe(2);
    expect(windowSum(metrics.series, 'corpsesRetracted')).toBe(0);
  });

  it('sows a canned shard per pass — the loop is real, the engine is not', async () => {
    const repo = await opened();
    const result = await repo.sowVestiges(8, 'l’océan de nuit');
    expect(result).toEqual({ sown: 1, generated: 8, reason: 'demo', detail: null, verified: false });
    const proposals = await repo.fetchVestigeProposals();
    expect(proposals[0]).toMatchObject({ id: 'demo-sow-1', kind: 'haiku', theme: 'l’océan de nuit' });
    expect(proposals).toHaveLength(3);
    expect((await repo.sowVestiges(4, '')).sown).toBe(1);
    expect(await repo.fetchVestigeProposals()).toHaveLength(4);
  });
});
