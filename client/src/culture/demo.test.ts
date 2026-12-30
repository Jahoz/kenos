// The demo ether's constellations against the SQL it mirrors: the seed
// guard (20260906100000), contribute_line and peek_previous_line
// (20260905_constellation_salon), read_constellation (20260907100000),
// report_constellation (20260916120000), kenos_purge (20260903001537).
import { describe, expect, it } from 'vitest';
import { createDemoConstellations, type DemoConstellations, type DemoConstellationOptions } from './demo';
import type { ConstellationMeta } from './wire';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
// A ghost's line lands every 18–40 s; the seeder's grace lasts 45 s.
const GHOST_TICK_MS = 45_000;

// The ether under a hand that turns the clock: every seed draws the
// smallest target, so a ring closes in four lines; the five demo rings
// are not sown.
function etherAt(clock: { now: number }, options: Partial<DemoConstellationOptions> = {}): Promise<DemoConstellations> {
  return createDemoConstellations({ now: () => clock.now, random: () => 0, demoSeeds: false, ...options });
}

// The ghosts fill the ring until it closes — one line per tick.
async function closeByGhosts(clock: { now: number }, ether: DemoConstellations, ring: ConstellationMeta): Promise<void> {
  for (let ticks = 0; ticks < 12; ticks += 1) {
    const seen = (await ether.fetchVisible()).find((candidate) => candidate.id === ring.id);
    if (seen === undefined || seen.state === 'CLOSED') return;
    clock.now += GHOST_TICK_MS;
    await ether.tick();
  }
  throw new Error('the ghosts never closed the ring');
}

describe('a seed', () => {
  it('draws a target of four to seven lines, and falls open and empty on the sky', async () => {
    const clock = { now: 1_000_000 };
    const ether = await etherAt(clock);
    const { meta, inviteToken } = await ether.seed({ x: 0.5, y: 0.5, kind: 'MELODY' });
    expect(meta).toMatchObject({ state: 'OPEN', lineCount: 0, target: 4, kind: 'MELODY', seed: { x: 0.5, y: 0.5 } });
    expect(inviteToken).toBeNull();
    expect((await ether.fetchVisible()).map((ring) => ring.id)).toEqual([meta.id]);
    // random() at its ceiling: the largest target.
    const wide = await etherAt(clock, { random: () => 0.999 });
    expect((await wide.seed({ x: 0.5, y: 0.5 })).meta.target).toBe(7);
  });

  it('outside the field, or of no kind, is refused before any guard counts it', async () => {
    const ether = await etherAt({ now: 1_000_000 });
    await expect(ether.seed({ x: 1.7, y: 0.5 })).rejects.toMatchObject({ code: 'invalidCoords', message: 'KENOS_INVALID_COORDS' });
    await expect(ether.seed({ x: 0.5, y: 0.5, kind: 'NOISE' as 'POEM' })).rejects.toMatchObject({ code: 'invalidKind' });
    expect(await ether.fetchVisible()).toEqual([]);
  });

  it('a second seed within two minutes is refused; after them, the hand sows again', async () => {
    const clock = { now: 1_000_000 };
    const ether = await etherAt(clock);
    await ether.seed({ x: 0.5, y: 0.5 });
    await expect(ether.seed({ x: 0.6, y: 0.5 })).rejects.toMatchObject({ code: 'rateLimit', message: 'KENOS_RATE_LIMIT' });
    clock.now += 2 * MINUTE - 1;
    await expect(ether.seed({ x: 0.6, y: 0.5 })).rejects.toMatchObject({ code: 'rateLimit' });
    clock.now += 1;
    await expect(ether.seed({ x: 0.6, y: 0.5 })).resolves.toMatchObject({ meta: { state: 'OPEN' } });
    expect(await ether.fetchVisible()).toHaveLength(2);
  });

  it('a hand holds at most five open rings — close one to sow again', async () => {
    const clock = { now: 1_000_000 };
    const sown: string[] = [];
    // The ghosts keep away from every ring but the first.
    const ether = await etherAt(clock, { held: (id) => sown.length > 0 && id !== sown[0] });
    for (let i = 0; i < 5; i += 1) {
      sown.push((await ether.seed({ x: 0.2 + i * 0.1, y: 0.5 })).meta.id);
      clock.now += 2 * MINUTE;
    }
    await expect(ether.seed({ x: 0.8, y: 0.5 })).rejects.toMatchObject({ code: 'seedCap', message: 'KENOS_SEED_CAP' });
    // The first closes (the ghosts fill it): the cap frees a seat.
    const first = (await ether.fetchVisible()).find((ring) => ring.id === sown[0]);
    expect(first).toBeDefined();
    await closeByGhosts(clock, ether, first!);
    expect((await ether.fetchVisible()).find((ring) => ring.id === sown[0])?.state).toBe('CLOSED');
    await expect(ether.seed({ x: 0.8, y: 0.5 })).resolves.toMatchObject({ meta: { state: 'OPEN' } });
  });
});

