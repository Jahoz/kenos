// The Vestiges against vestige.dart and vestige_repository.dart: the daily
// rotation (two thirds of the old library, the moon of favour), the bundle,
// and the ether's library read through fetch_vestiges with a fake client.
import { describe, expect, it } from 'vitest';
import { vestigeFromRow } from '../ether/wire';
import type { VestigeShard } from '../ether/echo';
import { BUNDLED_VESTIGES, BundledVestigeRepository, FRESH_DAYS, SupabaseVestigeRepository, dailyRotation, isFresh, kindLabel, type VestigeClient, type VestigeRepository } from './vestige-repository';

const DAY = 24 * 3600 * 1000;
// Local noon, 30 December 2026: a day's middle, never its edge.
const NOON = new Date(2026, 11, 30, 12).getTime();

const shard = (id: string, createdAt: number | null = null): VestigeShard => ({ id, kind: 'quote', text: `le texte de ${id}`, source: 'kenos', x: 0.5, y: 0.5, createdAt });
const ids = (shards: readonly VestigeShard[]): string[] => shards.map((one) => one.id);

describe('the daily rotation of the vestiges', () => {
  it('two thirds of the old library are adrift, the same set on every device that day', () => {
    expect(BUNDLED_VESTIGES).toHaveLength(12);
    for (let day = 0; day < 10; day += 1) {
      const morning = ids(dailyRotation(BUNDLED_VESTIGES, NOON + day * DAY - 11 * 3600 * 1000));
      const evening = ids(dailyRotation(BUNDLED_VESTIGES, NOON + day * DAY + 9 * 3600 * 1000));
      expect(morning).toHaveLength(8);
      // Morning and evening of one day: the same sky, in the library's order.
      expect(evening).toEqual(morning);
      expect(morning).toEqual(ids(BUNDLED_VESTIGES).filter((id) => morning.includes(id)));
    }
  });

  it('tomorrow’s sky holds shards today’s doesn’t', () => {
    const today = new Set(ids(dailyRotation(BUNDLED_VESTIGES, NOON)));
    const tomorrow = new Set(ids(dailyRotation(BUNDLED_VESTIGES, NOON + DAY)));
    // The turn is five slots a day over a window of eight, in a library
    // of twelve: four leave, four enter, four stay.
    const leaving = [...today].filter((id) => !tomorrow.has(id));
    const entering = [...tomorrow].filter((id) => !today.has(id));
    expect(leaving).toHaveLength(4);
    expect(entering).toHaveLength(4);
    expect([...today].filter((id) => tomorrow.has(id))).toHaveLength(4);
  });

  it('counts its days from the first of January 2026, at local midnight — as the Dart does', () => {
    const lastNight = ids(dailyRotation(BUNDLED_VESTIGES, new Date(2026, 0, 1, 23, 59).getTime()));
    const firstMorning = ids(dailyRotation(BUNDLED_VESTIGES, new Date(2026, 0, 1, 0, 0).getTime()));
    const nextMorning = ids(dailyRotation(BUNDLED_VESTIGES, new Date(2026, 0, 2, 0, 0).getTime()));
    expect(lastNight).toEqual(firstMorning);
    expect(nextMorning).not.toEqual(firstMorning);
  });

  it('a shard younger than a moon is always adrift — the rotation curates the old library, never against its publisher', () => {
    expect(FRESH_DAYS).toBe(30);
    // Three shards, a window of two: on the third day the last slot
    // turns out of the window. Old, that shard stays home that day;
    // newborn, it drifts anyway — every day of its moon.
    for (let day = 0; day < 9; day += 1) {
      const nowMs = NOON + day * DAY;
      const a = shard('a', nowMs - 90 * DAY);
      const b = shard('b', nowMs - 90 * DAY);
      const grown = ids(dailyRotation([a, b, shard('c', nowMs - 90 * DAY)], nowMs));
      const adrift = ids(dailyRotation([a, b, shard('c', nowMs - 2 * DAY)], nowMs));
      expect(adrift, `day ${day}`).toContain('c');
      if (!grown.includes('c')) expect(adrift, `day ${day}`).toEqual(grown.concat('c'));
    }
    // The same shard the day after its moon: curated like any other —
    // it stays home on the days its slot says so.
    const grownLibrary = [shard('a', NOON - 90 * DAY), shard('b', NOON - 90 * DAY), shard('c', NOON - 31 * DAY)];
    const grownDays = Array.from({ length: 6 }, (_, day) => ids(dailyRotation(grownLibrary, NOON + day * DAY)).includes('c'));
    expect(grownDays.some((shown) => !shown)).toBe(true);
  });

  it('the moon of favour ends at thirty days, counted as the Dart truncates them', () => {
    expect(isFresh(NOON - 29 * DAY - 23 * 3600 * 1000, NOON)).toBe(true);
    expect(isFresh(NOON - 30 * DAY, NOON)).toBe(false);
    expect(isFresh(NOON - 300 * DAY, NOON)).toBe(false);
    // The bundled canon is timeless: never fresh.
    expect(isFresh(null, NOON)).toBe(false);
    expect(isFresh(undefined, NOON)).toBe(false);
    expect(BUNDLED_VESTIGES.every((one) => one.createdAt === null)).toBe(true);
  });

  it('an empty library stays empty, and a single shard is always adrift', () => {
    expect(dailyRotation([], NOON)).toEqual([]);
    for (let day = 0; day < 20; day += 1) {
      expect(ids(dailyRotation([shard('alone')], NOON + day * DAY))).toEqual(['alone']);
    }
  });

  it('the kinds wear the interface’s words', () => {
    expect(['quote', 'etymology', 'haiku', 'history', 'fact', 'autre'].map(kindLabel)).toEqual(['CITATION', 'ÉTYMOLOGIE', 'HAÏKU', 'HISTOIRE', 'FAIT', 'VESTIGE']);
  });
});

