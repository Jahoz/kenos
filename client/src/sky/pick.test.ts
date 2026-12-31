// The thing under a screen point, by the Dart's own stacking
// (map_screen.dart, the sky's Stack): one's own sealed star, the rings'
// gates, the shards, then the lights. Seen 30/12: the lights were asked
// first, a star within reach of a ring's centre took the tap, and the ring
// never opened.
import { describe, expect, it } from 'vitest';
import { ringOf } from '../culture/corpse';
import type { ConstellationMeta } from '../culture/wire';
import type { Echo } from '../ether/echo';
import type { EchoSight } from './sky';
import { pickUnderPoint, type PickField } from './pick';
import { THEMES } from './tokens';

const START = 1_798_459_200_000;

// A star of the ether, and the sight the sky keeps for it.
function light(id: string, sx: number, sy: number, over: Partial<Echo> = {}, sight: Partial<EchoSight> = {}): { echo: Echo; sight: EchoSight } {
  return {
    echo: { id, text: null, theme: THEMES.TEAL, createdAt: START, coordX: 0.5, coordY: 0.5, coordZ: 0.4, momentum: 2, parentId: null, isMine: false, excerpt: null, origin: '', media: null, ...over },
    sight: { onScreen: true, alive: true, radiusPx: 6, boxPx: 30, reception: 1, world: { x: 0, y: 0, z: 0 }, sx, sy, ...sight },
  };
}

// A ring's gate: where it stands, and half the side of its square.
function gate(id: string, sx: number, sy: number, reach = 34, onScreen = true): PickField['rings'][number] {
  const meta: ConstellationMeta = { id, seed: { x: 0.31, y: 0.72 }, state: 'OPEN', lineCount: 1, target: 5, kind: 'POEM', curatedBy: null, createdAt: null };
  return { ring: ringOf(meta, { x: 0.4, y: 0.4 }), sight: { onScreen, sx, sy, reach, color: 0xffffff } };
}

function field(over: Partial<PickField> = {}): PickField {
  return { sights: [], echoes: [], signalled: new Set(), rings: [], vestiges: [], stations: [], ...over };
}

function skyOf(...lights: ReturnType<typeof light>[]): PickField {
  return field({ sights: lights.map((one) => one.sight), echoes: lights.map((one) => one.echo) });
}

describe('the thing under a point, layer by layer — the Dart’s Stack', () => {
  it('a star within reach of a ring’s centre does not take the tap: the gate stands above the lights', () => {
    const under = pickUnderPoint({ ...skyOf(light('étrangère', 400, 300)), rings: [gate('anneau', 400, 300)] }, 400, 300, 1);
    expect(under?.kind).toBe('constellation');
  });

  it('the gate is the whole square of its side: a corner opens the ring, a step beyond does not', () => {
    const rings = [gate('anneau', 400, 300)];
    // Thirty pixels on both axes: forty-two from the centre — past the circle, inside the square.
    expect(pickUnderPoint(field({ rings }), 430, 330, 1)?.kind).toBe('constellation');
    expect(pickUnderPoint(field({ rings }), 435, 300, 1)).toBeNull();
    expect(pickUnderPoint(field({ rings }), 435, 335, 1)).toBeNull();
  });

  it('the gate grows with the finger', () => {
    const rings = [gate('anneau', 400, 300)];
    expect(pickUnderPoint(field({ rings }), 450, 300, 1.6)?.kind).toBe('constellation');
    expect(pickUnderPoint(field({ rings }), 450, 300, 1)).toBeNull();
  });

  it('of two gates under the point, the nearest centre answers', () => {
    const under = pickUnderPoint(field({ rings: [gate('loin', 440, 300), gate('près', 404, 300)] }), 400, 300, 1);
    if (under?.kind !== 'constellation') throw new Error('a gate was under the point');
    expect(under.ring.id).toBe('près');
  });

  it('one’s own sealed star answers before the gate above it', () => {
    const mine = light('à moi', 400, 300, { isMine: true });
    const under = pickUnderPoint({ ...skyOf(mine), rings: [gate('anneau', 400, 300)] }, 400, 300, 1);
    expect(under?.kind === 'echo' && under.echo.isMine).toBe(true);
  });

  it('a shard under the point answers before the lights, after a gate', () => {
    const sky = skyOf(light('étrangère', 200, 200));
    expect(pickUnderPoint({ ...sky, vestiges: [{ onScreen: true, sx: 200, sy: 200 }] }, 200, 200, 1)?.kind).toBe('vestige');
    expect(pickUnderPoint({ ...sky, vestiges: [{ onScreen: true, sx: 200, sy: 200 }], rings: [gate('anneau', 200, 200)] }, 200, 200, 1)?.kind).toBe('constellation');
  });

  it('beyond every gate and shard, the nearest light within reach — as before', () => {
    const sky = skyOf(light('première', 100, 100), light('seconde', 120, 100));
    const under = pickUnderPoint(sky, 112, 100, 1);
    if (under?.kind !== 'echo') throw new Error('a light was under the point');
    expect(under.echo.id).toBe('seconde');
    expect(under.inRange).toBe(true);
    expect(under.reach).toBe(22);
  });

  it('a light is asked no further than its reach: twenty-two pixels, and no star smaller', () => {
    const sky = skyOf(light('seule', 100, 100));
    expect(pickUnderPoint(sky, 121, 100, 1)?.kind).toBe('echo');
    expect(pickUnderPoint(sky, 123, 100, 1)).toBeNull();
    expect(pickUnderPoint(sky, 100, 121, 1)?.kind).toBe('echo');
    expect(pickUnderPoint(sky, 100, 123, 1)).toBeNull();
  });

  it('a star of one’s own whose reception waits is said so', () => {
    const under = pickUnderPoint({ ...skyOf(light('à moi', 100, 100, { isMine: true })), signalled: new Set(['à moi']) }, 100, 100, 1);
    expect(under?.kind === 'echo' && under.signalled).toBe(true);
  });

  it('a dead star, a star or a gate out of the screen: never asked', () => {
    expect(pickUnderPoint(skyOf(light('éteinte', 100, 100, {}, { alive: false })), 100, 100, 1)).toBeNull();
    expect(pickUnderPoint(skyOf(light('ailleurs', 100, 100, {}, { onScreen: false })), 100, 100, 1)).toBeNull();
    expect(pickUnderPoint(field({ rings: [gate('anneau', 100, 100, 34, false)] }), 100, 100, 1)).toBeNull();
    expect(pickUnderPoint(field({ vestiges: [{ onScreen: false, sx: 100, sy: 100 }] }), 100, 100, 1)).toBeNull();
  });

  it('a station of an artifact answers after the lights', () => {
    const stations: PickField['stations'] = [{ onScreen: true, sx: 500, sy: 500, artifactIndex: 2, station: 3, x: 0.5, y: 0.5 }];
    const under = pickUnderPoint(field({ stations }), 500, 500, 1);
    if (under?.kind !== 'artifact') throw new Error('a station was under the point');
    expect(under.index).toBe(2);
    expect(pickUnderPoint({ ...skyOf(light('étrangère', 500, 500)), stations }, 500, 500, 1)?.kind).toBe('echo');
  });

  it('nothing under the point: nothing', () => {
    expect(pickUnderPoint(skyOf(light('loin', 900, 700)), 100, 100, 1)).toBeNull();
    expect(pickUnderPoint(field(), 100, 100, 1)).toBeNull();
  });
});
