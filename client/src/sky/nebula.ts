import * as THREE from 'three';
import { NOISE_2D } from './glsl';
import { PALETTE } from './tokens';

// The far sky. The 2D canvas drew stars on flat black; here a nebula
// lies behind them — depth before matter. Three veils of noise, each
// warped by the one before, drifting at its own speed; it answers the
// stance by a hair (a parallax), nothing more. It never rises past a
// breath: the void stays the void — but the breath is never zero, or
// the void would show its seams where the light begins.
//
// The veils are painted at half the resolution — nothing in them is
// finer than thirty pixels — and stretched over the frame. The cost
// stops following the screen's.

const VERT = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.99999, 1.0);
}
`;

const FRAG = /* glsl */ `
precision highp float;

uniform vec2 uAspect;
uniform vec2 uPan;
uniform float uTime;
uniform vec3 uVoid;
uniform vec3 uTeal;
uniform vec3 uIndigo;
uniform vec3 uPurple;
uniform vec2 uHearth;
uniform float uHearthGlow;
uniform float uHearthRadius;
uniform float uDressed;

varying vec2 vUv;

${NOISE_2D}

void main() {
  vec2 p = (vUv - 0.5) * uAspect;
  float sec = uTime * 0.001;
  vec2 drift = vec2(sec * 0.004, sec * 0.0015) + uPan * 0.05;
  // Three veils, each folded a little by the one before — a little:
  // a fold multiplies the slope of what it folds.
  float n1 = gfbm2(p * 1.6 + drift);
  float n2 = gfbm2(p * 2.6 - drift * 0.7 + (n1 - 0.5) * 0.9);
  float n3 = gfbm2(p * 4.0 + vec2(0.0, sec * 0.002) + (n2 - 0.5) * 0.3);
  // The light gathers where the second veil folds.
  float wisps = smoothstep(0.34, 0.92, n2) * (0.4 + 0.6 * smoothstep(0.25, 0.8, n3));
  // A broad veil under it all, never nothing.
  float veil = 0.3 + 0.7 * smoothstep(0.15, 0.85, n1);
  vec3 col = mix(uIndigo, uTeal, smoothstep(0.3, 0.7, n1));
  col = mix(col, uPurple, smoothstep(0.5, 0.9, n3) * 0.5);
  // V3.63 — the veils die with distance: leaving the known ether, the
  // presence fades them to near-nothing (the far country is not decorated).
  float a = (0.03 * veil + wisps * 0.16) * uDressed;
  // The void deepens toward the edges of the window.
  float vignette = 1.0 - 0.6 * dot(p, p);
  vec3 sky = uVoid + col * a * vignette;
  // The hearth — behind every veil (background_painters.dart, V3.63): home
  // seen from the far country, one soft warm-cold stain on the black, in
  // home's true direction; three even stops — the teal at 0.16, the indigo
  // at 0.09, nothing — all scaled by how far the traveller is.
  if (uHearthGlow > 0.02) {
    float t = length((vUv - uHearth) * vec2(uAspect.x, 1.0)) / uHearthRadius;
    float inner = clamp(t * 2.0, 0.0, 1.0);
    float past = clamp(t * 2.0 - 1.0, 0.0, 1.0);
    vec3 hearthCol = mix(uTeal, uIndigo, inner);
    float hearthA = mix(0.16, 0.09, inner) * (1.0 - past) * uHearthGlow;
    sky += hearthCol * hearthA;
  }
  gl_FragColor = vec4(sky, 1.0);
}
`;

const SCREEN_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D tMap;

varying vec2 vUv;

void main() {
  gl_FragColor = texture2D(tMap, vUv);
}
`;

// The per-frame context the sky hands its painters (sky.ts owns the
// whole one).
export interface FrameContext {
  readonly width: number;
  readonly height: number;
  readonly rig: { readonly x: number; readonly y: number; readonly yaw: number; readonly pitch: number };
  // The hearth (background_painters.dart, NebulaPainter — V3.63): where
  // the ether's heart stands on the screen, in fractions of the frame and
  // already clamped to the rim, and how far the traveller is from home.
  readonly hearth: HearthSight;
}

/** V3.63 — the hearth: home seen from the far country. */
export interface HearthSight {
  /** In fractions of the frame, clamped to the rim (`hearthRim`). */
  readonly x: number;
  readonly y: number;
  /** 0..1 — how far the traveller is (1 − presence, shaped). */
  readonly glow: number;
}

/** background_painters.dart, `rim`: the stain's centre never nearer the frame's edge than this. */
export const HEARTH_RIM = 0.14;
/** background_painters.dart: the stain's radius, of the frame's longest side. */
export const HEARTH_RADIUS = 0.55;
/** background_painters.dart: under this, the hearth is not painted. */
export const HEARTH_MIN_GLOW = 0.02;
/** background_painters.dart: the radial gradient's stops — the teal at the heart, the indigo at the half, nothing at the rim. */
export const HEARTH_TEAL_ALPHA = 0.16;
export const HEARTH_INDIGO_ALPHA = 0.09;

