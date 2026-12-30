// The reading scars (read_scar.dart, read_scar_controller.dart,
// local_echo_store.dart): the reader's trail in the Flutter app's own
// format under the product's key — the fade with the ether's horizon, the
// cap, the survival across a reload, the honest death of a body.
import { describe, expect, it } from 'vitest';
import { stableHash } from '../sky/laws';
import {
  READ_SCAR_KEY,
  SCAR_CAP,
  SCAR_DAY_MS,
  SCAR_PEAK_OPACITY,
  openReadScars,
  parseReadScars,
  scarFromJson,
  scarIsVisible,
  scarOpacity,
  scarTickAngle,
  scarToJson,
  serializeReadScars,
  type ReadScar,
  type ScarStorage,
} from './read-scars';

const DAY = 24 * 3600 * 1000;
const NOW = 1_800_000_000_000;

// A storage with the hands of the keystore, read back as the raw
// localStorage would be: what is written is a string, nothing more.
function memoryStorage(initial: Record<string, string> = {}): ScarStorage & { raw: Map<string, string> } {
  const raw = new Map(Object.entries(initial));
  return {
    raw,
    getItem: (key) => raw.get(key) ?? null,
    setItem: (key, value) => {
      raw.set(key, value);
    },
  };
}

function mark(over: Partial<ReadScar> = {}): ReadScar {
  return { echoId: 'echo-1', worldX: 0.31, worldY: 0.72, readAt: NOW, ...over };
}