describe('the bundled library', () => {
  it('carries the twelve shards the app bundles — assets/vestiges.json, timeless', async () => {
    const shards = await new BundledVestigeRepository().fetchAll();
    expect(ids(shards)).toEqual(['v001', 'v002', 'v003', 'v004', 'v005', 'v006', 'v007', 'v008', 'v009', 'v010', 'v011', 'v012']);
    expect(shards.map((one) => one.kind)).toEqual(['quote', 'etymology', 'quote', 'etymology', 'quote', 'haiku', 'etymology', 'quote', 'history', 'quote', 'etymology', 'haiku']);
    expect(shards[0]).toEqual({ id: 'v001', kind: 'quote', text: 'Tu es fait pour te vider, comme le ciel se vide de ses nuages.', source: 'après Rilke', x: 0.7857, y: 0.7329, createdAt: null });
    // The bundle's own words, as the demo ether wears them (ether/demo.ts).
    expect(shards.map((one) => kindLabel(one.kind))).toEqual(['CITATION', 'ÉTYMOLOGIE', 'CITATION', 'ÉTYMOLOGIE', 'CITATION', 'HAÏKU', 'ÉTYMOLOGIE', 'CITATION', 'HISTOIRE', 'CITATION', 'ÉTYMOLOGIE', 'HAÏKU']);
  });
});

// ── The ether's library, through a fake client ─────────────────────────

interface Fake {
  readonly client: VestigeClient;
  readonly calls: string[];
  readonly listeners: ((event: string) => void)[];
}

function fakeEther(answer: unknown[] | 'throws' | { error: string } | 'not-a-list', signedIn = true): Fake {
  const calls: string[] = [];
  const listeners: ((event: string) => void)[] = [];
  return {
    calls,
    listeners,
    client: {
      auth: {
        getSession: async () => ({ data: { session: signedIn ? { user: { id: 'someone' } } : null } }),
        onAuthStateChange: (callback) => {
          listeners.push(callback);
          return { data: { subscription: { unsubscribe: () => undefined } } };
        },
      },
      rpc: async (fn: 'fetch_vestiges', args: { p_locale?: string }) => {
        calls.push(`${fn}:${args.p_locale ?? ''}`);
        if (answer === 'throws') throw new Error('fetch failed');
        if (answer === 'not-a-list') return { data: { rows: [] }, error: null };
        if (Array.isArray(answer)) return { data: answer, error: null };
        return { data: null, error: { message: answer.error } };
      },
    },
  };
}

// What fetch_vestiges answers (20260917180000_vestige_freshness.sql): live
// shards of the locale, newest first, with the day the ether grew them.
const ROWS = [
  { id: 'c020', kind: 'etymology', text: 'Bouteille — du grec butylon.', source: 'navigation', x: 0.57, y: 0.54, created_at: '2026-12-20T10:00:00.000Z' },
  { id: 'c019', kind: 'quote', text: 'Ce n’est pas parce que les choses sont difficiles…', source: 'Sénèque', x: 0.76, y: 0.5, created_at: '2026-12-18T10:00:00.000Z' },
  { id: 'v001', kind: 'quote', text: 'Tu es fait pour te vider.', source: 'après Rilke', x: 0.42, y: 0.28, created_at: '2026-09-03T00:00:00.000Z' },
];

