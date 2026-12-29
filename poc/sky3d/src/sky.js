import * as THREE from 'three';
import { BillboardCloud } from './billboards.js';
import { createBodies } from './bodies.js';
import { createBlackHole } from './blackhole.js';
import { GENRES, starAt } from './corpse.js';
import { createNebula } from './nebula.js';
import { liftOf, PHRASE_MAX, WAVE_FADE_MS } from './symphony.js';
import { SHAPE } from './shapes.js';
import { PALETTE, THEMES, WORLD_RADIUS, DURATIONS } from './tokens.js';
import {
  TAU,
  RECEPTION_RADIUS,
  RECEPTION_FADE,
  StableRandom,
  ageFraction,
  clamp,
  cometPositionAt,
  deepFieldDust,
  driftZ,
  echoPosition,
  hash31,
  planetPosition,
  receptionIntensity,
} from './laws.js';

// ── The laws the proof ADDS to go 3D (everything else is ported) ──────
// Court inclination: each bound echo's ellipse is tilted around its body
// by a hashed angle (±15°), so a court reads as a swarm, never a circle.
// `?flat=1` puts every orbit back in the plane: the strict 2D law.
const COURT_INCLINATION = (15 * Math.PI) / 180;
// Launch depth becomes real elevation: z rides ±0.04 above the plane.
const DEPTH_LIFT = 0.08;
// A star's light is a quad ~2.4× its core radius (the halo lives there).
const CORE_TO_QUAD = 2.4;
// A comet's tail: the path it travelled over the last ~12 s, drawn as
// one continuous wake.
const TAIL_STEPS = 22;
const TAIL_STEP_MS = 560;
const BURST_COUNT = 90;
const BACKDROP_COUNT = 420;
// The near void: motes floating above the plane, around the eye. They
// pass close to the camera and slide fast — the depth is felt, not told.
const NEAR_MOTE_COUNT = 64;
const NEAR_MOTE_BOX = 1.3;
const SCAR_CAP = 80; // CLAUDE.md: cicatrices, cap 80
// V3.11b — the figure emerges at the golden angle, station after station.
const GOLDEN_ANGLE = (137.5 * Math.PI) / 180;
const STATION_RADIUS_BASE = 0.016;
const STATION_RADIUS_STEP = 0.012;
// V3.29 — a constellation's gate: 68 CSS px, grown by the eye's
// approach (V3.17: zoom^0.6, ParallaxMath.zoomScale). The painter keeps
// three pixels of air inside it.
const RING_BOX_PX = 68;
const RING_INSET_PX = 3;
const GATE_ZOOM_POWER = 0.6;
const GATE_DISPLAY_FLOOR = 0.8;
// A ring's figure never counts more stations than the ether sows (4..7);
// the line's buffer holds one more, for the hand that reads the law.
const RING_STATIONS_MAX = 8;
// The Symphonie's nebula: six seconds of presence (V3.1), then the
// note's light fades with its release.
const WAVE_LIFE_MS = 6000;
const WAVE_RING_POOL = 16;
const WAVE_STEM_POOL = 20;
const WAVE_THREAD_POOL = 8;
const WAVE_PATH_POOL = 4;
const ANSWER_LIFE_MS = 7000;
const METEOR_LIFE_MS = 1300;
const SIGNAL_PULSE_RAD_PER_MS = 0.004;

const COLOR = {
  black: new THREE.Color(0x000000),
  light: new THREE.Color(PALETTE.pureLight),
  teal: new THREE.Color(PALETTE.teal),
  cyan: new THREE.Color(PALETTE.cyan),
  indigo: new THREE.Color(PALETTE.indigo),
  purple: new THREE.Color(PALETTE.purple),
  ember: new THREE.Color(PALETTE.ember),
  rose: new THREE.Color(PALETTE.rose),
  roseText: new THREE.Color(PALETTE.roseText),
  scar: new THREE.Color(0x8f98ab),
  dust: new THREE.Color(0xc9cfdd),
  warm: new THREE.Color(0xf3ddba),
  // The ether holding the note: the void's own colour, a breath of teal.
  answer: new THREE.Color(PALETTE.teal).lerp(new THREE.Color(PALETTE.pureLight), 0.55),
  wanderer: new THREE.Color(0x9aa3b8),
};
const CORE = Object.fromEntries(Object.values(THEMES).map((t) => [t.wire, new THREE.Color(t.core)]));
const HALO = Object.fromEntries(Object.values(THEMES).map((t) => [t.wire, new THREE.Color(t.halo)]));

const _point = new THREE.Vector3();
const _eye = new THREE.Vector3();
const _screen = new THREE.Vector3();
const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _color = new THREE.Color();

// Burst directions, drawn once from the stable LCG: the same dust on
// every device. Each direction carries its own reach.
function buildBurstDirections() {
  const rng = new StableRandom(99);
  return Array.from({ length: BURST_COUNT }, () => {
    const theta = rng.next() * TAU;
    const phi = Math.acos(2 * rng.next() - 1);
    return {
      x: Math.sin(phi) * Math.cos(theta),
      y: Math.cos(phi),
      z: Math.sin(phi) * Math.sin(theta),
      reach: 0.35 + rng.next() * 0.65,
    };
  });
}

const BURST_DIRECTIONS = buildBurstDirections();

function toScreen(x, y, z, camera, width, height, out) {
  _screen.set(x, y, z).project(camera);
  out.sx = (_screen.x + 1) * 0.5 * width;
  out.sy = (1 - _screen.y) * 0.5 * height;
  out.onScreen = _screen.z < 1 && _screen.x > -1.2 && _screen.x < 1.2 && _screen.y > -1.2 && _screen.y < 1.2;
}

function circlePoints(radius, segments = 192) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * TAU;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return points;
}

function lineFrom(points, color, opacity) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;
  line.renderOrder = 1;
  return line;
}

