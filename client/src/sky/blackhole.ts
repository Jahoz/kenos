import * as THREE from 'three';
import { WORLD_RADIUS, PALETTE } from './tokens';
import { NOISE_3D } from './glsl';
import { TAU, clamp } from './laws';
import { SHAPE } from './shapes';
import type { BillboardCloud } from './billboards';

// LE GOUFFRE — the heart of the ether. One law in three layers: what
// crosses the horizon never returns.
//  · the shadow — a solid billboard, pure absence: it swallows the lights
//    behind it and the far half of its own disk;
//  · the disk — IN the plane (system_painter.dart: the destruction
//    colour's only celestial object): a white-hot rim at the horizon's
//    edge, the rose, then deep; filaments that turn, the inner faster
//    than the outer;
//  · the lens — the photon ring that hugs the shadow, and the far side's
//    light bent over it: strongest seen edge-on, gone seen from the sky.
// A slow stream of matter falls in, forever.
//
// The approach — the V4's own law over the Dart's. system_painter.dart
// paints the heart the same at every gaze: a disc of pure black, a 1.2 px
// rim of rose, a wide breath of rose at 0.05 — it only grows with the
// zoom. So at the rest zoom the gouffre is the product's, a black disc
// and a hairline that does not crush the constellations; the lensing
// lights up as the eye nears, a zoom unit above the floor, and keeps all
// its glare up close. rig.ts owns the zoom's laws — this only reads them.

// In shadow radii.
const DISK = Object.freeze({ inner: 1.06, outer: 2.6 });
const LENS_SPAN = 1.9;
const STREAM_COUNT = 72;
// One mote takes this long to fall from the rim to the horizon (ms).
const STREAM_FALL_MS = 26000;

// Zoom units above the floor over which the lensing regains its glare.
export const APPROACH_SPAN = 1.0;

/** 0 at the rest zoom, 1 a span above the floor — an eased step. Pure. */
export function approachOf(zoom: number, zoomFloor: number): number {
  const t = clamp((zoom - zoomFloor) / APPROACH_SPAN, 0, 1);
  return t * t * (3 - 2 * t);
}

// What the halo and the stream wear: [at rest, up close]. The shaders read
// the same approach as uGlare and mix their own ink with it.
export const GLARE = Object.freeze({
  haloReach: [2.0, 3.6] as const,
  haloBreath: [0.025, 0.07] as const,
  streamAlpha: [0.45, 1] as const,
});

const lerp = (pair: readonly [number, number], t: number): number => pair[0] + (pair[1] - pair[0]) * t;

// The halo sits this far behind the shadow's own plane (world units): the
// depth the shadow wrote keeps it outside the silhouette — absence stays
// absolute, the breath never veils the disc.
const HALO_SETBACK = 0.02;

const DISK_VERT = /* glsl */ `
varying vec2 vPos;

void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DISK_FRAG = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uInner;
uniform float uOuter;
uniform float uGlare;
uniform vec2 uEye;
uniform vec3 uHot;
uniform vec3 uRose;
uniform vec3 uDeep;

varying vec2 vPos;

${NOISE_3D}

void main() {
  float r = length(vPos);
  float t = (r - uInner) / (uOuter - uInner);
  if (t < 0.0 || t > 1.0) discard;
  float ang = atan(vPos.y, vPos.x);
  float sec = uTime * 0.001;
  // Keplerian shear: the inner turns faster than the outer. The noise
  // walks a circle, so the disk never shows a seam.
  float sw = ang + sec * (0.5 / (0.3 + t * 1.8));
  float ring = 1.2 + t * 2.2;
  float fil = fbm3(vec3(cos(sw) * ring, sin(sw) * ring, r * 34.0 - sec * 0.05));
  // Filaments: between a third and full.
  fil = 0.35 + fil * 0.9;
  // Temperature: white-hot inside, the destruction rose, then deep.
  vec3 col = mix(uHot, uRose, smoothstep(0.0, 0.16, t));
  col = mix(col, uDeep, smoothstep(0.22, 1.0, t));
  // Light: one thin white-hot rim at the horizon's edge, a fast fall,
  // then the dark rose of the outer disk. The whole disk breathes. At
  // rest (uGlare at zero) the rim is the product's hairline and the disk
  // a whisper of rose; up close it is the whole white-hot light.
  float rim = exp(-t * 16.0);
  float base = mix(0.02, 0.045, uGlare);
  float body = mix(0.08, 0.3, uGlare);
  float hot = mix(0.2, 1.05, uGlare);
  float bright = base + body * pow(1.0 - t, 2.2) + hot * rim;
  bright *= 0.94 + 0.06 * sin(sec * 0.7);
  // Doppler beaming: the matter that comes toward the eye burns brighter.
  float toward = dot(vec2(sin(ang), -cos(ang)), uEye);
  float doppler = 1.0 + 0.42 * toward;
  float a = bright * fil * doppler;
  a *= smoothstep(0.0, 0.03, t) * (1.0 - smoothstep(0.55, 1.0, t));
  gl_FragColor = vec4(col * a, 1.0);
}
`;