describe('the ether’s library', () => {
  it('fetch_vestiges is asked with the traveller’s locale, and its rows map as the Dart reads them', async () => {
    const fake = fakeEther(ROWS);
    const shards = await new SupabaseVestigeRepository(fake.client).fetchAll();
    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]?.startsWith('fetch_vestiges:')).toBe(true);
    // The ether's order is kept: newest first.
    expect(shards.map((one) => one.id)).toEqual(['c020', 'c019', 'v001']);
    expect(shards[0]).toEqual({ id: 'c020', kind: 'etymology', text: 'Bouteille — du grec butylon.', source: 'navigation', x: 0.57, y: 0.54, createdAt: Date.parse('2026-12-20T10:00:00.000Z') });
    expect(shards[2]?.createdAt).toBe(Date.parse('2026-09-03T00:00:00.000Z'));
    expect(isFresh(shards[0]?.createdAt, NOON)).toBe(true);
    expect(isFresh(shards[2]?.createdAt, NOON)).toBe(false);
  });

  it('a row that does not read is skipped; its neighbours are kept', async () => {
    const shards = await new SupabaseVestigeRepository(
      fakeEther([ROWS[0], { id: 7, kind: 'quote', text: 'x', source: '', x: 0.1, y: 0.1, created_at: null }, 'pas-une-ligne', ROWS[1]]).client,
    ).fetchAll();
    expect(shards.map((one) => one.id)).toEqual(['c020', 'c019']);
  });

  it('a date the ether mangles reads as timeless — never as an error', () => {
    expect(vestigeFromRow({ id: 'c001', kind: 'fact', text: 't', source: 's', x: 0.1, y: 0.2, created_at: 'pas-une-date' })?.createdAt).toBeNull();
    expect(vestigeFromRow({ id: 'c001', kind: 'fact', text: 't', source: 's', x: 0.1, y: 0.2 })?.createdAt).toBeNull();
    expect(vestigeFromRow({ id: 'c001', kind: 'fact', text: 't', source: 's', x: 0.1, y: 0.2, created_at: null })?.createdAt).toBeNull();
    expect(vestigeFromRow(null)).toBeNull();
    expect(vestigeFromRow('x')).toBeNull();
    expect(vestigeFromRow({ kind: 'fact', text: 't' })).toBeNull();
  });

  it('an ether that answers nothing, refuses, or has no session: the bundle carries the culture, silently', async () => {
    const bundle = ids(await new BundledVestigeRepository().fetchAll());
    const answers: (unknown[] | 'throws' | { error: string } | 'not-a-list')[] = [[], 'throws', { error: 'KENOS_UNAUTHENTICATED' }, 'not-a-list'];
    for (const answer of answers) {
      const fake = fakeEther(answer);
      const shards = await new SupabaseVestigeRepository(fake.client).fetchAll();
      expect(ids(shards), JSON.stringify(answer)).toEqual(bundle);
    }
    // Without a session, the ether is not even asked.
    const signedOut = fakeEther(ROWS, false);
    expect(ids(await new SupabaseVestigeRepository(signedOut.client).fetchAll())).toEqual(bundle);
    expect(signedOut.calls).toEqual([]);
  });

  it('the session settling reloads for real — the library rides the session, not the clock', async () => {
    const fake = fakeEther({ error: 'KENOS_UNAUTHENTICATED' });
    const repository = new SupabaseVestigeRepository(fake.client);
    let settled = 0;
    repository.onSessionSettled(() => {
      settled += 1;
    });
    expect(fake.listeners).toHaveLength(1);
    const listener = fake.listeners[0];
    if (listener === undefined) throw new Error('no listener');
    listener('TOKEN_REFRESHED');
    listener('SIGNED_OUT');
    expect(settled).toBe(0);
    listener('SIGNED_IN');
    expect(settled).toBe(1);
    // The bundled library has nothing to wait for.
    const bundled: VestigeRepository = new BundledVestigeRepository();
    bundled.onSessionSettled(() => {
      settled += 100;
    });
    expect(settled).toBe(1);
  });
});