const circleLine = (radius, color, opacity, segments) => lineFrom(circlePoints(radius, segments), color, opacity);

// The lanes, the hole's exclusion and the two courts — ground reference
// against disorientation: in an oblique stance a circle becomes an ellipse.
function buildGuides() {
  const root = new THREE.Group();
  root.name = 'guides';
  root.add(
    circleLine(0.42, PALETTE.teal, 0.06),
    circleLine(0.72, PALETTE.indigo, 0.06),
    circleLine(0.22, PALETTE.roseText, 0.08),
  );
  const courts = [circleLine(0.15, PALETTE.cyan, 0.08), circleLine(0.15, PALETTE.indigo, 0.08)];
  root.add(...courts);
  return { root, courts };
}

// The reception field: the eye's reach drawn on the plane.
function buildReceptionField() {
  const geometry = new THREE.CircleGeometry(RECEPTION_RADIUS + RECEPTION_FADE, 96);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(PALETTE.teal) },
      uField: { value: RECEPTION_RADIUS / (RECEPTION_RADIUS + RECEPTION_FADE) },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uColor;
      uniform float uField;
      varying vec2 vUv;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float inside = 1.0 - smoothstep(uField, 1.0, r);
        float rim = smoothstep(0.016, 0.0, abs(r - uField));
        gl_FragColor = vec4(uColor, inside * 0.045 + rim * 0.2);
      }`,
    transparent: true,
    depthWrite: false,
    // A guide, not a thing: the eye's reach is drawn whole, over the
    // hole itself — never half-swallowed by its shadow.
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.003;
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  return mesh;
}

// The fixed far sky: a screen-anchored backdrop in the 2D sky, a very
// distant layer here — barely any parallax, exactly its role. Each star
// carries its phase and warmth: they breathe, slowly, never together.
function buildBackdrop() {
  const cloud = new BillboardCloud({ capacity: BACKDROP_COUNT, additive: true, name: 'backdrop' });
  const rng = new StableRandom(4242);
  const stars = Array.from({ length: BACKDROP_COUNT }, () => ({
    x: rng.next() * 18 - 9,
    z: rng.next() * 18 - 9,
    radius: 0.9 + rng.next() * rng.next() * 1.9,
    alpha: 0.08 + rng.next() * 0.22,
    phase: rng.next() * TAU,
    rate: 0.0003 + rng.next() * 0.0006,
    warm: rng.next() < 0.22,
  }));
  cloud.mesh.renderOrder = 0;
  return { cloud, stars };
}

// The Symphonie's nebula rings: a pool of in-plane circles, one per wave.
function buildWaveRings() {
  const rings = [];
  for (let n = 0; n < WAVE_RING_POOL; n += 1) {
    const ring = circleLine(1, PALETTE.cyan, 0, 96);
    ring.visible = false;
    ring.position.y = 0.004;
    rings.push(ring);
  }
  return rings;
}

// The Symphonie's lines — the constellations' language: a line of one
// pixel, stars at its nodes. A stem of light under each note (the sky
// as a score), the phrase a hand drew, the thread of a join.
function buildWaveLines(count, pointCount) {
  const origin = new THREE.Vector3();
  const points = Array.from({ length: pointCount }, () => origin);
  const lines = [];
  for (let n = 0; n < count; n += 1) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: PALETTE.cyan,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(geometry, material);
    line.visible = false;
    line.frustumCulled = false;
    line.renderOrder = 1;
    lines.push(line);
  }
  return lines;
}

// One segment of light between two points of the sky, on a pooled line.
function lightLine(line, from, to, color, opacity) {
  const positions = line.geometry.attributes.position;
  positions.setXYZ(0, from.x, from.y, from.z);
  positions.setXYZ(1, to.x, to.y, to.z);
  positions.needsUpdate = true;
  line.geometry.setDrawRange(0, 2);
  line.material.color.copy(color);
  line.material.opacity = opacity;
  line.visible = true;
}

function buildAnswerRings() {
  return [0, 1].map(() => {
    const ring = circleLine(1, PALETTE.teal, 0, 96);
    ring.visible = false;
    ring.position.y = 0.004;
    return ring;
  });
}

function newSight() {
  return { alive: false, onScreen: false, sx: 0, sy: 0, radiusPx: 0, reception: 0, world: { x: 0, y: 0, z: 0 } };
}

export class Sky {
  constructor({ ether, flatCourts = false, renderer, epochMs = 0 }) {
    this.ether = ether;
    this.flatCourts = flatCourts;
    this.epochMs = epochMs;
    this.consumed = new Set();
    // Own echoes whose reception waits to be seen: the star pulses ember.
    this.signalled = new Set();
    this.scars = [];
    this.bursts = [];
    this.falls = [];
    this.waves = [];
    this.answers = [];
    this.meteors = [];

    this.group = new THREE.Group();
    this.group.name = 'sky3d';
    this.glow = new BillboardCloud({ capacity: 3200, additive: true, name: 'glow' });
    this.solid = new BillboardCloud({ capacity: 16, additive: false, name: 'solid' });
    this.backdrop = buildBackdrop();
    this.guides = buildGuides();
    this.field = buildReceptionField();
    this.waveRings = buildWaveRings();
    this.waveStems = buildWaveLines(WAVE_STEM_POOL, 2);
    this.waveThreads = buildWaveLines(WAVE_THREAD_POOL, 2);
    this.wavePaths = buildWaveLines(WAVE_PATH_POOL, PHRASE_MAX + 3);
    this.answerRings = buildAnswerRings();
    this.nebula = createNebula(renderer);
    this.bodies = createBodies();
    this.blackHole = createBlackHole();
    this.group.add(
      this.nebula.mesh,
      this.bodies.group,
      this.blackHole.group,
      this.solid.mesh,
      this.glow.mesh,
      this.backdrop.cloud.mesh,
      this.guides.root,
      this.field,
      ...this.waveRings,
      ...this.waveStems,
      ...this.waveThreads,
      ...this.wavePaths,
      ...this.answerRings,
    );
    this.clouds = [this.glow, this.solid, this.backdrop.cloud];

    this.dust = [...deepFieldDust(0), ...deepFieldDust(1)];
    // The near void: motes placed once, in the stable LCG, around the
    // eye — they wrap as the eye travels, so the near field never empties.
    const moteRng = new StableRandom(6464);
    this.nearMotes = Array.from({ length: NEAR_MOTE_COUNT }, () => ({
      u: moteRng.next(),
      v: moteRng.next(),
      lift: 0.14 + moteRng.next() * 0.5,
      radius: 3 + moteRng.next() * 6,
      alpha: 0.025 + moteRng.next() * 0.04,
      phase: moteRng.next() * TAU,
    }));
    this.sights = ether.echoes.map(() => newSight());
    this.vestigeSights = ether.vestiges.map(() => ({ onScreen: false, sx: 0, sy: 0 }));

    // Artifacts REST: each line of the poem is a station on the golden
    // spiral around its seed; closed, the figure is complete.
    this.stations = [];
    this.artifactLines = ether.artifacts.map((artifact, artifactIndex) => {
      const points = [artifact.at];
      artifact.lines.forEach((_, station) => {
        const angle = station * GOLDEN_ANGLE + artifactIndex;
        const radius = STATION_RADIUS_BASE + STATION_RADIUS_STEP * station;
        const x = artifact.at.x + radius * Math.cos(angle);
        const y = artifact.at.y + radius * Math.sin(angle);
        points.push({ x, y });
        this.stations.push({ artifactIndex, station, x, y, onScreen: false, sx: 0, sy: 0 });
      });
      return lineFrom(
        points.map((p) => new THREE.Vector3(p.x - 0.5, 0.005, p.y - 0.5)),
        PALETTE.indigo,
        0.16,
      );
    });
    this.group.add(...this.artifactLines);

    // The constellations (src/corpse.js): each ring's drawn stars joined
    // by a faint polyline on the plane — rebuilt when the store says so.
    this.corpses = null;
    this.ringVersion = -1;
    /** @type {Array<{ ring: any, line: THREE.Line, sight: { onScreen: boolean, sx: number, sy: number, reach: number, color: number } }>} */
    this.ringDraws = [];
  }

  setResolution(width, height, pixelRatio) {
    for (const cloud of this.clouds) cloud.setResolution(width, height, pixelRatio);
    this.nebula.setSize(width, height);
  }

  // Where each named body stands on screen — the labels follow.
  get bodySights() {
    return this.bodies.sights;
  }

  // The Exquisite Corpse: the sky draws what the store knows — nothing
  // of its own. The version is the store's; a change rebuilds the lines.
  setConstellations(store) {
    this.corpses = store;
    this.ringVersion = -1;
  }

  syncRings() {
    for (const draw of this.ringDraws) {
      this.group.remove(draw.line);
      draw.line.geometry.dispose();
      draw.line.material.dispose();
    }
    this.ringDraws = [];
    const store = this.corpses;
    for (const ring of store.shown()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RING_STATIONS_MAX * 3), 3));
      const material = new THREE.LineBasicMaterial({
        color: PALETTE.indigo,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geometry, material);
      line.frustumCulled = false;
      line.renderOrder = 1;
      line.visible = false;
      this.group.add(line);
      this.ringDraws.push({ ring, line, sight: { onScreen: false, sx: 0, sy: 0, reach: 0, color: 0 } });
    }
    this.ringVersion = store.version;
  }

  // ── What the loop asks of the sky ───────────────────────────────────

  addEcho(echo) {
    this.ether.echoes.push(echo);
    this.sights.push(newSight());
  }

  signal(id) {
    this.signalled.add(id);
  }

  unsignal(id) {
    this.signalled.delete(id);
  }

  consume(id) {
    this.consumed.add(id);
  }

  // GPU particle dissolution: each cell of the echo becomes dust.
  dissolve(world, color, wallMs) {
    this.bursts.push({ x: world.x, y: world.y, z: world.z, color, startMs: wallMs });
    if (this.bursts.length > 4) this.bursts.shift();
  }

  // accretion.dart: what dies here does not scatter, it FALLS — and the
  // phoenix's streak RISES from where the thought was read.
  feedHole(origin, color, wallMs, rising = false) {
    this.falls.push({ x: origin.x, y: origin.y, color, startMs: wallMs, rising });
  }

  scar(world) {
    this.scars.push({ x: world.x, y: world.y, z: world.z });
    if (this.scars.length > SCAR_CAP) this.scars.shift();
  }

  // The Symphonie: a note at a sky position — the wave object is the
  // composer's (src/symphony.js); the sky only paints what it carries.
  emitWave(wave) {
    this.waves.push(wave);
  }

  // The ether holding the note: a bloom where waves met in accord.
  emitAnswer(skyX, skyY, wallMs) {
    this.answers.push({ x: skyX, y: skyY, startMs: wallMs });
    if (this.answers.length > 6) this.answers.shift();
  }

  // A shooting star: a streak crossing the visible sky.
  emitMeteor(skyX, skyY, angle, distance, wallMs) {
    this.meteors.push({ x: skyX, y: skyY, angle, distance, startMs: wallMs });
  }

  // The nearest holdable light under a screen point: echoes first, then
  // a poem's stations, then the vestiges. map_screen.dart: the touch
  // target barely grows — 1.35 keeps the comfort, loses the plague.
  // `reach` comes back with the light: the reticle frames it there.
  pick(screenX, screenY, touchScale) {
    let best = null;
    this.sights.forEach((sight, index) => {
      if (!sight.alive || !sight.onScreen) return;
      const reach = Math.max(22, sight.radiusPx * 1.35 + 13) * touchScale;
      const distance = Math.hypot(sight.sx - screenX, sight.sy - screenY);
      if (distance <= reach && (best === null || distance < best.distance)) {
        best = {
          kind: 'echo',
          index,
          echo: this.ether.echoes[index],
          distance,
          reach,
          inRange: sight.reception > 0,
          signalled: this.signalled.has(this.ether.echoes[index].id),
        };
      }
    });
    if (best !== null) return best;
    // A ring of the Exquisite Corpse: its whole gate is the target — a
    // tap, never a hold (map_screen.dart, _onConstellationTap).
    for (const draw of this.ringDraws) {
      if (!draw.sight.onScreen) continue;
      const distance = Math.hypot(draw.sight.sx - screenX, draw.sight.sy - screenY);
      if (distance <= draw.sight.reach * touchScale && (best === null || distance < best.distance)) {
        best = { kind: 'constellation', ring: draw.ring, color: draw.sight.color, distance, reach: draw.sight.reach * touchScale, inRange: true };
      }
    }
    if (best !== null) return best;
    this.stations.forEach((station) => {
      if (!station.onScreen) return;
      const distance = Math.hypot(station.sx - screenX, station.sy - screenY);
      if (distance <= 30 * touchScale && (best === null || distance < best.distance)) {
        best = { kind: 'artifact', index: station.artifactIndex, station, distance, reach: 30 * touchScale, inRange: true };
      }
    });
    if (best !== null) return best;
    this.vestigeSights.forEach((sight, index) => {
      if (!sight.onScreen) return;
      const distance = Math.hypot(sight.sx - screenX, sight.sy - screenY);
      if (distance <= 28 * touchScale && (best === null || distance < best.distance)) {
        best = { kind: 'vestige', index, distance, reach: 28 * touchScale, inRange: true };
      }
    });
    return best;
  }

  // ── The frame ────────────────────────────────────────────────────────

  update(nowMs, wallMs, view) {
    const { camera, rig } = view;
    this.glow.begin();
    this.solid.begin();
    this.backdrop.cloud.begin();
    // The shaders' clock starts at zero at load. A float32 fed the epoch
    // (1.8e12 ms) loses its fractions — and the noise its continuity.
    // Under « reduce animations » the main loop feeds it a fifth of the
    // real stride (V3.73): slower, never still.
    const shaderMs = Math.max(0, nowMs - this.epochMs);
    this.glow.setTime(shaderMs);
    this.backdrop.cloud.setTime(shaderMs);
    _eye.set(rig.x - 0.5, 0, rig.y - 0.5);
    const dEye = camera.position.distanceTo(_eye);
    const ctx = {
      camera,
      rig,
      eye: { x: rig.x, y: rig.y },
      dEye,
      width: view.width,
      height: view.height,
      dScale: view.dScale,
      reducedMotion: view.reducedMotion,
      heldId: view.heldId,
      frozenAt: view.frozenAt,
      presence: view.presence,
      // CSS pixels per world unit, at that point's own depth.
      pxPerWorld: (x, y, z) =>
        (view.height * 0.5) / (view.tanHalfFov * camera.position.distanceTo(_point.set(x, y, z))),
      // system_painter.dart: bodies RECEDE with distance from the eye.
      far: (skyX, skyY) => clamp(1 - Math.hypot(skyX - rig.x, skyY - rig.y) * 0.5, 0.3, 1),
    };
    this.nebula.update(shaderMs, ctx);
    this.paintBackdrop(nowMs, ctx);
    this.paintGuides(nowMs);
    this.field.position.set(_eye.x, 0.003, _eye.z);
    this.paintDust(ctx);
    this.paintNearMotes(nowMs, ctx);
    // system_painter.dart: hierarchy is world law — hole > worlds > wanderers.
    this.blackHole.update(shaderMs, ctx, this.solid, this.glow);
    this.bodies.update(nowMs, ctx, this.glow);
    this.paintEchoes(nowMs, ctx);
    this.paintResting(nowMs, ctx);
    this.paintConstellations(nowMs, ctx);
    this.paintScars(ctx);
    this.paintWaves(wallMs, ctx);
    this.paintMeteors(wallMs, ctx);
    this.paintTransients(wallMs, ctx);
    this.glow.end();
    this.solid.end();
    this.backdrop.cloud.end();
  }

  // The far stars breathe — slowly, each on its own clock; a few carry
  // a warm light. Frozen under « reduce animations ».
  paintBackdrop(nowMs, ctx) {
    for (const star of this.backdrop.stars) {
      const twinkle = ctx.reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(nowMs * star.rate + star.phase);
      _color.copy(star.warm ? COLOR.warm : COLOR.light);
      this.backdrop.cloud.push(star.x, -6, star.z, star.radius, _color, star.alpha * twinkle, SHAPE.glow);
    }
  }

  // The near void: motes that pass close to the eye. They wrap around
  // the traveller, so the near field is never empty, and drift a hair.
  paintNearMotes(nowMs, ctx) {
    const { rig, camera, reducedMotion } = ctx;
    const half = NEAR_MOTE_BOX / 2;
    for (const mote of this.nearMotes) {
      const sway = reducedMotion ? 0 : Math.sin(nowMs * 0.00022 + mote.phase) * 0.04;
      const dx = ((((mote.u - 0.5) * NEAR_MOTE_BOX - (rig.x - 0.5) + half + sway) % NEAR_MOTE_BOX) + NEAR_MOTE_BOX) % NEAR_MOTE_BOX - half;
      const dz = ((((mote.v - 0.5) * NEAR_MOTE_BOX - (rig.y - 0.5) + half) % NEAR_MOTE_BOX) + NEAR_MOTE_BOX) % NEAR_MOTE_BOX - half;
      const x = rig.x - 0.5 + dx;
      const z = rig.y - 0.5 + dz;
      const dist = camera.position.distanceTo(_point.set(x, mote.lift, z));
      const perspective = clamp(ctx.dEye / dist, 0.2, 6);
      const radius = Math.min(38, mote.radius * ctx.dScale * Math.pow(perspective, 1.3));
      this.glow.push(x, mote.lift, z, radius, COLOR.dust, mote.alpha * (0.45 + 0.55 / perspective), SHAPE.soft);
    }
  }

  paintGuides(nowMs) {
    [0, 1].forEach((index) => {
      const p = planetPosition(index, nowMs);
      this.guides.courts[index].position.set(p.x - 0.5, 0.002, p.y - 0.5);
    });
  }

  // deep_field.dart: scenery, never matter — dust below the plane, its
  // depth real now; the lit ether's presence dresses it.
  paintDust(ctx) {
    const presence = ctx.presence;
    for (const mote of this.dust) {
      const x = mote.x - 0.5;
      const z = mote.y - 0.5;
      const perspective = ctx.dEye / ctx.camera.position.distanceTo(_point.set(x, mote.elevation, z));
      const radius = Math.max(0.7, mote.radius * ctx.dScale * perspective);
      this.glow.push(x, mote.elevation, z, radius * 1.6, COLOR.dust, mote.alpha * 2.2 * presence, SHAPE.soft);
    }
  }

  // The added law: a court's ellipse leaves the plane — the body's own
  // swarm — while launch depth rides as real elevation.
  elevationOf(echo, p, body) {
    const lift = (echo.coordZ - 0.5) * DEPTH_LIFT;
    if (this.flatCourts || echo.momentum > 0) return lift;
    const seed = Math.imul(hash31(echo.id), 2654435761) >>> 0;
    const incline = COURT_INCLINATION * (((seed & 1023) / 1023) * 2 - 1);
    const node = (TAU * ((seed >>> 10) % 360)) / 360;
    const along = (p.x - body.x) * Math.cos(node) + (p.y - body.y) * Math.sin(node);
    return lift + Math.tan(incline) * along;
  }

  paintEchoes(nowMs, ctx) {
    const { rig, camera, dScale } = ctx;
    const zoomGrow = Math.pow(rig.zoom, 0.35);
    this.ether.echoes.forEach((echo, index) => {
      const sight = this.sights[index];
      if (this.consumed.has(echo.id)) {
        sight.alive = false;
        return;
      }
      // A caught star holds still: its clock is frozen for the hold.
      const at = ctx.heldId === echo.id && ctx.frozenAt !== null ? ctx.frozenAt : nowMs;
      const p = echoPosition(echo, at);
      const x = p.x - 0.5;
      const z = p.y - 0.5;
      // One's own sealed echoes sink into the depth over ~11 hours.
      const depth = echo.isMine ? driftZ(echo.createdAt, at) : echo.coordZ;
      const y = this.elevationOf({ ...echo, coordZ: depth }, p, p.body);
      const dist = camera.position.distanceTo(_point.set(x, y, z));
      const perspective = clamp(ctx.dEye / dist, 0.5, 2);
      const corePx = (4.5 + 7 * depth) * dScale * zoomGrow * perspective;
      const halo = HALO[echo.theme.wire];

      if (echo.momentum > 0) {
        // One continuous wake: the path over the last ~12 s, thinning out.
        for (let step = TAIL_STEPS; step >= 1; step -= 1) {
          const q = cometPositionAt(echo, at - step * TAIL_STEP_MS);
          const fade = 1 - step / (TAIL_STEPS + 1);
          this.glow.push(q.x - 0.5, 0, q.y - 0.5, corePx * CORE_TO_QUAD * (0.4 + 0.6 * fade), halo, 0.15 * fade, SHAPE.soft);
        }
        // The coma around the head.
        this.glow.push(x, y, z, corePx * 3.4, halo, 0.2, SHAPE.soft);
      }

      if (echo.isMine) {
        // Sealed hearts: hollow teal rings — given = hollow. Anchors, not
        // bottles: the reception field does not dim them.
        const waiting = this.signalled.has(echo.id);
        const pulse = waiting && !ctx.reducedMotion ? 0.5 + 0.5 * Math.sin(nowMs * SIGNAL_PULSE_RAD_PER_MS) : 1;
        _color.copy(COLOR.teal);
        if (waiting) _color.lerp(COLOR.ember, 0.35 + 0.55 * pulse);
        if (waiting) this.glow.push(x, y, z, corePx * 4.4, COLOR.ember, 0.1 + 0.12 * pulse, SHAPE.soft);
        this.glow.push(x, y, z, corePx * 1.9 * (waiting ? 1 + 0.12 * pulse : 1), _color, 0.9, SHAPE.ring);
        sight.reception = 1;
      } else {
        const reception = receptionIntensity(ctx.eye, p);
        const seed = (Math.imul(hash31(echo.id), 2654435761) >>> 0) % 628;
        let twinkle = 1;
        if (!ctx.reducedMotion) {
          twinkle = 1 - 0.35 * (1 - reception) * (0.5 + 0.5 * Math.sin(nowMs * 0.0021 + seed / 100));
        }
        // The aging law: older thoughts ride higher and DIM.
        const dim = 1 - 0.45 * ageFraction(echo, nowMs);
        const alpha = (0.3 + 0.7 * reception) * dim * twinkle;
        this.glow.push(x, y, z, corePx * CORE_TO_QUAD, halo, Math.max(alpha, echo.momentum > 0 ? 0.6 : 0), SHAPE.glow);
        sight.reception = reception;
      }

      sight.alive = true;
      sight.radiusPx = corePx;
      sight.world.x = x;
      sight.world.y = y;
      sight.world.z = z;
      toScreen(x, y, z, camera, ctx.width, ctx.height, sight);
    });
  }

  // What rests: vestiges as dull engraved diamonds, poems as stations of
  // indigo light on the golden spiral. The culture does not turn.
  paintResting(nowMs, ctx) {
    const { camera, dScale } = ctx;
    const perspectiveAt = (x, z) => clamp(ctx.dEye / camera.position.distanceTo(_point.set(x, 0, z)), 0.5, 2);

    this.ether.vestiges.forEach((vestige, index) => {
      const x = vestige.at.x - 0.5;
      const z = vestige.at.y - 0.5;
      const sight = this.vestigeSights[index];
      toScreen(x, 0, z, camera, ctx.width, ctx.height, sight);
      if (!sight.onScreen) return;
      this.glow.push(x, 0, z, 7 * dScale * perspectiveAt(x, z), COLOR.light, 0.42, SHAPE.diamond);
    });

    this.ether.artifacts.forEach((artifact) => {
      const x = artifact.at.x - 0.5;
      const z = artifact.at.y - 0.5;
      const glowSight = { onScreen: false, sx: 0, sy: 0 };
      toScreen(x, 0, z, camera, ctx.width, ctx.height, glowSight);
      if (glowSight.onScreen) {
        this.glow.push(x, 0, z, 16 * dScale * perspectiveAt(x, z), COLOR.indigo, 0.12, SHAPE.soft);
      }
    });
    for (const station of this.stations) {
      const x = station.x - 0.5;
      const z = station.y - 0.5;
      toScreen(x, 0, z, camera, ctx.width, ctx.height, station);
      if (!station.onScreen) continue;
      this.glow.push(x, 0, z, 3.4 * dScale * CORE_TO_QUAD * perspectiveAt(x, z), COLOR.indigo, 0.9, SHAPE.glow);
    }
  }

  // The constellations (map_screen.dart, _ConstellationPainter): a seed,
  // the strangers' segments, filled stars for the lines given and hollow
  // stations for those still owed. Closed = an indigo artifact; an open
  // song reads cyan, an open poem white; kept = ember; these hands' line
  // = a thin ember orbit. A read artifact opens its stars into rings.
  // The figure's radius is a count of pixels at the ring's own depth —
  // so it holds its measure whatever the eye's stance.
  paintConstellations(nowMs, ctx) {
    const store = this.corpses;
    if (store === null) return;
    if (store.version !== this.ringVersion) this.syncRings();
    const { camera, dScale } = ctx;
    const memory = store.memory;
    for (const draw of this.ringDraws) {
      const ring = draw.ring;
      const x = ring.at.x - 0.5;
      const z = ring.at.y - 0.5;
      const dist = camera.position.distanceTo(_point.set(x, 0, z));
      // V3.17 — the gate grows with the eye (ParallaxMath.zoomScale), and,
      // in the 3D sky, with its own depth like every resting body. On a
      // narrow phone the display scale is floored (V3.29): the rings were
      // the smallest things in their own sky.
      const scale = Math.max(dScale, GATE_DISPLAY_FLOOR) * clamp(ctx.dEye / dist, 0.5, 2) * Math.pow(ctx.rig.zoom, GATE_ZOOM_POWER);
      const closed = ring.state === 'CLOSED';
      const kept = memory !== null && memory.isKept(ring.id);
      const mine = memory !== null && memory.contributedTo(ring.id);
      const read = memory !== null && memory.isRead(ring.id) && !kept;
      const color = closed ? COLOR.indigo : ring.kind === GENRES.MELODY ? COLOR.cyan : COLOR.light;
      const ink = kept ? COLOR.ember : color;
      const t = Math.max(2, Math.min(7, ring.target));
      const drawn = Math.max(0, Math.min(ring.lines.length, t));
      toScreen(x, 0, z, camera, ctx.width, ctx.height, draw.sight);
      draw.sight.reach = (RING_BOX_PX / 2) * scale;
      draw.sight.color = color.getHex();
      if (!draw.sight.onScreen) {
        draw.line.visible = false;
        continue;
      }
      // A pale presence: the ring is seen before it is read — and an
      // artifact, its figure complete, glows.
      this.glow.push(x, 0, z, 22 * scale, color, closed ? 0.24 : 0.16, SHAPE.soft);
      // The seed: where the first stranger planted the corpse.
      this.glow.push(x, 0, z, (kept ? 2.1 : 1.5) * scale, ink, closed ? 0.9 : 0.55, SHAPE.disc);
      if (mine) this.glow.push(x, 0, z, ((kept ? 6.5 : 5.5) / 0.64) * scale, COLOR.ember, kept ? 0.9 : 0.8, SHAPE.ring);
      // The stations, on the figure the id signs. The segments lie where
      // the stars stand — on the plane itself, never a hair above.
      const radiusPx = (RING_BOX_PX / 2 - RING_INSET_PX) * scale;
      const radiusWorld = radiusPx / ctx.pxPerWorld(x, 0, z);
      const positions = draw.line.geometry.attributes.position;
      for (let k = 0; k < t; k += 1) {
        const unit = starAt(k, t, ring.id);
        const wx = x + unit.x * radiusWorld;
        const wz = z + unit.y * radiusWorld;
        if (k < drawn) positions.setXYZ(k, wx, 0, wz);
        if (k < drawn && !read) {
          this.glow.push(wx, 0, wz, (closed ? 2.6 : 2.4) * scale, color, closed ? 0.9 : 0.6, SHAPE.disc);
        } else {
          // Hollow: on the void's own light, a hair more than the
          // painter's 0.16 — the additive sky would swallow it.
          this.glow.push(wx, 0, wz, (1.8 / 0.64) * scale, color, 0.3, SHAPE.ring);
        }
      }
      draw.line.visible = drawn >= 2;
      if (drawn >= 2) {
        positions.needsUpdate = true;
        draw.line.geometry.setDrawRange(0, drawn);
        draw.line.material.color.copy(ink);
        draw.line.material.opacity = closed ? (kept ? 0.6 : 0.5) : 0.34;
      }
    }
  }

  // A consumed light leaves a cold hollow point — local, contentless.
  paintScars(ctx) {
    for (const scar of this.scars) {
      this.glow.push(scar.x, scar.y, scar.z, 7 * ctx.dScale, COLOR.scar, 0.35, SHAPE.ring);
    }
  }

  // The Symphonie, painted — the constellations' language, a line and
  // stars at its nodes: each note is a stem of light rising with its
  // pitch (the sky as a score, read from VUE DU CIEL), a head that
  // flares at the attack and swells while it is held; the nebula's ring
  // for six seconds; the phrase a hand drew, step by step; the thread
  // of a join; the ether's bloom when it holds the note.
  paintWaves(wallMs, ctx) {
    const { dScale, reducedMotion } = ctx;
    // A note in the hand never leaves the score while it sounds; a wave
    // the composer dropped (the cap of twenty-four) leaves at once.
    this.waves = this.waves.filter((wave) => !wave.gone && (wave.held || wallMs < wave.visibleUntilMs + 50));
    let ringSlot = 0;
    let stemSlot = 0;
    let threadSlot = 0;
    let pathSlot = 0;
    for (const pool of [this.waveRings, this.waveStems, this.waveThreads, this.wavePaths]) {
      for (const line of pool) line.visible = false;
    }
    for (const wave of this.waves) {
      const age = wallMs - wave.startMs;
      const ringT = clamp(age / WAVE_LIFE_MS, 0, 1);
      const x = wave.x - 0.5;
      const z = wave.y - 0.5;
      const dist = ctx.camera.position.distanceTo(_point.set(x, 0, z));
      const perspective = clamp(ctx.dEye / dist, 0.5, 2);
      const lift = liftOf(wave.note);
      // Under « reduce animations », a note lights at once and leaves at
      // once — no flare, no swell, no fade: a score, not a clockwork.
      const swell = wave.held ? (reducedMotion ? 1 : Math.min(1, age / 1200)) : 0;
      const flare = reducedMotion ? 1 : 1 + 0.5 * Math.exp(-age / 240);
      const fade = wave.held || reducedMotion ? 1 : clamp((wave.visibleUntilMs - wallMs) / WAVE_FADE_MS, 0, 1);
      _color.copy(wave.color).lerp(COLOR.light, 0.35);

      // 1. The nebula breathes — the first six seconds, the ring with it
      //    (under « reduce animations », only the note remains).
      if (ringT < 1) {
        const breath = reducedMotion ? 0.5 : 1 - Math.pow(1 - ringT, 2);
        const glow = reducedMotion ? 0.5 : 1 - ringT;
        if (!reducedMotion && ringSlot < WAVE_RING_POOL) {
          const ringMesh = this.waveRings[ringSlot];
          ringSlot += 1;
          ringMesh.visible = true;
          ringMesh.position.set(x, 0.004, z);
          ringMesh.scale.setScalar(0.014 + 0.052 * breath);
          ringMesh.material.color.copy(wave.color);
          ringMesh.material.opacity = 0.55 * (1 - ringT);
        }
        this.glow.push(x, 0, z, (30 + 28 * breath) * dScale * perspective, wave.color, 0.3 * glow, SHAPE.soft);
      }

      // 2. The note's light: a stem rising with its pitch, a head. A
      //    line of one pixel is thin on a dense screen — a column of
      //    soft lights keeps the stem legible there.
      if (fade > 0.02 && stemSlot < WAVE_STEM_POOL) {
        const stem = this.waveStems[stemSlot];
        stemSlot += 1;
        lightLine(stem, _from.set(x, 0, z), _to.set(x, lift, z), _color, (wave.mine ? 0.8 : 0.5) * fade);
        const stemPx = lift * ctx.pxPerWorld(x, 0, z);
        const lights = clamp(Math.round(stemPx / 6), 1, 14);
        for (let k = 1; k <= lights; k += 1) {
          this.glow.push(x, lift * (k / (lights + 1)), z, 5.5 * dScale * perspective, _color, 0.17 * fade, SHAPE.soft);
        }
      }
      this.glow.push(x, lift, z, (34 + 30 * swell) * dScale * perspective * flare, _color, (0.2 + 0.22 * swell) * fade, SHAPE.soft);
      this.glow.push(x, lift, z, (13 + 8 * swell) * dScale * perspective * flare, _color, 0.95 * fade, SHAPE.glow);

      // 3. The phrase: from where the hand started, through every step
      //    it crossed, to where it is — a constellation being written.
      const path = wave.path;
      if (path.length > 0 && fade > 0.02) {
        for (const step of path) {
          this.glow.push(step.x - 0.5, liftOf(step.note), step.y - 0.5, 9 * dScale * perspective, _color, 0.6 * fade, SHAPE.glow);
        }
        if (pathSlot < WAVE_PATH_POOL) {
          const line = this.wavePaths[pathSlot];
          pathSlot += 1;
          const positions = line.geometry.attributes.position;
          const origin = wave.origin === undefined ? path[0] : wave.origin;
          positions.setXYZ(0, origin.x - 0.5, liftOf(origin.note), origin.y - 0.5);
          for (let k = 0; k < path.length; k += 1) {
            positions.setXYZ(k + 1, path[k].x - 0.5, liftOf(path[k].note), path[k].y - 0.5);
          }
          positions.setXYZ(path.length + 1, x, lift, z);
          positions.needsUpdate = true;
          line.geometry.setDrawRange(0, path.length + 2);
          line.material.color.copy(_color);
          line.material.opacity = 0.55 * fade;
          line.visible = true;
        }
      }

      // 4. The join: a thread from the wave it answers to this one.
      const parent = wave.parent;
      if (parent !== null && threadSlot < WAVE_THREAD_POOL && fade > 0.02) {
        const thread = this.waveThreads[threadSlot];
        threadSlot += 1;
        _from.set(parent.x - 0.5, liftOf(parent.note), parent.y - 0.5);
        _to.set(x, lift, z);
        lightLine(thread, _from, _to, _color, 0.6 * fade);
        _from.lerp(_to, 0.5);
        this.glow.push(_from.x, _from.y, _from.z, 12 * dScale * perspective, _color, 0.3 * fade, SHAPE.soft);
      }
    }

    // 5. The ether holding the note: a slow bloom where the waves met.
    let answerSlot = 0;
    this.answers = this.answers.filter((answer) => wallMs - answer.startMs < ANSWER_LIFE_MS);
    this.answerRings.forEach((ringMesh) => {
      ringMesh.visible = false;
    });
    for (const answer of this.answers) {
      const t = clamp((wallMs - answer.startMs) / ANSWER_LIFE_MS, 0, 1);
      const ease = 1 - Math.pow(1 - t, 2);
      const x = answer.x - 0.5;
      const z = answer.y - 0.5;
      const radius = reducedMotion ? 0.125 : 0.015 + 0.11 * ease;
      const presence = reducedMotion ? 1 : Math.sin(Math.min(1, t * 1.3) * Math.PI) * (1 - t * 0.5);
      const px = radius * ctx.pxPerWorld(x, 0, z);
      this.glow.push(x, 0.02, z, px, COLOR.answer, 0.24 * presence, SHAPE.soft);
      this.glow.push(x, 0.02, z, px * 0.45, COLOR.answer, 0.2 * presence, SHAPE.soft);
      this.glow.push(x, 0.02, z, px * 0.14, COLOR.light, 0.55 * presence, SHAPE.glow);
      if (!reducedMotion && answerSlot < this.answerRings.length) {
        const ringMesh = this.answerRings[answerSlot];
        answerSlot += 1;
        ringMesh.visible = true;
        ringMesh.position.set(x, 0.004, z);
        ringMesh.scale.setScalar(radius);
        ringMesh.material.opacity = 0.4 * (1 - t);
      }
    }
  }

  paintMeteors(wallMs, ctx) {
    this.meteors = this.meteors.filter((meteor) => wallMs - meteor.startMs < METEOR_LIFE_MS);
    for (const meteor of this.meteors) {
      const t = clamp((wallMs - meteor.startMs) / METEOR_LIFE_MS, 0, 1);
      const travel = t * meteor.distance;
      const dx = Math.cos(meteor.angle);
      const dz = Math.sin(meteor.angle);
      const headX = meteor.x - 0.5 + dx * travel;
      const headZ = meteor.y - 0.5 + dz * travel;
      const dist = ctx.camera.position.distanceTo(_point.set(headX, 0.05, headZ));
      // One continuous streak: a bright head, a tail that thins out.
      const size = 1.7 * ctx.dScale * CORE_TO_QUAD * clamp(ctx.dEye / dist, 0.5, 2);
      const fade = Math.sin(t * Math.PI);
      for (let step = 0; step < 12; step += 1) {
        const back = step * 0.014;
        this.glow.push(
          headX - dx * back,
          0.05 + step * 0.001,
          headZ - dz * back,
          step === 0 ? size : size * 0.8 * (1 - step / 14),
          COLOR.light,
          fade * (step === 0 ? 0.85 : 0.34) * (1 - step / 12),
          step === 0 ? SHAPE.glow : SHAPE.soft,
        );
      }
    }
  }

  paintTransients(wallMs, ctx) {
    this.bursts = this.bursts.filter((burst) => wallMs - burst.startMs < DURATIONS.dissolveMs);
    for (const burst of this.bursts) {
      const t = (wallMs - burst.startMs) / DURATIONS.dissolveMs;
      for (const dir of BURST_DIRECTIONS) {
        const travel = dir.reach * t * 0.05;
        _color.copy(burst.color).lerp(COLOR.light, 0.3 * (1 - t));
        this.glow.push(
          burst.x + dir.x * travel,
          burst.y + dir.y * travel,
          burst.z + dir.z * travel,
          (1.3 + 1.9 * (1 - t)) * ctx.dScale * CORE_TO_QUAD,
          _color,
          (1 - t) * 0.8,
          SHAPE.glow,
        );
      }
    }
    this.falls = this.falls.filter((fall) => wallMs - fall.startMs < DURATIONS.accretionFallMs);
    for (const fall of this.falls) {
      const t = clamp((wallMs - fall.startMs) / DURATIONS.accretionFallMs, 0, 1);
      const dx = fall.x - 0.5;
      const dy = fall.y - 0.5;
      const r0 = Math.hypot(dx, dy);
      const theta0 = r0 < 1e-9 ? -Math.PI / 2 : Math.atan2(dy, dx);
      let radius;
      let angle;
      let lift;
      if (fall.rising) {
        // The phoenix's streak: it rises from where the thought was read
        // and fades into the ether for its next reader.
        const ease = 1 - Math.pow(1 - t, 2);
        radius = r0 * (1 + 0.35 * ease);
        angle = theta0 - 0.6 * ease;
        lift = 0.03 + 0.09 * ease;
        _color.copy(fall.color).lerp(COLOR.light, ease * 0.6);
      } else {
        // Gravity wins at the end: a spiral closing into the rose horizon.
        const ease = Math.pow(t, 1.7);
        radius = r0 * (1 - ease);
        angle = theta0 + TAU * 1.6 * ease * (2.2 - 1.2 * ease);
        lift = (1 - ease) * 0.03;
        _color.copy(fall.color).lerp(COLOR.roseText, ease);
      }
      this.glow.push(
        Math.cos(angle) * radius,
        lift,
        Math.sin(angle) * radius,
        14 * ctx.dScale * CORE_TO_QUAD * 0.35,
        _color,
        fall.rising ? 0.9 * (1 - t) : 0.9 * (1 - Math.pow(t, 1.7) * 0.4),
        SHAPE.soft,
      );
    }
  }
}
