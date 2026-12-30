import { describe, expect, it } from 'vitest';
import { anchorFromJson, anchorToJson, isLivingAnchor, travellingAnchors, type SalonAnchor } from './anchor';
import { createKeystoreDoors } from './doors-keystore';

const NOW = 1_760_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

function door(n: number, heldSince: number): SalonAnchor {
  return { id: `ring-${n}`, token: `a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d${n}`, seedX: 0.5, seedY: 0.4 + n * 0.01, kind: 'POEM', target: 5, heldSince };
}

// A storage that keeps its values as a real one does.
function kept() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

describe('the doors the ballot carries (salon_anchor_store.dart)', () => {
  it('a door lives seven days — to the millisecond', () => {
    expect(isLivingAnchor(door(1, NOW - 7 * DAY + 1), NOW)).toBe(true);
    expect(isLivingAnchor(door(1, NOW - 7 * DAY), NOW)).toBe(false);
    expect(isLivingAnchor(door(1, NOW - 8 * DAY), NOW)).toBe(false);
  });

  it('eight travel at most, the oldest first', () => {
    const held = [door(3, NOW - 3000), door(1, NOW - 1000), door(2, NOW - 2000), door(4, NOW - 4000), door(5, NOW - 5000), door(6, NOW - 6000), door(7, NOW - 7000), door(8, NOW - 8000), door(9, NOW - 9000), door(10, NOW - 10_000)];
    expect(travellingAnchors(held, NOW).map((anchor) => anchor.id)).toEqual(['ring-10', 'ring-9', 'ring-8', 'ring-7', 'ring-6', 'ring-5', 'ring-4', 'ring-3']);
    expect(travellingAnchors([], NOW)).toEqual([]);
  });

  it('reads a door as strictly as the product does: no id, no token, no place — it throws; the rest is tolerant', () => {
    expect(anchorFromJson({ id: 'r', token: 't', seedX: 0.5, seedY: 0.25 })).toEqual({ id: 'r', token: 't', seedX: 0.5, seedY: 0.25, kind: 'POEM', target: 0, heldSince: 0 });
    expect(anchorFromJson({ id: 'r', token: 't', seedX: 0.5, seedY: 0.25, kind: 'MELODY', target: 6.9, heldSince: 1760000000123.7 })).toEqual({ id: 'r', token: 't', seedX: 0.5, seedY: 0.25, kind: 'MELODY', target: 6, heldSince: 1760000000123 });
    for (const unreadable of [null, 'une porte', [], { token: 't', seedX: 0.5, seedY: 0.5 }, { id: 'r', seedX: 0.5, seedY: 0.5 }, { id: 'r', token: 't', seedY: 0.5 }, { id: 'r', token: 't', seedX: '0.5', seedY: 0.5 }]) {
      expect(() => anchorFromJson(unreadable)).toThrow('a door that does not read');
    }
    expect(anchorToJson(door(4, NOW))).toEqual({ id: 'ring-4', token: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d4', seedX: 0.5, seedY: 0.44, kind: 'POEM', target: 5, heldSince: NOW });
  });
});

describe('the doors over the keystore — PROVISIONAL, in salon_anchor_store.dart’s own format', () => {
  it('reads what the Dart wrote, prunes the dead by age, and answers the oldest first', () => {
    const storage = kept();
    // The Dart's jsonEncode of its store: { anchors: [SalonAnchor.toJson…] }.
    storage.values.set(
      'kenos.salon_anchors',
      JSON.stringify({
        anchors: [
          { id: 'ring-b', token: 'bbbb', seedX: 0.5, seedY: 0.5, kind: 'MELODY', target: 6, heldSince: NOW - 2 * DAY },
          { id: 'ring-a', token: 'aaaa', seedX: 0.5, seedY: 0.5, kind: 'POEM', target: 5, heldSince: NOW - DAY },
          { id: 'ring-mort', token: 'cccc', seedX: 0.5, seedY: 0.5, kind: 'POEM', target: 5, heldSince: NOW - 9 * DAY },
        ],
      }),
    );
    const doors = createKeystoreDoors(storage, () => NOW);
    // ring-b is the elder (two days), ring-a yesterday; ring-mort is nine days old.
    expect(doors.list().map((anchor) => anchor.id)).toEqual(['ring-b', 'ring-a']);
    expect(doors.list().map((anchor) => anchor.kind)).toEqual(['MELODY', 'POEM']);
  });

  it('remembers a door — an upsert by id: a door held already is refreshed, never doubled', () => {
    const storage = kept();
    const doors = createKeystoreDoors(storage, () => NOW);
    doors.remember(door(7, NOW - 1000));
    doors.remember(door(8, NOW - 2000));
    doors.remember({ ...door(7, NOW), token: 'refreshed' });
    expect(doors.list().map((anchor) => `${anchor.id}:${anchor.token}`)).toEqual(['ring-8:a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d8', 'ring-7:refreshed']);
    // A body reborn reads the same page: the store is the key's, not the memory's.
    const again = createKeystoreDoors(storage, () => NOW);
    expect(again.list().map((anchor) => anchor.id)).toEqual(['ring-8', 'ring-7']);
    expect(JSON.parse(storage.values.get('kenos.salon_anchors') ?? 'null')).toEqual({
      anchors: [anchorToJson(door(8, NOW - 2000)), { ...anchorToJson(door(7, NOW)), token: 'refreshed' }],
    });
  });

  it('starts fresh on nothing, on a corrupt page, or on a door that does not read', () => {
    expect(createKeystoreDoors(kept(), () => NOW).list()).toEqual([]);
    const corrupt = kept();
    corrupt.values.set('kenos.salon_anchors', '{pas du json');
    expect(createKeystoreDoors(corrupt, () => NOW).list()).toEqual([]);
    corrupt.values.set('kenos.salon_anchors', JSON.stringify({ anchors: 'pas une liste' }));
    expect(createKeystoreDoors(corrupt, () => NOW).list()).toEqual([]);
    corrupt.values.set('kenos.salon_anchors', JSON.stringify({ anchors: [{ id: 'ring-sans-clef' }] }));
    expect(createKeystoreDoors(corrupt, () => NOW).list()).toEqual([]);
    expect(corrupt.values.get('kenos.salon_anchors')).toBe(JSON.stringify({ anchors: [{ id: 'ring-sans-clef' }] }));
  });
});
