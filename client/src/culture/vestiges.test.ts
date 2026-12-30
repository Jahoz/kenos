// The page's hand over the vestiges against map_screen.dart: the day's
// drift and the reliquaire laid at rest, the marks the sky paints, the
// breath that asks the library again, the count of the HUD's second line.
import { describe, expect, it } from 'vitest';
import type { VestigeShard } from '../ether/echo';
import { openArtifactMemory, type ArtifactMemory, type KeptArtifact } from '../state/artifact-memory';
import { BLACK_HOLE_EXCLUSION, resolveResting, type Vec2 } from '../sky/laws';
import { BUNDLED_VESTIGES, type VestigeRepository } from './vestige-repository';
import { createVestiges, layTheDay, libraryAngle, shardOfKept, type VestigeMarks } from './vestiges';

const DAY = 24 * 3600 * 1000;
const NOON = new Date(2026, 11, 30, 12).getTime();

const NO_MARKS: VestigeMarks = { isRead: () => false, isKept: () => false };

function memoryStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (name: string) => map.get(name) ?? null,
    setItem: (name: string, value: string) => void map.set(name, String(value)),
    removeItem: (name: string) => void map.delete(name),
    clear: () => void map.clear(),
  };
}

// The day's hidden shards of the bundle, for a memory that keeps one.
function hiddenToday(): VestigeShard {
  const shown = new Set(layTheDay(BUNDLED_VESTIGES, [], NO_MARKS, NOON).sky.map((one) => one.id));
  const hidden = BUNDLED_VESTIGES.find((one) => !shown.has(one.id));
  if (hidden === undefined) throw new Error('the bundle turns whole');
  return hidden;
}

const relic = (shard: VestigeShard): KeptArtifact => ({
  id: shard.id,
  kind: 'vestige',
  x: shard.x,
  y: shard.y,
  texts: [shard.text],
  target: 0,
  keptAt: NOON - DAY,
  source: shard.source,
  vestigeKind: shard.kind,
  curatedBy: null,
});

