// The rings' sync and the page's rings against the product's law
// (map_screen.dart: _loadConstellations, _skyBreath, _tellClosedPoems;
// artifact_memory.dart: the reliquaire).
import { describe, expect, it, vi } from 'vitest';
import { createRingStore, untoldClosure, type RingStore } from './corpse';
import { createConstellationSync, SKY_BREATH_MS } from './sync';
import type { ConstellationRepository } from './repository';
import type { ConstellationMeta } from './wire';

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key);
    },
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

const meta = (id: string, over: Partial<ConstellationMeta> = {}): ConstellationMeta => ({
  id,
  seed: { x: 0.3, y: 0.7 },
  state: 'OPEN',
  lineCount: 0,
  target: 5,
  kind: 'POEM',
  curatedBy: null,
  createdAt: 1_000,
  ...over,
});

describe('the page’s rings', () => {
  it('land whole: the ether’s truth wins, a forgotten ring leaves the sky, the version says when', () => {
    const store = createRingStore({ storage: null });
    expect(store.land([meta('a'), meta('b', { state: 'CLOSED', lineCount: 4 })])).toBe(true);
    expect(store.rings.map((ring) => ring.id)).toEqual(['a', 'b']);
    const version = store.version;
    expect(store.land([meta('a'), meta('b', { state: 'CLOSED', lineCount: 4 })])).toBe(false);
    expect(store.version).toBe(version);
    expect(store.land([meta('a', { lineCount: 1 })])).toBe(true);
    expect(store.rings.map((ring) => [ring.id, ring.lineCount])).toEqual([['a', 1]]);
    expect(store.version).toBe(version + 1);
    expect(store.ringById('b')).toBeNull();
    // The sky's list is the page's: the ether's rings, nothing more.
    expect(store.shown()).toEqual(store.rings);
  });

  it('rest in serene real estate: a ring that kept its seed keeps its place, two seeds never stack', () => {
    const store = createRingStore({ storage: null });
    store.land([meta('a', { seed: { x: 0.25, y: 0.75 } }), meta('b', { seed: { x: 0.25, y: 0.75 } })]);
    const [a, b] = store.rings;
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(Math.hypot(a!.at.x - b!.at.x, a!.at.y - b!.at.y)).toBeGreaterThanOrEqual(0.08 - 1e-9);
    store.land([meta('c', { seed: { x: 0.9, y: 0.1 } }), meta('a', { seed: { x: 0.25, y: 0.75 }, lineCount: 2 }), meta('b', { seed: { x: 0.25, y: 0.75 } })]);
    expect(store.rings.find((ring) => ring.id === 'a')?.at).toEqual(a!.at);
    expect(store.rings.find((ring) => ring.id === 'b')?.at).toEqual(b!.at);
    expect(store.rings.find((ring) => ring.id === 'a')?.lineCount).toBe(2);
  });

  it('the reliquaire shows a kept constellation whose original left the ether, ember-marked, with its lines', () => {
    const store = createRingStore({ storage: memoryStorage() });
    expect(store.memory).not.toBeNull();
    store.land([meta('a', { state: 'CLOSED', lineCount: 2, target: 2 })]);
    store.keep({ id: 'a', kind: 'constellation', x: 0.3, y: 0.7, texts: ['un', 'deux'], target: 2, keptAt: 5, curatedBy: 'QUELQU\'UN' });
    // While the ether still holds it, the ring is the ether's.
    expect(store.shown().map((ring) => ring.id)).toEqual(['a']);
    expect(store.shown()[0]?.reliquary).toBeUndefined();
    store.land([]);
    const relic = store.ringById('a');
    expect(relic).toMatchObject({ state: 'CLOSED', reliquary: true, lines: ['un', 'deux'], curatedBy: 'QUELQU\'UN', lineCount: 2 });
    expect(store.rings).toEqual([]);
  });

  it('a ring this hand sowed is known to it across landings', () => {
    const store = createRingStore({ storage: null });
    store.markSown('a');
    store.land([meta('a'), meta('b')]);
    expect(store.rings.map((ring) => ring.seededByMe)).toEqual([true, false]);
    expect(store.isHeld('a')).toBe(false);
    store.hold('a');
    expect(store.isHeld('a')).toBe(true);
    store.release('a');
    expect(store.isHeld('a')).toBe(false);
  });
});

