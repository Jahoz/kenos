// The Symphonie Collective's instruments — Web Audio, synthesized live.
// spatial_wave_audio.dart gave each nebula note a stereo pan and a gain
// by distance. Here a note is an object at its place in the sky:
//  · a 3D panner (HRTF on headphones), the ear being the EYE — the
//    traveller stands on the plane, the camera only looks;
//  · the product's distance law (1 − d/0.35, floored at 0.15), and the
//    air of the void: the farther, the darker;
//  · the void as a room: a long reverb synthesized at start — a note
//    blooms there, it does not click.
// Four timbres, one by hue (X of the sky): verre, cristal, archet,
// souffle. A note can be held (it swells), glide (a phrase), or pluck.
// Sound is half the experience, never a point of failure: every call
// is wrapped, every failure is silence.

import { StableRandom, WAVE_RADIUS } from '../sky/laws';

// The law's floor: 1 − d / 0.35 reaches 0.15 at the radius, so the
// panner's silence sits a little beyond it.
const LINEAR_MAX_DISTANCE = WAVE_RADIUS / 0.85;
// spatial_wave_audio.dart: the oldest voice is stolen, never the newest.
export const WAVE_VOICE_BUDGET = 10;
const STEAL_MS = 0.14;
const ROOM_SECONDS = 3.4;

// Attack, decay, sustain and release in seconds; cutoff in multiples of
// the note's frequency before the air darkens it.
export interface TimbreSpec {
  readonly name: string;
  readonly attack: number;
  readonly decayTau: number;
  readonly sustain: number;
  readonly releaseTau: number;
  readonly cutoff: number;
}

export const TIMBRES: readonly TimbreSpec[] = Object.freeze([
  { name: 'verre', attack: 0.012, decayTau: 1.3, sustain: 0.1, releaseTau: 1.6, cutoff: 5.0 },
  { name: 'cristal', attack: 0.006, decayTau: 0.42, sustain: 0.05, releaseTau: 0.5, cutoff: 7.0 },
  { name: 'archet', attack: 0.5, decayTau: 0.9, sustain: 0.75, releaseTau: 0.9, cutoff: 3.0 },
  { name: 'souffle', attack: 0.22, decayTau: 0.8, sustain: 0.7, releaseTau: 0.7, cutoff: 4.0 },
]);

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

// A world-space point (plain object, never a THREE.Vector3) — where a
// note stands, where the ear stands, where the camera looks.
export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

// The note a hand plays: its pitch, its instrument, its place in the sky.
export interface WaveNote {
  readonly freq: number;
  readonly timbre: number;
  readonly position: Point3;
  readonly ear?: { readonly x: number; readonly z: number };
  readonly loudness?: number;
  readonly held?: boolean;
}

// A sounding voice: it glides (a phrase), travels with the finger, or
// is let go.
export interface WaveVoice {
  readonly alive: boolean;
  glideTo(next: number): void;
  moveTo(position: Point3): void;
  end(): void;
}

// The ether's chord, sounded back where waves met in accord.
export interface AnswerVoice {
  end(): void;
}

// The Symphonie's synth — what createInstruments returns.
export interface Instruments {
  play(note: WaveNote): WaveVoice;
  answer(freqs: number[], position: Point3): AnswerVoice;
  setListener(position: Point3, forward: Point3, up: Point3): void;
  setMuted(muted: boolean): void;
  readonly voiceCount: number;
}

// One sounding note: its sources, its automation hooks, its envelope.
interface Voice {
  freq: number;
  timbre: number;
  panner: PannerNode;
  startedAt: number;
  held: boolean;
  dead: boolean;
  sources: AudioScheduledSourceNode[];
  tuned: { param: AudioParam; scale: number }[];
  onGlide: ((next: number) => void)[];
  filter: BiquadFilterNode;
  amp: GainNode;
  peak: number;
}

