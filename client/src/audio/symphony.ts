import * as THREE from 'three';
import { PALETTE } from '../sky/tokens';
import { PENTATONIC, type AudioEngine } from './audio';
import { TAU, StableRandom, clamp, territoryAt, WAVE_RADIUS } from '../sky/laws';
import type { Instruments, WaveVoice } from './instruments';

// LA SYMPHONIE COLLECTIVE, the sky as an instrument.
// The product's laws stand (V3.1 / V3.2 / V3.6): Y gives the note, X the
// hue (four, never rose); a wave is heard around where the eye rests,
// the nearest the loudest; the nebula breathes six seconds; the oldest
// voice is stolen, never the newest. Three layers are added here:
//  · SPACE — every note stands at its place in the sky and the ear is
//    the eye; the drone speaks from the Gouffre: one hears the centre;
//  · THE COMPOSER — four timbres by hue; a note can be held (it swells)
//    or glide (a phrase); the tonic follows the territory — the same
//    five notes everywhere, a different bass;
//  · THE OTHERS — touching a stranger's wave JOINS it, a consonant
//    interval above or below (a thread of light between the two, never
//    a name); when waves from two hands meet in accord, the ether holds
//    the note: one slow chord blooms where they met.
// The demo ether has no other hands: a small choir of ghosts plays by
// the same laws, and answers. Nothing leaves the page.

const NOTE_COUNT = PENTATONIC.length;
// The sky the register spans: north (−0.2) crystalline, south (1.2) heavy.
const SKY_MIN = -0.2;
const SKY_SPAN = 1.4;
const TIMBRE_COUNT = 4;

const HOLD_MAX_MS = 9000;
// The most steps a phrase may count.
export const PHRASE_MAX = 24;
// Touching a wave within this reach joins it — a touch on a phone is a
// few millimetres wide, a note's head stands a little off its ring.
const JOIN_RADIUS = 0.045;
const JOIN_WINDOW_MS = 14000;
// In pentatonic steps from the parent: a third up, a fourth up, a third
// down, an octave up, an octave down — every one consonant by law.
const CONSONANT_STEPS = Object.freeze([2, 3, -2, 5, -5]);
// The ether's answer: three waves from two hands, close, within a breath.
const ANSWER_WINDOW_MS = 5200;
const ANSWER_RADIUS = 0.12;
const ANSWER_MIN_WAVES = 3;
const ANSWER_COOLDOWN_MS = 9000;
const RING_MS = 6000;
// Never more waves on the sky than the product kept: the oldest that no
// hand holds leaves first.
const WAVE_MAX = 24;
// After the release, the note's light takes this long to go.
export const WAVE_FADE_MS = 2200;
const JOIN_CHANCE = 0.34;
const JOIN_DELAY_MIN_MS = 1400;
const JOIN_DELAY_SPAN_MS = 3200;
const PENDING_MAX = 3;
// The ghosts play within the ear's reach, a little inside its edge, and
// hold their note a moment — as a hand would.
const GHOST_REACH = 0.32;
const GHOST_HOLD_MIN_MS = 900;
const GHOST_HOLD_SPAN_MS = 1700;
const CHILD_HOLD_MIN_MS = 600;
const CHILD_HOLD_SPAN_MS = 1400;
const WHISPER_GAP_MS = 10000;
const STATUS_EVERY_MS = 300;
// The note's light rises with its pitch: a score seen from the sky.
const LIFT_MIN = 0.012;
const LIFT_SPAN = 0.085;

// The four hues of the waves, and the instrument each of them plays.
export const WAVE_TIMBRES = Object.freeze([
  { name: 'verre', color: PALETTE.teal },
  { name: 'cristal', color: PALETTE.cyan },
  { name: 'archet', color: PALETTE.indigo },
  { name: 'souffle', color: PALETTE.purple },
]);

// The tonic follows the territory. A minor, C major and G major
// pentatonic share their pitches: the five notes never clash, only the
// bass and the colour move. In cents from the drone's A.
const MODES = Object.freeze({ throat: 0, gardens: 300, farCountry: -200 });
const MODE_BASS = Object.freeze({ throat: 9, gardens: 10, farCountry: 8 });
// The four hues as the desk's CSS colours.
const HUE_CSS = WAVE_TIMBRES.map((timbre) => `#${timbre.color.toString(16).padStart(6, '0')}`);

