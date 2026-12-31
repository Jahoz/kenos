import * as THREE from 'three';
import { PALETTE } from '../sky/tokens';
import { PENTATONIC, type AudioEngine } from './audio';
import { TAU, StableRandom, clamp, territoryAt, WAVE_RADIUS } from '../sky/laws';
import type { Instruments, WaveVoice } from './instruments';
import { JoinRefused, WAVE_FRESH_MS, WAVE_REST_MS, type HeardWave, type SentWave, type WavePoint, type WavesEther } from './waves-ether';
import { conductStep, type ConductStep, type HandMemo } from './symphony-conduct';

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
// On the production ether the others are real: a hand's wave crosses at
// the release — held, phrased, joined — and the ether is heard twice a
// second around the eye. The demo ether has no other hands: a small
// choir of ghosts plays by the same laws, and answers. Nothing leaves
// the page that is not contentless.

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
// A join just named keeps its word: the ether's chord does not talk
// over it within this breath.
const JOIN_NAMED_MS = 5000;
const STATUS_EVERY_MS = 300;
// The ether's ear: twice a second while the instrument is open — a join
// closes at fourteen seconds, an accord at five (PORT_WEB_V4 §9).
const POLL_MS = 500;
// The source of an arrived wave: one hand for all of them — the hearing
// never tells two strangers apart, and never will.
const ETHER_HAND = 'ether';
// An arrived phrase is replayed at an even pace, then rests until the
// other hand's own release; an arrived tap rings a moment.
const REPLAY_STEP_MIN_MS = 90;
const REPLAY_STEP_MAX_MS = 600;
const TAP_HOLD_MS = 420;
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
  // An arrived wave ages from the ether's clock, not from its arrival:
  // its join window is its own fourteen seconds, whatever the polling.
  bornMs?: number;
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

// An arrived phrase being replayed: the head travels the other hand's
// journey, one point per step, then rests where that hand let go.
interface Replay {
  wave: Wave;
  points: readonly WavePoint[];
  step: number;
  stepMs: number;
  nextAtMs: number;
  rest: WavePoint;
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
  // The note under the hand and its timbre while it plays — null, null
  // once it lets go: the desk names the note and lights the timbre.
  symphonyTouch(note: number | null, timbre: number | null): void;
  // The next gesture, one at a time — the desk's line, and the sky's own
  // invitation while the hand has not played (symphony-conduct.ts).
  symphonyConduct(step: ConductStep): void;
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

// What the ledger keeps of the instrument (stats.ts, PORT_WEB_V4 S4):
// a wave let go, a wave of one's own that another joined, an accord held.
export interface SymphonyCount {
  wavePlayed(): void;
  waveJoined(): void;
  answerHeld(): void;
}

export function createSymphony({ sky, audio, hud, rig, camera, pulse, ether, count }: {
  sky: SymphonySky;
  audio: AudioEngine;
  hud: SymphonyHud;
  rig: SymphonyRig;
  camera: THREE.Camera;
  pulse?: SymphonyHand['pulse'] | undefined;
  // The production ether. Absent, the instrument is the demo's: its
  // choir of ghosts plays, and nothing leaves the page.
  ether?: WavesEther | undefined;
  count?: SymphonyCount | undefined;
}): Symphony {
  let open = false;
  const waves: Wave[] = [];
  // The demo ether has no other hands: its choir plays. The production
  // ether has — and no ghost passes for a stranger.
  const choir: ChoirVoice[] = ether === undefined ? CHOIR.map((ghost) => ({ ...ghost, nextAtMs: -1 })) : [];
  const pending: { atMs: number; parent: Wave; ghost: ChoirVoice }[] = [];
  const desk: DeskEntry[] = [];
  let held: HeldNote | null = null;
  // What the hand has learned this session — the conduct follows it.
  const hand: HandMemo = { played: false, glided: false };
  let lastAnswerMs = -Infinity;
  let lastJoinWhisperMs = -Infinity;
  let lastJoinNamedMs = -Infinity;
  let lastStatusMs = -Infinity;
  let nextId = 1;
  // The ether's bookkeeping: an arrived wave by the ether's id, and
  // back; the hand's own waves by the id the ether gave them — kept as
  // long as a join can answer them, past their light; the ids already
  // heard (a wave lands once, whatever the poll brings back); the
  // arrivals waiting for the next frame.
  const arrived = new Map<string, Wave>();
  const etherId = new Map<Wave, string>();
  const mineById = new Map<string, Wave>();
  const heard = new Set<string>();
  const inbox: HeardWave[] = [];
  const replays: Replay[] = [];
  let lastPollMs = -Infinity;
  let polling = false;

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
    const id = etherId.get(wave);
    if (id !== undefined) {
      arrived.delete(id);
      etherId.delete(wave);
    }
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
  // moment — never forever. Its light stays as long as it sounds.
  function soundThenRelease(wave: Wave, holdMs: number, wallMs: number): void {
    wave.voice = play(wave, false);
    wave.endAtMs = wallMs + holdMs;
    wave.visibleUntilMs = Math.max(wave.visibleUntilMs, wave.endAtMs + WAVE_FADE_MS);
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
    count?.answerHeld();
    // A join just named is not talked over: the chord blooms and
    // sounds, and the one whose wave was joined keeps their word.
    if (wallMs - lastJoinNamedMs > JOIN_NAMED_MS) hud.machineWhisper('LE VIDE TIENT LA NOTE.');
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
      lastJoinNamedMs = wallMs;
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
      if (wave.mine) count?.waveJoined();
      break;
    }
  }

