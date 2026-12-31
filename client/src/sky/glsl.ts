// Shared GLSL: value noise and its fractal sum, in two and three
// dimensions. Deterministic (no texture), cheap enough for every light
// of the sky — the same relief on every device.
// Two guards against the lattice showing through: a quintic fade (the
// cells bend where they meet instead of flattening) and a turn at every
// octave (no axis survives five of them).

export const NOISE_2D = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise2(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm2(vec2 p) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    f += a * vnoise2(p);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + vec2(19.19, 7.37);
    a *= 0.5;
  }
  return f;
}

// Gradient noise, for the fine layer a whole screen can read: value
// noise is a sum of rounded squares, and at eight bits the squares
// show. A gradient field has no cell to show.
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

float gnoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(dot(hash22(i), f), dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), f.x),
    mix(dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), f.x),
    f.y
  );
}

// In [0, 1], centred like fbm2. No octave leads (0.4, then × 0.6) and
// a turn before each — the lattice never shows an axis. Slopes stay
// near 4 per unit of p at frequency 1: a warp that feeds one layer
// into the next multiplies slopes, so keep the warps small.
float gfbm2(vec2 p) {
  float f = 0.0;
  float a = 0.4;
  for (int i = 0; i < 5; i++) {
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + vec2(3.71, 11.13);
    f += a * gnoise2(p);
    a *= 0.6;
  }
  return clamp(f + 0.5, 0.0, 1.0);
}
`;

export const NOISE_3D = /* glsl */ `
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(
      mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x),
      mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x),
      f.y
    ),
    mix(
      mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x),
      mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x),
      f.y
    ),
    f.z
  );
}

float fbm3(vec3 p) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    f += a * vnoise3(p);
    p = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64) * p * 2.03 + 17.17;
    a *= 0.5;
  }
  return f;
}
`;
