// The client's sky against the product's: the Dart probe's inputs
// replayed through the law, value for value. Two deliberate differences:
// the identity hash (D6) — the proof plays twice, once with the product's
// own hash (every orbit must be the Dart orbit), once with the client's —
// and the moon law (dérive 1, "une seule loi de lune"): a companion
// orbits the lune it was born beside, where the Dart orbited another.
import { describe, expect, it } from 'vitest';
import { DART_PARITY, type DartEchoProbe } from './dart-parity.fixture';
import {
  BLACK_HOLE,
  deepFieldDust,
  droneFactor,
  echoPosition,
  etherPresence,
  gainFor,
  launchCoords,
  liaisonEccentricity,
  moonIndexOf,
  orbitAphelion,
  panFor,
  parallaxCalm,
  planetPosition,
  receptionIntensity,
  resolveResting,
  ridesAMoon,
  stableHash,
  territoryAt,
  wandererPosition,
  driftZ,
  type OrbitEcho,
} from './laws';
import { THEMES } from './tokens';

const TOLERANCE = 1e-9;
const at = DART_PARITY.at;

// Dart's own String.hashCode (the VM's combine/finalize over the code
// units, masked to 30 bits): the product's identity hash, reproduced bit
// for bit for the proof — it lives here and nowhere else in the client.
function dartHash(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash + text.charCodeAt(i)) >>> 0;
    hash = (hash + (hash << 10)) >>> 0;
    hash = (hash ^ (hash >>> 6)) >>> 0;
  }
  hash = (hash + (hash << 3)) >>> 0;
  hash = (hash ^ (hash >>> 11)) >>> 0;
  hash = (hash + (hash << 15)) >>> 0;
  return hash & 0x3fffffff;
}

function near(mine: number, reference: number | undefined): void {
  expect(reference).toBeTypeOf('number');
  expect(Math.abs(mine - (reference ?? Number.NaN))).toBeLessThanOrEqual(TOLERANCE);
}

function nearPair(mine: { x: number; y: number }, reference: readonly number[] | undefined): void {
  expect(reference).toBeDefined();
  near(mine.x, reference?.[0]);
  near(mine.y, reference?.[1]);
}

const orbitOf = (probe: DartEchoProbe): OrbitEcho => ({
  id: probe.id,
  theme: THEMES[probe.wire],
  createdAt: probe.createdAt,
  momentum: probe.momentum,
});

const PLANET_OF_WIRE = { TEAL: 0, INDIGO: 1, LUMEN: 2 } as const;

describe("the heavens ride the product's law", () => {
  it('Lune, Vénus, Polaris and the four lunes', () => {
    DART_PARITY.planets.forEach((pair, i) => nearPair(planetPosition(i, at), pair));
    DART_PARITY.wanderers.forEach((pair, i) => nearPair(wandererPosition(i, at), pair));
  });

  it('resting places never sit on the hole, the lanes or the beacon', () => {
    const occupied: { x: number; y: number }[] = [];
    const asked = [
      { x: 0.1, y: 0.1 },
      { x: 0.9, y: 0.62 },
      { x: -0.1, y: -0.1 },
    ];
    asked.forEach((p, i) => {
      const q = resolveResting(p, occupied);
      occupied.push(q);
      nearPair(q, DART_PARITY.resting[i]);
    });
  });

  it('reception, territories, presence', () => {
    const stars = [
      { x: 0.56, y: 0.5 },
      { x: 0.6, y: 0.5 },
      { x: 0.7, y: 0.5 },
    ];
    stars.forEach((star, i) => near(receptionIntensity({ x: 0.5, y: 0.5 }, star), DART_PARITY.reception[i]));
    const places = [
      { x: 0.5, y: 0.5 },
      { x: 0.8, y: 0.5 },
      { x: 1.3, y: 0.5 },
    ];
    places.forEach((p, i) => expect(territoryAt(p.x, p.y)).toBe(DART_PARITY.territories[i]));
    const eyes = [
      { x: 0.5, y: 0.5 },
      { x: 1.5, y: 0.5 },
      { x: 3, y: 0.5 },
    ];
    eyes.forEach((eye, i) => near(etherPresence(eye), DART_PARITY.presence[i]));
  });

  it("calm, drift, drone, the Symphonie's space, the far dust", () => {
    [0.9, 4, 8].forEach((zoom, i) => near(parallaxCalm(zoom), DART_PARITY.calm[i]));
    near(driftZ(at - 5 * 3600 * 1000, at), DART_PARITY.drift);
    [0.1, 0.45, 0.9].forEach((radius, i) => near(droneFactor(radius), DART_PARITY.drone[i]));
    const spatial = [panFor(0.6, 0.5), panFor(1.0, 0.5), gainFor(0.1), gainFor(0.5)];
    spatial.forEach((value, i) => near(value, DART_PARITY.spatial[i]));
    const dust = deepFieldDust(0);
    expect(dust).toHaveLength(170);
    DART_PARITY.dust.forEach((mote, i) => {
      const mine = dust[i];
      expect(mine).toBeDefined();
      near(mine?.x ?? Number.NaN, mote[0]);
      near(mine?.y ?? Number.NaN, mote[1]);
      near(mine?.radius ?? Number.NaN, mote[2]);
      near(mine?.alpha ?? Number.NaN, mote[3]);
    });
  });
});