  // ── The production ether ──────────────────────────────────────────────

  // The journey the hand drew, as the ether takes it: from where the
  // hand started, through every step it crossed. The ether keeps
  // twenty-four points — the longest phrase loses its tail, never its
  // head (its resting place and note travel apart, and whole).
  function sentPath(wave: Wave): WavePoint[] {
    if (wave.path.length === 0) return [];
    const start = wave.origin ?? wave.path[0]!;
    return [{ x: start.x, y: start.y, n: start.note }, ...wave.path.map((step) => ({ x: step.x, y: step.y, n: step.note }))].slice(
      0,
      PHRASE_MAX,
    );
  }

  // The hand lets go: the wave crosses — fire-and-forget, as the product
  // kept it (wave_controller.dart): an unreachable ether degrades to a
  // local wave, never an error. A join the ether refuses (the wave it
  // answers is gone, or past its fourteen seconds) crosses without its
  // thread rather than not at all. The ether's id is kept: a join that
  // answers this wave must find it, even once its light has gone.
  function cross(wave: Wave, holdMs: number): void {
    if (ether === undefined) return;
    const parent = wave.parent;
    const sent: SentWave = {
      x: wave.x,
      y: wave.y,
      note: wave.note,
      timbre: wave.timbre,
      holdMs: Math.min(HOLD_MAX_MS, Math.max(0, Math.round(holdMs))),
      path: sentPath(wave),
      parentId: parent === null ? null : etherId.get(parent) ?? null,
    };
    const keep = (id: string | null): void => {
      if (id !== null) mineById.set(id, wave);
    };
    void ether.emit(sent).then(keep, (cause: unknown) => {
      if (sent.parentId !== null && cause instanceof JoinRefused) void ether.emit({ ...sent, parentId: null }).then(keep, () => undefined);
    });
  }

