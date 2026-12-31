import * as THREE from 'three';
import { PALETTE } from './tokens';

const VERTEX_SHADER = /* glsl */ `
attribute vec3 iPos;
attribute float iSize;
attribute vec3 iColor;
attribute float iAlpha;
attribute float iShape;

uniform vec2 uResolution;
uniform float uPixelRatio;

varying vec2 vQuad;
varying vec3 vColor;
varying float vAlpha;
varying float vShape;
varying float vSize;

void main() {
  // A camera-facing quad offset in clip space. iSize is a RADIUS in CSS
  // pixels, at any depth — no gl_PointSize ceiling, the same light on a
  // phone. The offset rides with w, as every clip coordinate does: a far
  // light shrinks once (its caller's own law), never twice.
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(iPos, 1.0);
  clip.xy += position.xy * 2.0 * iSize * uPixelRatio * clip.w / uResolution;
  gl_Position = clip;
  vQuad = position.xy;
  vColor = iColor;
  vAlpha = iAlpha;
  vShape = iShape;
  vSize = iSize;
}
`;

// Shapes: 0 glow (star), 1 hollow ring, 2 disc, 3 diamond (a filled one —
// the relic's first wear, kept for the glyph),
// 4 crescent, 5 beacon flare, 6 event horizon, 7 soft halo (no core),
// 8 the beacon (heart, six spikes, breathing corona), 10 the reading scar
// (its fraction carries the tick's angle, in turns — shapes.ts),
// 12 a shard of culture (engraved diamond, still), 13 the same glinting
// at its own hour (its fraction carries the glint's phase, in turns).
const FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform vec3 uRoseText;
uniform float uTime;

varying vec2 vQuad;
varying vec3 vColor;
varying float vAlpha;
varying float vShape;
varying float vSize;