describe('the orbits', () => {
  // The one moon law's exception: the Dart reads a companion's lune from
  // the id's hash (kenos_system.dart, echoPosition), the client from the
  // birth instant (moonIndexOf). The orbit itself — aphelion, ellipse,
  // orientation, revolutions — never depended on the body: read relative
  // to its lune, it is the Dart orbit to the last digit.
  const isCompanion = (probe: DartEchoProbe): boolean => probe.moon && probe.momentum === 0;

  it("with the product's own hash, every orbit is the Dart orbit", () => {
    for (const probe of DART_PARITY.echoes) {
      const echo = orbitOf(probe);
      expect(dartHash(probe.id)).toBe(probe.hash);
      expect(ridesAMoon(probe.createdAt)).toBe(probe.moon);
      near(orbitAphelion(echo, at, dartHash), probe.aphelion);
      near(liaisonEccentricity(echo, dartHash), probe.eccentricity);
      const position = echoPosition(echo, at, dartHash);
      if (!isCompanion(probe)) {
        nearPair(position, probe.position);
        nearPair(position.body, probe.body);
        continue;
      }
      // The Dart's lune: the hash's. The client's: the birth's. Pinned so
      // the difference can never drift unnoticed — in either direction.
      nearPair(position.body, DART_PARITY.wanderers[moonIndexOf(probe.createdAt)]);
      nearPair({ x: probe.body[0] ?? Number.NaN, y: probe.body[1] ?? Number.NaN }, DART_PARITY.wanderers[(probe.hash >> 7) % 4]);
      expect(moonIndexOf(probe.createdAt)).not.toBe((probe.hash >> 7) % 4);
      // The same orbit, read around its lune.
      near(position.x - position.body.x, (probe.position[0] ?? Number.NaN) - (probe.body[0] ?? Number.NaN));
      near(position.y - position.body.y, (probe.position[1] ?? Number.NaN) - (probe.body[1] ?? Number.NaN));
    }
  });

  it('one moon law — a companion orbits the lune it was born beside, whoever reads it', () => {
    // The author knows only its clock when it drops the thought; the
    // render reads the stored instant back. Every companion born in a
    // whole turn of the key: the launch stands beside the lune the
    // render carries it around, at birth and ever after.
    const base = 1796115800000;
    const ids = ['11111111-2222-4333-8444-555555555555', 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', 'zz'];
    let companions = 0;
    for (let step = 0; step < 32; step += 1) {
      const createdAt = base + step;
      if (!ridesAMoon(createdAt)) continue;
      companions += 1;
      const moon = moonIndexOf(createdAt);
      const body = wandererPosition(moon, createdAt);
      const born = launchCoords(0, createdAt, () => 0);
      // The newborn's band, tight against its lune (the clamp at the
      // field's edge may only bring it nearer).
      expect(Math.hypot(born.x - body.x, born.y - body.y)).toBeLessThanOrEqual(0.05 + 1e-9);
      for (const id of ids) {
        nearPair(echoPosition({ id, createdAt, momentum: 0, theme: THEMES.TEAL }, createdAt).body, [body.x, body.y]);
        // A day later the lune has travelled; the companion rides with it.
        const later = wandererPosition(moon, createdAt + 86400000);
        nearPair(echoPosition({ id, createdAt, momentum: 0, theme: THEMES.TEAL }, createdAt + 86400000).body, [later.x, later.y]);
      }
    }
    expect(companions).toBeGreaterThan(3);
    // The key is the birth instant alone: eight milliseconds a bucket,
    // four lunes — never the id.
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((step) => moonIndexOf(base + step * 8))).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 0]);
    expect(moonIndexOf(1796115840000)).toBe(0);
  });

  // D6 — pinned so the law cannot drift unnoticed: same id, same star,
  // on every device, forever.
  it("the stable hash is pinned for the probe's ids", () => {
    const pinned = [928937474, 559061410, 818740786, 310198748, 342558013, 194908962];
    DART_PARITY.echoes.forEach((probe, i) => {
      expect(stableHash(probe.id)).toBe(pinned[i]);
      expect(stableHash(probe.id)).not.toBe(dartHash(probe.id));
    });
  });

  it('with the stable hash, an orbit is deterministic and stays in the sky', () => {
    for (const probe of DART_PARITY.echoes) {
      const echo = orbitOf(probe);
      const first = echoPosition(echo, at);
      expect(echoPosition(echo, at)).toEqual(first);
      expect(Number.isFinite(first.x) && Number.isFinite(first.y)).toBe(true);
      expect(first.x).toBeGreaterThanOrEqual(-0.6);
      expect(first.x).toBeLessThanOrEqual(1.6);
      expect(first.y).toBeGreaterThanOrEqual(-0.6);
      expect(first.y).toBeLessThanOrEqual(1.6);
      if (probe.momentum > 0) {
        expect(first.body).toEqual(BLACK_HOLE);
      } else if (probe.moon) {
        const court = Math.hypot(first.body.x - 0.5, first.body.y - 0.5);
        expect([0.98, 1.03, 1.08].some((radius) => Math.abs(radius - court) < 1e-9)).toBe(true);
      } else {
        nearPair(first.body, DART_PARITY.planets[PLANET_OF_WIRE[probe.wire]]);
      }
    }
  });

  it('a thought ages outward: the aphelion only grows', () => {
    const echo = orbitOf(DART_PARITY.echoes[0]!);
    let previous = -1;
    for (let day = 0; day <= 30; day += 1) {
      const value = orbitAphelion(echo, echo.createdAt + day * 86400000);
      expect(value).toBeGreaterThanOrEqual(previous - 1e-12);
      previous = value;
    }
  });
});