describe('a line', () => {
  it('is sealed before it is kept — the ether holds no clear line; the tail opens on the device', async () => {
    const ether = await etherAt({ now: 1_000_000 });
    const { meta } = await ether.seed({ x: 0.5, y: 0.5 });
    expect(await ether.hasContributed(meta.id)).toBe(false);
    // The poem has not started: the peeker opens it.
    expect(await ether.peekPrevious(meta.id)).toBeNull();
    expect(await ether.contribute({ id: meta.id, text: 'j\'ai laissé la porte ouverte au vent' })).toEqual({ count: 1, previous: null });
    // Exactly ONE line, the last — never the whole.
    expect(await ether.peekPrevious(meta.id)).toEqual({ number: 0, text: 'j\'ai laissé la porte ouverte au vent' });
    expect(await ether.hasContributed(meta.id)).toBe(true);
  });

  it('into an unknown ring, or a peek at one, is refused with the ether’s word', async () => {
    const ether = await etherAt({ now: 1_000_000 });
    await expect(ether.contribute({ id: 'ailleurs', text: 'une ligne' })).rejects.toMatchObject({ code: 'notFound', message: 'KENOS_NOT_FOUND' });
    await expect(ether.peekPrevious('ailleurs')).rejects.toMatchObject({ code: 'notFound' });
    expect(await ether.read('ailleurs')).toBeNull();
  });

  it('one hand gives one line: the second is refused, and nothing more is written', async () => {
    const ether = await etherAt({ now: 1_000_000 });
    const { meta } = await ether.seed({ x: 0.5, y: 0.5 });
    await ether.contribute({ id: meta.id, text: 'la première' });
    await expect(ether.contribute({ id: meta.id, text: 'la seconde' })).rejects.toMatchObject({ code: 'alreadyContributed', message: 'KENOS_ALREADY_CONTRIBUTED' });
    expect((await ether.fetchVisible())[0]?.lineCount).toBe(1);
  });

  it('the last line closes the ring by itself; an unfinished ring is no reading, a finished one is re-readable', async () => {
    const clock = { now: 1_000_000 };
    const ether = await etherAt(clock);
    const { meta } = await ether.seed({ x: 0.5, y: 0.5 });
    expect(await ether.read(meta.id)).toBeNull();
    await ether.contribute({ id: meta.id, text: 'la main de cette page' });
    await closeByGhosts(clock, ether, meta);
    const closed = (await ether.fetchVisible())[0];
    expect(closed).toMatchObject({ state: 'CLOSED', lineCount: 4 });
    const lines = await ether.read(meta.id);
    expect(lines?.map((line) => line.number)).toEqual([1, 2, 3, 4]);
    expect(lines?.[0]?.text).toBe('la main de cette page');
    expect(lines?.slice(1).every((line) => line.text.length > 0)).toBe(true);
    // Re-readable, again and again: nothing is consumed.
    expect(await ether.read(meta.id)).toEqual(lines);
    await expect(ether.peekPrevious(meta.id)).rejects.toMatchObject({ code: 'closed', message: 'KENOS_CLOSED' });
    await expect(ether.contribute({ id: meta.id, text: 'trop tard' })).rejects.toMatchObject({ code: 'closed' });
  });
});