const LENS_VERT = /* glsl */ `
varying vec2 vQuad;

void main() {
  vQuad = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LENS_FRAG = /* glsl */ `
precision highp float;

uniform float uPitch;
uniform float uSpan;
uniform float uRingK;
uniform float uGlare;
uniform vec3 uHot;
uniform vec3 uRose;

varying vec2 vQuad;

void main() {
  vec2 q = vQuad * uSpan;
  float r = length(q);
  float side = uPitch;
  float outside = smoothstep(0.985, 1.0, r);
  // 1. The photon ring: a hairline of light hugging the shadow — never
  //    thinner than a pixel, so it never shimmers. At rest (uGlare at
  //    zero) it is the product's own: a rose hairline, a third of its
  //    ink, under the bloom's threshold; up close, the white-hot line.
  float ring = exp(-pow((r - 1.03) * uRingK, 2.0));
  float beam = 1.0 + 0.42 * q.x / max(r, 0.25);
  // 2. The far side's rim, bent over the shadow: a thicker, brighter arc
  //    above, a thread below — both gone seen from the sky, both a
  //    whisper at rest.
  float up = q.y / max(r, 0.25);
  float arc = exp(-pow((r - 1.0 - 0.1 * side) * (22.0 + 10.0 * side), 2.0)) * smoothstep(-0.2, 0.5, up);
  float thread = exp(-pow((r - 1.0 - 0.03 * side) * (26.0 + 8.0 * side), 2.0)) * smoothstep(0.2, -0.5, up) * 0.5;
  vec3 col = mix(uRose, uHot, mix(0.2, 0.55, uGlare) * ring);
  float a = ring * mix(0.26, 0.8, uGlare) * beam + (arc * 0.55 + thread) * side * mix(0.25, 1.0, uGlare);
  // Nothing inside the shadow: absence stays absolute.
  a *= outside;
  // 3. A breath of rose around it all — outside the shadow only.
  a += pow(max(0.0, 1.0 - r / uSpan), 3.0) * 0.05 * outside;
  gl_FragColor = vec4(col, a);
}
`;

// The per-frame context the sky hands its painters (sky.ts owns the
// whole one). The rig's zoom and floor read the approach.
export interface FrameContext {
  readonly rig: { readonly pitch: number; readonly zoom: number; readonly zoomFloor: number };
  readonly camera: THREE.Camera;
  readonly dEye: number;
  readonly dScale: number;
  readonly reducedMotion: boolean;
  readonly pxPerWorld: (x: number, y: number, z: number) => number;
  readonly far: (skyX: number, skyY: number) => number;
}

// The gouffre's group, its lens and its per-frame update — what sky.ts
// assembles and calls.
export interface BlackHole {
  readonly group: THREE.Group;
  readonly lens: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  update(nowMs: number, ctx: FrameContext, solid: BillboardCloud, glow: BillboardCloud): void;
}

export function createBlackHole(): BlackHole {
  const R = WORLD_RADIUS.hole;
  const group = new THREE.Group();
  group.name = 'gouffre';

  const diskUniforms = {
    uTime: { value: 0 },
    uInner: { value: R * DISK.inner },
    uOuter: { value: R * DISK.outer },
    uGlare: { value: 0 },
    uEye: { value: new THREE.Vector2(0, -1) },
    uHot: { value: new THREE.Color(0xffe4d6) },
    uRose: { value: new THREE.Color(PALETTE.roseText) },
    uDeep: { value: new THREE.Color(0x7f1d2e) },
  };
  const disk = new THREE.Mesh(
    new THREE.RingGeometry(R * DISK.inner, R * DISK.outer, 192, 8),
    new THREE.ShaderMaterial({
      uniforms: diskUniforms,
      vertexShader: DISK_VERT,
      fragmentShader: DISK_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  );
  disk.name = 'gouffre-disk';
  disk.rotation.x = -Math.PI / 2;
  disk.renderOrder = 2;
  disk.frustumCulled = false;
  group.add(disk);

  const lensUniforms = {
    uPitch: { value: 0.5 },
    uSpan: { value: LENS_SPAN },
    uRingK: { value: 60 },
    uGlare: diskUniforms.uGlare,
    uHot: diskUniforms.uHot,
    uRose: diskUniforms.uRose,
  };
  // The lens sits exactly in the shadow's own plane: it tests no depth,
  // it is the shadow's edge itself. Nothing of the sky ever passes
  // between the eye and the hole.
  const lens = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: lensUniforms,
      vertexShader: LENS_VERT,
      fragmentShader: LENS_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  lens.name = 'gouffre-lens';
  lens.renderOrder = 3;
  lens.frustumCulled = false;
  group.add(lens);

  // Where each mote of the stream begins: its own phase, angle and pace.
  const stream = Array.from({ length: STREAM_COUNT }, (_, n) => {
    const golden = n * 2.399963;
    return {
      phase: (n * 0.618034) % 1,
      angle: golden % TAU,
      size: ((n * 37) % 11) / 10,
      pace: 0.75 + 0.4 * ((n * 0.754877) % 1),
    };
  });

  const black = new THREE.Color(0x000000);
  const rose = new THREE.Color(PALETTE.rose);
  const deep = new THREE.Color(0x9f2a3c);
  const hot = new THREE.Color(PALETTE.roseText);
  const _mote = new THREE.Color();
  const _sight = new THREE.Vector3();

  return {
    group,
    lens,

    update(nowMs, ctx, solid, glow) {
      const { rig, camera, pxPerWorld, far, reducedMotion, dScale } = ctx;
      // The whole hole recedes with the eye, as one body.
      const recede = far(0.5, 0.5);
      const shadowPx = R * recede * pxPerWorld(0, 0, 0);
      // The approach: nil at the rest zoom, whole a span above the floor.
      const glare = approachOf(rig.zoom, rig.zoomFloor);

      // The shadow: absence, written in depth.
      solid.push(0, 0, 0, shadowPx, black, 1, SHAPE.horizon);

      // The disk, in the plane — in the disk's own units, so it recedes
      // with the shadow and never apart from it. uEye: where the eye
      // stands in the disk's frame — the beaming follows it.
      disk.scale.setScalar(recede);
      diskUniforms.uTime.value = nowMs;
      diskUniforms.uGlare.value = glare;
      const eyeX = camera.position.x;
      const eyeY = -camera.position.z;
      const eyeLength = Math.hypot(eyeX, eyeY);
      if (eyeLength > 1e-4) diskUniforms.uEye.value.set(eyeX / eyeLength, eyeY / eyeLength);

      // The lens: facing the eye, the shadow's own size.
      lens.quaternion.copy(camera.quaternion);
      lens.scale.setScalar((shadowPx * LENS_SPAN) / pxPerWorld(0, 0, 0));
      lensUniforms.uPitch.value = Math.max(0, Math.cos(rig.pitch));
      // The ring keeps at least a pixel and a hair of width.
      lensUniforms.uRingK.value = Math.min(60, shadowPx / 1.15);

      // A breath of rose around it all — a whisper at rest, tight; the
      // wide breath up close. It sits behind the shadow's own plane: the
      // depth the shadow wrote keeps it outside the silhouette.
      const breath = reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(nowMs * 0.00035);
      _sight.copy(camera.position).normalize().multiplyScalar(-HALO_SETBACK);
      glow.push(_sight.x, _sight.y, _sight.z, shadowPx * lerp(GLARE.haloReach, glare), rose, lerp(GLARE.haloBreath, glare) * breath, SHAPE.soft);

      // The stream: matter forever falling from the rim to the horizon.
      // The near side passes in front of the shadow; the far side is
      // swallowed by it — the depth buffer keeps the law.
      const sec = nowMs / STREAM_FALL_MS;
      const streamAlpha = lerp(GLARE.streamAlpha, glare);
      for (const mote of stream) {
        const p = (sec * mote.pace + mote.phase) % 1;
        const radius = R * recede * (DISK.outer * 0.86 + (1.02 - DISK.outer * 0.86) * p);
        const angle = mote.angle - p * 2.4;
        const mx = Math.cos(angle) * radius;
        const mz = Math.sin(angle) * radius;
        _mote.copy(deep).lerp(hot, p * p);
        glow.push(
          mx,
          0.004,
          mz,
          (2.8 + mote.size * 2.0) * dScale * clampPerspective(ctx, mx, mz),
          _mote,
          Math.sin(p * Math.PI) * 0.5 * streamAlpha,
          SHAPE.glow,
        );
      }
    },
  };
}

// Near the eye a mote is a near light; far, a far one.
const _motePoint = new THREE.Vector3();
function clampPerspective(ctx: FrameContext, x: number, z: number): number {
  const d = ctx.camera.position.distanceTo(_motePoint.set(x, 0, z));
  return Math.min(2, Math.max(0.5, ctx.dEye / d));
}
