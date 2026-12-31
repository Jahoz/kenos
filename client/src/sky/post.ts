import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// The light of the sky made visible: only what is bright blooms — the
// cores, the photon ring, the beacon, the heads of comets. The colours
// stay as authored (no tone mapping, no colour-space pass): the 2D
// sky's law, kept. Half-float targets keep the dark gradients from
// banding; multisampling keeps the rings and lines clean.

export const BLOOM = Object.freeze({ strength: 0.55, radius: 0.42, threshold: 0.6 });

// The last pass, always: half a least-significant-bit of noise. The sky
// is mostly gradients a hair above black — at eight bits they band, and
// the void starts showing its seams.
const DITHER_SHADER = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
      gl_FragColor = c;
    }
  `,
};

// The composer and the bloom — what main.ts assembles and resizes.
export interface Post {
  readonly bloom: UnrealBloomPass;
  readonly halfFloat: boolean;
  setSize(width: number, height: number, pixelRatio: number): void;
  render(): void;
}

export function createPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): Post {
  const halfFloat = renderer.extensions.has('EXT_color_buffer_float');
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM.strength, BLOOM.radius, BLOOM.threshold);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new ShaderPass(DITHER_SHADER));

  return {
    bloom,
    halfFloat,

    setSize(width, height, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
    },

    // The composer always carries the frame: without the bloom it still
    // dithers — the void keeps its grain either way.
    render() {
      composer.render();
    },
  };
}