/** The hearth's centre, clamped to the rim — compass-shaped, in home's true direction. */
export function hearthRim(fraction: number): number {
  return Math.max(HEARTH_RIM, Math.min(1 - HEARTH_RIM, fraction));
}

/** The hearth's glow for a presence: `clamp(1 − presence, 0, 1)` — nothing at home, whole in the far country. */
export function hearthGlowOf(presence: number): number {
  return Math.max(0, Math.min(1, 1 - presence));
}

/** background_painters.dart, `veil`: how dressed the veils are — `0.2 + 0.8 × presence`, near-nothing in the far country. */
export function nebulaDressing(presence: number): number {
  return 0.2 + 0.8 * presence;
}

/**
 * The hearth's alpha at a fraction `t` of its radius (three even stops):
 * the teal's at the heart, the indigo's at the half, nothing at the rim.
 */
export function hearthAlphaAt(t: number): number {
  const half = Math.max(0, Math.min(1, t * 2));
  const past = Math.max(0, Math.min(1, t * 2 - 1));
  return (HEARTH_TEAL_ALPHA + (HEARTH_INDIGO_ALPHA - HEARTH_TEAL_ALPHA) * half) * (1 - past);
}

// The nebula's mesh, its resize and its per-frame update — what sky.ts
// assembles and calls.
export interface Nebula {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  setSize(width: number, height: number): void;
  update(nowMs: number, ctx: FrameContext): void;
}

export function createNebula(renderer: THREE.WebGLRenderer): Nebula {
  const uniforms = {
    uAspect: { value: new THREE.Vector2(1, 1) },
    uPan: { value: new THREE.Vector2() },
    uTime: { value: 0 },
    uVoid: { value: new THREE.Color(PALETTE.voidBlack) },
    uTeal: { value: new THREE.Color(PALETTE.teal) },
    uIndigo: { value: new THREE.Color(PALETTE.indigo) },
    uPurple: { value: new THREE.Color(PALETTE.purple) },
    uHearth: { value: new THREE.Vector2(0.5, 0.5) },
    uHearthGlow: { value: 0 },
    uHearthRadius: { value: HEARTH_RADIUS },
    uDressed: { value: 1 },
  };

  // Half a float keeps the veils' greys apart; without the extension
  // the veils are stored in eight bits and the last pass dithers them.
  const halfFloat = renderer.extensions.has('EXT_color_buffer_float');
  const target = new THREE.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
  });
  const paint = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthWrite: false,
      depthTest: false,
    }),
  );
  paint.frustumCulled = false;
  const paintScene = new THREE.Scene();
  paintScene.add(paint);
  const paintCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { tMap: { value: target.texture } },
      vertexShader: VERT,
      fragmentShader: SCREEN_FRAG,
      depthWrite: false,
      depthTest: false,
    }),
  );
  mesh.name = 'nebula';
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;

  return {
    mesh,

    setSize(width, height) {
      target.setSize(Math.max(256, Math.round(width / 2)), Math.max(256, Math.round(height / 2)));
    },

    update(nowMs, ctx) {
      uniforms.uTime.value = nowMs;
      uniforms.uAspect.value.set(ctx.width / ctx.height, 1);
      // A hair of parallax: the far sky answers the eye, barely.
      uniforms.uPan.value.set(
        (ctx.rig.x - 0.5) * 0.3 + ctx.rig.yaw * 0.35,
        (ctx.rig.y - 0.5) * 0.3 - (ctx.rig.pitch - 1.0) * 0.3,
      );
      // The hearth: its place on the frame, its glow with the distance.
      // The frame's fractions count y from the top; the quad's uv from
      // the bottom — the uniform is read in uv space, so the y is turned
      // over here, once (a compass mirrored is a lie about home).
      // The radius is a share of the longest side, read in heights.
      uniforms.uHearth.value.set(ctx.hearth.x, 1 - ctx.hearth.y);
      uniforms.uHearthGlow.value = ctx.hearth.glow;
      uniforms.uHearthRadius.value = ctx.width >= ctx.height ? HEARTH_RADIUS * (ctx.width / ctx.height) : HEARTH_RADIUS;
      // The veils wear the presence (the law lives in nebulaDressing); the
      // hearth is its complement.
      uniforms.uDressed.value = nebulaDressing(1 - ctx.hearth.glow);
      renderer.setRenderTarget(target);
      renderer.render(paintScene, paintCamera);
      renderer.setRenderTarget(null);
    },
  };
}
