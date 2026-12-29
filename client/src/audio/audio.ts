// The KENOS audio engine, mirrored from lib/core/audio/audio_controller.dart
// and tool/gen_audio.py — synthesized live with Web Audio instead of baked
// WAVs: the same drone (a beating pair ~70 Hz, an octave, a fifth, a
// sub, three breaths, the void's air), the same four bells on the
// pentatonic scale, the same nebula waves. Sound is half the experience,
// never a point of failure: every call is wrapped, every failure is
// silence.

import { StableRandom } from '../sky/laws';
import { createInstruments, type Instruments } from './instruments';

// audio_controller.dart: _droneVolume, the one-shot cap and its 1/√n chord.
const DRONE_VOLUME = 0.32;
const ONE_SHOT_CAP = 6;
// gen_audio.py: the drone's scale and its loop — three LFOs at 5, 1 and 13
// cycles per 36 s, so the breathing never repeats inside one listen.
const DRONE_TONE_SCALE = 0.3;
const LOOP_SECONDS = 36;
const DRONE_VOICES: readonly (readonly [number, number])[] = [
  [70.0, 0.46],
  [70.09, 0.46],
  [140.0, 0.15],
  [210.0, 0.06],
  [46.7, 0.1],
];
// audio_controller.dart: the hold's pitch coupling gates.
const PITCH_MIN_INTERVAL_MS = 100;
const PITCH_LEAP = 0.08;
const DEPTH_EPSILON = 0.05;

// gen_audio.py: bell_* — pure bells, inharmonic partials, exponential tail.
export type BellName = 'seal' | 'send' | 'reveal' | 'burn';

export interface BellSpec {
  readonly freq: number;
  readonly seconds: number;
  readonly gain: number;
  readonly partials: readonly (readonly [number, number])[];
}

export const BELLS: Readonly<Record<BellName, BellSpec>> = Object.freeze({
  seal: { freq: 659.25, seconds: 2.8, gain: 0.42, partials: [[1, 1], [2.76, 0.35], [5.4, 0.12]] }, // E5
  send: { freq: 783.99, seconds: 2.8, gain: 0.42, partials: [[1, 1], [2.76, 0.35], [5.4, 0.12]] }, // G5
  reveal: { freq: 1046.5, seconds: 3.0, gain: 0.4, partials: [[1, 1], [2.76, 0.3], [5.4, 0.1]] }, // C6
  burn: { freq: 220.0, seconds: 3.8, gain: 0.45, partials: [[1, 1], [2.0, 0.3], [3.0, 0.1]] }, // A3, dark
});

// gen_audio.py: PENTATONIC — C-major pentatonic across four octaves, every
// combination consonant by design. Heavy at the bottom, crystalline on top.
export const PENTATONIC = Object.freeze([
  65.41, 73.42, 82.41, 98.0, 110.0, 130.81, 146.83, 164.81, 196.0, 220.0, 261.63, 293.66, 329.63,
  392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0,
]);
// The nebula note itself lives in instruments.js — placed, held, glided.
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// The audio engine — what createAudio returns.
export interface AudioEngine {
  ensureStarted(): void;
  setDronePitch(value: number): void;
  setDroneMode(cents: number): void;
  setDronePan(pan: number): void;
  setDroneDepth(factor: number): void;
  bell(name: BellName, pan?: number): void;
  toggleMute(): boolean;
  readonly instruments: Instruments | null;
  readonly muted: boolean;
  readonly started: boolean;
  readonly state: AudioContextState | 'absent';
}

