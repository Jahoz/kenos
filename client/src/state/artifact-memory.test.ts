// The traveller's memory of artifacts against artifact_memory.dart: the
// week of a read marker, the seven of the reliquaire, what a ring's death
// takes — and the Flutter app's own JSON, read and written as it is.
import { Buffer } from 'node:buffer';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { KEEP_LIMIT, MEMORY_KEY, READ_TTL_MS, keptToJson, openArtifactMemory, parseArtifactMemory, serializeArtifactMemory } from './artifact-memory';
import { KEYSTORE_NAMESPACE, openKeystore } from './keystore';

const DAY = 24 * 3600 * 1000;
const NOW = 1767043200000; // 2026-12-30T00:00:00Z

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

const shard = (id: string, keptAt = NOW) => ({
  id,
  kind: 'vestige' as const,
  x: 0.5,
  y: 0.5,
  texts: [`le texte de ${id}`],
  target: 0,
  keptAt,
  source: 'kenos',
  vestigeKind: 'quote',
  curatedBy: null,
});

describe('the traveller’s memory of artifacts', () => {
  it('a read marker fades after a week — not one day sooner', () => {
    let now = NOW;
    const storage = memoryStorage();
    const memory = openArtifactMemory(storage, () => now);
    expect(memory.isRead('v001')).toBe(false);
    memory.markRead('v001');
    expect(memory.isRead('v001')).toBe(true);

    // Six days: still a memory. The eighth day: a discovery again.
    now = NOW + 6 * DAY;
    expect(openArtifactMemory(storage, () => now).isRead('v001')).toBe(true);
    now = NOW + 7 * DAY;
    expect(openArtifactMemory(storage, () => now).isRead('v001')).toBe(false);
    // The pruning is the load's, the writing the next gesture's: what
    // faded is no longer carried.
    openArtifactMemory(storage, () => now).markRead('v009');
    expect(JSON.parse(storage.getItem(MEMORY_KEY) ?? '{}').read).toEqual({ v009: NOW + 7 * DAY });
    expect(READ_TTL_MS).toBe(7 * DAY);
  });

  it('the reliquaire holds seven objects; the eighth returns the oldest to the sky', () => {
    const storage = memoryStorage();
    const memory = openArtifactMemory(storage, () => NOW);
    expect(KEEP_LIMIT).toBe(7);
    for (let n = 1; n <= 7; n += 1) {
      expect(memory.keep(shard(`v00${n}`))).toBeNull();
    }
    expect(memory.kept().map((item) => item.id)).toEqual(['v001', 'v002', 'v003', 'v004', 'v005', 'v006', 'v007']);

    // The eighth: the oldest goes back to the sky, and is returned.
    const released = memory.keep(shard('v008'));
    expect(released?.id).toBe('v001');
    expect(memory.kept().map((item) => item.id)).toEqual(['v002', 'v003', 'v004', 'v005', 'v006', 'v007', 'v008']);
    expect(memory.isKept('v001')).toBe(false);
    expect(memory.keptById('v008')?.texts).toEqual(['le texte de v008']);

    // Keeping the same object again replaces it: nothing has to go.
    expect(memory.keep(shard('v004', NOW + DAY))).toBeNull();
    expect(memory.kept().map((item) => item.id)).toEqual(['v002', 'v003', 'v005', 'v006', 'v007', 'v008', 'v004']);
  });

  it('a kept vestige keeps its credit and its kind — what the reliquaire needs to raise it again', () => {
    const memory = openArtifactMemory(memoryStorage(), () => NOW);
    memory.keep({ ...shard('v003'), source: 'Confucius', vestigeKind: 'quote', x: 0.777, y: 0.95 });
    const kept = memory.keptById('v003');
    expect(kept).toEqual({
      id: 'v003',
      kind: 'vestige',
      x: 0.777,
      y: 0.95,
      texts: ['le texte de v003'],
      target: 0,
      keptAt: NOW,
      source: 'Confucius',
      vestigeKind: 'quote',
      curatedBy: null,
    });
  });

  it('a ring’s death takes what was told about it, and only that', () => {
    // S10 (PORT_WEB_V4 §10.3): contributions and closures told were never
    // pruned, though rings die at seven or thirty days.
    const storage = memoryStorage();
    const memory = openArtifactMemory(storage, () => NOW);
    memory.markContributed('ring-a');
    memory.markClosureTold('ring-a');
    memory.markContributed('ring-b');
    memory.markRead('ring-a');
    memory.keep({ ...shard('ring-a'), kind: 'constellation', texts: ['un vers'], target: 4 });

    memory.forget('ring-a');
    expect(memory.contributedTo('ring-a')).toBe(false);
    expect(memory.closureTold('ring-a')).toBe(false);
    expect(memory.contributedTo('ring-b')).toBe(true);
    // The read marker fades on its own; what is kept stays — the
    // reliquaire is the memory that outlives the ring.
    expect(memory.isRead('ring-a')).toBe(true);
    expect(memory.isKept('ring-a')).toBe(true);

    // Forgetting what was never told writes nothing.
    const before = storage.getItem(MEMORY_KEY);
    memory.forget('ring-zzz');
    expect(storage.getItem(MEMORY_KEY)).toBe(before);
  });

  it('every hand loads first: a contribution before any read empties nothing', () => {
    // The Flutter app wrote a reliquaire; the page's first gesture is a
    // line given to a ring — it must not overwrite the memory with an
    // empty hand.
    const dart = JSON.stringify({
      read: { v001: NOW - DAY },
      kept: [{ id: 'v001', kind: 'vestige', x: 0.7857, y: 0.7329, texts: ['Tu es fait pour te vider'], target: 0, keptAt: NOW - DAY, source: 'après Rilke', vestigeKind: 'quote', curatedBy: null }],
      contributed: [],
      closureTold: [],
    });
    const storage = memoryStorage({ [MEMORY_KEY]: dart });
    const memory = openArtifactMemory(storage, () => NOW);
    memory.markContributed('c0ffee00');
    memory.markClosureTold('c0ffee00');
    expect(memory.isKept('v001')).toBe(true);
    expect(memory.isRead('v001')).toBe(true);
    expect(memory.contributedTo('c0ffee00')).toBe(true);
  });
});

