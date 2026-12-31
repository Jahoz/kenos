// The parity of the two ethers (ADR-005): the same gestures, run against
// the demo and against the production repository over a wire that keeps
// the SQL's law as the migrations state it, answer with the same code and
// the same word — every KENOS_* the rings can raise, and the sealed tail
// opened alike.
import { describe, expect, it } from 'vitest';
import { createDemoConstellations, type DemoConstellations } from './demo';
import type { ConstellationRepository } from './repository';
import { SupabaseConstellations, type Answer, type ConstellationWire } from './supabase';
import { contributeRefusalMessage, reportRefusalMessage, seedRefusalMessage } from './wire';
import type { InvitedRow, SealedLine } from './wire';

const MINUTE = 60 * 1000;
const GHOST_TICK_MS = 45_000;

type Clock = { now: number };

// The SQL, read from the migrations, for one hand ('me') under one clock:
// the seed guard's cadence and cap, the length of the sealed payload, the
// ring's state, the primary key (constellation, contributor), the report
// ledger's pair — and the closure at the target.
function sqlWire(clock: Clock): { wire: ConstellationWire; strangers: (id: string) => void } {
  interface SqlLine {
    readonly text: string;
    readonly key: string;
  }
  interface SqlRing {
    state: 'OPEN' | 'CLOSED';
    readonly target: number;
    readonly lines: { by: string; sealed: SqlLine }[];
  }
  const rows = new Map<string, SqlRing>();
  const reported = new Set<string>();
  let lastSeedAt = Number.NEGATIVE_INFINITY;
  let counter = 0;
  const ok = <T>(data: T | null): Answer<T> => ({ data, error: null });
  const no = <T>(message: string): Answer<T> => ({ data: null, error: { message } });
  const write = (ring: SqlRing, by: string, sealed: SqlLine): void => {
    ring.lines.push({ by, sealed });
    if (ring.lines.length >= ring.target) ring.state = 'CLOSED';
  };

  const wire: ConstellationWire = {
    // kenos_seed_guard: one seed every two minutes per hand, five open.
    async seed() {
      if (clock.now - lastSeedAt < 2 * MINUTE) return no('KENOS_RATE_LIMIT');
      if ([...rows.values()].filter((row) => row.state === 'OPEN').length >= 5) return no('KENOS_SEED_CAP');
      lastSeedAt = clock.now;
      counter += 1;
      const id = `sql-${counter}`;
      rows.set(id, { state: 'OPEN', target: 4, lines: [] });
      return ok([{ id, invite_token: null }]);
    },
    async contribute({ p_constellation_id: id, p_ciphertext, p_key }) {
      if (p_ciphertext.length < 1 || p_ciphertext.length > 2000) return no('KENOS_INVALID_LENGTH');
      const ring = rows.get(id);
      if (ring === undefined) return no('KENOS_NOT_FOUND');
      if (ring.state !== 'OPEN') return no('KENOS_CLOSED');
      if (ring.lines.some((line) => line.by === 'me')) return no('KENOS_ALREADY_CONTRIBUTED');
      const previous = ring.lines[ring.lines.length - 1]?.sealed ?? null;
      write(ring, 'me', { text: p_ciphertext, key: p_key });
      return ok({ count: ring.lines.length, previous });
    },
    async peek({ p_constellation_id: id }) {
      const ring = rows.get(id);
      if (ring === undefined) return no('KENOS_NOT_FOUND');
      if (ring.state !== 'OPEN') return no('KENOS_CLOSED');
      return ok<SealedLine>(ring.lines[ring.lines.length - 1]?.sealed ?? null);
    },
    async visible() {
      return ok([...rows.entries()].map(([id, row]) => ({
        id, seed_x: 0.5, seed_y: 0.5, state: row.state, line_count: row.lines.length, target: row.target, created_at: null, kind: 'POEM', curated_by: null,
      })));
    },
    async read({ p_constellation_id: id }) {
      const ring = rows.get(id);
      if (ring === undefined) return no('KENOS_NOT_FOUND');
      if (ring.state === 'OPEN') return no('KENOS_STILL_OPEN');
      return ok({ lines: ring.lines.map((line, index) => ({ ...line.sealed, line_number: index + 1 })) });
    },
    async hasContributed({ p_constellation_id: id }) {
      return ok(rows.get(id)?.lines.some((line) => line.by === 'me') ?? false);
    },
    async report({ p_constellation_id: id }) {
      const ring = rows.get(id);
      if (ring === undefined) return no('KENOS_NOT_FOUND');
      if (ring.state !== 'CLOSED') return no('KENOS_INVALID_STATE');
      if (reported.has(id)) return ok(false);
      reported.add(id);
      return ok(true);
    },
    // The salon's two doors (the salons have their own parity —
    // salon-parity.test.ts): no ring of this wire is born behind a key, so
    // every key opens nothing and nothing can be cut.
    async invited({ p_token }) {
      if (p_token.length < 16 || p_token.length > 128) return no<InvitedRow>('KENOS_INVITE_UNKNOWN');
      return no<InvitedRow>('KENOS_INVITE_UNKNOWN');
    },
    async reseed() {
      return no<string>('KENOS_NOT_FOUND');
    },
  };
  // Strangers fill a ring: one line each, the clock advancing as the
  // demo's ghosts make it.
  const strangers = (id: string): void => {
    const ring = rows.get(id);
    if (ring === undefined) throw new Error('no such ring');
    while (ring.state === 'OPEN') {
      clock.now += GHOST_TICK_MS;
      write(ring, 'un autre', { text: `scellé-${ring.lines.length}`, key: 'une-clé' });
    }
  };
  return { wire, strangers };
}

