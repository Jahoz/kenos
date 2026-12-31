// The Exquisite Corpse's sheets (corpse_screen.dart,
// constellation_sheets.dart): sowing a ring, giving a blind line — or a
// phrase of notes played on the pad — and reading the closed artifact.
// The measure is told before the hand writes: nobody seals a corpse, it
// fills, it closes. The guards of the Mirror stand here too (poem lines
// only — a song is notes, anonymous by construction).

import { PENTATONIC, type AudioEngine } from '../audio/audio';
import type { KenosPulse } from '../app/haptics';
import { PII_WARNING, CARE_MOMENT, HELP_LINES, carriesIdentity, careThemes } from '../guards/care';
import {
  GENRES,
  GUIDE_KEY,
  LINE_MAX,
  PHRASE_MAX_NOTES,
  HOLD_DEFAULT_MS,
  REFUSAL,
  contributeRefusalMessage,
  encodePhrase,
  noteForY,
  parsePhrase,
  reportRefusalMessage,
  seedRefusalMessage,
  starAt,
  type ContributeResult,
  type CorpseLine,
  type CorpseRing,
  type CorpseStore,
  type Genre,
  type ParsedPhrase,
} from './corpse';
import { liftOf } from '../audio/symphony';
import { PALETTE } from '../sky/tokens';
import { reportReasons, reportWords } from '../guards/report';
import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import type { Guards } from '../guards/guards';
import type { Hud } from '../app/hud';
import type { TravelRig } from '../sky/rig';
import type { WaveVoice } from '../audio/instruments';

const DAY_MS = 24 * 3600 * 1000;
const OPEN_TTL_DAYS = 7;
// The composer's pad: a touch is heard at once, held a moment.
const PAD_TAP_HOLD_MS = 700;
// The reading: the poem emerges over 2400 ms; a song waits 700 ms, then
// plays its phrases in sequence, 600 ms of air between two.
const READING_FADE_MS = 2400;
const SONG_FIRST_DELAY_MS = 700;
const SONG_PHRASE_GAP_MS = 600;
// REJOUER LA CHANSON: the voices of the song before are let go first.
const REPLAY_DELAY_MS = 200;
// The figure above the closed poem: 104 CSS px, drawn at twice the density.
const FIGURE_CSS_PX = 104;
const FIGURE_DPR = 2;
// The wave palette, left to right (kenos_wave.dart): the band a note is
// born in gives the pad's dot its hue — and the instrument that plays it.
const HUE_CSS = [PALETTE.purple, PALETTE.indigo, PALETTE.teal, PALETTE.cyan].map(
  (hex) => `#${hex.toString(16).padStart(6, '0')}`,
);
// verre, cristal, archet, souffle (symphony.js, WAVE_TIMBRES): the right
// of the pad is crystalline, the left breathes.
const HUE_TIMBRE = [3, 2, 0, 1];

export interface CorpseWords {
  readonly already: string;
  readonly kept: string;
  readonly keptReleased: string;
  readonly closedPoem: string;
  readonly closedSong: string;
  readonly songIdle: string;
  readonly footPoem: string;
  readonly footSong: string;
  readonly closureTitle: string;
  readonly closureLine: string;
}

export const CORPSE_WORDS: CorpseWords = Object.freeze({
  already: 'TA LIGNE EST DÉJÀ DANS CE CORPS.',
  kept: 'GARDÉ DANS TON CIEL',
  keptReleased: 'GARDÉ — LE PLUS ANCIEN EST RETOURNÉ AU CIEL',
  closedPoem: 'CONSTELLATION REFERMÉE',
  closedSong: 'CHANSON REFERMÉE',
  songIdle: 'LA FIGURE CHANTE — CHAQUE PHRASE À SA STATION',
  footPoem: 'UN POÈME D\'ÉTRANGERS — IL RESTE, REFERMÉ',
  footSong: 'UNE CHANSON D\'ÉTRANGERS — ELLE RESTE, REFERMÉE',
  // V3.45 — a corpse these hands helped write has closed: told once.
  closureTitle: 'UN POÈME DE TA MAIN S\'EST REFERMÉ',
  closureLine: 'Refermé, il t\'attend — lisible autant de fois que tu voudras.\nL\'orbite ember le garde, le souffle en connaît le chemin.',
});