describe('the day’s drift and the reliquaire', () => {
  it('a kept shard the rotation hides stays in the sky — raised from what the reliquaire kept', () => {
    const hidden = hiddenToday();
    const marks: VestigeMarks = { isRead: () => false, isKept: (id) => id === hidden.id };
    const laid = layTheDay(BUNDLED_VESTIGES, [relic(hidden)], marks, NOON);
    // The library and the HUD count the drift alone; the sky paints the drift and the reliquaire.
    expect(laid.drifting).toHaveLength(8);
    expect(laid.sky).toHaveLength(9);
    const raised = laid.sky.at(-1);
    expect(raised).toMatchObject({ id: hidden.id, text: hidden.text, source: hidden.source, x: hidden.x, y: hidden.y, kept: true, read: false, fresh: false });
    expect(raised?.at).not.toBeNull();
    // A kept ring is not a shard: it does not enter the vestiges.
    expect(layTheDay(BUNDLED_VESTIGES, [{ ...relic(hidden), kind: 'constellation' }], NO_MARKS, NOON).sky).toHaveLength(8);
  });

  it('a shard kept while it drifts is not doubled, and wears its mark', () => {
    const drifting = layTheDay(BUNDLED_VESTIGES, [], NO_MARKS, NOON).drifting[0];
    if (drifting === undefined) throw new Error('no drift');
    const kept: KeptArtifact = { ...relic(BUNDLED_VESTIGES[0]!), id: drifting.id, texts: [drifting.text] };
    const laid = layTheDay(BUNDLED_VESTIGES, [kept], { isRead: () => false, isKept: (id) => id === drifting.id }, NOON);
    expect(laid.sky).toHaveLength(8);
    expect(laid.sky.filter((one) => one.id === drifting.id)).toHaveLength(1);
    expect(laid.sky.find((one) => one.id === drifting.id)?.kept).toBe(true);
  });

  it('the marks travel with the shard: read rests, kept burns, the newborn is flagged', () => {
    const newborn: VestigeShard = { id: 'n001', kind: 'fact', text: 'un fait tout neuf', source: 'astronomie', x: 0.3, y: 0.3, createdAt: NOON - 3 * DAY };
    const library = [...BUNDLED_VESTIGES, newborn];
    const readId = layTheDay(library, [], NO_MARKS, NOON).drifting.find((one) => one.id !== 'n001')?.id ?? '';
    const marks: VestigeMarks = {
      isRead: (id) => id === readId,
      isKept: (id) => id === BUNDLED_VESTIGES[1]!.id,
    };
    const laid = layTheDay(library, [relic(BUNDLED_VESTIGES[1]!)], marks, NOON);
    const byId = new Map(laid.sky.map((one) => [one.id, one]));
    expect(byId.get('n001')).toMatchObject({ kind: 'FAIT', fresh: true, createdAt: NOON - 3 * DAY });
    expect(byId.get(readId)).toMatchObject({ read: true, kept: false });
    expect(byId.get(BUNDLED_VESTIGES[1]!.id)).toMatchObject({ kept: true, fresh: false, createdAt: null });
    // The interface's words, on every shard.
    expect(byId.get(BUNDLED_VESTIGES[1]!.id)?.kind).toBe('ÉTYMOLOGIE');
  });

  it('everything rests where the law lays it — in id order, the hole kept clear', () => {
    // Six newborns of the bundle (the moon of favour keeps them adrift
    // whatever their slot), at their bundled seeds.
    const seeds = BUNDLED_VESTIGES.slice(0, 6).map((one) => ({ ...one, createdAt: NOON - DAY }));
    const laid = layTheDay(seeds, [], NO_MARKS, NOON);
    expect(laid.sky).toHaveLength(6);
    // kenos_system.dart, resolveResting — called in id order, each clear
    // of the ones already placed.
    const occupied: Vec2[] = [];
    for (const shard of [...seeds].sort((a, b) => (a.id < b.id ? -1 : 1))) {
      const at = resolveResting({ x: shard.x, y: shard.y }, occupied);
      occupied.push(at);
      expect(laid.sky.find((one) => one.id === shard.id)?.at).toEqual(at);
    }
    for (const at of laid.sky.map((one) => one.at)) {
      expect(Math.hypot(at.x - 0.5, at.y - 0.5)).toBeGreaterThanOrEqual(BLACK_HOLE_EXCLUSION - 1e-9);
    }
    // The true place never moves: only the resting one is resolved.
    for (const shard of seeds) {
      expect(laid.sky.find((one) => one.id === shard.id)).toMatchObject({ x: shard.x, y: shard.y });
    }
  });

  it('the id decides the order of the cascade — not the wire', () => {
    // Two newborns at one seed: the moon of favour keeps both adrift
    // whatever their slot.
    const fresh = (id: string): VestigeShard => ({ id, kind: 'quote', text: 't', source: 's', x: 0.3, y: 0.3, createdAt: NOON - DAY });
    const shards = [fresh('zz'), fresh('aa')];
    const forward = layTheDay(shards, [], NO_MARKS, NOON).sky;
    const backward = layTheDay([...shards].reverse(), [], NO_MARKS, NOON).sky;
    const placeOf = (list: readonly { id: string; at: { x: number; y: number } }[], id: string) => list.find((one) => one.id === id)?.at;
    // The same sky either way the wire brought them: aa rests at the seed, zz steps aside.
    expect(placeOf(forward, 'aa')).toEqual({ x: 0.3, y: 0.3 });
    expect(placeOf(forward, 'aa')).toEqual(placeOf(backward, 'aa'));
    expect(placeOf(forward, 'zz')).toEqual(placeOf(backward, 'zz'));
    expect(placeOf(forward, 'zz')).not.toEqual({ x: 0.3, y: 0.3 });
    // The list keeps the wire's order; only the layout is sorted.
    expect(forward.map((one) => one.id)).toEqual(['zz', 'aa']);
    expect(backward.map((one) => one.id)).toEqual(['aa', 'zz']);
  });

  it('a kept shard is raised whole — its kind, its credit, its first text', () => {
    const kept: KeptArtifact = { id: 'v003', kind: 'vestige', x: 0.777, y: 0.95, texts: ['Le silence est un ami qui ne trahit jamais.', 'un second texte ignoré'], target: 0, keptAt: 1, source: 'Confucius', vestigeKind: 'quote', curatedBy: null };
    expect(shardOfKept(kept)).toEqual({ id: 'v003', kind: 'quote', text: 'Le silence est un ami qui ne trahit jamais.', source: 'Confucius', x: 0.777, y: 0.95, createdAt: null });
    // What an older memory kept without the credit (map_screen.dart: ?? 'quote', ?? 'kenos').
    expect(shardOfKept({ ...kept, vestigeKind: null, source: null, texts: [] })).toMatchObject({ kind: 'quote', source: 'kenos', text: '' });
  });

  it('the library’s diamonds each point their own way, and never turn', () => {
    const angles = BUNDLED_VESTIGES.map((one) => libraryAngle(one.id));
    expect(angles.every((angle) => angle >= 0 && angle < Math.PI)).toBe(true);
    expect(angles).toEqual(BUNDLED_VESTIGES.map((one) => libraryAngle(one.id)));
    expect(new Set(angles.map((angle) => angle.toFixed(4))).size).toBeGreaterThan(6);
  });
});