describe('the closure whisper (V3.45)', () => {
  function handsThatWrote(storage = memoryStorage()): RingStore {
    const store = createRingStore({ storage });
    store.memory?.markContributed('mine');
    store.memory?.markContributed('lue');
    store.memory?.markContributed('gardee');
    store.memory?.markRead('lue');
    store.keep({ id: 'gardee', kind: 'constellation', x: 0.1, y: 0.1, texts: ['x'], target: 1, keptAt: 0, curatedBy: null });
    store.land([meta('etrangere', { state: 'CLOSED' }), meta('ouverte'), meta('lue', { state: 'CLOSED' }), meta('gardee', { state: 'CLOSED' }), meta('mine', { state: 'CLOSED' })]);
    return store;
  }

  it('a closed ring of these hands, unread and untold, is the one to tell — strangers’ and open rings are not', () => {
    const store = handsThatWrote();
    expect(untoldClosure(store.rings, store.memory)?.id).toBe('mine');
    // Told: the sky does not nag.
    store.memory?.markClosureTold('mine');
    expect(untoldClosure(store.rings, store.memory)).toBeNull();
  });

  it('a poem already lived with is remembered without a word', () => {
    const store = handsThatWrote();
    store.memory?.markClosureTold('mine');
    expect(untoldClosure(store.rings, store.memory)).toBeNull();
    expect(store.memory?.closureTold('lue')).toBe(true);
    expect(store.memory?.closureTold('gardee')).toBe(true);
    expect(untoldClosure(store.rings, null)).toBeNull();
  });

  it('one poem at a time: the next landing tells the next', () => {
    const store = handsThatWrote();
    store.land([...store.rings.map((ring) => meta(ring.id, { state: ring.state })), meta('autre', { state: 'CLOSED' })]);
    store.memory?.markContributed('autre');
    expect(untoldClosure(store.rings, store.memory)?.id).toBe('mine');
    store.memory?.markClosureTold('mine');
    expect(untoldClosure(store.rings, store.memory)?.id).toBe('autre');
  });
});