describe('a reading scar', () => {
  it('is remembered in the Dart’s own format — a bare array of the four keys, under the product’s key', () => {
    const storage = memoryStorage();
    openReadScars(storage, () => NOW).record(mark());
    expect(JSON.parse(storage.raw.get(READ_SCAR_KEY) ?? 'null')).toEqual([
      { echoId: 'echo-1', worldX: 0.31, worldY: 0.72, readAt: new Date(NOW).toISOString() },
    ]);
    expect(Object.keys(scarToJson(mark()))).toEqual(['echoId', 'worldX', 'worldY', 'readAt']);
  });

  it('reads what the Dart wrote — readAt as toIso8601String gives it, the place clamped to the square', () => {
    expect(scarFromJson({ echoId: 'a', worldX: 0.2, worldY: 0.8, readAt: '2026-12-30T10:14:29.123456' })).toEqual({
      echoId: 'a',
      worldX: 0.2,
      worldY: 0.8,
      readAt: Date.parse('2026-12-30T10:14:29.123456'),
    });
    // Beyond the square: brought back to its edge (fromJson clamps).
    expect(scarFromJson({ echoId: 'b', worldX: 1.4, worldY: -0.2, readAt: '2026-12-30T10:14:29Z' })).toMatchObject({ worldX: 1, worldY: 0 });
    // A missing id, place or date: not a scar.
    expect(scarFromJson({ worldX: 0.2, worldY: 0.8, readAt: '2026-12-30' })).toBeNull();
    expect(scarFromJson({ echoId: 'c', worldY: 0.8, readAt: '2026-12-30' })).toBeNull();
    expect(scarFromJson({ echoId: 'c', worldX: 0.2, worldY: 0.8, readAt: 'pas une date' })).toBeNull();
    expect(scarFromJson('cicatrice')).toBeNull();
  });

  it('survives a reload: what one page wrote, the next page reads', () => {
    const storage = memoryStorage();
    const first = openReadScars(storage, () => NOW);
    first.record(mark());
    first.record(mark({ echoId: 'echo-2', worldX: 0.5, readAt: NOW + 400 }));
    // The page closes; another opens over the same device.
    const again = openReadScars(storage, () => NOW + 900);
    expect(again.all().map((scar) => [scar.echoId, scar.worldX])).toEqual([
      ['echo-2', 0.5],
      ['echo-1', 0.31],
    ]);
  });

  it('goes newest first, one mark per echo, clamped to the square', () => {
    const storage = memoryStorage();
    const scars = openReadScars(storage, () => NOW);
    scars.record(mark());
    scars.record(mark({ echoId: 'echo-2' }));
    // The same echo read again: its mark moves, it does not multiply.
    scars.record(mark({ echoId: 'echo-1', worldX: 0.9, worldY: 1.7, readAt: NOW + 1000 }));
    expect(scars.all().map((scar) => [scar.echoId, scar.worldX, scar.worldY])).toEqual([
      ['echo-1', 0.9, 1],
      ['echo-2', 0.31, 0.72],
    ]);
  });

  it('keeps eighty marks at most — the oldest go', () => {
    const storage = memoryStorage();
    const scars = openReadScars(storage, () => NOW);
    for (let index = 0; index < SCAR_CAP + 5; index += 1) scars.record(mark({ echoId: `echo-${index}`, readAt: NOW + index }));
    const all = scars.all();
    expect(all).toHaveLength(SCAR_CAP);
    expect(all[0]?.echoId).toBe(`echo-${SCAR_CAP + 4}`);
    expect(all.at(-1)?.echoId).toBe('echo-5');
    // And the page's own key holds nothing more.
    expect(JSON.parse(storage.raw.get(READ_SCAR_KEY) ?? 'null')).toHaveLength(SCAR_CAP);
  });

  it('thirty whole days old is forgotten at load — the ether forgot, so does the scar', () => {
    const written = serializeReadScars([
      mark({ echoId: 'twenty-nine-days', readAt: NOW - 29 * DAY }),
      mark({ echoId: 'twenty-nine-days-23h', readAt: NOW - (30 * DAY - 1) }),
      mark({ echoId: 'thirty-days', readAt: NOW - 30 * DAY }),
      mark({ echoId: 'thirty-one-days', readAt: NOW - 31 * DAY }),
    ]);
    expect(parseReadScars(written, NOW).map((scar) => scar.echoId)).toEqual(['twenty-nine-days', 'twenty-nine-days-23h']);
    // A section that does not parse is empty; so is one that is not a list.
    expect(parseReadScars('{not json', NOW)).toEqual([]);
    expect(parseReadScars('{"scars":[]}', NOW)).toEqual([]);
    expect(parseReadScars(null, NOW)).toEqual([]);
  });

  it('fades from 0.16 to nothing over thirty of the Dart’s days — by the Dart’s own division', () => {
    const scar = mark();
    expect(scarOpacity(scar, NOW)).toBe(SCAR_PEAK_OPACITY);
    // Fifteen days: half.
    expect(scarOpacity(scar, NOW + 15 * SCAR_DAY_MS)).toBeCloseTo(0.08, 10);
    // A day of the Dart is 87.6e6 ms, not 86.4e6: at thirty of ITS days the mark is gone.
    expect(scarOpacity(scar, NOW + 30 * SCAR_DAY_MS)).toBe(0);
    expect(scarOpacity(scar, NOW + 40 * SCAR_DAY_MS)).toBe(0);
    // At thirty ordinary days a breath remains — below the painter's floor.
    const late = scarOpacity(scar, NOW + 30 * DAY);
    expect(late).toBeGreaterThan(0);
    expect(late).toBeLessThan(0.01);
    expect(scarIsVisible(scar, NOW + 30 * DAY)).toBe(false);
    expect(scarIsVisible(scar, NOW + 20 * DAY)).toBe(true);
    // A mark dated ahead of the clock never exceeds its peak.
    expect(scarOpacity(mark({ readAt: NOW + 5 * DAY }), NOW)).toBe(SCAR_PEAK_OPACITY);
  });

  it('wears a tick at an angle the echo signs — degrees, stable per id', () => {
    const degrees = (echoId: string): number => (scarTickAngle(echoId, stableHash) * 180) / Math.PI;
    expect(degrees('echo-1')).toBeGreaterThanOrEqual(0);
    expect(degrees('echo-1')).toBeLessThan(360);
    // The same id, the same angle; another id, its own.
    expect(scarTickAngle('echo-1', stableHash)).toBe(scarTickAngle('echo-1', stableHash));
    expect(scarTickAngle('echo-1', () => 725)).toBeCloseTo((5 * Math.PI) / 180, 10);
  });

  it('dies with the body — LA BRAISE’s extinction takes the trail', () => {
    const storage = memoryStorage();
    const scars = openReadScars(storage, () => NOW);
    scars.record(mark());
    scars.eraseAll();
    expect(scars.all()).toEqual([]);
    expect(openReadScars(storage, () => NOW).all()).toEqual([]);
  });

  it('never throws over a forbidden storage — the trail lives on for the session', () => {
    const storage: ScarStorage = {
      getItem: () => {
        throw new Error('forbidden');
      },
      setItem: () => {
        throw new Error('forbidden');
      },
    };
    const scars = openReadScars(storage, () => NOW);
    expect(scars.all()).toEqual([]);
    scars.record(mark());
    expect(scars.all()).toHaveLength(1);
  });
});