// The void's room: noise under a long decay, a few early reflections,
// the same on every device (the product's house style: a deterministic
// stream, nothing for a security rule to mistrust).
function roomImpulse(context: BaseAudioContext): AudioBuffer {
  const length = Math.round(context.sampleRate * ROOM_SECONDS);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  const dice = new StableRandom(20261229);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      // A dark tail: the highs go first.
      const decay = Math.pow(1 - t, 2.4) * (0.35 + 0.65 * Math.exp(-t * 6));
      data[i] = (dice.next() * 2 - 1) * decay;
    }
    for (let n = 0; n < 7; n += 1) {
      const at = Math.round(context.sampleRate * (0.011 + dice.next() * 0.07));
      if (at < length) data[at] = (data[at] ?? 0) + (dice.next() < 0.5 ? -1 : 1) * (0.5 - n * 0.06);
    }
  }
  return buffer;
}

function noiseBuffer(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = buffer.getChannelData(0);
  const dice = new StableRandom(20261230);
  for (let i = 0; i < data.length; i += 1) data[i] = dice.next() * 2 - 1;
  return buffer;
}

// `context` is any BaseAudioContext — the same code renders offline
// for the tests. `output` is where the room's door opens.
export function createInstruments(context: BaseAudioContext, output: AudioNode): Instruments {
  const bus = context.createGain();
  const dry = context.createGain();
  dry.gain.value = 0.72;
  const room = context.createConvolver();
  room.buffer = roomImpulse(context);
  const wet = context.createGain();
  wet.gain.value = 0.55;
  // The sum of strangers stays tame: the law of the 1/√n chord, in a box.
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -16;
  limiter.knee.value = 18;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.01;
  limiter.release.value = 0.28;
  const mute = context.createGain();
  bus.connect(dry).connect(limiter);
  bus.connect(room).connect(wet).connect(limiter);
  limiter.connect(mute).connect(output);
  const breath = noiseBuffer(context);

  const voices: Voice[] = [];
  let answerVoice: AnswerVoice | null = null;

  function place(node: PannerNode, position: Point3): void {
    if (node.positionX !== undefined) {
      node.positionX.value = position.x;
      node.positionY.value = position.y;
      node.positionZ.value = position.z;
    } else {
      node.setPosition(position.x, position.y, position.z);
    }
  }

  // The level the envelope holds at `now` — computed, never read back:
  // an AudioParam's `.value` is its intrinsic default before the
  // automation has run (1.0 for a fresh gain), and undefined under a
  // suspended clock. The release starts from where the note is.
  function levelAt(voice: Voice, now: number): number {
    const t = Math.max(0, now - voice.startedAt);
    const spec = TIMBRES[voice.timbre]!;
    if (t < spec.attack) return voice.peak * (t / spec.attack);
    const rest = voice.peak * (1 - spec.sustain) * Math.exp(-(t - spec.attack) / spec.decayTau);
    return voice.peak * spec.sustain + rest;
  }

  function fadeOut(voice: Voice, now: number, tau: number): void {
    const gain = voice.amp.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(now);
    } else {
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(levelAt(voice, now), now);
    }
    gain.setTargetAtTime(0, now, Math.max(0.01, tau));
    const stopAt = now + tau * 7 + 0.05;
    for (const node of voice.sources) {
      try {
        node.stop(stopAt);
      } catch {
        // Already stopped.
      }
    }
    voice.dead = true;
    const at = voices.indexOf(voice);
    if (at >= 0) voices.splice(at, 1);
  }

  function kill(voice: Voice, seconds: number): void {
    if (voice.dead) return;
    fadeOut(voice, context.currentTime, seconds / 3);
  }

  // A partial of the voice: an oscillator tuned at `scale` × the note.
  function partial(voice: Voice, type: OscillatorType, scale: number, level: number): { osc: OscillatorNode; gain: GainNode } {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = voice.freq * scale;
    const gain = context.createGain();
    gain.gain.value = level;
    osc.connect(gain).connect(voice.filter);
    osc.start();
    voice.sources.push(osc);
    voice.tuned.push({ param: osc.frequency, scale });
    return { osc, gain };
  }

  function buildTimbre(voice: Voice, timbre: number): void {
    const f = voice.freq;
    if (timbre === 0) {
      // Verre: a glass struck — FM at an inharmonic ratio, the index
      // dying with the ring.
      const carrier = partial(voice, 'sine', 1, 1);
      const modulator = context.createOscillator();
      modulator.frequency.value = f * 3.507;
      const index = context.createGain();
      index.gain.setValueAtTime(f * 1.7, context.currentTime);
      index.gain.setTargetAtTime(f * 0.12, context.currentTime, 0.9);
      modulator.connect(index).connect(carrier.osc.frequency);
      modulator.start();
      voice.sources.push(modulator);
      voice.tuned.push({ param: modulator.frequency, scale: 3.507 });
      voice.onGlide.push((next) => index.gain.setTargetAtTime(next * 0.5, context.currentTime, 0.06));
      partial(voice, 'sine', 2.0, 0.12);
    } else if (timbre === 1) {
      // Cristal: a kalimba of ice — bright, short, the light swept down.
      partial(voice, 'triangle', 1, 1);
      partial(voice, 'sine', 4.02, 0.3);
    } else if (timbre === 2) {
      // Archet: two bows a hair apart, the vibrato coming late.
      partial(voice, 'sawtooth', 1, 0.5);
      partial(voice, 'sawtooth', 1.0045, 0.5);
      vibrato(voice, 5, 0.0045, 0.45);
    } else {
      // Souffle: a flute — a sine and the breath around it.
      partial(voice, 'sine', 1, 1);
      const noise = context.createBufferSource();
      noise.buffer = breath;
      noise.loop = true;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = f * 2;
      band.Q.value = 9;
      const air = context.createGain();
      air.gain.value = 0.16;
      noise.connect(band).connect(air).connect(voice.filter);
      noise.start();
      voice.sources.push(noise);
      voice.tuned.push({ param: band.frequency, scale: 2 });
      vibrato(voice, 4.6, 0.006, 0.3);
    }
  }

  function vibrato(voice: Voice, rateHz: number, depth: number, delaySeconds: number): void {
    const lfo = context.createOscillator();
    lfo.frequency.value = rateHz;
    const amount = context.createGain();
    amount.gain.setValueAtTime(0, context.currentTime);
    amount.gain.setTargetAtTime(voice.freq * depth, context.currentTime + delaySeconds, 0.4);
    const targets = voice.tuned.filter((tuned) => Math.abs(tuned.scale - 1) < 1e-3 || Math.abs(tuned.scale - 1.0045) < 1e-3);
    for (const tuned of targets) amount.connect(tuned.param);
    lfo.connect(amount);
    lfo.start();
    voice.sources.push(lfo);
    voice.onGlide.push((next) => {
      amount.gain.setTargetAtTime(next * depth, context.currentTime + delaySeconds, 0.1);
    });
  }

  // A note at its place. `position` is in world units (the sky's
  // centre at the origin); `ear` is where the traveller stands. A held
  // note is never the one stolen.
  function play({ freq, timbre, position, ear, loudness = 1, held = false }: WaveNote): WaveVoice {
    const spec = TIMBRES[clamp(timbre | 0, 0, TIMBRES.length - 1)]!;
    const t0 = context.currentTime;
    const panner = context.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'linear';
    panner.refDistance = 0.001;
    panner.maxDistance = LINEAR_MAX_DISTANCE;
    panner.rolloffFactor = 1;
    place(panner, position);

    const voice: Voice = {
      freq,
      timbre,
      panner,
      startedAt: t0,
      held,
      dead: false,
      sources: [],
      tuned: [],
      onGlide: [],
      filter: context.createBiquadFilter(),
      amp: context.createGain(),
      peak: 0,
    };
    const distance = ear === undefined ? 0 : Math.hypot(position.x - ear.x, position.z - ear.z);
    const proximity = clamp(1 - distance / WAVE_RADIUS, 0, 1);
    voice.filter.type = 'lowpass';
    voice.filter.Q.value = timbre === 2 ? 1.4 : 0.5;
    voice.filter.frequency.value = clamp(freq * spec.cutoff * (0.28 + 0.72 * proximity), 180, 12000);
    voice.peak = 0.2 * loudness * (0.6 + 0.4 * proximity);
    voice.amp.gain.setValueAtTime(0, t0);
    voice.amp.gain.linearRampToValueAtTime(voice.peak, t0 + spec.attack);
    voice.amp.gain.setTargetAtTime(voice.peak * spec.sustain, t0 + spec.attack, spec.decayTau);
    buildTimbre(voice, timbre);
    voice.filter.connect(voice.amp).connect(panner).connect(bus);

    // The law of the stolen voice: the oldest that is not held goes.
    if (voices.length >= WAVE_VOICE_BUDGET) {
      const oldest = voices.find((other) => !other.held) ?? voices[0];
      if (oldest !== undefined) kill(oldest, STEAL_MS);
    }
    voices.push(voice);
    return {
      get alive() {
        return !voice.dead;
      },
      glideTo(next) {
        if (voice.dead || next === voice.freq) return;
        voice.freq = next;
        const now = context.currentTime;
        for (const tuned of voice.tuned) tuned.param.setTargetAtTime(next * tuned.scale, now, 0.05);
        voice.filter.frequency.setTargetAtTime(clamp(next * spec.cutoff * 0.7, 180, 12000), now, 0.08);
        for (const hook of voice.onGlide) hook(next);
      },
      // The voice travels: a phrase is heard from where the finger is.
      moveTo(position) {
        if (voice.dead || panner.positionX === undefined) return;
        const now = context.currentTime;
        panner.positionX.setTargetAtTime(position.x, now, 0.08);
        panner.positionY.setTargetAtTime(position.y, now, 0.08);
        panner.positionZ.setTargetAtTime(position.z, now, 0.08);
      },
      end() {
        if (voice.dead) return;
        voice.held = false;
        fadeOut(voice, context.currentTime, spec.releaseTau);
      },
    };
  }

  // The ether holds the note: what strangers played together, sounded
  // back as one slow chord at the place where it met.
  function answer(freqs: number[], position: Point3): AnswerVoice {
    if (answerVoice !== null) answerVoice.end();
    const t0 = context.currentTime;
    const panner = context.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'linear';
    panner.refDistance = 0.001;
    panner.maxDistance = LINEAR_MAX_DISTANCE;
    panner.rolloffFactor = 1;
    place(panner, position);
    const amp = context.createGain();
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t0);
    filter.frequency.linearRampToValueAtTime(1100, t0 + 2.6);
    filter.Q.value = 0.6;
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(0.09, t0 + 1.8);
    amp.gain.setValueAtTime(0.09, t0 + 5.2);
    amp.gain.setTargetAtTime(0, t0 + 5.2, 1.7);
    filter.connect(amp).connect(panner).connect(bus);
    const sources: OscillatorNode[] = [];
    for (const freq of freqs) {
      for (const cents of [-6, 6]) {
        const osc = context.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.detune.value = cents;
        const level = context.createGain();
        level.gain.value = 0.5 / freqs.length;
        osc.connect(level).connect(filter);
        osc.start(t0);
        osc.stop(t0 + 18);
        sources.push(osc);
      }
    }
    answerVoice = {
      end() {
        const now = context.currentTime;
        if (typeof amp.gain.cancelAndHoldAtTime === 'function') amp.gain.cancelAndHoldAtTime(now);
        else {
          amp.gain.cancelScheduledValues(now);
          amp.gain.setValueAtTime(0.09, now);
        }
        amp.gain.setTargetAtTime(0, now, 0.6);
        for (const osc of sources) {
          try {
            osc.stop(now + 4.5);
          } catch {
            // Already stopped.
          }
        }
        answerVoice = null;
      },
    };
    return answerVoice;
  }

  // The ear is the eye: where the traveller stands, facing where the
  // camera looks (on the plane), the sky above.
  function setListener(position: Point3, forward: Point3, up: Point3): void {
    const listener = context.listener;
    if (listener.positionX !== undefined) {
      listener.positionX.value = position.x;
      listener.positionY.value = position.y;
      listener.positionZ.value = position.z;
      listener.forwardX.value = forward.x;
      listener.forwardY.value = forward.y;
      listener.forwardZ.value = forward.z;
      listener.upX.value = up.x;
      listener.upY.value = up.y;
      listener.upZ.value = up.z;
    } else {
      listener.setPosition(position.x, position.y, position.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  function setMuted(muted: boolean): void {
    mute.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.05);
  }

  return {
    play,
    answer,
    setListener,
    setMuted,
    get voiceCount() {
      return voices.length;
    },
  };
}