// What a gesture answered: its value, or the ether's code and word.
type Outcome<T = unknown> =
  | { readonly ok: true; readonly value: T; readonly said: string }
  | { readonly ok: false; readonly code: string | null; readonly word: string };

async function attempt<T>(voice: (error: unknown) => string, gesture: () => Promise<T>): Promise<Outcome<T>> {
  try {
    const value = await gesture();
    return { ok: true, value, said: `ok ${JSON.stringify(value)}` };
  } catch (error) {
    const code = error instanceof Error && 'code' in error && typeof error.code === 'string' ? error.code : null;
    return { ok: false, code, word: voice(error) };
  }
}

// The ghosts fill a ring on the demo's clock — one line per tick, as the
// strangers' do on the SQL's.
async function ghosts(ether: DemoConstellations, clock: Clock, id: string): Promise<void> {
  for (let ticks = 0; ticks < 12; ticks += 1) {
    const seen = (await ether.fetchVisible()).find((ring) => ring.id === id);
    if (seen === undefined || seen.state === 'CLOSED') return;
    clock.now += GHOST_TICK_MS;
    await ether.tick();
  }
  throw new Error('the ghosts never closed the ring');
}

// One hand's gestures, on whichever ether — every outcome recorded.
async function play(ether: ConstellationRepository, closeRing: (id: string) => void | Promise<void>): Promise<Outcome[]> {
  const trace: Outcome[] = [];
  const step = async <T>(voice: (error: unknown) => string, gesture: () => Promise<T>): Promise<void> => {
    trace.push(await attempt(voice, gesture));
  };
  const line = (id: string, text: string) => ether.contribute({ id, text });

  // A seed's answer: its state and its key — the id, the target and the
  // instant are each ether's own (the production one learns the target
  // with the landing that follows).
  const seed = (x: number) => ether.seed({ x, y: 0.5 }).then((seeded) => ({ state: seeded.meta.state, token: seeded.inviteToken }));
  const sown = await attempt(seedRefusalMessage, () => seed(0.5));
  trace.push(sown);
  if (!sown.ok) throw new Error('the first seed was refused');
  const fresh = await ether.fetchVisible();
  const first = fresh[0]?.id;
  if (first === undefined) throw new Error('the ether did not return the fresh ring');
  // The seed guard's cadence.
  await step(seedRefusalMessage, () => seed(0.6));
  // One line per hand; the unknown ring; the tail, opened on the device.
  await step(contributeRefusalMessage, () => line(first, 'la main de cette page'));
  await step(contributeRefusalMessage, () => line(first, 'la seconde'));
  await step(contributeRefusalMessage, () => line('inconnu', 'perdue'));
  await step(contributeRefusalMessage, () => ether.peekPrevious('inconnu'));
  await step(contributeRefusalMessage, () => ether.peekPrevious(first));
  await step(contributeRefusalMessage, () => ether.hasContributed(first));
  await step(reportRefusalMessage, () => ether.report('inconnu', 'SPAM'));
  await step(reportRefusalMessage, () => ether.report(first, 'SPAM'));
  // Strangers close it.
  await closeRing(first);
  await step(contributeRefusalMessage, () => ether.peekPrevious(first));
  await step(contributeRefusalMessage, () => line(first, 'trop tard'));
  await step(reportRefusalMessage, () => ether.report(first, 'SPAM'));
  await step(reportRefusalMessage, () => ether.report(first, 'OTHER'));
  await step(reportRefusalMessage, () => ether.hasContributed('inconnu'));
  return trace;
}