// The words as the speaker says them (constellation_sheets.dart): the
// closed artifact's reading is part of the first journey. `already` and
// the closure whisper are plain French in the Dart (map_screen.dart) —
// they stay French in both tongues.
export function corpseWords(speak: Speaker = FRENCH_SPEAKER): CorpseWords {
  if (!speak.isEnglish) return CORPSE_WORDS;
  return Object.freeze({
    already: CORPSE_WORDS.already,
    kept: 'KEPT IN YOUR SKY',
    keptReleased: 'KEPT — THE OLDEST WENT BACK TO THE SKY',
    closedPoem: 'CLOSED CONSTELLATION',
    closedSong: 'CLOSED SONG',
    songIdle: 'THE FIGURE SINGS — EACH PHRASE AT ITS STATION',
    footPoem: 'A POEM OF STRANGERS — IT STAYS, CLOSED',
    footSong: 'A SONG OF STRANGERS — IT STAYS, CLOSED',
    closureTitle: CORPSE_WORDS.closureTitle,
    closureLine: CORPSE_WORDS.closureLine,
  });
}

const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

// What the sheets take from the page: the ether's store, the device's
// storage, the sound and the guards, the hud and the rig, the hand's
// haptics and motion wish — and what a given line answers with.
export interface CorpseSheetsOptions {
  readonly store: CorpseStore;
  readonly storage: Storage;
  readonly audio: AudioEngine;
  readonly guards: Guards;
  readonly hud: Hud;
  readonly rig: TravelRig;
  // The hand's haptic vocabulary (haptics.ts) — the page carries the
  // device's hand and the rule of calm.
  readonly pulse: (name: KenosPulse) => void;
  readonly wantsReducedMotion: () => boolean;
  // The interface voice (kenos_voice.dart): the closed artifact's
  // reading — and its report — speak English on an English platform.
  // The sowing and the blind line keep the canonical French (the Dart
  // forces it there).
  readonly speak?: Speaker | undefined;
  readonly onGiven?: ((ring: CorpseRing, result: ContributeResult) => void) | undefined;
}

// One touch on the composer's pad: its note, its instant, where it fell.
export interface PadTap {
  readonly note: number;
  readonly atMs: number;
  readonly x: number;
  readonly y: number;
}

// The sheets' doors: sowing, the blind line, the reading — plus the
// one-time guide and Échap.
export interface CorpseSheets {
  openSeed(): void;
  openContribute(target: CorpseRing): void;
  openReading(target: CorpseRing): void;
  touch(target: CorpseRing): void;
  close(): void;
  showGuide(): Promise<void>;
  hasSeenGuide(): boolean;
  readonly open: boolean;
  escape(): boolean;
}

// What the ether said of a line just given (constellation_sheets.dart).
function givenWord(song: boolean, closed: boolean): string {
  if (song) return closed ? 'PHRASE DONNÉE — LA CHANSON S\'EST REFERMÉE.' : 'PHRASE DONNÉE — LA CHANSON GRANDIT.';
  return closed ? 'LIGNE DONNÉE — LA CONSTELLATION S\'EST REFERMÉE.' : 'LIGNE DONNÉE — LE POÈME GRANDIT.';
}

// The ring's true state, in the product's own tongue (V3.29, V3.47): a
// virgin ring says what it is — planted, waiting for a first hand.
function stateText(ring: CorpseRing): string {
  const count = ring.lines.length;
  if (count === 0) {
    return ring.kind === GENRES.MELODY
      ? 'Cet anneau a été planté vide dans l\'éther.\nLa première phrase est à toi — elle ouvrira\nla chanson.'
      : 'Cet anneau a été planté vide dans l\'éther.\nLa première ligne est à toi — elle ouvrira\nle poème.';
  }
  if (ring.kind === GENRES.MELODY) {
    return count === 1
      ? '1 inconnu a déjà joué,\nsans jamais entendre le tout.\nTa phrase continuera la sienne.'
      : `${count} inconnus ont déjà joué,\nsans jamais entendre le tout.\nTa phrase continuera la leur.`;
  }
  return count === 1
    ? '1 inconnu a déjà écrit,\nsans jamais voir le tout.\nTa ligne sera la sienne —\nelle ne te reviendra pas.'
    : `${count} inconnus ont déjà écrit,\nsans jamais voir le tout.\nTa ligne sera la leur —\nelle ne te reviendra pas.`;
}

// V3.30 — the open ring's own countdown: the ether forgets an
// unfinished poem after a week. A quiet urgency, never a threat.
function countdownText(createdAt: number | null, nowMs: number): string {
  if (createdAt === null) return '';
  const left = OPEN_TTL_DAYS - Math.floor((nowMs - createdAt) / DAY_MS);
  if (left <= 0) return 'L\'ÉTHER L\'OUBLIE AUJOURD\'HUI';
  if (left === 1) return 'L\'ÉTHER L\'OUBLIERA DEMAIN';
  return `L'ÉTHER L'OUBLIERA DANS ${left} J`;
}