describe('the purge and the window', () => {
  it('an open ring the ether forgets after a week', async () => {
    const clock = { now: 1_000_000_000 };
    // Held: the ghosts stay away, only the purge speaks.
    const ether = await etherAt(clock, { held: () => true });
    const { meta } = await ether.seed({ x: 0.5, y: 0.5 });
    clock.now += 7 * DAY;
    expect(await ether.tick()).toEqual([]);
    expect(await ether.fetchVisible()).toHaveLength(1);
    clock.now += 1;
    expect(await ether.tick()).toEqual([{ type: 'forgotten', id: meta.id }]);
    expect(await ether.fetchVisible()).toEqual([]);
    expect(await ether.read(meta.id)).toBeNull();
  });

  it('a closed ring lives a moon after it closed — and leaves the map with its creation’s', async () => {
    const clock = { now: 1_000_000_000 };
    let held = true;
    const ether = await etherAt(clock, { held: () => held });
    const { meta } = await ether.seed({ x: 0.5, y: 0.5 });
    // Held five days (the ghosts kept away), then closed by them.
    clock.now += 5 * DAY;
    held = false;
    await closeByGhosts(clock, ether, meta);
    const closedAt = clock.now;
    expect(await ether.read(meta.id)).toHaveLength(4);
    // fetch_constellations reads rings created within thirty days: at
    // closedAt + 26 days the ring is thirty-one days old — gone from the
    // map, though the purge (thirty days after it closed) spares it.
    clock.now = closedAt + 26 * DAY;
    expect(await ether.fetchVisible()).toEqual([]);
    expect(await ether.tick()).toEqual([]);
    clock.now = closedAt + 30 * DAY;
    expect(await ether.tick()).toEqual([]);
    clock.now += 1;
    expect(await ether.tick()).toEqual([{ type: 'forgotten', id: meta.id }]);
    expect(await ether.read(meta.id)).toBeNull();
  });
});

describe('a report', () => {
  it('judges only a closed artifact, once per hand', async () => {
    const clock = { now: 1_000_000 };
    const ether = await etherAt(clock);
    await expect(ether.report('ailleurs', 'SPAM')).rejects.toMatchObject({ code: 'notFound' });
    // An open ring shows nothing readable: nothing to judge.
    const open = (await ether.seed({ x: 0.5, y: 0.5 })).meta;
    await expect(ether.report(open.id, 'SPAM')).rejects.toMatchObject({ code: 'invalidState', message: 'KENOS_INVALID_STATE' });
    await closeByGhosts(clock, ether, open);
    expect(await ether.report(open.id, 'SPAM')).toBe(true);
    expect(await ether.report(open.id, 'DANGER')).toBe(false);
  });
});

describe('the five demo rings', () => {
  it('stand on the sky at every state a traveller can meet, their lines sealed', async () => {
    const ether = await createDemoConstellations({ now: () => 1_700_000_000_000 });
    const rings = await ether.fetchVisible();
    // Newest first, as the ether returns them.
    expect(rings.map((ring) => `${ring.kind}:${ring.state}:${ring.lineCount}/${ring.target}`)).toEqual([
      'POEM:OPEN:0/5',
      'POEM:OPEN:3/6',
      'MELODY:OPEN:2/5',
      'POEM:CLOSED:4/4',
      'MELODY:CLOSED:4/4',
    ]);
    const closedPoem = rings.find((ring) => ring.kind === 'POEM' && ring.state === 'CLOSED')!;
    const lines = await ether.read(closedPoem.id);
    expect(lines?.[0]?.text).toBe('La mer est montée jusqu\'à ma fenêtre');
    const song = rings.find((ring) => ring.kind === 'MELODY' && ring.state === 'CLOSED')!;
    expect((await ether.read(song.id))?.every((line) => line.text.startsWith('{'))).toBe(true);
  });
});
