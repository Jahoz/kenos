// The deterministic heavens, ported from the Flutter sky so the 3D proof
// reads ONE law with the product (V3.75 – V3.81). Pure math, no three.js.
// Sources, in order of use:
//   lib/core/heavens/heavens.dart
//   lib/features/cosmic_map/application/kenos_system.dart
//   lib/features/cosmic_map/application/travel_camera.dart
//   lib/features/cosmic_map/application/void_territories.dart
//   lib/features/cosmic_map/application/deep_field.dart
//   lib/core/utils/parallax_math.dart

export const TAU = Math.PI * 2;

// heavens.dart: _epoch — spreads the three intents apart at epoch.
const EPOCH_MS = 72 * 3600 * 1000;

// kenos_system.dart: memoryMoon — days a thought takes to ride to the rim.
const MEMORY_MOON_MS = 30 * 24 * 3600 * 1000;

export const BLACK_HOLE = Object.freeze({ x: 0.5, y: 0.5 });
export const POLARIS = Object.freeze({ x: -0.1, y: -0.1 });
export const BLACK_HOLE_EXCLUSION = 0.22;
export const ECHO_FAR_BAND = 0.15;
export const WANDERER_COUNT = 4;

// parallax_math.dart: the traveller's reception field (V3.64).
export const RECEPTION_RADIUS = 0.085;
export const RECEPTION_FADE = 0.12;
export const PRESENCE_FLOOR = 0.06;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Dart's own String.hashCode (the VM's combine/finalize over the code
// units, masked to 30 bits), reproduced bit for bit: the product derives
// every identity-hashed orbit from `id.hashCode` — same id, same star,
// on the Flutter sky and here. Checked against parity/dart_probe_test.dart.
export function hash31(text) {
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

// heavens.dart: ridesAMoon — roughly one echo in six is born a
// moon-companion. BigInt keeps the product's low bits exact, as Dart's
// 64-bit wraparound does.
export function ridesAMoon(createdAtMs) {
  const low = (BigInt(createdAtMs % 2147483648) * 2654435761n) & 2147483647n;
  return low % 6n === 0n;
}

// heavens.dart: planetPosition — Lune on the inner lane, Vénus on the
// outer one, Polaris holding still.
export function planetPosition(index, nowMs) {
  if (index === 2) return POLARIS;
  const radius = index === 0 ? 0.42 : 0.72;
  const periodMs = index === 0 ? 690000 : 1200000;
  const phase = (nowMs + EPOCH_MS) / periodMs;
  const angle = TAU * (phase + index / 3);
  return {
    x: BLACK_HOLE.x + radius * Math.cos(angle),
    y: BLACK_HOLE.y + radius * Math.sin(angle),
  };
}

// heavens.dart: wandererPosition — the four lunes on far slow arcs.
export function wandererPosition(index, nowMs) {
  const i = ((index % WANDERER_COUNT) + WANDERER_COUNT) % WANDERER_COUNT;
  const radius = 0.98 + 0.05 * (i % 3);
  const periodMs = (50 + 20 * i) * 60000;
  const angle = (i * Math.PI) / 2 + (TAU * nowMs) / periodMs;
  return {
    x: 0.5 + radius * Math.cos(angle),
    y: 0.5 + radius * Math.sin(angle),
  };
}

// heavens.dart: launchCoordsForPlanet — a thought is born beside its body.
// `seededRand` draws a birth place for the demo sky only: scenery, never a
// key or a secret (the product seals nothing here — the proof has no ether).
export function launchCoords(planetIndex, createdAtMs, seededRand) {
  const body = ridesAMoon(createdAtMs)
    ? wandererPosition(Math.floor(createdAtMs / 8) % WANDERER_COUNT, createdAtMs)
    : planetPosition(planetIndex, createdAtMs);
  const radius = 0.015 + seededRand() * 0.035;
  const angle = seededRand() * TAU;
  return {
    x: clamp(body.x + radius * Math.cos(angle), -0.55, 1.55),
    y: clamp(body.y + radius * Math.sin(angle), -0.55, 1.55),
  };
}

// kenos_system.dart: the aging law — a thought's distance from its body
// IS its age (near is young, far is old).
export function ageFraction(echo, nowMs) {
  return clamp((nowMs - echo.createdAt) / MEMORY_MOON_MS, 0, 1);
}

export function orbitAphelion(echo, nowMs) {
  const t = ageFraction(echo, nowMs);
  const h = hash31(echo.id);
  const jitter = (((h >> 3) % 100) / 100) * 0.04;
  const moonCourt = ridesAMoon(echo.createdAt);
  const near = moonCourt ? 0.025 : 0.03;
  const far = moonCourt ? 0.1 : ECHO_FAR_BAND;
  return near + (far - near) * t + jitter;
}

export function liaisonEccentricity(echo) {
  const h = hash31(echo.id);
  return 0.08 + (((h >> 11) % 100) / 100) * (0.31 - 0.08);
}

function orbitOmega(echo) {
  const h = hash31(echo.id);
  return (TAU * ((h >> 17) % 360)) / 360;
}

// kenos_system.dart: _orbitRevolutions — the phase is an INTEGRAL, never
// a quotient (V3.80), so the aging tempo can never whip the angle.
function orbitRevolutions(echo, nowMs) {
  const h = hash31(echo.id);
  const jitter = 0.82 + 0.36 * (((h >> 5) % 100) / 100);
  const p0 = 150000 * jitter;
  const p1 = 540000 * jitter;
  const k = p1 / p0 - 1;
  const age = Math.max(0, nowMs - echo.createdAt);
  const revs =
    age <= MEMORY_MOON_MS
      ? (MEMORY_MOON_MS / (p0 * k)) * Math.log(1 + (k * age) / MEMORY_MOON_MS)
      : (MEMORY_MOON_MS / (p0 * k)) * Math.log(1 + k) + (age - MEMORY_MOON_MS) / p1;
  return revs + (h % 9973) / 9973;
}

// kenos_system.dart: comet geometry — an eccentric ellipse around the
// void whose aphelion reaches past the outer world.
export function cometGeometry(echo) {
  const h = hash31(echo.id);
  return {
    e: clamp(0.55 + 0.06 * echo.momentum, 0.55, 0.82),
    aphelion: 0.72 + 0.1 + 0.12 * (h % 4),
    orientation: (TAU * (h % 360)) / 360,
    periodMs: (180 + 40 * echo.momentum + (h % 120)) * 1000,
  };
}

export function cometPositionAt(echo, nowMs, revolutionOffset = 0) {
  const g = cometGeometry(echo);
  const a = g.aphelion / (1 + g.e);
  const phase = (nowMs + (hash31(echo.id) % 9973)) / g.periodMs + revolutionOffset;
  const theta = TAU * phase;
  const r = (a * (1 - g.e * g.e)) / (1 + g.e * Math.cos(theta));
  return {
    x: BLACK_HOLE.x + r * Math.cos(theta + g.orientation),
    y: BLACK_HOLE.y + r * Math.sin(theta + g.orientation),
  };
}

// kenos_system.dart: echoPosition — where a thought rides at a moment.
// Returns the sky position plus the body it gravitates around.
export function echoPosition(echo, nowMs) {
  if (echo.momentum > 0) {
    const p = cometPositionAt(echo, nowMs);
    return { ...p, body: BLACK_HOLE };
  }
  const h = hash31(echo.id);
  const moonCourt = ridesAMoon(echo.createdAt);
  const body = moonCourt
    ? wandererPosition((h >> 7) % WANDERER_COUNT, nowMs)
    : planetPosition(echo.theme.planetIndex, nowMs);
  const aphelion = orbitAphelion(echo, nowMs);
  const e = liaisonEccentricity(echo);
  const omega = orbitOmega(echo);
  const a = aphelion / (1 + e);
  const theta = TAU * orbitRevolutions(echo, nowMs);
  const rr = (a * (1 - e * e)) / (1 + e * Math.cos(theta));
  return {
    x: body.x + rr * Math.cos(theta + omega),
    y: body.y + rr * Math.sin(theta + omega),
    body,
  };
}

// parallax_math.dart: receptionIntensity — 1 inside the field, 0 beyond.
export function receptionIntensity(eye, star) {
  const d = Math.hypot(star.x - eye.x, star.y - eye.y);
  if (d <= RECEPTION_RADIUS) return 1;
  if (d >= RECEPTION_RADIUS + RECEPTION_FADE) return 0;
  return 1 - (d - RECEPTION_RADIUS) / RECEPTION_FADE;
}

// parallax_math.dart: etherPresence — the lit ether's presence at the eye.
export function etherPresence(eye) {
  const d = Math.hypot(eye.x - 0.5, eye.y - 0.5);
  if (d <= 0.8) return 1;
  if (d >= 1.55) return PRESENCE_FLOOR;
  const t = (d - 0.8) / (1.55 - 0.8);
  const fade = t * t * (3 - 2 * t);
  return 1 - fade * (1 - PRESENCE_FLOOR);
}

// parallax_math.dart: displayScale, zoomScale, parallaxCalm.
export function displayScale(shortestSide) {
  return clamp(shortestSide / 900, 0.4, 1.15);
}

// parallax_math.dart: driftZ — one's own echoes are launched against the
// eye and slowly sink into the depth (the full drift takes ~11 hours).
export function driftZ(sentAtMs, nowMs, minZ = 0.12) {
  const hours = (nowMs - sentAtMs) / 3.6e6;
  return clamp(1 - hours / 11, minZ, 1);
}

// V3.26 — the drift as the ether counts it (reveal_sheet.dart, _liveDrift;
// the author-side signal speaks the same): days » hours » minutes.
export function driftLabel(ageSeconds) {
  if (ageSeconds >= 86400) {
    const days = Math.floor(ageSeconds / 86400);
    const hours = Math.floor((ageSeconds % 86400) / 3600);
    return hours === 0 ? `${days} J` : `${days} J ${hours} H`;
  }
  const hours = Math.floor(ageSeconds / 3600);
  if (hours === 0) return `${Math.floor(ageSeconds / 60)} MIN`;
  const minutes = Math.floor((ageSeconds % 3600) / 60);
  return `${hours} H ${String(minutes).padStart(2, '0')} MIN`;
}

export function zoomScale(zoom) {
  return Math.pow(zoom, 0.6);
}

export function parallaxCalm(zoom, fold = 1.2, floor = 0.9) {
  if (zoom <= fold) return 1 + 0.35 * clamp((fold - zoom) / (fold - floor), 0, 1);
  return 1 - 0.75 * clamp((zoom - fold) / (8 - fold), 0, 1);
}

// void_territories.dart: the landscapes of the void.
export const TERRITORIES = Object.freeze({
  throat: { hud: 'LE GOUFFRE', title: 'LE GOUFFRE', line: 'Ce qui franchit l’horizon ne revient pas.' },
  gardens: {
    hud: 'LES JARDINS',
    title: 'LES JARDINS DE L’INTENTION',
    line: 'Les pensées gravitent autour de ce qu’on leur confie.',
  },
  farCountry: {
    hud: 'LE PAYS LOINTAIN',
    title: 'LE PAYS LOINTAIN',
    line: 'Ici dérivent les errants — et le vide est plus vaste.',
  },
});

export function territoryAt(x, y) {
  const r = Math.hypot(x - 0.5, y - 0.5);
  if (r < 0.19) return 'throat';
  if (r < 0.54) return 'gardens';
  return 'farCountry';
}

// void_territories.dart: droneFactor — the drone's depth by radius from
// the heart: fullest among the gardens, thin at the throat and the far
// country. A pure curve; the audio engine stays dumb, the law lives here.
const DRONE_DEPTH_CURVE = [
  [0.0, 0.5],
  [0.19, 0.85],
  [0.36, 1.0],
  [0.54, 1.0],
  [0.7, 0.6],
  [1.2, 0.6],
];

export function droneFactor(radius) {
  const r = clamp(radius, 0, 1.2);
  for (let i = 1; i < DRONE_DEPTH_CURVE.length; i += 1) {
    const [r1, v1] = DRONE_DEPTH_CURVE[i];
    const [r0, v0] = DRONE_DEPTH_CURVE[i - 1];
    if (r <= r1) return v0 + ((v1 - v0) * (r - r0)) / (r1 - r0);
  }
  return DRONE_DEPTH_CURVE[DRONE_DEPTH_CURVE.length - 1][1];
}

// spatial_wave_math.dart: the Symphonie Collective's spatialization —
// waves are heard around WHERE YOU ARE, panned by their horizontal offset.
export const WAVE_RADIUS = 0.35;

export function panFor(waveX, listenX) {
  return clamp((waveX - listenX) * 2, -1, 1);
}

export function gainFor(distance) {
  return clamp(1 - distance / WAVE_RADIUS, 0.15, 0.85);
}

// kenos_system.dart: outsideTheHole + resolveResting — serene real estate
// for everything that RESTS (never on the hole, the lanes, the beacon, or
// another resting body).
export function outsideTheHole(p) {
  const dx = p.x - 0.5;
  const dy = p.y - 0.5;
  const dist = Math.hypot(dx, dy);
  if (dist >= BLACK_HOLE_EXCLUSION) return p;
  if (dist < 1e-9) return { x: 0.5, y: 0.5 - BLACK_HOLE_EXCLUSION };
  return { x: 0.5 + (dx / dist) * BLACK_HOLE_EXCLUSION, y: 0.5 + (dy / dist) * BLACK_HOLE_EXCLUSION };
}

export function resolveResting(p, occupied = [], clearance = 0.08) {
  let q = outsideTheHole(p);
  for (const lane of [0.42, 0.72]) {
    const dx = q.x - 0.5;
    const dy = q.y - 0.5;
    const d = Math.hypot(dx, dy);
    if (d < 1e-9) break;
    if (Math.abs(d - lane) < 0.055) {
      let target = d < lane ? lane - 0.055 : lane + 0.055;
      if (target < BLACK_HOLE_EXCLUSION + 0.01) target = lane + 0.055;
      q = { x: 0.5 + (dx / d) * target, y: 0.5 + (dy / d) * target };
    }
  }
  const toBeaconX = q.x - POLARIS.x;
  const toBeaconY = q.y - POLARIS.y;
  const toBeacon = Math.hypot(toBeaconX, toBeaconY);
  if (toBeacon < clearance + 0.02) {
    let awayX = toBeaconX;
    let awayY = toBeaconY;
    if (toBeacon < 1e-9) {
      const homeX = 0.5 - POLARIS.x;
      const homeY = 0.5 - POLARIS.y;
      const home = Math.hypot(homeX, homeY);
      awayX = homeX / home;
      awayY = homeY / home;
    } else {
      awayX /= toBeacon;
      awayY /= toBeacon;
    }
    q = { x: POLARIS.x + awayX * (clearance + 0.02), y: POLARIS.y + awayY * (clearance + 0.02) };
  }
  const base = q;
  const golden = 2.399963229728653;
  const basePhase = (base.x * 917 + base.y * 613) % TAU;
  for (let n = 0; n < 24; n += 1) {
    const clear = occupied.every((o) => Math.hypot(q.x - o.x, q.y - o.y) >= clearance);
    if (clear) break;
    const angle = n * golden + basePhase;
    const r = 0.09 * Math.sqrt(n + 1);
    q = { x: base.x + r * Math.cos(angle), y: base.y + r * Math.sin(angle) };
  }
  q = outsideTheHole(q);
  return { x: clamp(q.x, -0.55, 1.55), y: clamp(q.y, -0.55, 1.55) };
}

// deep_field.dart: StableRandom (Lehmer LCG) — the far sky is the same on
// every device. BigInt keeps the 48271 product exact.
export class StableRandom {
  constructor(seed) {
    this.state = seed % 2147483647;
  }

  next() {
    this.state = Number((BigInt(this.state) * 48271n) % 2147483647n);
    return this.state / 2147483647;
  }
}

// deep_field.dart: deepFieldLayers. `factor` is the 2D trick the proof no
// longer needs (real depth replaces it); `elevation` is where the layer
// sits below the orbital plane in 3D.
export const DEEP_FIELD_LAYERS = Object.freeze([
  {
    dustCount: 170,
    radiusMin: 0.35,
    radiusMax: 0.9,
    alphaMin: 0.04,
    alphaMax: 0.1,
    seed: 20260914,
    elevation: -0.9,
  },
  {
    dustCount: 60,
    radiusMin: 0.6,
    radiusMax: 1.5,
    alphaMin: 0.06,
    alphaMax: 0.16,
    seed: 104729,
    elevation: -0.35,
  },
]);

export const DEEP_FIELD_PLANE = Object.freeze({ min: -0.7, max: 2.0 });

export function deepFieldDust(layerIndex) {
  const layer = DEEP_FIELD_LAYERS[layerIndex];
  const rng = new StableRandom(layer.seed);
  const span = DEEP_FIELD_PLANE.max - DEEP_FIELD_PLANE.min;
  const dust = [];
  for (let n = 0; n < layer.dustCount; n += 1) {
    dust.push({
      x: DEEP_FIELD_PLANE.min + rng.next() * span,
      y: DEEP_FIELD_PLANE.min + rng.next() * span,
      radius: layer.radiusMin + rng.next() * (layer.radiusMax - layer.radiusMin),
      alpha: layer.alphaMin + rng.next() * (layer.alphaMax - layer.alphaMin),
      elevation: layer.elevation,
    });
  }
  return dust;
}
