import * as THREE from 'three';
import { BODIES, WANDERERS, WORLD_RADIUS } from './tokens';
import { NOISE_3D } from './glsl';
import { POLARIS, planetPosition, wandererPosition, type Vec2 } from './laws';
import { SHAPE } from './shapes';
import type { BillboardCloud } from './billboards';

// The named heavens as WORLDS. The 2D sky drew glyphs — a crescent, a
// ringed disc, a flare (system_painter.dart); here each is a sphere lit
// by Polaris, Vénus carries her rings in the plane, the beacon shows its
// heart and six spikes, and every lane leaves a wake. Hierarchy stays
// world law (hole > worlds > wanderers) — in the radii.

// How far behind a body its wake fades (world units along the lane).
const WAKE_ARC = 0.14;
const WAKE_STEPS = 16;
// Vénus's rings, in planet radii: inner edge, gap, outer edge.
const RINGS = Object.freeze({ inner: 1.55, gapA: 0.5, gapB: 0.64, outer: 2.7, tilt: 0.26 });
// The light comes from the beacon, a little from above: top-down, the
// worlds still show a lit face.
const LIGHT_LIFT = 0.34;

const SPHERE_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;

void main() {
  vLocal = normalize(position);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const SPHERE_FRAG = /* glsl */ `
precision highp float;

uniform vec3 uColor;
uniform vec3 uHalo;
uniform vec3 uLight;
uniform float uSeed;

varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;

${NOISE_3D}

void main() {
  vec3 n = normalize(vNormal);
  vec3 toEye = normalize(cameraPosition - vWorld);
  // The relief: two scales of the same noise, tinted by the albedo.
  float relief = fbm3(vLocal * 4.6 + uSeed);
  float fine = fbm3(vLocal * 15.0 + uSeed * 2.0);
  vec3 albedo = uColor * (0.6 + 0.55 * relief) * (0.86 + 0.28 * fine);
  // A wide, soft terminator: a world lit from one side only.
  float ndl = dot(n, uLight);
  float day = smoothstep(-0.16, 0.38, ndl);
  float limb = pow(max(dot(n, toEye), 0.0), 0.42);
  vec3 lit = albedo * (0.05 + 0.95 * day * (0.38 + 0.62 * max(ndl, 0.0)) * limb);
  // The atmosphere: a rim that holds the light where it grazes.
  float rim = pow(1.0 - max(dot(n, toEye), 0.0), 3.2);
  lit += uHalo * rim * (0.22 + 0.78 * day) * 0.95;
  gl_FragColor = vec4(lit, 1.0);
}
`;

const RING_VERT = /* glsl */ `
varying vec2 vPos;

void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// The rings in planet radii: fine bands, one gap, soft edges.
const RING_FRAG = /* glsl */ `
precision highp float;

uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uInner;
uniform float uOuter;
uniform float uGapA;
uniform float uGapB;

varying vec2 vPos;

void main() {
  float r = length(vPos);
  float t = (r - uInner) / (uOuter - uInner);
  if (t < 0.0 || t > 1.0) discard;
  float bands = 0.6 + 0.4 * sin(t * 52.0) * sin(t * 17.3 + 1.2);
  float gap = 1.0 - smoothstep(uGapA, uGapA + 0.03, t) * (1.0 - smoothstep(uGapB, uGapB + 0.03, t));
  float fade = smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.7, 1.0, t));
  vec3 col = mix(uColorA, uColorB, t);
  float a = bands * gap * fade * 0.5;
  gl_FragColor = vec4(col * a, a);
}
`;

// The law that places a body at a moment (laws.ts's planetPosition,
// wandererPosition).
export type PositionAt = (index: number, nowMs: number) => Vec2;

// A body's family: a planet of the system or a wanderer of the far
// country.
export type BodyFamily = 'planet' | 'wanderer';

// Where a body stands on screen and how far a tap on it reaches —
// written each frame (update).
export interface WorldSight {
  readonly name: string;
  readonly family: BodyFamily;
  onScreen: boolean;
  sx: number;
  sy: number;
  reach: number;
  disc: number;
  x: number;
  y: number;
}

// three types a material's uniforms as `{ [uniform: string]: IUniform }`;
// the sphere shader declares uLight — narrowed so the copied light
// vector keeps its type.
export type SphereMaterial = THREE.ShaderMaterial & {
  uniforms: { uLight: THREE.IUniform<THREE.Vector3> };
};

// The fixed beacon: a light, not a rock.
export interface BeaconWorld {
  readonly kind: 'beacon';
  readonly name: string;
  readonly color: THREE.Color;
  readonly halo: THREE.Color;
  readonly index: number;
  readonly family: BodyFamily;
  readonly positionAt: PositionAt;
  readonly radius: number;
  readonly sight: WorldSight;
}

// A sphere lit by Polaris — Vénus carries her rings as a pivot.
export interface SphereWorld {
  readonly kind: 'sphere';
  readonly name: string;
  readonly color: THREE.Color;
  readonly halo: THREE.Color;
  readonly index: number;
  readonly family: BodyFamily;
  readonly positionAt: PositionAt;
  readonly radius: number;
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, SphereMaterial>;
  readonly wakeStepMs: number;
  readonly spin: number;
  rings?: THREE.Group;
  readonly sight: WorldSight;
}

export type World = BeaconWorld | SphereWorld;

// makeWorld's options.
export interface WorldOptions {
  readonly name: string;
  readonly family: BodyFamily;
  readonly radius: number;
  readonly color: number;
  readonly halo: number;
  readonly seed: number;
  readonly positionAt: PositionAt;
  readonly index: number;
  readonly arc: number;
}

// The per-frame context the sky hands its painters (sky.ts owns the
// whole one).
export interface FrameContext {
  readonly camera: THREE.Camera;
  readonly width: number;
  readonly height: number;
  readonly dScale: number;
  readonly reducedMotion: boolean;
  readonly pxPerWorld: (x: number, y: number, z: number) => number;
  readonly far: (skyX: number, skyY: number) => number;
}

// The worlds' group, their sights and their per-frame update — what
// sky.ts assembles and calls.
export interface Bodies {
  readonly group: THREE.Group;
  readonly sights: WorldSight[];
  update(nowMs: number, ctx: FrameContext, glow: BillboardCloud): void;
}

function toScreen(
  x: number,
  y: number,
  z: number,
  camera: THREE.Camera,
  width: number,
  height: number,
  out: Pick<WorldSight, 'onScreen' | 'sx' | 'sy'>,
): void {
  const p = new THREE.Vector3(x, y, z).project(camera);
  out.sx = (p.x + 1) * 0.5 * width;
  out.sy = (1 - p.y) * 0.5 * height;
  out.onScreen = p.z < 1 && p.x > -1.2 && p.x < 1.2 && p.y > -1.2 && p.y < 1.2;
}

// The time a body takes to travel `arc` along its lane — measured, so
// the wake is a distance, never a guess about tempo.
function stepForArc(positionAt: PositionAt, index: number, arc: number): number {
  const t = 1.9e12;
  const a = positionAt(index, t);
  const b = positionAt(index, t + 1000);
  const speed = Math.hypot(b.x - a.x, b.y - a.y) / 1000;
  return speed > 1e-9 ? Math.min(arc / speed, 3.6e6) : 0;
}

function makeWorld({ name, family, radius, color, halo, seed, positionAt, index, arc }: WorldOptions): SphereWorld {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uHalo: { value: new THREE.Color(halo) },
      uLight: { value: new THREE.Vector3(0, 1, 0) },
      uSeed: { value: seed },
    },
    vertexShader: SPHERE_VERT,
    fragmentShader: SPHERE_FRAG,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material) as THREE.Mesh<
    THREE.SphereGeometry,
    SphereMaterial
  >;
  mesh.scale.setScalar(radius);
  mesh.name = `world-${name.toLowerCase()}`;
  mesh.frustumCulled = false;
  return {
    kind: 'sphere',
    name,
    color: new THREE.Color(color),
    halo: new THREE.Color(halo),
    mesh,
    index,
    positionAt,
    radius,
    wakeStepMs: stepForArc(positionAt, index, arc),
    spin: 0.000012 + 0.00001 * ((seed * 7.13) % 1),
    family,
    // The tap's reach and the place, written each frame (update).
    sight: { name, family, onScreen: false, sx: 0, sy: 0, reach: 0, disc: 0, x: 0.5, y: 0.5 },
  };
}

export function createBodies(): Bodies {
  const group = new THREE.Group();
  group.name = 'worlds';
  const worlds: World[] = [];
  let seed = 0.37;

  BODIES.forEach((body, index) => {
    const core = body.theme.core;
    const halo = body.theme.halo;
    if (body.shape === 'flare') {
      // The fixed beacon: a light, not a rock.
      worlds.push({
        kind: 'beacon',
        name: body.name,
        color: new THREE.Color(core),
        halo: new THREE.Color(halo),
        index,
        family: 'planet',
        positionAt: planetPosition,
        radius: WORLD_RADIUS.planet,
        sight: { name: body.name, family: 'planet', onScreen: false, sx: 0, sy: 0, reach: 0, disc: 0, x: 0.5, y: 0.5 },
      });
      return;
    }
    const world = makeWorld({
      name: body.name,
      family: 'planet',
      radius: WORLD_RADIUS.planet,
      color: core,
      halo,
      seed,
      positionAt: planetPosition,
      index,
      arc: WAKE_ARC,
    });
    seed += 1.91;
    group.add(world.mesh);

    if (body.shape === 'rings') {
      // Vénus's rings lie in the plane: a circle seen from the sky, an
      // ellipse seen obliquely — the planet hides their far half.
      const geometry = new THREE.RingGeometry(RINGS.inner, RINGS.outer, 128, 1);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color(halo) },
          uColorB: { value: new THREE.Color(core) },
          uInner: { value: RINGS.inner },
          uOuter: { value: RINGS.outer },
          uGapA: { value: RINGS.gapA },
          uGapB: { value: RINGS.gapB },
        },
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const rings = new THREE.Mesh(geometry, material);
      rings.name = 'rings-venus';
      rings.rotation.x = -Math.PI / 2;
      rings.renderOrder = 2;
      rings.frustumCulled = false;
      const pivot = new THREE.Group();
      pivot.name = 'rings-pivot';
      pivot.rotation.z = RINGS.tilt;
      pivot.add(rings);
      pivot.scale.setScalar(WORLD_RADIUS.planet);
      group.add(pivot);
      world.rings = pivot;
    }
    worlds.push(world);
  });

  WANDERERS.forEach((name, index) => {
    const world = makeWorld({
      name,
      family: 'wanderer',
      radius: WORLD_RADIUS.wanderer,
      color: 0xaeb6c9,
      halo: 0x8f9bb8,
      seed,
      positionAt: wandererPosition,
      index,
      arc: WAKE_ARC * 0.55,
    });
    seed += 1.91;
    group.add(world.mesh);
    worlds.push(world);
  });

  const light = new THREE.Vector3();
  const beaconHome = { x: POLARIS.x - 0.5, z: POLARIS.y - 0.5 };

  return {
    group,

    get sights() {
      return worlds.map((w) => w.sight);
    },

    update(nowMs, ctx, glow) {
      const { pxPerWorld, far, reducedMotion } = ctx;
      for (const world of worlds) {
        const p = world.positionAt(world.index, nowMs);
        const x = p.x - 0.5;
        const z = p.y - 0.5;
        const r = world.radius * pxPerWorld(x, 0, z) * far(p.x, p.y);
        const pulse = reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(nowMs * 0.0006 + world.index * 2.1);

        if (world.kind === 'beacon') {
          // Pointed, never blinding: the heart and its spikes, a breath
          // of light around. The flare grows slower than a world would.
          const flare = (14 + r) * ctx.dScale;
          world.sight.disc = flare;
          glow.push(x, 0, z, flare, world.color, 0.95 * pulse, SHAPE.beacon);
          glow.push(x, 0, z, flare * 1.8, world.halo, 0.045, SHAPE.soft);
        } else {
          // The disc as the eye sees it: a tap there is a tap on the world.
          world.sight.disc = r;
          world.mesh.position.set(x, 0, z);
          world.mesh.rotation.y = nowMs * world.spin;
          light.set(beaconHome.x - x, LIGHT_LIFT, beaconHome.z - z).normalize();
          world.mesh.material.uniforms.uLight.value.copy(light);
          if (world.rings !== undefined) world.rings.position.set(x, 0.001, z);
          // The air around a world glows faintly with its intention.
          glow.push(x, 0, z, r * 3.3, world.halo, 0.11 * pulse, SHAPE.soft);
        }

        // The wake: the lane just travelled, fading behind the body.
        // (A beacon never has one — the kind check keeps the JS law,
        // where `undefined > 0` was false.)
        if (world.kind === 'sphere' && world.wakeStepMs > 0) {
          for (let step = 1; step <= WAKE_STEPS; step += 1) {
            const q = world.positionAt(world.index, nowMs - step * world.wakeStepMs);
            const fade = 1 - step / (WAKE_STEPS + 1);
            glow.push(q.x - 0.5, -0.006, q.y - 0.5, r * (1.25 - 0.55 * fade) * 0.7, world.halo, 0.17 * fade * fade, SHAPE.soft);
          }
        }
        toScreen(x, 0, z, ctx.camera, ctx.width, ctx.height, world.sight);
        // The tap's reach (map_screen.dart, _onVoidTap; system_painter):
        // a world × 1.4 and never under 44 px, a wanderer × 2.2 and
        // never under 40 — and the place, for the plaque's link.
        world.sight.reach = world.family === 'planet' ? Math.max(r * 1.4, 44) : Math.max(r * 2.2, 40);
        world.sight.x = p.x;
        world.sight.y = p.y;
      }
    },
  };
}
