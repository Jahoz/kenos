import { describe, expect, it } from 'vitest';
import { anchorFromJson, anchorToJson, doorsOver, isLivingAnchor, travellingAnchors, type SalonAnchor } from './anchor';
import { openSalonAnchors } from '../state/salon-anchors';
import { SALON_ANCHORS_KEY } from '../stats/keys';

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

describe('the Braise over the salons’ own store — one memory (state/salon-anchors.ts)', () => {
  it('a door the claim replants is on the sky at once, and the sky’s next door never overwrites it', () => {
    const storage = kept();
    const sky = openSalonAnchors(storage, () => NOW);
    const braise = doorsOver(sky);
    expect(braise.list()).toEqual([]);
    braise.remember(door(7, NOW - 1000));
    // The sky reads the same memory: the ember mark stands at once.
    expect(sky.open().map((anchor) => anchor.id)).toEqual(['ring-7']);
    // The sky sows a door of its own: the claimed one stays, oldest first.
    sky.remember(door(8, NOW));
    expect(braise.list().map((anchor) => anchor.id)).toEqual(['ring-7', 'ring-8']);
    const page = JSON.parse(storage.values.get(SALON_ANCHORS_KEY) ?? 'null') as { anchors: { id: string }[] };
    expect(page.anchors.map((anchor) => anchor.id)).toEqual(['ring-7', 'ring-8']);
  });

  it('a traveller already holding a door keeps one, refreshed', () => {
    const sky = openSalonAnchors(kept(), () => NOW);
    const braise = doorsOver(sky);
    braise.remember(door(7, NOW - 1000));
    braise.remember({ ...door(7, NOW), token: 'refreshed' });
    expect(sky.open().map((anchor) => `${anchor.id}:${anchor.token}`)).toEqual(['ring-7:refreshed']);
    expect(sky.byId('ring-7')?.seedY).toBe(door(7, NOW).seedY);
  });
});
