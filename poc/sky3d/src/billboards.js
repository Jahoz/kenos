import * as THREE from 'three';
import { PALETTE } from './tokens.js';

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
}
`;

// Shapes: 0 glow (star), 1 hollow ring, 2 disc, 3 diamond (vestige),
// 4 crescent, 5 beacon flare, 6 event horizon, 7 soft halo (no core),
// 8 the beacon (heart, six spikes, breathing corona).
const FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform vec3 uRoseText;
uniform float uTime;

varying vec2 vQuad;
varying vec3 vColor;
varying float vAlpha;
varying float vShape;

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
  } else {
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
  }
  // The solid cloud writes depth: a transparent corner must not swallow
  // the lights behind it.
  if (a * vAlpha < 0.004) discard;
  gl_FragColor = vec4(c, a * vAlpha);
}
`;

// One instanced quad cloud: every light of the sky is a camera-facing
// quad in a single draw call — 180 stars cost what 24 cost the Flutter
// sky's widget pipeline. Additive clouds never write depth; the solid
// cloud (worlds, the hole) does, so lights behind a body are swallowed.
export class BillboardCloud {
  constructor({ capacity, additive, name }) {
    const base = new THREE.PlaneGeometry(2, 2);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(base.getIndex());
    geometry.setAttribute('position', base.getAttribute('position'));
    base.dispose();

    const dynamic = (array, itemSize) => {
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
    this.attributes.forEach((attr, i) => geometry.setAttribute(names[i], attr));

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
  setResolution(width, height, pixelRatio) {
    this.material.uniforms.uResolution.value.set(width, height);
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  // The sky's clock — the frozen epoch under « reduce animations ».
  setTime(nowMs) {
    this.material.uniforms.uTime.value = nowMs;
  }

  begin() {
    this.count = 0;
  }

  // `color` is any {r, g, b} in 0..1 (THREE.Color with management off).
  push(x, y, z, radiusPx, color, alpha, shape) {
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

  end() {
    this.mesh.geometry.instanceCount = this.count;
    for (const attr of this.attributes) attr.needsUpdate = true;
  }
}
