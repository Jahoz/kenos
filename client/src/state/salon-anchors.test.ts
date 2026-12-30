// The salon anchors (salon_anchor_store.dart): the doors this device
// holds, in the Flutter app's own format under the product's key — the
// seven-day horizon, the forgetting, the survival across a reload, and
// the honest death of a body.
import { describe, expect, it } from 'vitest';
import { ANCHOR_KEY, ANCHOR_TTL_MS, anchorFromJson, anchorToJson, openSalonAnchors, parseSalonAnchors, serializeSalonAnchors, type AnchorStorage, type SalonAnchor } from './salon-anchors';

const DAY = 24 * 3600 * 1000;
const TOKEN = '0f3a9c7e5b2d4186a9c0e7f1b3d5c7a9';

// A storage with the hands of the keystore, read back as the raw
// localStorage would be: what is written is a string, nothing more.
function memoryStorage(initial: Record<string, string> = {}): AnchorStorage & { raw: Map<string, string> } {
  const raw = new Map(Object.entries(initial));
  return {
    raw,
    getItem: (key) => raw.get(key) ?? null,
    setItem: (key, value) => {
      raw.set(key, value);
    },
  };
}

function door(over: Partial<SalonAnchor> = {}): SalonAnchor {
  return { id: 'anneau-1', token: TOKEN, seedX: 0.31, seedY: 0.72, kind: 'POEM', target: 5, heldSince: 1_000_000, ...over };
}

describe('an anchor', () => {
  it('is remembered in the Dart’s own format, under the product’s key', () => {
    const storage = memoryStorage();
    openSalonAnchors(storage, () => 1_000_000).remember(door());
    expect(JSON.parse(storage.raw.get(ANCHOR_KEY) ?? 'null')).toEqual({
      anchors: [{ id: 'anneau-1', token: TOKEN, seedX: 0.31, seedY: 0.72, kind: 'POEM', target: 5, heldSince: 1_000_000 }],
    });
    expect(Object.keys(anchorToJson(door()))).toEqual(['id', 'token', 'seedX', 'seedY', 'kind', 'target', 'heldSince']);
  });

  it('reads what the Dart wrote — the seven keys, the kind grammar, the defaults', () => {
    expect(anchorFromJson({ id: 'a', token: 't', seedX: 0.2, seedY: 0.8, kind: 'MELODY', target: 6, heldSince: 50 })).toEqual({
      id: 'a', token: 't', seedX: 0.2, seedY: 0.8, kind: 'MELODY', target: 6, heldSince: 50,
    });
    // kind falls back to POEM, target and heldSince to zero.
    expect(anchorFromJson({ id: 'b', token: 't', seedX: 1, seedY: 0 })).toMatchObject({ kind: 'POEM', target: 0, heldSince: 0 });
    // No id or no token: not a door.
    expect(anchorFromJson({ token: 't' })).toBeNull();
    expect(anchorFromJson('salon')).toBeNull();
  });

  it('survives a reload: what one page wrote, the next page reads', () => {
    const storage = memoryStorage();
    const first = openSalonAnchors(storage, () => 1_000_000);
    first.remember(door());
    first.remember(door({ id: 'anneau-2', kind: 'MELODY', target: 4, heldSince: 1_000_400 }));
    // The page closes; another opens over the same device.
    const again = openSalonAnchors(storage, () => 1_000_900);
    expect(again.open().map((anchor) => [anchor.id, anchor.token, anchor.kind])).toEqual([
      ['anneau-1', TOKEN, 'POEM'],
      ['anneau-2', TOKEN, 'MELODY'],
    ]);
    expect(again.byId('anneau-2')?.target).toBe(4);
    expect(again.byId('ailleurs')).toBeNull();
  });

  it('older than seven days dies quietly at load — the ether reaped its ring', () => {
    const now = 10 * DAY;
    const written = serializeSalonAnchors([
      door({ id: 'six-days', heldSince: now - 6 * DAY }),
      door({ id: 'six-days-23h', heldSince: now - ANCHOR_TTL_MS + 1 }),
      door({ id: 'seven-days', heldSince: now - ANCHOR_TTL_MS }),
      door({ id: 'eight-days', heldSince: now - 8 * DAY }),
    ]);
    expect(parseSalonAnchors(written, now).map((anchor) => anchor.id)).toEqual(['six-days', 'six-days-23h']);
    // Through the store: the dead door is gone before any hand asks.
    const anchors = openSalonAnchors(memoryStorage({ [ANCHOR_KEY]: written }), () => now);
    expect(anchors.open()).toHaveLength(2);
    expect(anchors.byId('eight-days')).toBeNull();
  });

  it('is told oldest first', () => {
    const anchors = openSalonAnchors(memoryStorage(), () => 1_000_000);
    anchors.remember(door({ id: 'late', heldSince: 900 }));
    anchors.remember(door({ id: 'early', heldSince: 100 }));
    anchors.remember(door({ id: 'middle', heldSince: 500 }));
    expect(anchors.open().map((anchor) => anchor.id)).toEqual(['early', 'middle', 'late']);
  });

  it('is forgotten with its door — closed into its artifact, or reaped — and stays forgotten', () => {
    const storage = memoryStorage();
    const anchors = openSalonAnchors(storage, () => 1_000_000);
    anchors.remember(door());
    anchors.remember(door({ id: 'anneau-2' }));
    anchors.forget('anneau-1');
    expect(anchors.open().map((anchor) => anchor.id)).toEqual(['anneau-2']);
    expect(openSalonAnchors(storage, () => 1_000_001).open().map((anchor) => anchor.id)).toEqual(['anneau-2']);
    // A door already gone: nothing to do, nothing written.
    anchors.forget('anneau-1');
    expect(anchors.open()).toHaveLength(1);
  });

  it('is refreshed in place by a new key — the cut of a fresh key keeps the door, not a second one', () => {
    const anchors = openSalonAnchors(memoryStorage(), () => 1_000_000);
    anchors.remember(door());
    anchors.remember(door({ token: '11111111111111111111111111111111', heldSince: 999 }));
    expect(anchors.open()).toEqual([door({ token: '11111111111111111111111111111111', heldSince: 999 })]);
  });
});