export function createAudio(): AudioEngine {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let drone: { oscillators: OscillatorNode[]; gain: GainNode; panner: StereoPannerNode } | null = null;
  let instruments: Instruments | null = null;
  let muted = false;
  let depth = 1;
  let pitch = 1;
  let modeCents = 0;
  let lastPitch = 1;
  let lastPitchAtMs = -Infinity;
  let oneShots = 0;

  function lfo(param: AudioParam, base: number, amount: number, rateHz: number): void {
    if (context === null) throw new Error('audio not started');
    param.value = base;
    const osc = context.createOscillator();
    osc.frequency.value = rateHz;
    const amountNode = context.createGain();
    amountNode.gain.value = amount;
    osc.connect(amountNode).connect(param);
    osc.start();
  }

  function buildDrone(): void {
    if (context === null || master === null) throw new Error('audio not started');
    const mix = context.createGain();
    mix.gain.value = DRONE_TONE_SCALE;
    const breath = context.createGain();
    const swell = context.createGain();
    lfo(breath.gain, 0.6, 0.4, 5 / LOOP_SECONDS);
    lfo(swell.gain, 0.85, 0.15, 1 / LOOP_SECONDS);
    swell.connect(breath).connect(mix);

    // The drone comes from the heart of the sky: the Gouffre speaks
    // from where it stands, the ear hears the way back.
    drone = { oscillators: [], gain: context.createGain(), panner: context.createStereoPanner() };
    for (const [freq, amplitude] of DRONE_VOICES) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const voice = context.createGain();
      voice.gain.value = amplitude;
      osc.connect(voice).connect(swell);
      osc.start();
      drone.oscillators.push(osc);
    }

    // The void's air: low-passed noise, murmuring at 13 cycles per loop.
    // The product's own house style (gen_audio.py): a deterministic stream,
    // nothing for a security rule to mistrust.
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    const airRandom = new StableRandom(20260907);
    for (let i = 0; i < data.length; i += 1) data[i] = airRandom.next() * 2 - 1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const lowPass = context.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.value = 550;
    const air = context.createGain();
    lfo(air.gain, 0.03 * 0.96, 0.03 * 0.04, 13 / LOOP_SECONDS);
    noise.connect(lowPass).connect(air).connect(mix);
    noise.start();

      drone.gain.gain.value = 0;
      mix.connect(drone.gain).connect(drone.panner).connect(master);
      drone.gain.gain.linearRampToValueAtTime(DRONE_VOLUME * depth, context.currentTime + 1.5);
      // Some browsers hand over a suspended context even inside the gesture.
      if (context.state === 'suspended') context.resume().catch(() => {});
    }

  // Idempotent — called on the first user gesture (the Seuil's door).
  function ensureStarted(): void {
    if (context !== null) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return;
    }
    try {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor === undefined) return;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 1;
      master.connect(context.destination);
      buildDrone();
      instruments = createInstruments(context, master);
    } catch {
      context = null;
      instruments = null;
    }
  }

  // The hold's coupling and the territory's mode both ride the drone's
  // detune: cents add.
  function applyDroneDetune(): void {
    if (drone === null) return;
    if (context === null) return;
    const cents = (1200 * Math.log2(pitch)) + modeCents;
    for (const osc of drone.oscillators) osc.detune.setTargetAtTime(cents, context.currentTime, 0.05);
  }

  function setDronePitch(value: number): void {
    if (drone === null || muted) return;
    const nowMs = performance.now();
    if (value !== pitch && Math.abs(value - lastPitch) < PITCH_LEAP && nowMs - lastPitchAtMs < PITCH_MIN_INTERVAL_MS) {
      return;
    }
    lastPitch = value;
    lastPitchAtMs = nowMs;
    pitch = value;
    applyDroneDetune();
  }

  // The mode follows the territory; the drift between two modes is slow
  // — the sky changes key the way it changes light.
  function setDroneMode(cents: number): void {
    if (drone === null || cents === modeCents) return;
    if (context === null) return;
    modeCents = cents;
    const now = context.currentTime;
    const target = (1200 * Math.log2(pitch)) + modeCents;
    for (const osc of drone.oscillators) osc.detune.setTargetAtTime(target, now, 2.6);
  }

  function setDronePan(pan: number): void {
    if (drone === null) return;
    if (context === null) return;
    drone.panner.pan.setTargetAtTime(clamp(pan, -1, 1), context.currentTime, 0.4);
  }

  function setDroneDepth(factor: number): void {
    if (drone === null) return;
    if (context === null) return;
    const f = clamp(factor, 0, 1);
    if (Math.abs(f - depth) < DEPTH_EPSILON) return;
    depth = f;
    drone.gain.gain.setTargetAtTime(muted ? 0 : DRONE_VOLUME * f, context.currentTime, 0.3);
  }

  // One voice through a panner: the sound comes from where the light is.
  function voiceThrough(pan: number): GainNode {
    if (context === null || master === null) throw new Error('audio not started');
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    gain.connect(panner).connect(master);
    return gain;
  }

  function chordScale(): number {
    return 1 / Math.sqrt(Math.min(ONE_SHOT_CAP, oneShots + 1));
  }

  function releaseAfter(seconds: number): void {
    oneShots += 1;
    setTimeout(() => {
      oneShots = Math.max(0, oneShots - 1);
    }, seconds * 1000);
  }

  function bell(name: BellName, pan = 0): void {
    if (context === null || muted) return;
    try {
      const spec = BELLS[name];
      const t0 = context.currentTime;
      const gain = voiceThrough(pan);
      for (const [ratio, amplitude] of spec.partials) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = spec.freq * ratio;
        const partial = context.createGain();
        partial.gain.value = amplitude;
        osc.connect(partial).connect(gain);
        osc.start(t0);
        osc.stop(t0 + spec.seconds);
      }
      // Sharp attack, long tail: exp(-3t) · (1 - exp(-80t)).
      const peak = 0.5 * spec.gain * chordScale();
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.setTargetAtTime(0, t0 + 0.012, 1 / 3);
      releaseAfter(spec.seconds);
    } catch {
      // Silence.
    }
  }

  function toggleMute(): boolean {
    muted = !muted;
    if (drone !== null && context !== null) {
      drone.gain.gain.setTargetAtTime(muted ? 0 : DRONE_VOLUME * depth, context.currentTime, 0.2);
    }
    if (instruments !== null) instruments.setMuted(muted);
    return muted;
  }

  return {
    ensureStarted,
    setDronePitch,
    setDroneMode,
    setDronePan,
    setDroneDepth,
    bell,
    toggleMute,
    get instruments() {
      return instruments;
    },
    get muted() {
      return muted;
    },
    get started() {
      return context !== null;
    },
    get state() {
      return context === null ? 'absent' : context.state;
    },
  };
}