describe('the sync', () => {
  const visible = (metas: readonly ConstellationMeta[]): Pick<ConstellationRepository, 'fetchVisible'> => ({ fetchVisible: async () => metas });

  it('lands the ether’s rings and tells the page after every landing', async () => {
    const store = createRingStore({ storage: null });
    const onLanded = vi.fn();
    const sync = createConstellationSync({ repository: visible([meta('a')]), store, onLanded });
    expect(await sync.refresh())?.toBe(store.rings);
    expect(store.rings.map((ring) => ring.id)).toEqual(['a']);
    expect(onLanded).toHaveBeenCalledWith(store.rings);
    expect(onLanded).toHaveBeenCalledTimes(1);
  });

  it('a ring the ether no longer returns takes what these hands were told about it — a kept object stays (S10)', async () => {
    const store = createRingStore({ storage: memoryStorage() });
    let metas: readonly ConstellationMeta[] = [meta('a', { state: 'CLOSED', lineCount: 2, target: 2 }), meta('b')];
    const sync = createConstellationSync({ repository: { fetchVisible: async () => metas }, store });
    await sync.refresh();
    store.memory?.markContributed('a');
    store.memory?.markContributed('b');
    store.memory?.markClosureTold('a');
    store.keep({ id: 'a', kind: 'constellation', x: 0.3, y: 0.7, texts: ['un', 'deux'], target: 2, keptAt: 5, curatedBy: null });
    expect(store.memory?.contributedTo('a')).toBe(true);
    // The ether lets both go: the told stories follow, the kept one remains.
    metas = [];
    await sync.refresh();
    expect(store.rings).toEqual([]);
    expect(store.memory?.contributedTo('a')).toBe(false);
    expect(store.memory?.contributedTo('b')).toBe(false);
    expect(store.memory?.closureTold('a')).toBe(false);
    expect(store.memory?.isKept('a')).toBe(true);
  });

  it('a ring held behind a door is hidden, not dead: absent from the ether’s list, the hands keep what they were told (salons × S10)', async () => {
    const store = createRingStore({ storage: memoryStorage() });
    // The door this device holds: the ether never lists its ring.
    const held = ['salon'];
    const sync = createConstellationSync({ repository: visible([]), store, held: () => held });
    store.land([meta('salon', { state: 'OPEN', lineCount: 1 })]);
    store.memory?.markContributed('salon');
    await sync.refresh();
    expect(store.rings).toEqual([]);
    expect(store.memory?.contributedTo('salon')).toBe(true);
    // The door is gone — closed into its artifact, or reaped: the ring is
    // dead like any other, and the told stories follow.
    held.length = 0;
    await sync.refresh();
    expect(store.memory?.contributedTo('salon')).toBe(false);
  });

  it('past the ether’s hundred an absent ring is not declared dead — the page is full, not the ether empty', async () => {
    const store = createRingStore({ storage: memoryStorage() });
    let metas: readonly ConstellationMeta[] = [meta('a')];
    const sync = createConstellationSync({ repository: { fetchVisible: async () => metas }, store });
    await sync.refresh();
    store.memory?.markContributed('a');
    metas = Array.from({ length: 100 }, (_, index) => meta(`r${index}`));
    await sync.refresh();
    expect(store.rings).toHaveLength(100);
    expect(store.memory?.contributedTo('a')).toBe(true);
  });

  it('an unreachable ether leaves the rings standing — nothing thrown, the page still told nothing', async () => {
    const store = createRingStore({ storage: null });
    store.land([meta('a')]);
    const onLanded = vi.fn();
    const fetchVisible = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    const sync = createConstellationSync({ repository: { fetchVisible }, store, onLanded });
    expect(await sync.refresh()).toBeNull();
    expect(store.rings.map((ring) => ring.id)).toEqual(['a']);
    expect(onLanded).not.toHaveBeenCalled();
  });

  it('a breath that falls while another is in flight waits for it, then asks once more', async () => {
    const store = createRingStore({ storage: null });
    let answer: (metas: readonly ConstellationMeta[]) => void = () => {};
    const fetchVisible = vi.fn(() => new Promise<readonly ConstellationMeta[]>((resolve) => { answer = resolve; }));
    const sync = createConstellationSync({ repository: { fetchVisible }, store });
    const first = sync.refresh();
    const second = sync.refresh();
    expect(fetchVisible).toHaveBeenCalledTimes(1);
    answer([meta('a')]);
    await first;
    // The second ask went out once the first had settled.
    await second;
    await Promise.resolve();
    expect(fetchVisible).toHaveBeenCalledTimes(2);
    expect(store.rings.map((ring) => ring.id)).toEqual(['a']);
  });

  it('the sky breathes every ninety seconds', async () => {
    vi.useFakeTimers();
    try {
      const store = createRingStore({ storage: null });
      const fetchVisible = vi.fn(async () => [meta('a')]);
      const sync = createConstellationSync({ repository: { fetchVisible }, store });
      sync.start();
      await vi.advanceTimersByTimeAsync(SKY_BREATH_MS - 1);
      expect(fetchVisible).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchVisible).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(SKY_BREATH_MS * 3);
      expect(fetchVisible).toHaveBeenCalledTimes(4);
      sync.stop();
      await vi.advanceTimersByTimeAsync(SKY_BREATH_MS * 2);
      expect(fetchVisible).toHaveBeenCalledTimes(4);
    } finally {
      vi.useRealTimers();
    }
  });
});