describe('the body’s honest death', () => {
  it('eraseAll darkens every held door at once, and the next page holds none', () => {
    const storage = memoryStorage();
    const anchors = openSalonAnchors(storage, () => 1_000_000);
    anchors.remember(door());
    anchors.remember(door({ id: 'anneau-2' }));
    anchors.eraseAll();
    expect(anchors.open()).toEqual([]);
    expect(JSON.parse(storage.raw.get(ANCHOR_KEY) ?? 'null')).toEqual({ anchors: [] });
    expect(openSalonAnchors(storage, () => 1_000_001).open()).toEqual([]);
  });

  it('on a body that holds nothing writes nothing', () => {
    const storage = memoryStorage({ [ANCHOR_KEY]: serializeSalonAnchors([door({ id: 'gone', heldSince: 0 })]) });
    openSalonAnchors(storage, () => 100 * DAY).eraseAll();
    expect(storage.raw.get(ANCHOR_KEY)).toBe(serializeSalonAnchors([door({ id: 'gone', heldSince: 0 })]));
  });
});

describe('a store that cannot be read', () => {
  it('starts fresh, never throws — corrupted JSON, a wrong shape, a door without a key', () => {
    expect(parseSalonAnchors('not json', 1)).toEqual([]);
    expect(parseSalonAnchors('[]', 1)).toEqual([]);
    expect(parseSalonAnchors('{"doors":[]}', 1)).toEqual([]);
    expect(parseSalonAnchors(null, 1)).toEqual([]);
    expect(parseSalonAnchors('', 1)).toEqual([]);
    const mixed = JSON.stringify({ anchors: [{ id: 'kept', token: 't', heldSince: 5 }, { id: 'no-token', heldSince: 5 }, 'rien', null] });
    expect(parseSalonAnchors(mixed, 6).map((anchor) => anchor.id)).toEqual(['kept']);
  });

  it('never stops the page: a forbidden storage holds the doors for the session only', () => {
    const refused: AnchorStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const anchors = openSalonAnchors(refused, () => 1_000_000);
    expect(anchors.open()).toEqual([]);
    anchors.remember(door());
    expect(anchors.open().map((anchor) => anchor.id)).toEqual(['anneau-1']);
    anchors.forget('anneau-1');
    expect(anchors.open()).toEqual([]);
  });
});