// The instant a note lands in its phrase: the sum of the holds before.
function onsetOf(phrase: ParsedPhrase, index: number): number {
  let at = 0;
  for (let i = 0; i < index; i += 1) at += phrase.holds[i]!;
  return at;
}

function spanOf(phrase: ParsedPhrase): number {
  return onsetOf(phrase, phrase.notes.length - 1) + phrase.holds[phrase.notes.length - 1]!;
}

// The score writes itself left → right: a note's place is its time in
// the phrase, the last hold ending it (_ComposerPad).
function timeX(atMs: number, spanMs: number): number {
  return 0.05 + 0.9 * clamp(atMs / spanMs, 0, 1);
}

const hueOf = (x: number): number => clamp(Math.floor(x * 4), 0, 3);

export function createCorpseSheets(
  root: HTMLElement,
  { store, storage, audio, guards, hud, rig, pulse, wantsReducedMotion, speak = FRENCH_SPEAKER, onGiven }: CorpseSheetsOptions,
): CorpseSheets {
  // The reading's voice: the artifact's words (constellation_sheets.dart)
  // and the report's.
  const words = corpseWords(speak);
  const reports = reportWords(speak);

  // The closed artifact's static doors, dressed once (the sheet only
  // shows after openReading, which re-says the report's own).
  byId<HTMLButtonElement>('ring-replay').textContent = speak.pick('Rejouer la chanson', 'REPLAY THE SONG');
  byId<HTMLButtonElement>('ring-keep').textContent = speak.pick('Le garder dans mon ciel', 'KEEP IT IN MY SKY');
  byId<HTMLButtonElement>('ring-report').textContent = reports.poemDoor;
  byId<HTMLButtonElement>('ring-read-back').textContent = speak.pick('Retourner au vide', 'RETURN TO THE VOID');

  const sow = byId('sow');
  const sowPoem = byId<HTMLButtonElement>('sow-poem');
  const sowSong = byId<HTMLButtonElement>('sow-song');
  const write = byId('ring-write');
  const measure = byId('ring-measure');
  const measureLine = byId('ring-measure-line');
  const stateLine = byId('ring-state');
  const countdown = byId('ring-countdown');
  const dead = byId('ring-dead');
  const deadReason = byId('ring-dead-reason');
  const live = byId('ring-live');
  const previousLabel = byId('ring-previous-label');
  const previousText = byId('ring-previous');
  const listenButton = byId<HTMLButtonElement>('ring-listen');
  const firstLine = byId('ring-first');
  const pad = byId('ring-pad');
  const padEmpty = pad.querySelector('.pad-empty') as HTMLElement;
  const thread = byId('ring-thread');
  const phraseActs = byId('ring-phrase-acts');
  const hearButton = byId<HTMLButtonElement>('ring-hear');
  const eraseButton = byId<HTMLButtonElement>('ring-erase');
  const lineInput = byId<HTMLInputElement>('ring-line');
  const giveButton = byId<HTMLButtonElement>('ring-give');
  const silenceButton = byId<HTMLButtonElement>('ring-silence');
  const reading = byId('ring-read');
  const readName = byId('ring-read-name');
  const figure = byId<HTMLCanvasElement>('ring-figure');
  const songState = byId('ring-song-state');
  const linesRoot = byId('ring-lines');
  const replayButton = byId<HTMLButtonElement>('ring-replay');
  const foot = byId('ring-foot');
  const keepButton = byId<HTMLButtonElement>('ring-keep');
  const keepAck = byId('ring-keep-ack');
  const reportButton = byId<HTMLButtonElement>('ring-report');
  const readBack = byId<HTMLButtonElement>('ring-read-back');
  const deadBack = byId<HTMLButtonElement>('ring-dead-back');
  const guide = byId('guide');
  const guideEnter = byId<HTMLButtonElement>('guide-enter');

  let which: 'sow' | 'write' | 'read' | null = null;
  let ring: CorpseRing | null = null;
  let previous: CorpseLine | null = null;
  let sowing = false;
  let sending = false;
  let reporting = false;
  let identityOk = false;
  let careOk = false;
  // The composer's draft: every touch, its note and its instant.
  let taps: PadTap[] = [];
  let clockStartMs = 0;
  // What a song leaves in the air: the timers that start and end its
  // notes, and the voices — all released when the panel goes.
  const timers = new Set<number>();
  const voices = new Set<WaveVoice>();
  const fadeTimers = new Set<number>();
  let songAlive = false;

  const isSong = (): boolean => ring !== null && ring.kind === GENRES.MELODY;

  function show(section: HTMLElement): void {
    section.classList.add('is-open');
    root.classList.add('is-corpse');
  }

  function later(callback: () => void, ms: number): number {
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      callback();
    }, ms);
    timers.add(timer);
    return timer;
  }

  // The song dies with the panel that plays it: every voice is released.
  function still(): void {
    songAlive = false;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    for (const voice of voices) voice.end();
    voices.clear();
  }

  function close(): void {
    if (which === null) return;
    still();
    for (const timer of fadeTimers) clearTimeout(timer);
    fadeTimers.clear();
    if (ring !== null) store.release(ring.id);
    sow.classList.remove('is-open');
    write.classList.remove('is-open');
    reading.classList.remove('is-open');
    root.classList.remove('is-corpse');
    which = null;
    ring = null;
    previous = null;
    taps = [];
    clockStartMs = 0;
    lineInput.value = '';
  }

  // ── Sound: one note at its place, held as long as it must ────────────
  // The note comes from beside the traveller, raised by its pitch (the
  // sky as a score) and moved by the phrase's station.
  function sound(note: number, holdMs: number, place: { x: number; z: number; loudness: number; timbre: number }): WaveVoice | null {
    const synth = audio.instruments;
    if (synth === null || audio.muted) return null;
    try {
      const voice = synth.play({
        freq: PENTATONIC[note]!,
        timbre: place.timbre,
        position: { x: rig.x - 0.5 + place.x, y: liftOf(note) * 0.5, z: rig.y - 0.5 + place.z },
        ear: { x: rig.x - 0.5, z: rig.y - 0.5 },
        loudness: place.loudness,
        held: true,
      });
      voices.add(voice);
      later(() => voice.end(), holdMs);
      // The voice is forgotten once its release has tailled away.
      later(() => voices.delete(voice), holdMs + 1500);
      return voice;
    } catch {
      // Silence.
      return null;
    }
  }

  // A phrase at ITS OWN RHYTHM — each note held exactly as long as the
  // stranger held it. `place(index, count, x)` says where each note
  // stands and how loud; the band of its time picks the instrument.
  function playPhrase(phrase: ParsedPhrase, place: (index: number, count: number, x: number) => { x: number; z: number; loudness: number }): number {
    const n = phrase.notes.length;
    const spanMs = Math.max(onsetOf(phrase, n - 1), HOLD_DEFAULT_MS);
    songAlive = true;
    for (let i = 0; i < n; i += 1) {
      const onset = onsetOf(phrase, i);
      const x = timeX(onset, spanMs);
      const spot = { ...place(i, n, x), timbre: HUE_TIMBRE[hueOf(x)]! };
      later(() => {
        if (songAlive) sound(phrase.notes[i]!, phrase.holds[i]!, spot);
      }, onset);
    }
    return spanOf(phrase);
  }

  // The sweep of a phrase heard from its own sheet: left to right as it
  // goes (constellation_sheets.dart, _playPhrase).
  const sweep = (index: number, count: number) => ({ x: -0.06 + 0.12 * (count === 1 ? 0.5 : index / (count - 1)), z: 0, loudness: 1 });

  // ── Sowing a ring (corpse_screen.dart) ───────────────────────────────

  function openSeed(): void {
    close();
    which = 'sow';
    show(sow);
  }

  async function drop(kind: Genre): Promise<void> {
    if (sowing) return;
    sowing = true;
    sowPoem.disabled = true;
    sowSong.disabled = true;
    sowPoem.textContent = 'Semer…';
    sowSong.textContent = 'Semer…';
    // The seed is sealed, then it leaves (corpse_screen.dart, _drop).
    pulse('seal');
    try {
      const seeded = store.seed({ x: rig.x, y: rig.y, kind });
      audio.bell('send');
      pulse('launch');
      // The contribution sheet opens just after the seed (map_screen.dart).
      openContribute(seeded);
    } catch (error) {
      // The ether's reason, not a shrug: both guards have a remedy.
      hud.machineWhisper(seedRefusalMessage(error));
    } finally {
      sowing = false;
      sowPoem.disabled = false;
      sowSong.disabled = false;
      sowPoem.textContent = 'Semer un poème';
      sowSong.textContent = 'Semer une chanson';
    }
  }

  sowPoem.onclick = () => drop(GENRES.POEM);
  sowSong.onclick = () => drop(GENRES.MELODY);
  byId('sow-renounce').onclick = close;

  // ── The composer's pad ───────────────────────────────────────────────
  // Tap the void: the height is the note, the time is the finger's own
  // rhythm. The dot lands exactly where the finger fell; a hairline
  // joins the touches in played order.

  function draft(): ParsedPhrase | null {
    if (taps.length === 0) return null;
    const notes = taps.map((tap) => tap.note);
    // The last note's hold ends the phrase; the others last exactly as
    // long as the stranger waited before the next.
    const holds = taps.map((tap, i) => (i === taps.length - 1 ? HOLD_DEFAULT_MS : taps[i + 1]!.atMs - tap.atMs));
    return { notes, holds };
  }

  function renderPad(): void {
    for (const dot of pad.querySelectorAll('.pad-dot')) dot.remove();
    thread.replaceChildren();
    padEmpty.hidden = taps.length > 0;
    if (taps.length === 0) return;
    const spanMs = Math.max(taps[taps.length - 1]!.atMs, HOLD_DEFAULT_MS);
    const points: string[] = [];
    taps.forEach((tap, i) => {
      points.push(`${(tap.x * 100).toFixed(2)},${(tap.y * 100).toFixed(2)}`);
      const dot = document.createElement('span');
      dot.className = 'pad-dot';
      dot.style.left = `${(tap.x * 100).toFixed(2)}%`;
      dot.style.top = `${(tap.y * 100).toFixed(2)}%`;
      dot.style.background = HUE_CSS[hueOf(timeX(tap.atMs, spanMs))]!;
      dot.style.opacity = (0.45 + (0.55 * (i + 1)) / PHRASE_MAX_NOTES).toFixed(3);
      pad.appendChild(dot);
    });
    if (points.length >= 2) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      line.setAttribute('points', points.join(' '));
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      thread.appendChild(line);
    }
  }

  function clearPad(): void {
    taps = [];
    clockStartMs = 0;
    renderPad();
    refreshGive();
  }

  pad.addEventListener('pointerdown', (event) => {
    if (taps.length >= PHRASE_MAX_NOTES) return;
    event.preventDefault();
    if (taps.length === 0) clockStartMs = performance.now();
    const box = pad.getBoundingClientRect();
    const x = clamp((event.clientX - box.left) / box.width, 0, 1);
    const y = clamp((event.clientY - box.top) / box.height, 0, 1);
    const note = noteForY(y);
    taps.push({ note, atMs: performance.now() - clockStartMs, x, y });
    // A re-listening ends the phrase before it: one phrase at a time.
    still();
    sound(note, PAD_TAP_HOLD_MS, { x: 0, z: 0, loudness: 1, timbre: HUE_TIMBRE[hueOf(x)]! });
    renderPad();
    refreshGive();
  });

  function hearDraft(): void {
    const phrase = draft();
    if (phrase === null) return;
    // One phrase at a time: the one in the air goes first.
    still();
    playPhrase(phrase, sweep);
  }

  hearButton.onclick = hearDraft;
  eraseButton.onclick = clearPad;

  function refreshGive(): void {
    if (which !== 'write' || ring === null) return;
    const empty = isSong() ? taps.length === 0 : lineInput.value.trim() === '';
    // The void gives nothing to the void: an empty line never leaves.
    giveButton.disabled = sending || empty;
    giveButton.textContent = sending ? 'Don…' : isSong() ? 'Donner la phrase' : 'Donner la ligne';
  }

  lineInput.addEventListener('input', refreshGive);

  // ── Giving a line, to the blind ──────────────────────────────────────

  function openContribute(target: CorpseRing): void {
    close();
    which = 'write';
    ring = target;
    // While the sheet stands, the ghosts keep away: the tail shown
    // must still be the last when the line is given.
    store.hold(ring.id);
    identityOk = false;
    careOk = false;
    sending = false;
    const song = isSong();
    const t = Math.max(2, Math.min(7, ring.target));
    const drawn = Math.max(0, Math.min(ring.lines.length, t));
    // The measure (V3.46): where the poem stands, where it ends.
    measure.replaceChildren();
    for (let i = 0; i < t; i += 1) {
      const dot = document.createElement('span');
      dot.textContent = i < drawn ? '●' : '○';
      if (i < drawn) dot.className = 'is-drawn';
      measure.appendChild(dot);
    }
    measureLine.textContent = song
      ? `PHRASE ${drawn + 1} SUR ${t} — LA DERNIÈRE REFERME LA CHANSON`
      : `LIGNE ${drawn + 1} SUR ${t} — LA DERNIÈRE REFERME LE POÈME`;
    stateLine.textContent = stateText(ring);
    countdown.textContent = ring.state === 'OPEN' ? countdownText(ring.createdAt, Date.now()) : '';
    // The door's own truth (peek): a ring that went back to the void
    // never shows a keyboard.
    let deadText = '';
    try {
      previous = store.peek(ring.id);
      if (ring.state !== 'OPEN') previous = null;
    } catch (error) {
      previous = null;
      deadText = contributeRefusalMessage(error);
    }
    if (ring.state !== 'OPEN' && deadText === '') deadText = 'LE POÈME S\'EST REFERMÉ AILLEURS.';
    dead.hidden = deadText === '';
    deadReason.textContent = deadText;
    live.hidden = deadText !== '';
    silenceButton.hidden = deadText !== '';
    const hasPrevious = previous !== null;
    previousLabel.hidden = !hasPrevious;
    previousText.hidden = !hasPrevious || song;
    listenButton.hidden = !hasPrevious || !song;
    firstLine.hidden = hasPrevious || deadText !== '';
    if (hasPrevious) {
      previousLabel.textContent = song ? 'LA PHRASE QUI PRÉCÈDE' : 'LA LIGNE QUI PRÉCÈDE';
      if (!song) previousText.textContent = `«${previous?.text}»`;
    } else if (deadText === '') {
      firstLine.textContent = song
        ? 'TU OUVRES LA CHANSON — LA PREMIÈRE PHRASE EST À TOI.'
        : 'TU OUVRES LE POÈME — LA PREMIÈRE LIGNE EST À TOI.';
    }
    pad.hidden = !song;
    phraseActs.hidden = !song;
    lineInput.hidden = song;
    taps = [];
    clockStartMs = 0;
    lineInput.value = '';
    renderPad();
    refreshGive();
    show(write);
    if (!song && deadText === '') requestAnimationFrame(() => lineInput.focus());
  }

  listenButton.onclick = () => {
    if (previous === null) return;
    const phrase = parsePhrase(previous.text);
    if (phrase === null) return;
    still();
    playPhrase(phrase, sweep);
  };

  async function give(): Promise<void> {
    if (sending || ring === null) return;
    const song = isSong();
    const made = draft();
    const payload = song ? (made === null ? null : encodePhrase(made.notes, made.holds)) : lineInput.value.trim();
    if (payload === null || payload === '') return;
    if (!song && payload.length > LINE_MAX) return;

    // The PII guard (poem only): the line seals on this device, and the
    // sealed line is structurally invisible to the ether. Warn, never block.
    if (!song && !identityOk && carriesIdentity(payload)) {
      const goOn = await guards.confirm({
        title: PII_WARNING.title,
        body: PII_WARNING.lineBody,
        confirmLabel: 'Donner quand même',
        takeBackLabel: 'Reprendre ma ligne',
      });
      if (!goOn || which !== 'write') return;
      identityOk = true;
    }
    const themes = song || careOk ? [] : careThemes(payload);
    if (themes.length > 0) {
      const goOn = await guards.confirm({
        title: CARE_MOMENT.title,
        body: CARE_MOMENT.lineBody,
        lines: HELP_LINES,
        confirmLabel: 'Donner quand même',
        takeBackLabel: 'Reprendre ma ligne',
      });
      if (!goOn || which !== 'write') return;
      careOk = true;
    }

    sending = true;
    refreshGive();
    const given = ring;
    try {
      const result = store.contribute(given.id, payload);
      close();
      // A line given is a seal (constellation_sheets.dart).
      pulse('seal');
      hud.machineWhisper(givenWord(song, result.closed));
      if (onGiven !== undefined) onGiven(given, result);
    } catch (error) {
      sending = false;
      refreshGive();
      // The ether's truth becomes ours: when it says these hands already
      // gave, the memory learns it — the offer never returns.
      if ((error as Error).message === REFUSAL.alreadyContributed && store.memory !== null) store.memory.markContributed(given.id);
      // The writer deserves the ether's actual reason, never a shrug.
      hud.machineWhisper(contributeRefusalMessage(error));
      if ((error as Error).message === REFUSAL.closed || (error as Error).message === REFUSAL.notFound) {
        openContribute(store.ringById(given.id) ?? given);
      }
    }
  }

  giveButton.onclick = give;
  silenceButton.onclick = close;
  deadBack.onclick = close;
  lineInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      give();
    }
  });

  // ── Reading the closed artifact ──────────────────────────────────────

  // The figure the strangers drew, complete for one breath
  // (_CompletedFigurePainter): the singing phrase's station breathes cyan.
  function paintFigure(singing: number): void {
    const context = figure.getContext('2d');
    if (context === null || ring === null) return;
    const current = ring;
    const size = FIGURE_CSS_PX * FIGURE_DPR;
    if (figure.width !== size) {
      figure.width = size;
      figure.height = size;
    }
    context.clearRect(0, 0, size, size);
    const lines = store.read(current.id);
    if (lines === null) return;
    const centre = size / 2;
    const radius = size / 2 - 4 * FIGURE_DPR;
    const stars = lines.map((_, k) => starAt(k, lines.length, current.id));
    context.lineCap = 'round';
    context.strokeStyle = 'rgba(139, 92, 246, 0.45)';
    context.lineWidth = 0.9 * FIGURE_DPR;
    context.beginPath();
    stars.forEach((unit, k) => {
      if (k === 0) context.moveTo(centre + radius * unit.x, centre + radius * unit.y);
      else context.lineTo(centre + radius * unit.x, centre + radius * unit.y);
    });
    if (stars.length >= 2) context.stroke();
    context.fillStyle = 'rgba(139, 92, 246, 0.8)';
    context.beginPath();
    context.arc(centre, centre, 1.2 * FIGURE_DPR, 0, Math.PI * 2);
    context.fill();
    stars.forEach((unit, k) => {
      const px = centre + radius * unit.x;
      const py = centre + radius * unit.y;
      const sung = k === singing;
      context.fillStyle = sung ? '#22d3ee' : 'rgba(139, 92, 246, 0.85)';
      context.beginPath();
      context.arc(px, py, (sung ? 3.4 : 1.9) * FIGURE_DPR, 0, Math.PI * 2);
      context.fill();
      if (sung) {
        context.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        context.lineWidth = 0.8 * FIGURE_DPR;
        context.beginPath();
        context.arc(px, py, 6.5 * FIGURE_DPR, 0, Math.PI * 2);
        context.stroke();
      }
    });
  }

  function setSinging(index: number, count: number): void {
    songState.hidden = false;
    songState.classList.toggle('is-singing', index >= 0);
    songState.textContent = index >= 0 ? `PHRASE ${index + 1} / ${count}` : words.songIdle;
    paintFigure(index);
  }

  // The figure sings: phrase after phrase, each at its golden-angle
  // station — moved across the field by the station's place in the void,
  // softer at the rim. Sequential by design: one phrase at a time.
  function playSong(phrases: ParsedPhrase[]): void {
    const current = ring;
    if (current === null) throw new Error('the song plays without its ring');
    songAlive = true;
    let atMs = 0;
    phrases.forEach((phrase, p) => {
      const station = starAt(p, phrases.length, current.id);
      const loudness = 1.25 * (0.85 - 0.3 * ((station.y + 1) / 2));
      const place = () => ({ x: station.x * 0.06, z: station.y * 0.06, loudness });
      const index = p;
      later(() => {
        if (!songAlive) return;
        setSinging(index, phrases.length);
        playPhrase(phrase, place);
      }, atMs);
      atMs += spanOf(phrase) + SONG_PHRASE_GAP_MS;
    });
    later(() => {
      if (songAlive) setSinging(-1, phrases.length);
    }, atMs);
  }

  function phrasesOf(target: CorpseRing): ParsedPhrase[] | null {
    const lines = store.read(target.id);
    if (lines === null) return null;
    // A song is known by its first line: a sealed note phrase, not text.
    const parsed = lines.map((line) => parsePhrase(line.text));
    return parsed.length > 0 && parsed.every((phrase) => phrase !== null) ? parsed : null;
  }

  function openReading(target: CorpseRing): void {
    // Gone with the moon — unless THIS traveller kept it: the reliquaire
    // re-reads locally (store.read merges the kept ones).
    const lines = store.read(target.id);
    if (lines === null) return;
    close();
    which = 'read';
    ring = target;
    const phrases = phrasesOf(target);
    const song = phrases !== null;
    const instant = wantsReducedMotion();
    readName.textContent = song ? words.closedSong : words.closedPoem;
    linesRoot.replaceChildren();
    if (!song) {
      lines.forEach((line) => {
        const node = document.createElement('p');
        node.className = 'ring-line';
        node.textContent = line.text;
        node.style.color = `rgba(244, 244, 246, ${(0.55 + 0.4 * (1 - line.number / lines.length)).toFixed(3)})`;
        linesRoot.appendChild(node);
        // The poem emerges line after line, over 2400 ms.
        const threshold = clamp(1 - line.number / (lines.length + 1), 0.15, 1);
        if (instant) {
          node.classList.add('is-in');
          return;
        }
        const timer = window.setTimeout(() => {
          fadeTimers.delete(timer);
          node.classList.add('is-in');
        }, READING_FADE_MS * threshold);
        fadeTimers.add(timer);
      });
    }
    foot.textContent = song ? words.footSong : words.footPoem;
    replayButton.hidden = !song;
    songState.hidden = true;
    songState.classList.remove('is-singing');
    // A live-ether reading may be flagged for the guardian (V3.51); a
    // kept relic re-read from the reliquaire may not.
    reportButton.hidden = !store.reportable(target.id);
    reportButton.textContent = reports.poemDoor;
    keepButton.hidden = store.memory === null || store.memory.isKept(target.id);
    keepAck.hidden = true;
    keepAck.textContent = '';
    // The read outlives the session — a memory, not a burn.
    if (store.memory !== null) store.memory.markRead(target.id);
    show(reading);
    paintFigure(-1);
    if (song) {
      songState.hidden = false;
      songState.textContent = words.songIdle;
      later(() => playSong(phrases), SONG_FIRST_DELAY_MS);
    }
  }

  replayButton.onclick = () => {
    if (ring === null) return;
    const phrases = phrasesOf(ring);
    if (phrases === null) return;
    // The song in the air dies first; the replay lets its tail go.
    still();
    later(() => playSong(phrases), REPLAY_DELAY_MS);
  };

  // LE GARDER DANS MON CIEL: the reliquaire — everything needed to render
  // and re-read it locally, long after the moon takes the original back.
  keepButton.onclick = () => {
    if (ring === null || store.memory === null) return;
    const lines = store.read(ring.id);
    if (lines === null) return;
    const released = store.keep({
      id: ring.id,
      kind: 'constellation',
      x: ring.seed.x,
      y: ring.seed.y,
      texts: lines.map((line) => line.text),
      target: lines.length,
      keptAt: Date.now(),
      curatedBy: null,
    });
    keepButton.hidden = true;
    keepAck.hidden = false;
    keepAck.textContent = released === null ? words.kept : words.keptReleased;
  };

  readBack.onclick = close;

  // SIGNALER CE POÈME (constellation_sheets.dart, _reportArtifact): the
  // quiet civic gesture — the closed poem is the only user content the
  // ether shows in clear to everyone; the guardian reads it, never a
  // name. One report per hand.
  reportButton.onclick = async () => {
    if (ring === null || reporting || which !== 'read') return;
    reporting = true;
    reportButton.textContent = reports.sending;
    const reason = await guards.choose({
      title: reports.poemTitle,
      body: reports.poemBody,
      choices: reportReasons(speak),
      cancelLabel: reports.cancel,
    });
    reporting = false;
    reportButton.textContent = reports.poemDoor;
    // The reading may have left while the question stood.
    if (which !== 'read' || ring === null) return;
    if (typeof reason !== 'string') return;
    let recorded: boolean;
    try {
      recorded = store.report(ring.id);
    } catch (error) {
      hud.machineWhisper(reportRefusalMessage(error));
      return;
    }
    hud.machineWhisper(recorded ? reports.poemFiled : reports.poemAlready);
  };

  // A tap on a ring: closed, it is read — an artifact, by anyone, again
  // and again; open, it takes a line (map_screen.dart, _onConstellationTap
  // — whose single pulse, themePick, the ritual's tap already gave).
  function touch(target: CorpseRing): void {
    if (target.state === 'CLOSED') {
      openReading(target);
      return;
    }
    // One line per stranger per corpse — and the OFFER never comes for
    // hands that already gave.
    if (store.memory !== null && store.memory.contributedTo(target.id)) {
      hud.machineWhisper(words.already);
      return;
    }
    openContribute(target);
  }

  // The rings explain themselves once (map_screen.dart, the corpse guide)
  // — then the sky stays quiet about them forever. Resolves when the
  // traveller touches.
  function showGuide(): Promise<void> {
    return new Promise((resolve) => {
      let open = true;
      const done = (): void => {
        if (!open) return;
        open = false;
        guide.hidden = true;
        guide.onpointerdown = null;
        guideEnter.onclick = null;
        root.classList.remove('is-aube');
        try {
          storage.setItem(GUIDE_KEY, '1');
        } catch {
          // Not kept: it will show again.
        }
        resolve();
      };
      guide.onpointerdown = done;
      guideEnter.onclick = done;
      // The sky's furniture waits while the guide speaks.
      root.classList.add('is-aube');
      guide.hidden = false;
    });
  }

  function hasSeenGuide(): boolean {
    try {
      return storage.getItem(GUIDE_KEY) === '1';
    } catch {
      return false;
    }
  }

  return {
    openSeed,
    openContribute,
    openReading,
    touch,
    close,
    showGuide,
    hasSeenGuide,
    get open(): boolean {
      return which !== null;
    },
    // Échap: the sheet goes, the song with it.
    escape(): boolean {
      if (which === null) return false;
      close();
      return true;
    },
  };
}