  // An arrived wave: the ether's own, heard now. Fresh, it sings — its
  // hold, its phrase at an even pace; late, it is seen and stays silent
  // (no wall of sound on opening: wave_controller.dart); almost gone, it
  // is left to rest.
  function arrive(remote: HeardWave, wallMs: number): void {
    if (heard.has(remote.id)) return;
    heard.add(remote.id);
    if (remote.ageMs > WAVE_REST_MS) return;
    const found = remote.parentId === null ? undefined : arrived.get(remote.parentId) ?? mineById.get(remote.parentId);
    const parentWave = found ?? null;
    const wave = newWave(wallMs, {
      x: clamp(remote.x, SKY_MIN, SKY_MIN + SKY_SPAN),
      y: clamp(remote.y, SKY_MIN, SKY_MIN + SKY_SPAN),
      note: remote.note,
      timbre: remote.timbre,
      source: ETHER_HAND,
      parent: parentWave,
      depth: parentWave === null ? 0 : parentWave.depth + 1,
      bornMs: wallMs - remote.ageMs,
    });
    arrived.set(remote.id, wave);
    etherId.set(wave, remote.id);
    if (parentWave !== null) {
      parentWave.joined = true;
      if (parentWave.mine) {
        count?.waveJoined();
        if (wallMs - lastJoinWhisperMs > WHISPER_GAP_MS) {
          lastJoinWhisperMs = wallMs;
          lastJoinNamedMs = wallMs;
          hud.machineWhisper('UNE ONDE A REJOINT LA TIENNE.');
        }
      }
    }
    const left = Math.max(0, remote.holdMs - remote.ageMs);
    const rest: WavePoint = { x: wave.x, y: wave.y, n: wave.note };
    if (remote.ageMs > WAVE_FRESH_MS) {
      // The silent catch-up: the whole journey painted where it ended.
      for (const point of remote.path) {
        wave.path.push({ x: clamp(point.x, SKY_MIN, SKY_MIN + SKY_SPAN), y: clamp(point.y, SKY_MIN, SKY_MIN + SKY_SPAN), note: point.n, atMs: wallMs });
      }
    } else if (remote.path.length >= 2) {
      pushDesk({ note: remote.path[0]!.n, timbre: remote.timbre, mine: false });
      startReplay(wave, remote.path, left, wallMs, rest);
    } else {
      pushDesk({ note: remote.note, timbre: remote.timbre, mine: false });
      soundThenRelease(wave, Math.max(left, TAP_HOLD_MS), wallMs);
    }
    tryAnswer(wave, wallMs);
  }

  // The other hand's phrase, heard: the head starts where that hand
  // started and travels the journey at an even pace, then rests where
  // that hand let go; the note rests until their own release time.
  function startReplay(wave: Wave, points: readonly WavePoint[], leftMs: number, wallMs: number, rest: WavePoint): void {
    const first = points[0]!;
    placeHead(wave, first, wallMs, true);
    wave.voice = play(wave, true);
    wave.endAtMs = wallMs + Math.max(leftMs, TAP_HOLD_MS);
    wave.visibleUntilMs = Math.max(wave.visibleUntilMs, wave.endAtMs + WAVE_FADE_MS);
    const stepMs = clamp(leftMs / points.length, REPLAY_STEP_MIN_MS, REPLAY_STEP_MAX_MS);
    replays.push({ wave, points, step: 1, stepMs, nextAtMs: wallMs + stepMs, rest });
  }

  // The head stands at a point of the journey — and the point stays on
  // the wave's path, unless it only slid along the same note.
  function placeHead(wave: Wave, point: WavePoint, wallMs: number, force: boolean): void {
    wave.x = clamp(point.x, SKY_MIN, SKY_MIN + SKY_SPAN);
    wave.y = clamp(point.y, SKY_MIN, SKY_MIN + SKY_SPAN);
    wave.note = point.n;
    const last = wave.path[wave.path.length - 1];
    const sameNote = !force && last !== undefined && last.note === point.n;
    if (force || !sameNote) wave.path.push({ x: wave.x, y: wave.y, note: point.n, atMs: wallMs });
    if (wave.voice !== null) {
      wave.voice.moveTo({ x: wave.x - 0.5, y: liftOf(point.n) * 0.5, z: wave.y - 0.5 });
      if (force || !sameNote) wave.voice.glideTo(PENTATONIC[point.n]!);
    }
  }

