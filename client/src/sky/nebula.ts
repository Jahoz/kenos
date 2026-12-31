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
  float a = 0.03 * veil + wisps * 0.16;
  // The void deepens toward the edges of the window.
  float vignette = 1.0 - 0.6 * dot(p, p);
  gl_FragColor = vec4(uVoid + col * a * vignette, 1.0);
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
      renderer.setRenderTarget(target);
      renderer.render(paintScene, paintCamera);
      renderer.setRenderTarget(null);
    },
  };
}
