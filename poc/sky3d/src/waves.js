import * as THREE from 'three';
import { PALETTE } from './tokens.js';
import { PENTATONIC } from './audio.js';
import { TAU, StableRandom, clamp, gainFor, panFor } from './laws.js';

// The Symphonie Collective (V3.1 / V3.2 / V3.6), heard around where the
// eye rests: the demo ether is inhabited by unknown ghosts who breathe
// nebula notes. X gives the timbre, Y the register (low is heavy, high is
// crystalline); the note is panned by its horizontal offset and fades
// with its distance from the ear.

const INTERVAL_MIN_MS = 2400;
const INTERVAL_SPAN_MS = 1800;
// The ether breathes, it does not tick.
const BREATH_CHANCE = 0.62;
const NOTE_COUNT = PENTATONIC.length;
// The sky the register spans: north (−0.2) is crystalline, south (1.2) heavy.
const SKY_MIN = -0.2;
const SKY_SPAN = 1.4;

const CYAN = new THREE.Color(PALETTE.cyan);
const INDIGO = new THREE.Color(PALETTE.indigo);
const _color = new THREE.Color();
const dice = new StableRandom(20261228);

export function createWaves({ sky, audio, rig, wantsReducedMotion }) {
  let nextAtMs = -1;

  return {
    update(wallMs) {
      if (nextAtMs < 0) nextAtMs = wallMs + 1800;
      if (wallMs < nextAtMs) return;
      nextAtMs = wallMs + INTERVAL_MIN_MS + dice.next() * INTERVAL_SPAN_MS;
      if (dice.next() > BREATH_CHANCE) return;

      const angle = dice.next() * TAU;
      const distance = dice.next() * 0.35;
      const x = clamp(rig.x + Math.cos(angle) * distance, -0.55, 1.55);
      const y = clamp(rig.y + Math.sin(angle) * distance, -0.55, 1.55);
      const note = clamp(Math.floor(((SKY_MIN + SKY_SPAN - y) / SKY_SPAN) * NOTE_COUNT), 0, NOTE_COUNT - 1);
      _color.copy(CYAN).lerp(INDIGO, clamp((x - SKY_MIN) / SKY_SPAN, 0, 1));
      audio.wave(note, panFor(x, rig.x), gainFor(distance));
      // The nebula is decoration: under « reduce animations » only the note remains.
      if (!wantsReducedMotion()) sky.emitWave(x, y, _color.clone(), wallMs);
    },
  };
}