void main() {
  float r = length(vQuad);
  vec3 c = vColor;
  float a = 0.0;
  if (vShape < 0.5) {
    float core = exp(-r * r * 26.0);
    float halo = pow(max(0.0, 1.0 - r), 3.0);
    a = core * 0.95 + halo * 0.42;
    c = mix(vColor, vec3(1.0), core * 0.7);
  } else if (vShape < 1.5) {
    a = smoothstep(0.16, 0.0, abs(r - 0.64));
  } else if (vShape < 2.5) {
    a = smoothstep(1.0, 0.93, r);
  } else if (vShape < 3.5) {
    a = smoothstep(1.0, 0.88, abs(vQuad.x) + abs(vQuad.y)) * 0.9;
  } else if (vShape < 4.5) {
    float disc = smoothstep(1.0, 0.93, r);
    float bite = smoothstep(1.0, 0.9, length(vQuad - vec2(0.46, -0.2)));
    a = clamp(disc - bite, 0.0, 1.0);
  } else if (vShape < 5.5) {
    float core = exp(-r * r * 14.0);
    float across = exp(-abs(vQuad.y) * 18.0) * exp(-vQuad.x * vQuad.x * 9.0);
    float upright = exp(-abs(vQuad.x) * 18.0) * exp(-vQuad.y * vQuad.y * 9.0);
    a = core + 0.7 * (across + upright);
  } else if (vShape < 6.5) {
    // The event horizon: pure absence, a clean edge.
    a = 1.0 - smoothstep(0.985, 1.0, r);
    c = vec3(0.0);
  } else if (vShape < 7.5) {
    // A soft halo with no core — presence before detail.
    a = pow(max(0.0, 1.0 - r), 2.0);
  } else if (vShape < 9.5) {
    // The beacon: a white heart, six spikes, a corona that breathes.
    float ang = atan(vQuad.y, vQuad.x);
    float sector = 1.04719755;
    float off = abs(mod(ang + sector * 0.5, sector) - sector * 0.5);
    float core = exp(-r * r * 80.0);
    float corona = pow(max(0.0, 1.0 - r), 4.5) * 0.36;
    float shimmer = 0.82 + 0.18 * sin(uTime * 0.0011 + off * 40.0);
    float spikes = (exp(-off * 52.0) * exp(-r * 3.4) * 0.8 + exp(-off * 110.0) * exp(-r * 1.9) * 0.45) * shimmer;
    a = core * 1.15 + corona + spikes;
    c = mix(vColor, vec3(1.0), core * 0.8);
  } else if (vShape < 11.5) {
    // The reading scar (scar_field_painter.dart): a hollow point of 1.6 px
    // and a hairline tick from 3 to 5.5 px, at the angle the echo signed —
    // the shape's fraction carries it, in turns. In CSS pixels: a mark,
    // never a light.
    float turn = fract(vShape - 10.0);
    vec2 dir = vec2(cos(6.2831853 * turn), sin(6.2831853 * turn));
    float unit = 1.0 / vSize;
    float along = dot(vQuad, dir);
    float across = abs(dot(vQuad, vec2(-dir.y, dir.x)));
    float point = smoothstep(1.0 * unit, 0.0, abs(r - 1.6 * unit) - 0.5 * unit);
    float tick = smoothstep(2.5 * unit, 3.0 * unit, along) * smoothstep(6.0 * unit, 5.5 * unit, along) * smoothstep(0.5 * unit, 0.0, across);
    a = max(point, tick);
  } else {
    // A shard of culture (31/12 — « on a du mal à les distinguer dans
    // l'univers »): an engraved diamond — a hairline edge, a veiled face,
    // a heart of light — in an aura of the same cut, so it never reads as
    // a star's round glow nor as dust. Still at 12; at 13 the culture does
    // not turn, but each shard catches the light at its own hour, slow — a
    // glint passes over it and goes (its fraction carries the phase).
    float phase = vShape < 12.5 ? -1.0 : fract(vShape - 13.0);
    float unit = 1.0 / vSize;
    float cut = abs(vQuad.x) + abs(vQuad.y);
    float aura = pow(max(0.0, 1.0 - cut), 2.4) * 0.2;
    float edge = smoothstep(1.8 * unit, 0.2 * unit, abs(cut - 0.74));
    float face = smoothstep(0.74, 0.45, cut) * 0.07;
    float heart = smoothstep(2.0 * unit, 0.0, cut);
    float glint = phase < 0.0 ? 0.0 : pow(max(0.0, sin(uTime * 0.0011 + phase * 6.2831853)), 28.0);
    float flare = exp(-abs(vQuad.x) * 26.0) * exp(-abs(vQuad.y) * 3.2) + exp(-abs(vQuad.y) * 26.0) * exp(-abs(vQuad.x) * 3.2);
    a = aura + edge * 0.95 + face + heart * 0.85 + glint * (0.6 * flare + 0.3);
    c = mix(vColor, vec3(1.0), glint * 0.6 + heart * 0.5);
  }
  // The solid cloud writes depth: a transparent corner must not swallow
  // the lights behind it.
  if (a * vAlpha < 0.004) discard;
  gl_FragColor = vec4(c, a * vAlpha);
}
`;

// What a light wears: any {r, g, b} triple in 0..1 — THREE.Color reads
// as one with colour management off.
export interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

// The constructor's options: how wide the cloud is, how it blends, what
// it is called in the scene.
export interface BillboardCloudOptions {
  readonly capacity: number;
  readonly additive: boolean;
  readonly name: string;
}

// One instanced quad cloud: every light of the sky is a camera-facing
// quad in a single draw call — 180 stars cost what 24 cost the Flutter
// sky's widget pipeline. Additive clouds never write depth; the solid
// cloud (worlds, the hole) does, so lights behind a body are swallowed.
export class BillboardCloud {
  readonly data: {
    pos: Float32Array;
    size: Float32Array;
    color: Float32Array;
    alpha: Float32Array;
    shape: Float32Array;
  };
  readonly attributes: THREE.InstancedBufferAttribute[];
  readonly material: THREE.ShaderMaterial;
  readonly capacity: number;
  count: number;
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;

  constructor({ capacity, additive, name }: BillboardCloudOptions) {
    const base = new THREE.PlaneGeometry(2, 2);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(base.getIndex());
    geometry.setAttribute('position', base.getAttribute('position'));
    base.dispose();

    const dynamic = (array: Float32Array, itemSize: number): THREE.InstancedBufferAttribute => {
      const attr = new THREE.InstancedBufferAttribute(array, itemSize);
      attr.setUsage(THREE.DynamicDrawUsage);
      return attr;
    };
    this.data = {
      pos: new Float32Array(capacity * 3),
      size: new Float32Array(capacity),
      color: new Float32Array(capacity * 3),
      alpha: new Float32Array(capacity),
      shape: new Float32Array(capacity),
    };
    this.attributes = [
      dynamic(this.data.pos, 3),
      dynamic(this.data.size, 1),
      dynamic(this.data.color, 3),
      dynamic(this.data.alpha, 1),
      dynamic(this.data.shape, 1),
    ];
    const names = ['iPos', 'iSize', 'iColor', 'iAlpha', 'iShape'];
    this.attributes.forEach((attr, i) => geometry.setAttribute(names[i]!, attr));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uResolution: { value: new THREE.Vector2(1, 1) },
        uPixelRatio: { value: 1 },
        uRoseText: { value: new THREE.Color(PALETTE.roseText) },
        uTime: { value: 0 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: !additive,
      depthTest: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    this.capacity = capacity;
    this.count = 0;
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 2 : 1;
  }

  // The drawing buffer in device pixels, and what a CSS pixel weighs
  // there: the sizes pushed are in CSS pixels, the 2D sky's unit.
  // (three types uniforms as `{ [uniform: string]: IUniform }`; ours are
  // the four the shaders declare — narrowed where their values are used.)
  setResolution(width: number, height: number, pixelRatio: number): void {
    (this.material.uniforms.uResolution as THREE.IUniform<THREE.Vector2>).value.set(width, height);
    (this.material.uniforms.uPixelRatio as THREE.IUniform<number>).value = pixelRatio;
  }

  // The sky's clock — the frozen epoch under « reduce animations ».
  setTime(nowMs: number): void {
    (this.material.uniforms.uTime as THREE.IUniform<number>).value = nowMs;
  }

  begin(): void {
    this.count = 0;
  }

  // `color` is any {r, g, b} in 0..1 (THREE.Color with management off).
  push(x: number, y: number, z: number, radiusPx: number, color: RgbColor, alpha: number, shape: number): void {
    if (this.count >= this.capacity || alpha <= 0.002 || radiusPx <= 0.05) return;
    const i = this.count;
    const d = this.data;
    d.pos[i * 3] = x;
    d.pos[i * 3 + 1] = y;
    d.pos[i * 3 + 2] = z;
    d.size[i] = radiusPx;
    d.color[i * 3] = color.r;
    d.color[i * 3 + 1] = color.g;
    d.color[i * 3 + 2] = color.b;
    d.alpha[i] = Math.min(1, alpha);
    d.shape[i] = shape;
    this.count = i + 1;
  }

  end(): void {
    this.mesh.geometry.instanceCount = this.count;
    for (const attr of this.attributes) attr.needsUpdate = true;
  }
}