const said = (trace: readonly Outcome[]): string[] => trace.map((outcome) => (outcome.ok ? outcome.said : `${outcome.code} ${outcome.word}`));

describe('the demo and the production ether', () => {
  it('answer the same gestures with the same code and the same word', async () => {
    const demoClock: Clock = { now: 1_000_000 };
    const demo = await createDemoConstellations({ now: () => demoClock.now, random: () => 0, demoSeeds: false });
    const sqlClock: Clock = { now: 1_000_000 };
    const sql = sqlWire(sqlClock);

    const demoTrace = await play(demo, (id) => ghosts(demo, demoClock, id));
    const productionTrace = await play(new SupabaseConstellations(sql.wire), sql.strangers);

    expect(said(productionTrace)).toEqual(said(demoTrace));
    expect(said(demoTrace).slice(1)).toEqual([
      'rateLimit LE CIEL SOUFFLE — DEUX MINUTES ENTRE DEUX ANNEAUX.',
      'ok {"count":1,"previous":null}',
      'alreadyContributed TA PHRASE EST DÉJÀ DANS CE CORPS.',
      'notFound CET ANNEAU A RETOURNÉ AU VIDE.',
      'notFound CET ANNEAU A RETOURNÉ AU VIDE.',
      'ok {"number":0,"text":"la main de cette page"}',
      'ok true',
      'notFound CET ARTEFACT A RETOURNÉ AU VIDE.',
      'invalidState RIEN N\'EST LISIBLE DANS CET ANNEAU.',
      'closed LE POÈME S\'EST REFERMÉ AILLEURS.',
      'closed LE POÈME S\'EST REFERMÉ AILLEURS.',
      'ok true',
      'ok false',
      'ok false',
    ]);
  });

  it('both keep the seed guard’s cap at five open rings', async () => {
    const demoClock: Clock = { now: 1_000_000 };
    const demo = await createDemoConstellations({ now: () => demoClock.now, random: () => 0, demoSeeds: false });
    const sqlClock: Clock = { now: 1_000_000 };
    const sql = sqlWire(sqlClock);
    const sowSix = async (ether: ConstellationRepository, clock: Clock): Promise<Outcome[]> => {
      const out: Outcome[] = [];
      for (let i = 0; i < 6; i += 1) {
        clock.now += 2 * MINUTE + 1;
        out.push(await attempt(seedRefusalMessage, () => ether.seed({ x: 0.2 + i * 0.1, y: 0.5 }).then((seeded) => seeded.meta.state)));
      }
      return out;
    };
    const demoOut = await sowSix(demo, demoClock);
    const sqlOut = await sowSix(new SupabaseConstellations(sql.wire), sqlClock);
    expect(said(sqlOut)).toEqual(said(demoOut));
    expect(demoOut.map((outcome) => (outcome.ok ? 'ok' : outcome.code))).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'seedCap']);
  });
});