  function replayStep(entry: Replay, wallMs: number): void {
    const point = entry.points[entry.step];
    if (point === undefined) return;
    entry.step += 1;
    placeHead(entry.wave, point, wallMs, false);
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
      // Opening, the desk speaks at once — the count, the conduct.
      if (open) lastStatusMs = -Infinity;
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
        // On the production ether a thread of light is between two hands:
        // one's own wave is never joined — the ether would refuse it.
        if (ether !== undefined && other.mine) continue;
        if (wallMs - (other.bornMs ?? other.startMs) > JOIN_WINDOW_MS) continue;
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
      hand.played = true;
      pushDesk({ note, timbre, mine: true });
      hud.symphonyTouch(note, timbre);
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
      hand.glided = true;
      held.wave.note = note;
      held.wave.path.push({ x, y, note, atMs: wallMs });
      if (held.voice !== null) held.voice.glideTo(PENTATONIC[note]!);
      hud.symphonyTouch(note, held.wave.timbre);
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
      hud.symphonyTouch(null, null);
      pushDesk({ note: wave.note, timbre: wave.timbre, mine: true, rest: true });
      count?.wavePlayed();
      cross(wave, wallMs - wave.startMs);
      scheduleJoins(wave, wallMs);
      tryAnswer(wave, wallMs);
    },

    update(wallMs) {
      const synth = instruments();
      const sounding = synth !== null;

      // What the ether answered since the last frame lands now — on the
      // frame's clock, never on a promise's.
      for (const remote of inbox.splice(0)) arrive(remote, wallMs);
      // A wave of the hand that nothing can join any more is forgotten.
      if (mineById.size > 0) {
        for (const [id, mine] of mineById) {
          if (wallMs - mine.startMs > JOIN_WINDOW_MS + 1000) mineById.delete(id);
        }
      }
      for (let at = replays.length - 1; at >= 0; at -= 1) {
        const entry = replays[at];
        if (entry === undefined) continue;
        if (entry.wave.gone || !waves.includes(entry.wave)) {
          replays.splice(at, 1);
          continue;
        }
        while (wallMs >= entry.nextAtMs && entry.step < entry.points.length) {
          replayStep(entry, wallMs);
          entry.nextAtMs += entry.stepMs;
        }
        if (entry.step >= entry.points.length) {
          // The journey done: the head rests where the other hand let go.
          placeHead(entry.wave, entry.rest, wallMs, false);
          replays.splice(at, 1);
        }
      }

      // The ether's ear, twice a second while the instrument is open; a
      // slow answer never stacks a second ask.
      if (ether !== undefined && open && wallMs - lastPollMs >= POLL_MS) {
        lastPollMs = wallMs;
        if (!polling) {
          polling = true;
          void ether.hear(rig.x, rig.y, WAVE_RADIUS).then(
            (rows) => {
              inbox.push(...rows);
              polling = false;
            },
            () => {
              polling = false;
            },
          );
        }
      }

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
        let joinable = false;
        let nearest: { wave: Wave; reach: number } | null = null;
        for (const wave of waves) {
          const reach = Math.hypot(wave.x - rig.x, wave.y - rig.y);
          if (reach > WAVE_RADIUS || (!wave.held && wallMs - wave.startMs > 9000)) continue;
          heard += 1;
          // A stranger's wave still inside its window of join — the
          // hand's own is never joined (press, below).
          if (!wave.mine && wallMs - (wave.bornMs ?? wave.startMs) < JOIN_WINDOW_MS) joinable = true;
          if (nearest === null || reach < nearest.reach) nearest = { wave, reach };
        }
        hud.symphonyStatus(
          nearest === null ? 'LE VIDE ÉCOUTE.' : `${heard} ONDE${heard > 1 ? 'S' : ''} À L'OREILLE`,
          nearest === null ? '' : `LA PLUS PROCHE ${bearing(nearest.wave.x, nearest.wave.y, rig.x, rig.y)}, ${nearest.reach.toFixed(2)} A.L.`,
        );
        hud.symphonyConduct(conductStep(hand, joinable));
      }
    },
  };
}