// A small choir for the demo ether: each ghost its register, its
// instrument, its pace.
const CHOIR = Object.freeze([
  { id: 'a', register: 0.64, timbre: 2, intervalMs: 12000 },
  { id: 'b', register: 0.3, timbre: 1, intervalMs: 15000 },
  { id: 'c', register: 0.48, timbre: 0, intervalMs: 19000 },
  { id: 'd', register: 0.78, timbre: 3, intervalMs: 23000 },
]);

const CLOCK = ['NORD', 'NORD-EST', 'EST', 'SUD-EST', 'SUD', 'SUD-OUEST', 'OUEST', 'NORD-OUEST'];
const _forward = new THREE.Vector3();
const _toHole = new THREE.Vector2();
const _right = new THREE.Vector2();
const dice = new StableRandom(20261229);

// A wave of the ether: what a hand — or a ghost — played, where, when;
// the sky paints it, the desk reads it.
export interface Wave {
  id: number;
  x: number;
  y: number;
  note: number;
  timbre: number;
  color: THREE.Color;
  startMs: number;
  visibleUntilMs: number;
  held: boolean;
  mine: boolean;
  source: string;
  parent: Wave | null;
  depth: number;
  path: { x: number; y: number; note: number; atMs: number }[];
  voice: WaveVoice | null;
  endAtMs: number;
  gone: boolean;
  // Set once a hand or a ghost has answered it.
  joined?: boolean;
  // Where the hand started the phrase.
  origin?: { x: number; y: number; note: number };
}

// The caller's overrides for a new wave; `timbre` is always given.
type WaveFields = Partial<Omit<Wave, 'timbre'>> & { timbre: number };

// One glyph of the symphony desk: a note (its pitch, hue, whose hand),
// or the ether's chord.
export interface DeskEntry {
  note?: number;
  timbre?: number;
  mine?: boolean;
  rest?: boolean;
  answer?: boolean;
  hue?: string;
}

// A ghost of the demo choir, with its next wake-up.
interface ChoirVoice {
  id: string;
  register: number;
  timbre: number;
  intervalMs: number;
  nextAtMs: number;
}

// The note in the hand while a phrase is drawn.
interface HeldNote {
  wave: Wave;
  voice: WaveVoice | null;
  lastNote: number;
  steps: number;
}

// The sky surface the symphony paints on — a role of sky.ts (not ported yet).
interface SymphonySky {
  emitWave(wave: Wave): void;
  emitAnswer(x: number, y: number, wallMs: number): void;
}

// The HUD the symphony whispers to and paints its desk on — a role of hud.ts (not ported yet).
interface SymphonyHud {
  symphonyDesk(desk: DeskEntry[]): void;
  setSymphonyOpen(open: boolean): void;
  machineWhisper(text: string): void;
  symphonyStatus(count: string, bearing: string): void;
}

// Where the traveller stands on the plane — a role of rig.ts (not ported yet).
interface SymphonyRig {
  readonly x: number;
  readonly y: number;
}

// LA SYMPHONIE COLLECTIVE — what createSymphony returns.
export interface Symphony {
  readonly open: boolean;
  setOpen(value: boolean): void;
  toggle(): void;
  press(skyX: number, skyY: number): boolean;
  drag(skyX: number, skyY: number): void;
  release(): void;
  update(wallMs: number): void;
}

export function noteAt(skyY: number): number {
  return clamp(Math.floor(((SKY_MIN + SKY_SPAN - skyY) / SKY_SPAN) * NOTE_COUNT), 0, NOTE_COUNT - 1);
}

export function skyYForNote(note: number): number {
  return SKY_MIN + SKY_SPAN * (1 - (note + 0.5) / NOTE_COUNT);
}

export function timbreAt(skyX: number): number {
  return clamp(Math.floor(((skyX - SKY_MIN) / SKY_SPAN) * TIMBRE_COUNT), 0, TIMBRE_COUNT - 1);
}

export function liftOf(note: number): number {
  return LIFT_MIN + LIFT_SPAN * (note / (NOTE_COUNT - 1));
}