describe('the page’s hand over the vestiges', () => {
  function repository(libraries: readonly (readonly VestigeShard[])[]): { repo: VestigeRepository; asked: number } {
    const state = { asked: 0 };
    const repo: VestigeRepository = {
      async fetchAll() {
        const answer = libraries[Math.min(state.asked, libraries.length - 1)] ?? [];
        state.asked += 1;
        return [...answer];
      },
      onSessionSettled: () => undefined,
    };
    return { repo, get asked() {
      return state.asked;
    } };
  }

  it('the first lay is the bundle’s; the breath asks the library again, and the sky list follows in place', async () => {
    const ether = [
      { id: 'e001', kind: 'fact', text: 'un fait de l’éther', source: 'astronomie', x: 0.2, y: 0.2, createdAt: NOON - DAY },
      { id: 'e002', kind: 'quote', text: 'une citation de l’éther', source: 'Sénèque', x: 0.8, y: 0.8, createdAt: NOON - DAY },
    ];
    const { repo, asked } = repository([ether]);
    const vestiges = createVestiges({ repository: repo, storage: null, memory: () => null, now: () => NOON });
    const list = vestiges.sky;
    expect(asked).toBe(0);
    expect(list).toHaveLength(8);
    expect(list.map((one) => one.id)).toEqual(expect.arrayContaining(['v001']));

    await vestiges.load();
    // The same very array — the sky holds it.
    expect(vestiges.sky).toBe(list);
    expect(list).toHaveLength(2);
    expect(list.map((one) => one.id)).toEqual(['e001', 'e002']);
    expect(list.every((one) => one.fresh)).toBe(true);
    // The library shows the very shards the sky paints.
    expect(vestiges.drifting()[0]).toBe(list[0]);
    expect(vestiges.drifting()).toHaveLength(2);
    // The library settles the day's count.
    expect(vestiges.unread()).toBe(2);
  });

  it('the reliquaire of the device enters the first lay — read from the keys before the memory lives', () => {
    const hidden = hiddenToday();
    const shown = layTheDay(BUNDLED_VESTIGES, [], NO_MARKS, NOON).sky[0]!;
    const storage = memoryStorage({
      'kenos.artifact_memory': JSON.stringify({ read: { [shown.id]: NOON - DAY }, kept: [relic(hidden)], contributed: [], closureTold: [] }),
    });
    const before = createVestiges({ repository: repository([[BUNDLED_VESTIGES[0]!]]).repo, storage, memory: () => null, now: () => NOON });
    expect(before.sky.at(-1)).toMatchObject({ id: hidden.id, kept: true, read: false });
    expect(before.sky[0]).toMatchObject({ id: shown.id, read: true });
    // Once the memory lives, its truth is the sky's.
    const memory: ArtifactMemory = openArtifactMemory(storage, () => NOON);
    const live = createVestiges({ repository: repository([[BUNDLED_VESTIGES[0]!]]).repo, storage, memory: () => memory, now: () => NOON });
    expect(live.sky.at(-1)).toMatchObject({ id: hidden.id, kept: true, read: false });
    expect(live.sky[0]).toMatchObject({ id: shown.id, read: true });
  });

  it('the HUD counts the drifting shards not read — a read leaves the count, a keep does not', async () => {
    const storage = memoryStorage();
    const memory: ArtifactMemory = openArtifactMemory(storage, () => NOON);
    const vestiges = createVestiges({ repository: repository([BUNDLED_VESTIGES]).repo, storage, memory: () => memory, now: () => NOON });
    // The boot's breath: from here the memory is the sky's truth.
    await vestiges.load();
    expect(vestiges.unread()).toBe(8);
    const first = vestiges.drifting()[0]!;
    const last = vestiges.drifting().at(-1)!;
    memory.markRead(first.id);
    // The count reads the memory as it is now; the sky's marks wait for refresh.
    expect(vestiges.unread()).toBe(7);
    expect(vestiges.sky.find((one) => one.id === first.id)?.read).toBe(false);
    vestiges.refresh();
    expect(vestiges.sky.find((one) => one.id === first.id)?.read).toBe(true);

    memory.keep(relic(BUNDLED_VESTIGES.find((one) => one.id === last.id)!));
    vestiges.refresh();
    expect(vestiges.sky.find((one) => one.id === last.id)?.kept).toBe(true);
    expect(vestiges.unread()).toBe(7);
  });

  it('a repository that throws leaves the sky as it stands', async () => {
    const repo: VestigeRepository = {
      fetchAll: async () => {
        throw new Error('unreachable');
      },
      onSessionSettled: () => undefined,
    };
    const vestiges = createVestiges({ repository: repo, storage: null, memory: () => null, now: () => NOON });
    await vestiges.load();
    expect(vestiges.sky).toHaveLength(8);
  });

  it('the first lay never asks the memory — it does not live yet (the rings are created after the sky)', async () => {
    // Seen live on the local ether (30/12): the page could not open its
    // sky — "Cannot access 'corpses' before initialization".
    let alive = false;
    const memory = (): ArtifactMemory | null => {
      if (!alive) throw new ReferenceError('Cannot access corpses before initialization');
      return null;
    };
    const hidden = hiddenToday();
    const storage = memoryStorage({ 'kenos.artifact_memory': JSON.stringify({ read: {}, kept: [relic(hidden)], contributed: [], closureTold: [] }) });
    const vestiges = createVestiges({ repository: repository([BUNDLED_VESTIGES]).repo, storage, memory, now: () => NOON });
    expect(vestiges.sky.at(-1)).toMatchObject({ id: hidden.id, kept: true });
    expect(vestiges.unread()).toBe(8);
    const breath = vestiges.load();
    // The rest of the boot runs before the breath lands: the memory lives by then.
    alive = true;
    await breath;
    // A page whose memory answers nothing keeps the boot's reading.
    expect(vestiges.sky.at(-1)).toMatchObject({ id: hidden.id, kept: true });
  });
});