describe('the Flutter app’s own format', () => {
  // What artifact_memory.dart persists: jsonEncode of the four sets, a
  // KeptArtifact as its toJson writes it — nulls included.
  const RING = 'c0ffee00-0000-4000-8000-000000000001';
  const DART_MEMORY =
    '{"read":{"v001":' +
    (NOW - 3 * DAY) +
    ',"c1":' +
    (NOW - 8 * DAY) +
    '},"kept":[{"id":"v003","kind":"vestige","x":0.777,"y":0.95,"texts":["Le silence est un ami qui ne trahit jamais."],"target":0,"keptAt":' +
    (NOW - DAY) +
    ',"source":"Confucius","vestigeKind":"quote","curatedBy":null},{"id":"' +
    RING +
    '","kind":"constellation","x":0.22,"y":0.3,"texts":["La mer est montée","et y a posé une chaise vide"],"target":4,"keptAt":' +
    NOW +
    ',"source":null,"vestigeKind":null,"curatedBy":"VICTOR HUGO"}],"contributed":["ring-b"],"closureTold":["ring-b"]}';

  it('reads what the Flutter app wrote, as artifact_memory.dart reads it', () => {
    const memory = openArtifactMemory(memoryStorage({ [MEMORY_KEY]: DART_MEMORY }), () => NOW);
    // Within the week: kept. A marker of eight days: gone.
    expect(memory.isRead('v001')).toBe(true);
    expect(memory.isRead('c1')).toBe(false);
    expect(memory.isKept('v003')).toBe(true);
    expect(memory.keptById('v003')).toEqual({
      id: 'v003',
      kind: 'vestige',
      x: 0.777,
      y: 0.95,
      texts: ['Le silence est un ami qui ne trahit jamais.'],
      target: 0,
      keptAt: NOW - DAY,
      source: 'Confucius',
      vestigeKind: 'quote',
      curatedBy: null,
    });
    expect(memory.keptById(RING)).toEqual({
      id: RING,
      kind: 'constellation',
      x: 0.22,
      y: 0.3,
      texts: ['La mer est montée', 'et y a posé une chaise vide'],
      target: 4,
      keptAt: NOW,
      source: null,
      vestigeKind: null,
      curatedBy: 'VICTOR HUGO',
    });
    expect(memory.contributedTo('ring-b')).toBe(true);
    expect(memory.closureTold('ring-b')).toBe(true);
    // Nothing changed: the load pruned the faded marker, the page did not write.
    expect(memory.kept()).toHaveLength(2);
  });

  it('writes what the Flutter app reads: the four sets, a kept object with its ten keys', () => {
    const storage = memoryStorage();
    const memory = openArtifactMemory(storage, () => NOW);
    memory.markRead('v001');
    memory.keep({ ...shard('v003'), source: 'Confucius' });
    memory.markContributed('ring-a');
    memory.markClosureTold('ring-b');
    const written: unknown = JSON.parse(storage.getItem(MEMORY_KEY) ?? 'null');
    expect(written).toEqual({
      read: { v001: NOW },
      kept: [{ id: 'v003', kind: 'vestige', x: 0.5, y: 0.5, texts: ['le texte de v003'], target: 0, keptAt: NOW, source: 'Confucius', vestigeKind: 'quote', curatedBy: null }],
      contributed: ['ring-a'],
      closureTold: ['ring-b'],
    });
    // The Dart's own keys, in its own reading (KeptArtifact.fromJson).
    expect(Object.keys(keptToJson(shard('v009')))).toEqual(['id', 'kind', 'x', 'y', 'texts', 'target', 'keptAt', 'source', 'vestigeKind', 'curatedBy']);
  });

  it('reads through the keystore: a memory the plugin sealed opens, and seals again under the same key', async () => {
    // flutter_secure_storage web: `base64(iv).base64(ciphertext ‖ tag)`
    // under `FlutterSecureStorage.kenos.artifact_memory`.
    const seal = (key: Buffer, plaintext: string): string => {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      const sealed = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final(), cipher.getAuthTag()]);
      return `${iv.toString('base64')}.${sealed.toString('base64')}`;
    };
    const key = randomBytes(32);
    const raw = memoryStorage({
      [KEYSTORE_NAMESPACE]: key.toString('base64'),
      [`${KEYSTORE_NAMESPACE}.${MEMORY_KEY}`]: seal(key, DART_MEMORY),
    });
    const store = await openKeystore(raw);
    const memory = openArtifactMemory(store, () => NOW);
    expect(memory.isKept('v003')).toBe(true);
    expect(memory.keptById('v003')?.source).toBe('Confucius');

    // A change seals again, as the plugin would read it.
    memory.keep(shard('v009'));
    await store.flush();
    const sealed = raw.getItem(`${KEYSTORE_NAMESPACE}.${MEMORY_KEY}`) ?? '';
    const [iv, rest] = sealed.split('.');
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv ?? '', 'base64'));
    const bytes = Buffer.from(rest ?? '', 'base64');
    decipher.setAuthTag(bytes.subarray(bytes.length - 16));
    const clear = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(0, bytes.length - 16)), decipher.final()]).toString('utf8')) as { kept: { id: string }[] };
    expect(clear.kept.map((item) => item.id)).toEqual(['v003', RING, 'v009']);
  });

  it('a memory that does not read starts fresh, and never throws', () => {
    expect(parseArtifactMemory(null, NOW)).toEqual({ readAt: {}, kept: [], contributed: [], closureTold: [] });
    expect(parseArtifactMemory('', NOW).kept).toEqual([]);
    expect(parseArtifactMemory('{not json', NOW).kept).toEqual([]);
    expect(parseArtifactMemory('[1,2]', NOW).contributed).toEqual([]);
    expect(parseArtifactMemory('"une chaîne"', NOW).closureTold).toEqual([]);
    // A kept object without its culture, or without a place, is not one;
    // its neighbours survive it.
    const odd = parseArtifactMemory(
      JSON.stringify({
        kept: [{ id: 'a', kind: 'vestige', x: 0.5, y: 0.5 }, { id: 'b', kind: 'vestige', x: 'x', y: 0.5, texts: ['t'] }, { id: 'c', kind: 'vestige', x: 0.5, y: 0.5, texts: ['t', 7] }],
        read: 'pas-une-map',
        contributed: [1, 'ok', null],
      }),
      NOW,
    );
    expect(odd.kept.map((item) => item.id)).toEqual(['c']);
    expect(odd.kept[0]?.texts).toEqual(['t']);
    expect(odd.readAt).toEqual({});
    expect(odd.contributed).toEqual(['ok']);
    // What parses serializes back whole.
    expect(parseArtifactMemory(serializeArtifactMemory(odd), NOW)).toEqual(odd);
  });

  it('a storage that refuses is survived: the memory lives on for the session', () => {
    const refusing: Storage = {
      get length() {
        return 0;
      },
      key: () => null,
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => void 0,
      clear: () => void 0,
    };
    const memory = openArtifactMemory(refusing, () => NOW);
    memory.markRead('v001');
    memory.keep(shard('v002'));
    expect(memory.isRead('v001')).toBe(true);
    expect(memory.isKept('v002')).toBe(true);
  });
});