// Where a neighbour of the ether is, on the clock of the screen.
export function bearing(skyX: number, skyY: number, earX: number, earY: number): string {
  const dx = skyX - earX;
  const dy = skyY - earY;
  if (Math.hypot(dx, dy) < 0.012) return 'SOUS TON ŒIL';
  const sector = Math.round(((Math.atan2(dx, -dy) + TAU) % TAU) / (TAU / 8)) % 8;
  return `AU ${CLOCK[sector]}`;
}

// The hand's haptic vocabulary — the page carries the device's hand and
// the rule of calm (haptics.ts owns the pulse).
interface SymphonyHand {
  pulse(name: 'waveEmit'): void;
}

export function createSymphony({ sky, audio, hud, rig, camera, pulse }: {
  sky: SymphonySky;
  audio: AudioEngine;
  hud: SymphonyHud;
  rig: SymphonyRig;
  camera: THREE.Camera;
  pulse?: SymphonyHand['pulse'] | undefined;
}): Symphony {
  let open = false;
  const waves: Wave[] = [];
  const choir: ChoirVoice[] = CHOIR.map((ghost) => ({ ...ghost, nextAtMs: -1 }));
  const pending: { atMs: number; parent: Wave; ghost: ChoirVoice }[] = [];
  const desk: DeskEntry[] = [];
  let held: HeldNote | null = null;
  let lastAnswerMs = -Infinity;
  let lastJoinWhisperMs = -Infinity;
  let lastStatusMs = -Infinity;
  let nextId = 1;

  function instruments(): Instruments | null {
    return audio.instruments ?? null;
  }

  function pushDesk(entry: DeskEntry): void {
    const glyph = entry.timbre === undefined ? entry : { ...entry, hue: HUE_CSS[entry.timbre]! };
    desk.push(glyph);
    if (desk.length > 14) desk.shift();
    hud.symphonyDesk(desk);
  }

  // A wave of the ether: what a hand — or a ghost — played, where, when.
  function newWave(wallMs: number, fields: WaveFields): Wave {
    while (waves.length >= WAVE_MAX) {
      const oldest = waves.find((wave) => !wave.held);
      if (oldest === undefined) break;
      drop(oldest);
    }
    // The overrides, widened so the merge below keeps its defaults.
    const overrides: Partial<Wave> = fields;
    const wave: Wave = {
      id: nextId,
      x: 0,
      y: 0,
      note: 0,
      timbre: 0,
      color: new THREE.Color(WAVE_TIMBRES[fields.timbre]!.color),
      startMs: wallMs,
      visibleUntilMs: wallMs + RING_MS,
      held: false,
      mine: false,
      source: 'me',
      parent: null,
      depth: 0,
      path: [],
      // The voice while one sounds, and when a hand that is not yours
      // lets go of it (Infinity: the hand decides).
      voice: null,
      endAtMs: Infinity,
      // Set when the wave leaves the sky ahead of its time.
      gone: false,
      ...overrides,
    };
    nextId += 1;
    waves.push(wave);
    sky.emitWave(wave);
    // A wave is born — one's own under the finger, or a stranger's
    // arriving: the device feels it (frequencies_screen.dart, _emit and
    // _soundIncoming).
    pulse?.('waveEmit');
    return wave;
  }

  function drop(wave: Wave): void {
    if (wave.voice !== null) wave.voice.end();
    wave.voice = null;
    wave.gone = true;
    waves.splice(waves.indexOf(wave), 1);
  }

  function play(wave: Wave, withHold: boolean): WaveVoice | null {
    const synth = instruments();
    if (synth === null || audio.muted) return null;
    // The note sounds from halfway up its light: a high note sits a
    // little above — never far enough to soften the distance law.
    return synth.play({
      freq: PENTATONIC[wave.note]!,
      timbre: wave.timbre,
      position: { x: wave.x - 0.5, y: liftOf(wave.note) * 0.5, z: wave.y - 0.5 },
      ear: { x: rig.x - 0.5, z: rig.y - 0.5 },
      loudness: wave.mine ? 1 : 0.9,
      held: withHold,
    });
  }

  // A note no hand is holding sounds, then goes: the ghost holds it a
  // moment — never forever.
  function soundThenRelease(wave: Wave, holdMs: number, wallMs: number): void {
    wave.voice = play(wave, false);
    wave.endAtMs = wallMs + holdMs;
  }

  // The ether holds the note: what just met, sounded back as a chord.
  function tryAnswer(wave: Wave, wallMs: number): void {
    if (wallMs - lastAnswerMs < ANSWER_COOLDOWN_MS) return;
    const recent = waves.filter(
      (other) =>
        wallMs - other.startMs < ANSWER_WINDOW_MS &&
        Math.hypot(other.x - wave.x, other.y - wave.y) <= ANSWER_RADIUS,
    );
    const hands = new Set(recent.map((other) => other.source));
    if (recent.length < ANSWER_MIN_WAVES || hands.size < 2) return;
    const classes: number[] = [];
    for (const other of recent) {
      if (!classes.includes(other.note % 5)) classes.push(other.note % 5);
    }
    const bass = MODE_BASS[territoryAt(rig.x, rig.y)];
    const freqs = [PENTATONIC[bass]!, ...classes.slice(0, 3).map((pitchClass) => PENTATONIC[10 + pitchClass]!)];
    const centre = recent.reduce(
      (sum, other) => ({ x: sum.x + other.x / recent.length, y: sum.y + other.y / recent.length }),
      { x: 0, y: 0 },
    );
    lastAnswerMs = wallMs;
    const synth = instruments();
    if (!audio.muted && synth !== null) {
      synth.answer(freqs, { x: centre.x - 0.5, y: 0.02, z: centre.y - 0.5 });
    }
    sky.emitAnswer(centre.x, centre.y, wallMs);
    pushDesk({ answer: true });
    hud.machineWhisper('LE VIDE TIENT LA NOTE.');
  }

  // A hand answers another: a consonant interval, a thread of light.
  function emitChild(parent: Wave, source: string, timbre: number, wallMs: number): Wave {
    const seed = Math.floor(wallMs / 97) + parent.id * 7;
    let step = CONSONANT_STEPS[seed % CONSONANT_STEPS.length]!;
    if (parent.note + step < 0 || parent.note + step >= NOTE_COUNT) step = -step;
    const note = clamp(parent.note + step, 0, NOTE_COUNT - 1);
    const x = clamp(parent.x + (dice.next() - 0.5) * 0.06, SKY_MIN, SKY_MIN + SKY_SPAN);
    const y = clamp(skyYForNote(note) + (dice.next() - 0.5) * 0.03, SKY_MIN, SKY_MIN + SKY_SPAN);
    const wave = newWave(wallMs, { x, y, note, timbre, source, parent, depth: parent.depth + 1 });
    parent.joined = true;
    if (parent.mine && wallMs - lastJoinWhisperMs > WHISPER_GAP_MS) {
      lastJoinWhisperMs = wallMs;
      hud.machineWhisper('UNE ONDE A REJOINT LA TIENNE.');
    }
    return wave;
  }

  // The ghosts: each plays by the laws — its note from its Y, its hue
  // from its X — near where the eye rests. A ghost whose hue lies out
  // of reach of the eye says nothing this time.
  function ghostPlays(ghost: ChoirVoice, wallMs: number): Wave | null {
    const bandLo = SKY_MIN + (ghost.timbre / TIMBRE_COUNT) * SKY_SPAN + 0.03;
    const bandHi = SKY_MIN + ((ghost.timbre + 1) / TIMBRE_COUNT) * SKY_SPAN - 0.03;
    const lo = Math.max(bandLo, rig.x - GHOST_REACH);
    const hi = Math.min(bandHi, rig.x + GHOST_REACH);
    if (hi - lo < 0.01) return null;
    let x = lo + dice.next() * (hi - lo);
    let y = clamp(SKY_MIN + ghost.register * SKY_SPAN + (dice.next() - 0.5) * 0.2, rig.y - GHOST_REACH, rig.y + GHOST_REACH);
    y = clamp(y, SKY_MIN, SKY_MIN + SKY_SPAN);
    const distance = Math.hypot(x - rig.x, y - rig.y);
    if (distance > GHOST_REACH) {
      // Drawn toward the ear — and kept inside its hue: the law of X
      // is not bent by the law of the ear.
      const pull = GHOST_REACH / distance;
      x = clamp(rig.x + (x - rig.x) * pull, lo, hi);
      y = rig.y + (y - rig.y) * pull;
    }
    const wave = newWave(wallMs, { x, y, note: noteAt(y), timbre: ghost.timbre, source: ghost.id });
    soundThenRelease(wave, GHOST_HOLD_MIN_MS + dice.next() * GHOST_HOLD_SPAN_MS, wallMs);
    pushDesk({ note: wave.note, timbre: wave.timbre, mine: false });
    return wave;
  }

  // Any wave may be answered — once — by a ghost that heard it.
  function scheduleJoins(wave: Wave, wallMs: number): void {
    if (wave.depth >= 2 || pending.length >= PENDING_MAX) return;
    for (const ghost of choir) {
      if (ghost.id === wave.source || wave.joined) continue;
      if (dice.next() > JOIN_CHANCE) continue;
      pending.push({ atMs: wallMs + JOIN_DELAY_MIN_MS + dice.next() * JOIN_DELAY_SPAN_MS, parent: wave, ghost });
      wave.joined = true;
      break;
    }
  }

  return {
    get open() {
      return open;
    },

    setOpen(value) {
      if (open === value) return;
      open = value;
      // The sky is the instrument: a note in the hand ends with it.
      if (!open) this.release();
      hud.setSymphonyOpen(open);
    },

    toggle() {
      this.setOpen(!open);
    },

    // The hand lands on the void. Returns true when the Symphonie takes
    // the pointer: the sky is the instrument, the drag is a phrase.
    press(skyX, skyY) {
      if (!open || instruments() === null || held !== null) return false;
      const wallMs = performance.now();
      const x = clamp(skyX, SKY_MIN, SKY_MIN + SKY_SPAN);
      const y = clamp(skyY, SKY_MIN, SKY_MIN + SKY_SPAN);
      // Touching a wave joins it. The note is the finger's — the law Y
      // gives the note — and every note of the scale is consonant with
      // the one it joins: the hand chooses the interval by its height.
      let parent: Wave | null = null;
      let nearest = Infinity;
      for (const other of waves) {
        if (wallMs - other.startMs > JOIN_WINDOW_MS) continue;
        const reach = Math.hypot(other.x - x, other.y - y);
        if (reach <= JOIN_RADIUS && reach < nearest) {
          parent = other;
          nearest = reach;
        }
      }
      const note = noteAt(y);
      const timbre = timbreAt(x);
      const wave = newWave(wallMs, {
        x,
        y,
        note,
        timbre,
        held: true,
        mine: true,
        parent,
        depth: parent === null ? 0 : parent.depth + 1,
        // Where the hand started: the phrase is drawn from there.
        origin: { x, y, note },
      });
      if (parent !== null) parent.joined = true;
      wave.voice = play(wave, true);
      held = { wave, voice: wave.voice, lastNote: note, steps: 0 };
      pushDesk({ note, timbre, mine: true });
      return true;
    },

    // The phrase: the light and the voice travel with the finger; the
    // height is the scale's — a note is a step of the scale, never a
    // slide. Each step crossed stays on the wave's path.
    drag(skyX, skyY) {
      if (held === null) return;
      const wallMs = performance.now();
      const x = clamp(skyX, SKY_MIN, SKY_MIN + SKY_SPAN);
      const note = noteAt(clamp(skyY, SKY_MIN, SKY_MIN + SKY_SPAN));
      const y = skyYForNote(note);
      held.wave.x = x;
      held.wave.y = y;
      if (held.voice !== null) {
        held.voice.moveTo({ x: x - 0.5, y: liftOf(note) * 0.5, z: y - 0.5 });
      }
      if (note === held.lastNote || held.steps >= PHRASE_MAX) return;
      held.lastNote = note;
      held.steps += 1;
      held.wave.note = note;
      held.wave.path.push({ x, y, note, atMs: wallMs });
      if (held.voice !== null) held.voice.glideTo(PENTATONIC[note]!);
    },

    release() {
      if (held === null) return;
      const wallMs = performance.now();
      const { wave, voice } = held;
      wave.held = false;
      wave.visibleUntilMs = Math.max(wave.visibleUntilMs, wallMs + WAVE_FADE_MS);
      if (voice !== null) voice.end();
      wave.voice = null;
      held = null;
      pushDesk({ note: wave.note, timbre: wave.timbre, mine: true, rest: true });
      scheduleJoins(wave, wallMs);
      tryAnswer(wave, wallMs);
    },

    update(wallMs) {
      const synth = instruments();
      const sounding = synth !== null;

      // Waves end — never the one in the hand; a hand that forgot itself
      // lets go at nine seconds; a ghost lets go when its moment is up.
      for (let at = waves.length - 1; at >= 0; at -= 1) {
        const wave = waves[at];
        if (wave === undefined) continue;
        if (wave.held && wallMs - wave.startMs > HOLD_MAX_MS) this.release();
        if (wave.voice !== null && wallMs >= wave.endAtMs) {
          wave.voice.end();
          wave.voice = null;
        }
        if (!wave.held && wallMs > wave.visibleUntilMs) waves.splice(at, 1);
      }
      for (let at = pending.length - 1; at >= 0; at -= 1) {
        const entry = pending[at];
        if (entry === undefined) continue;
        if (entry.parent.held || waves.includes(entry.parent) === false) {
          pending.splice(at, 1);
          continue;
        }
        if (wallMs >= entry.atMs) {
          const { parent, ghost } = entry;
          pending.splice(at, 1);
          const child = emitChild(parent, ghost.id, ghost.timbre, wallMs);
          soundThenRelease(child, CHILD_HOLD_MIN_MS + dice.next() * CHILD_HOLD_SPAN_MS, wallMs);
          pushDesk({ note: child.note, timbre: child.timbre, mine: false });
          tryAnswer(child, wallMs);
        }
      }

      // The ear is the eye; the camera's up is the north of the screen.
      if (sounding) {
        _forward.set(camera.up.x, 0, camera.up.z);
        if (_forward.lengthSq() < 1e-8) _forward.set(0, 0, -1);
        _forward.normalize();
        synth.setListener({ x: rig.x - 0.5, y: 0, z: rig.y - 0.5 }, _forward, { x: 0, y: 1, z: 0 });
        _toHole.set(0.5 - rig.x, 0.5 - rig.y);
        _right.set(-_forward.z, _forward.x);
        const reach = _toHole.length();
        audio.setDronePan(reach < 0.03 ? 0 : (_toHole.dot(_right) / reach) * 0.85);
        audio.setDroneMode(MODES[territoryAt(rig.x, rig.y)]);
      }

      // The choir breathes, it does not tick.
      for (const ghost of choir) {
        if (ghost.nextAtMs < 0) ghost.nextAtMs = wallMs + 2000 + dice.next() * 3500;
        if (wallMs < ghost.nextAtMs) continue;
        ghost.nextAtMs = wallMs + ghost.intervalMs * (0.7 + dice.next() * 0.6);
        const wave = ghostPlays(ghost, wallMs);
        if (wave === null) {
          ghost.nextAtMs = wallMs + 3000 + dice.next() * 3000;
          continue;
        }
        scheduleJoins(wave, wallMs);
        tryAnswer(wave, wallMs);
      }

      if (open && wallMs - lastStatusMs > STATUS_EVERY_MS) {
        lastStatusMs = wallMs;
        let heard = 0;
        let nearest: { wave: Wave; reach: number } | null = null;
        for (const wave of waves) {
          const reach = Math.hypot(wave.x - rig.x, wave.y - rig.y);
          if (reach > WAVE_RADIUS || (!wave.held && wallMs - wave.startMs > 9000)) continue;
          heard += 1;
          if (nearest === null || reach < nearest.reach) nearest = { wave, reach };
        }
        hud.symphonyStatus(
          nearest === null ? 'LE VIDE ÉCOUTE.' : `${heard} ONDE${heard > 1 ? 'S' : ''} À L'OREILLE`,
          nearest === null ? '' : `LA PLUS PROCHE ${bearing(nearest.wave.x, nearest.wave.y, rig.x, rig.y)}, ${nearest.reach.toFixed(2)} A.L.`,
        );
      }
    },
  };
}
