// The Exquisite Corpse's sheets (corpse_screen.dart,
// constellation_sheets.dart): sowing a ring, giving a blind line — or a
// phrase of notes played on the pad — and reading the closed artifact.
// The measure is told before the hand writes: nobody seals a corpse, it
// fills, it closes. The guards of the Mirror stand here too (poem lines
// only — a song is notes, anonymous by construction).
//
// The ether is the repository's (repository.ts), and every door asks its
// truth before the hand moves: the peek says whether a ring still takes
// a line, the ether says whether these hands already gave, the reading
// opens on this device what the ether hands back sealed.
//
// LE SALON (corpse_screen.dart, V3.19): the sower chooses WHO the ring
// waits for — the void, or a salon. A salon ring is sown behind a door
// (`invited`): the anchor is held from the drop and the first line is
// given behind the door, by the salons' own hand (salons.ts), then the
// link — once. A line given behind a door presents its key: the claim IS
// the contribution.

import { PENTATONIC, type AudioEngine } from '../audio/audio';
import type { KenosPulse } from '../app/haptics';
import { PII_WARNING, CARE_MOMENT, HELP_LINES, carriesIdentity, careThemes } from '../guards/care';
import {
  GENRES,
  GUIDE_KEY,
  LINE_MAX,
  PHRASE_MAX_NOTES,
  HOLD_DEFAULT_MS,
  encodePhrase,
  noteForY,
  parsePhrase,
  starAt,
  ringOf,
  type CorpseRing,
  type Genre,
  type ParsedPhrase,
  type RingStore,
} from './corpse';
import { contributeRefusalMessage, isCorpseRefusal, reportRefusalMessage, seedRefusalMessage } from './wire';
import type { ContributeResult, ConstellationRepository, CorpseLine, SeededConstellation } from './repository';
import type { ConstellationSync } from './sync';
import { ETHER_VOICES } from '../ether/wire';
import { liftOf } from '../audio/symphony';
import { scaleOctaves } from '../audio/note-name';
import { setNoteName } from '../app/note-label';
import {
  breathCount,
  breathOf,
  clockAfterRemoval,
  cursorAt,
  draftPhrase,
  groupSpanMs,
  livePhrase,
  phraseSlots,
  songSlots,
  withTap,
  withoutLast,
  type BreathLine,
  type PadTap,
} from './breath';
import { resolveResting, type Vec2 } from '../sky/laws';
import { PALETTE } from '../sky/tokens';
import { REPORT_REASONS, reportReasons, reportWords } from '../guards/report';
import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import type { Guards } from '../guards/guards';
import type { Hud } from '../app/hud';
import type { TravelRig } from '../sky/rig';
import type { WaveVoice } from '../audio/instruments';

const DAY_MS = 24 * 3600 * 1000;
const OPEN_TTL_DAYS = 7;
// corpse_screen.dart, _drop: the seed wanders ±0.06 around the eye, in
// the widened sky's country.
const SEED_WANDER = 0.12;
const SEED_FIELD = 0.55;
// The composer's pad: a touch is heard at once, held a moment.
const PAD_TAP_HOLD_MS = 700;
// The reading: the poem emerges over 2400 ms; a song waits 700 ms, then
// plays its phrases in sequence, 600 ms of air between two.
const READING_FADE_MS = 2400;
const SONG_FIRST_DELAY_MS = 700;
const SONG_PHRASE_GAP_MS = 600;
// REJOUER LA CHANSON: the voices of the song before are let go first.
const REPLAY_DELAY_MS = 200;
// The line of breath's clock: the last note's segment grows forty times a
// second — five, calm, under a reduced motion. A ninth touch, refused, is
// told by the count breathing once.
const LIVE_FRAME_MS = 40;
const LIVE_STEP_MS = 200;
const NUDGE_MS = 900;
// A song armed waits its delay, and this grace, before its line gives up.
const SONG_ARMED_GRACE_MS = 1500;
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
  closureLine: 'Refermé, il t’attend — lisible autant de fois que tu voudras.\nL’orbite ember le garde, le souffle en connaît le chemin.',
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

// What a line given to a ring answers, as the sheet reads it.
export interface GivenLine {
  readonly count: number;
  // The ether closed the ring with this line: count reached the target
  // (constellation_sheets.dart, _acknowledge).
  readonly closed: boolean;
}

// Who the ring waits for (corpse_screen.dart, CorpseAudience): the void —
// any drifting stranger — or a salon, chosen guests behind a shareable link.
export type Audience = 'ether' | 'salon';

// LE SALON: a line given behind a door presents its key — the claim IS the
// contribution (constellation_sheets.dart, showContributeSheet).
export interface ContributeDoor {
  readonly inviteToken: string;
  // Told once, when the sheet has gone: whether the line was given, or
  // the hand kept its silence (map_screen.dart, _corpseSeeded;
  // salon_claim_screen.dart, _poseLine).
  readonly onLeft?: ((given: boolean) => void) | undefined;
}

// The sowing sheet's words, by audience (corpse_screen.dart): the salon
// was never translated — French, in both voices.
const AUDIENCE_WORDS: Readonly<Record<Audience, { name: string; title: string; tale: string; hint: string }>> = Object.freeze({
  ether: {
    name: 'CONSTELLATION',
    title: 'Un poème à l’aveugle',
    tale: 'Des inconnus y écriront une ligne chacun,\nchacun voyant seulement la ligne qui le précède — ou une phrase de notes, au rythme des doigts qui la jouent.\nRefermé, le poème devient un artefact : lisible par tous.',
    hint: 'L’ANNEAU NAÎTRA PRÈS DE LÀ OÙ REPOSE TON REGARD',
  },
  salon: {
    name: 'LE SALON',
    title: 'Un poème à l’aveugle,\nentre invités',
    tale: 'Des invités y écriront une ligne chacun,\nchacun voyant seulement la ligne qui le\nprécède. L’anneau restera caché tant que\nle poème se fait — refermé, il rejoindra\nl’éther : lisible par tous.',
    hint: 'L’ANNEAU NAÎTRA CACHÉ — TU RECEVRAS LE LIEN À PARTAGER',
  },
});

// What the sheets take from the page: the ether's repository and the
// rings the page holds, the device's storage, the sound and the guards,
// the hud and the rig, the hand's haptics and motion wish — and what a
// given line answers with.
export interface CorpseSheetsOptions {
  readonly repository: ConstellationRepository;
  readonly store: RingStore;
  // The breath that lands the ether's truth: asked again after a drop
  // and after a line, as the Dart reloads its rings.
  readonly sync: ConstellationSync;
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
  readonly onGiven?: ((ring: CorpseRing, given: GivenLine) => void) | undefined;
  // LE SALON: a ring sown behind a door (map_screen.dart, _corpseSeeded)
  // — the anchor is held from the drop, the first line is given behind
  // the door, then the link, once. The page's hand (salons.ts); absent,
  // no ring can be sown in a salon.
  readonly onSalonSeeded?: ((seeded: SeededConstellation, at: Vec2) => void) | undefined;
}

// One touch on the composer's pad lives in breath.ts, with the draft it
// makes — re-exported here, where the sheets always found it.
export type { PadTap } from './breath';

// The sheets' doors: sowing, the blind line, the reading — plus the
// one-time guide and Échap.
export interface CorpseSheets {
  openSeed(): void;
  // A line behind a door (`door`): the key is presented at the peek and
  // at the line, and the page is told when the sheet is left.
  openContribute(target: CorpseRing, door?: ContributeDoor): void;
  openReading(target: CorpseRing): Promise<void>;
  // A tap on a ring: closed, it is read; open, it takes a line — unless
  // these hands already gave.
  touch(target: CorpseRing): Promise<void>;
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
  const count = ring.lineCount;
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
  { repository, store, sync, storage, audio, guards, hud, rig, pulse, wantsReducedMotion, speak = FRENCH_SPEAKER, onGiven, onSalonSeeded }: CorpseSheetsOptions,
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
  const composer = byId('ring-composer');
  const pad = byId('ring-pad');
  const padNote = byId('ring-pad-note');
  const thread = byId('ring-thread');
  const breath = byId('ring-breath');
  const count = byId('ring-count');
  const phraseActs = byId('ring-phrase-acts');
  const hearButton = byId<HTMLButtonElement>('ring-hear');
  const undoButton = byId<HTMLButtonElement>('ring-undo');
  const eraseButton = byId<HTMLButtonElement>('ring-erase');
  const lineInput = byId<HTMLInputElement>('ring-line');
  const lineCount = byId('ring-line-count');
  const giveButton = byId<HTMLButtonElement>('ring-give');
  const previousBreath = byId('ring-previous-breath');
  const silenceButton = byId<HTMLButtonElement>('ring-silence');
  const reading = byId('ring-read');
  const readName = byId('ring-read-name');
  const figure = byId<HTMLCanvasElement>('ring-figure');
  const songState = byId('ring-song-state');
  const songBreath = byId('ring-song-breath');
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
  // ── LE SALON: who the ring waits for ────────────────────────────────
  const sowName = byId('sow-name');
  const sowTitle = byId('sow-title');
  const sowTale = byId('sow-tale');
  const sowHint = byId('sow-hint');
  const audienceChoices = [...sow.querySelectorAll<HTMLButtonElement>('[data-audience]')];
  const audienceOf = (choice: HTMLButtonElement): Audience => choice.dataset.audience === 'salon' ? 'salon' : 'ether';
  // The sheet opens on the void, as the Dart's screen does (a new State
  // each time its route opens).
  let audience: Audience = 'ether';
  // The door a line is given behind, while the sheet stands.
  let door: ContributeDoor | null = null;

  // The sheet dresses itself for its audience (corpse_screen.dart, build).
  function dressAudience(): void {
    const words = AUDIENCE_WORDS[audience];
    sow.classList.toggle('is-salon', audience === 'salon');
    sowName.textContent = words.name;
    sowTitle.textContent = words.title;
    sowTale.textContent = words.tale;
    sowHint.textContent = words.hint;
    for (const choice of audienceChoices) {
      const on = audienceOf(choice) === audience;
      choice.classList.toggle('is-on', on);
      choice.setAttribute('aria-checked', on ? 'true' : 'false');
    }
  }

  for (const choice of audienceChoices) {
    // Without the salons' hand, no ring can be sown in a salon: the door
    // stays closed, and says so.
    if (audienceOf(choice) === 'salon' && onSalonSeeded === undefined) {
      choice.disabled = true;
      choice.title = 'Les salons ne sont pas portés dans cette page';
      continue;
    }
    choice.onclick = () => {
      if (sowing || audienceOf(choice) === audience) return;
      audience = audienceOf(choice);
      dressAudience();
    };
  }
  // ── End of the salon ────────────────────────────────────────────────

  let which: 'sow' | 'write' | 'read' | null = null;
  let ring: CorpseRing | null = null;
  // The lines of the artifact being read — opened on this device.
  let readLines: readonly CorpseLine[] = [];
  // The tail the peek showed, and whether the door has spoken yet.
  let previous: CorpseLine | null = null;
  let peeked = false;
  let deadText = '';
  let sowing = false;
  let sending = false;
  let reporting = false;
  let identityOk = false;
  let careOk = false;
  // The composer's draft: every touch, its note and its instant.
  let taps: readonly PadTap[] = [];
  let clockStartMs = 0;
  // A listening under way — the draft's own, or the phrase that precedes:
  // the band its cursor crosses, the instant it began, the button that
  // stops it, and whether the pad's notes swell with it.
  let listening: { readonly band: HTMLElement; readonly line: BreathLine; readonly button: HTMLButtonElement; readonly word: string; readonly onPad: boolean; startedAtMs: number; steppedAt: number } | null = null;
  // The song read from a closed ring: its line under the figure, when the
  // line was armed, and when the song itself began — its clock is the
  // song's, never a guess beside it.
  let songLine: BreathLine | null = null;
  let songArmedAtMs: number | null = null;
  let songArmedWaitMs = 0;
  let songStartedAtMs: number | null = null;
  let songSteppedAt = -1;
  // The line's own clock: a frame while something must move — the breath
  // of a note still held, a cursor crossing a band.
  let frame = 0;
  let lastLiveMs = 0;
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
    shut('left');
  }

  // The sheet goes — by the line given, or by the hand that kept its
  // silence — and the door it stood behind is told once.
  function shut(how: 'given' | 'left'): void {
    const behind = door;
    door = null;
    if (which === null) {
      behind?.onLeft?.(false);
      return;
    }
    still();
    for (const timer of fadeTimers) clearTimeout(timer);
    fadeTimers.clear();
    restComposer();
    if (ring !== null) store.release(ring.id);
    sow.classList.remove('is-open');
    write.classList.remove('is-open');
    reading.classList.remove('is-open');
    root.classList.remove('is-corpse');
    which = null;
    ring = null;
    readLines = [];
    previous = null;
    taps = [];
    clockStartMs = 0;
    lineInput.value = '';
    behind?.onLeft?.(how === 'given');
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
    audience = 'ether';
    dressAudience();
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
    const sownIn = audience;
    // The seed is sealed, then it leaves (corpse_screen.dart, _drop).
    pulse('seal');
    try {
      // Serene real estate (V3.12c): the corpse never rests upon the
      // throat, the lanes, the beacon — nor on another corpse already
      // drifting out there. V3.77: seeds may fall past the old square.
      const at = resolveResting(
        {
          x: clamp(rig.x + (Math.random() - 0.5) * SEED_WANDER, -SEED_FIELD, 1 + SEED_FIELD),
          y: clamp(rig.y + (Math.random() - 0.5) * SEED_WANDER, -SEED_FIELD, 1 + SEED_FIELD),
        },
        store.shown().map((other) => other.seed),
      );
      const seeded = await repository.seed({ x: at.x, y: at.y, kind, invited: sownIn === 'salon' });
      store.markSown(seeded.meta.id);
      audio.bell('send');
      pulse('launch');
      if (seeded.inviteToken !== null) {
        // LE SALON: the door is held from the very drop — even a sower who
        // closes both sheets without copying the link keeps their ember
        // anchor, and the door with it. The first line is given behind
        // the door, then the link — once (map_screen.dart, _corpseSeeded).
        onSalonSeeded?.(seeded, at);
        return;
      }
      // The ether's whole truth about the fresh ring (the server picks a
      // random target): it comes back with the landing — then the
      // contribution sheet opens, just after the seed (map_screen.dart).
      const landed = await sync.refresh();
      const fresh = landed === null ? null : store.ringById(seeded.meta.id);
      openContribute(fresh ?? ringOf(seeded.meta, at, true));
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

  sowPoem.onclick = () => void drop(GENRES.POEM);
  sowSong.onclick = () => void drop(GENRES.MELODY);
  byId('sow-renounce').onclick = close;

  // ── The composer's pad ───────────────────────────────────────────────
  // Tap the void: the height is the note, the time is the finger's own
  // rhythm. The dot lands exactly where the finger fell; a hairline joins
  // the touches in played order. The pad is an instrument: each octave
  // named beside its DO, the void's faintest grid under the hand, the
  // note just played written in its corner until the next touch — and
  // under it the line of breath, what will be heard: every note a segment
  // as long as its hold, the last one growing until the next touch.

  const draft = (): ParsedPhrase | null => draftPhrase(taps);

  // The hue of a note by its time in its phrase (kenos_wave.dart: the
  // band it is born in) — the dot, the segment, the instrument.
  const hueAt = (atMs: number, spanMs: number): string => HUE_CSS[hueOf(timeX(atMs, spanMs))]!;

  // A phrase's span as playPhrase reads it: to its last onset, a single
  // note's at least a default hold.
  function spanOfHolds(holds: readonly number[]): number {
    let last = 0;
    for (let i = 0; i < holds.length - 1; i += 1) last += holds[i]!;
    return Math.max(last, HOLD_DEFAULT_MS);
  }

  // The pad dressed once: the DO of each octave beside its row — the top
  // crystalline, the bottom heavy.
  for (const octave of scaleOctaves()) {
    const label = document.createElement('span');
    label.className = 'pad-octave';
    setNoteName(label, octave.note);
    label.style.top = `${(((PENTATONIC.length - 1 - octave.note) / PENTATONIC.length) * 100).toFixed(2)}%`;
    pad.appendChild(label);
  }

  function renderPad(): void {
    for (const dot of pad.querySelectorAll('.pad-dot')) dot.remove();
    thread.replaceChildren();
    const phrase = draft();
    pad.classList.toggle('has-notes', phrase !== null);
    if (phrase === null) return;
    const spanMs = spanOfHolds(phrase.holds);
    const points: string[] = [];
    taps.forEach((tap, i) => {
      const left = `${(tap.x * 100).toFixed(2)}`;
      const top = `${(tap.y * 100).toFixed(2)}`;
      points.push(`${left},${top}`);
      const hue = hueAt(tap.atMs, spanMs);
      // Later notes breathe brighter (the Dart's own ramp), each on the
      // hue of its time; its rank written inside.
      const breath = Math.round((0.45 + (0.55 * (i + 1)) / PHRASE_MAX_NOTES) * 100);
      const dot = document.createElement('span');
      dot.className = 'pad-dot';
      dot.style.left = `${left}%`;
      dot.style.top = `${top}%`;
      dot.style.background = `color-mix(in srgb, ${hue} ${breath}%, transparent)`;
      dot.style.setProperty('--hue', hue);
      dot.textContent = String(i + 1);
      if (i === taps.length - 1) dot.classList.add('is-last');
      pad.appendChild(dot);
    });
    if (points.length >= 2) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      line.setAttribute('points', points.join(' '));
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      thread.appendChild(line);
    }
  }

  // A light wave at the finger — nothing under a reduced motion.
  function ripple(x: number, y: number, hue: string): void {
    for (const old of pad.querySelectorAll('.pad-ripple')) old.remove();
    if (wantsReducedMotion()) return;
    const wave = document.createElement('span');
    wave.className = 'pad-ripple';
    wave.style.left = `${(x * 100).toFixed(2)}%`;
    wave.style.top = `${(y * 100).toFixed(2)}%`;
    wave.style.borderColor = hue;
    wave.addEventListener('animationend', () => wave.remove(), { once: true });
    pad.appendChild(wave);
  }

  // A word said softly: the line breathes once.
  function nudge(node: HTMLElement): void {
    if (wantsReducedMotion()) return;
    node.classList.remove('is-nudged');
    window.requestAnimationFrame(() => node.classList.add('is-nudged'));
    const timer = window.setTimeout(() => {
      fadeTimers.delete(timer);
      node.classList.remove('is-nudged');
    }, NUDGE_MS);
    fadeTimers.add(timer);
  }

  // ── The line of breath (breath.ts) ───────────────────────────────────
  // Every note a segment as wide as its hold, in the hue of its time in
  // its phrase; a cursor crosses the band while it is heard.

  const EMPTY_LINE: BreathLine = Object.freeze({ totalMs: 0, segments: Object.freeze([]) });

  function renderBreath(band: HTMLElement, line: BreathLine): void {
    const nodes = [...band.querySelectorAll<HTMLElement>('.breath-note')];
    while (nodes.length < line.segments.length) {
      const node = document.createElement('span');
      node.className = 'breath-note';
      band.insertBefore(node, band.querySelector('.breath-cursor'));
      nodes.push(node);
    }
    while (nodes.length > line.segments.length) nodes.pop()!.remove();
    line.segments.forEach((segment, index) => {
      const node = nodes[index]!;
      // The segment takes its share of the band: the cursor's place (the
      // same share) is its true edge.
      node.style.width = `${((segment.to - segment.from) * 100).toFixed(3)}%`;
      node.dataset.group = String(segment.group);
      node.style.setProperty('--hue', hueAt(segment.sinceMs, groupSpanMs(line, segment.group)));
    });
  }

  // The cursor of a listening on its band — or gone.
  function moveCursor(band: HTMLElement, x: number | null): void {
    const cursor = band.querySelector<HTMLElement>('.breath-cursor');
    if (x === null) {
      cursor?.remove();
      return;
    }
    if (cursor === null) {
      const made = document.createElement('span');
      made.className = 'breath-cursor';
      band.appendChild(made);
      made.style.left = `${(x * 100).toFixed(2)}%`;
      return;
    }
    cursor.style.left = `${(x * 100).toFixed(2)}%`;
  }

  // A listening under way: the band it crosses, the hand that stops it.
  const HEAR_WORD = 'Écouter ma phrase';
  const LISTEN_WORD = 'Écouter';
  const STOP_WORD = 'Arrêter';

  function startListening(band: HTMLElement, line: BreathLine, phrase: ParsedPhrase, button: HTMLButtonElement, word: string, onPad: boolean): void {
    stopListening();
    renderBreath(band, line);
    playPhrase(phrase, sweep);
    listening = { band, line, button, word, onPad, startedAtMs: performance.now(), steppedAt: -1 };
    band.classList.add('is-listening');
    button.textContent = STOP_WORD;
    refreshGive();
    wake();
  }

  function stopListening(): void {
    const was = listening;
    listening = null;
    // The voices in the air go first: one phrase at a time.
    still();
    if (was === null) return;
    was.band.classList.remove('is-listening');
    moveCursor(was.band, null);
    lightIndex(was.band, -1);
    if (was.onPad) setSounding(-1);
    was.button.textContent = was.word;
    refreshGive();
  }

  // The note that sounds swells on the pad; -1, none.
  let sounding = -1;
  function setSounding(index: number): void {
    if (index === sounding) return;
    sounding = index;
    pad.querySelectorAll('.pad-dot').forEach((dot, i) => dot.classList.toggle('is-sounding', i === index));
  }

  // The phrase that sounds lights its notes on the song's line.
  function lightPhrase(index: number): void {
    songBreath.querySelectorAll<HTMLElement>('.breath-note').forEach((node) => {
      node.classList.toggle('is-sounding', index >= 0 && node.dataset.group === String(index));
    });
  }

  // On a phrase's own line, the note that sounds.
  function lightIndex(band: HTMLElement, index: number): void {
    band.querySelectorAll('.breath-note').forEach((node, i) => node.classList.toggle('is-sounding', i === index));
  }

  // The composer at rest: no frame, no listening, no cursor, the hands'
  // words put back.
  function restComposer(): void {
    window.cancelAnimationFrame(frame);
    frame = 0;
    listening = null;
    songLine = null;
    songArmedAtMs = null;
    songStartedAtMs = null;
    hearButton.textContent = HEAR_WORD;
    listenButton.textContent = LISTEN_WORD;
    for (const old of pad.querySelectorAll('.pad-ripple')) old.remove();
    moveCursor(songBreath, null);
    lightPhrase(-1);
  }

  // The line's clock: a frame while a note still grows, a cursor crosses
  // or a song travels — asleep the rest of the time.
  function wake(): void {
    if (frame === 0) frame = window.requestAnimationFrame(beat);
  }

  function beat(): void {
    frame = 0;
    const nowMs = performance.now();
    let again = false;
    if (listening !== null) again = tickListening(nowMs) || again;
    if (songLine !== null) again = tickSong(nowMs) || again;
    if (which === 'write' && listening === null && taps.length > 0) again = tickLive(nowMs) || again;
    if (again) wake();
  }

  // The note still under the finger grows its segment: forty times a
  // second, and calm under a reduced motion — a step five times a second.
  function tickLive(nowMs: number): boolean {
    if (nowMs - lastLiveMs < (wantsReducedMotion() ? LIVE_STEP_MS : LIVE_FRAME_MS)) return true;
    lastLiveMs = nowMs;
    const live = livePhrase(taps, nowMs - clockStartMs);
    if (live === null) return false;
    const line = breathOf(phraseSlots(live));
    renderBreath(breath, line);
    count.textContent = breathCount(live.notes.length, line.totalMs);
    return true;
  }

  // The listening: the cursor travels the band and the note that sounds
  // swells on the pad — under a reduced motion, the cursor steps from
  // note to note, without animation.
  function tickListening(nowMs: number): boolean {
    const ear = listening;
    if (ear === null) return false;
    const elapsedMs = nowMs - ear.startedAtMs;
    if (!songAlive || elapsedMs >= ear.line.totalMs) {
      stopListening();
      return false;
    }
    const cursor = cursorAt(ear.line, elapsedMs);
    if (wantsReducedMotion()) {
      if (cursor.segment !== null && cursor.segment.onsetMs !== ear.steppedAt) {
        ear.steppedAt = cursor.segment.onsetMs;
        moveCursor(ear.band, cursor.segment.from);
      }
    } else {
      moveCursor(ear.band, cursor.x);
    }
    const heard = cursor.segment === null ? -1 : ear.line.segments.indexOf(cursor.segment);
    lightIndex(ear.band, heard);
    if (ear.onPad) setSounding(heard);
    return true;
  }

  // The composer's whole state after the hand moved: the line of what
  // will be heard, the count beside it, the hands.
  function refreshComposer(): void {
    const phrase = draft();
    const empty = phrase === null;
    hearButton.disabled = empty;
    undoButton.disabled = empty;
    eraseButton.disabled = empty;
    // While the draft itself is heard, its band is the listening's.
    if (listening === null || listening.band !== breath) {
      if (phrase === null) {
        renderBreath(breath, EMPTY_LINE);
        count.textContent = '';
      } else {
        const line = breathOf(phraseSlots(livePhrase(taps, performance.now() - clockStartMs) ?? phrase));
        renderBreath(breath, line);
        count.textContent = breathCount(phrase.notes.length, line.totalMs);
      }
    }
    refreshGive();
  }

  pad.addEventListener('pointerdown', (event) => {
    if (taps.length >= PHRASE_MAX_NOTES) {
      // The law (NotePhrase.maxNotes), refused softly: the count beside
      // the band already says the maximum — it breathes once more.
      nudge(count);
      return;
    }
    event.preventDefault();
    const wallMs = performance.now();
    if (taps.length === 0) clockStartMs = wallMs;
    const box = pad.getBoundingClientRect();
    const x = clamp((event.clientX - box.left) / box.width, 0, 1);
    const y = clamp((event.clientY - box.top) / box.height, 0, 1);
    const note = noteForY(y);
    const added = withTap(taps, { note, atMs: wallMs - clockStartMs, x, y });
    if (added === null) return;
    // A re-listening ends the phrase before it: one phrase at a time.
    stopListening();
    taps = added;
    const hue = HUE_CSS[hueOf(x)]!;
    setNoteName(padNote, note);
    padNote.style.color = hue;
    // A touch is heard at once, held a moment. No haptic on a note: the
    // product's pad keeps the hand silent here (corpse_screen.dart pulses
    // seal and launch alone) — the sound is the whole answer.
    sound(note, PAD_TAP_HOLD_MS, { x: 0, z: 0, loudness: 1, timbre: HUE_TIMBRE[hueOf(x)]! });
    renderPad();
    ripple(x, y, hue);
    lastLiveMs = 0;
    refreshComposer();
    wake();
  });

  function clearPad(): void {
    stopListening();
    taps = [];
    clockStartMs = 0;
    padNote.textContent = '';
    renderPad();
    refreshComposer();
  }

  // « Retirer la dernière »: the last note leaves, the others keep their
  // place and their rhythm; the clock starts again from the note that now
  // ends the phrase (breath.ts).
  function undoLast(): void {
    if (taps.length === 0) return;
    stopListening();
    taps = withoutLast(taps);
    clockStartMs = clockAfterRemoval(taps, performance.now());
    const last = taps[taps.length - 1];
    setNoteName(padNote, last === undefined ? null : last.note);
    renderPad();
    lastLiveMs = 0;
    refreshComposer();
    wake();
  }

  function hearDraft(): void {
    const phrase = draft();
    if (phrase === null) return;
    startListening(breath, breathOf(phraseSlots(phrase)), phrase, hearButton, HEAR_WORD, true);
  }

  // The hand plays the phrase — and stops it while it plays.
  hearButton.onclick = () => {
    if (listening !== null && listening.button === hearButton) stopListening();
    else hearDraft();
  };
  undoButton.onclick = undoLast;
  eraseButton.onclick = clearPad;

  function refreshGive(): void {
    if (which !== 'write' || ring === null) return;
    const song = isSong();
    const empty = song ? taps.length === 0 : lineInput.value.trim() === '';
    // The void gives nothing to the void: an empty line never leaves — and
    // nothing leaves while a phrase is heard.
    const shut = sending || empty || deadText !== '' || listening !== null;
    giveButton.disabled = shut;
    giveButton.setAttribute('aria-disabled', String(shut));
    giveButton.textContent = sending ? 'Don…' : song ? 'Donner la phrase' : 'Donner la ligne';
    // The line's measure, as the Dart's field counts it (maxLength 140).
    lineCount.textContent = `${lineInput.value.length}/${LINE_MAX}`;
  }

  lineInput.addEventListener('input', refreshGive);

  // ── Giving a line, to the blind ──────────────────────────────────────

  // What the door says once the ether has spoken (constellation_sheets.
  // dart, build): the tail, or the first line's invitation — or the
  // truth instead of a keyboard, when the ring is gone, closed or locked.
  function renderDoor(): void {
    const song = isSong();
    dead.hidden = deadText === '';
    deadReason.textContent = deadText;
    live.hidden = deadText !== '';
    silenceButton.hidden = deadText !== '';
    const hasPrevious = previous !== null;
    previousLabel.hidden = !hasPrevious;
    previousText.hidden = !hasPrevious || song;
    listenButton.hidden = !hasPrevious || !song;
    firstLine.hidden = hasPrevious || deadText !== '' || !peeked;
    if (hasPrevious) {
      previousLabel.textContent = song ? 'LA PHRASE QUI PRÉCÈDE' : 'LA LIGNE QUI PRÉCÈDE';
      if (!song) previousText.textContent = `«${previous?.text}»`;
    } else if (deadText === '' && peeked) {
      firstLine.textContent = song
        ? 'TU OUVRES LA CHANSON — LA PREMIÈRE PHRASE EST À TOI.'
        : 'TU OUVRES LE POÈME — LA PREMIÈRE LIGNE EST À TOI.';
    }
    composer.hidden = !song;
    phraseActs.hidden = !song;
    lineInput.hidden = song;
    lineCount.hidden = song;
    // The phrase that precedes, seen as it will be heard: its line under
    // its name.
    const before = song && previous !== null ? parsePhrase(previous.text) : null;
    previousBreath.hidden = before === null;
    if (before !== null) renderBreath(previousBreath, breathOf(phraseSlots(before)));
    refreshGive();
  }

  function openContribute(target: CorpseRing, behind?: ContributeDoor): void {
    close();
    which = 'write';
    ring = target;
    door = behind ?? null;
    // While the sheet stands, the demo's ghosts keep away: the tail shown
    // must still be the last when the line is given.
    store.hold(ring.id);
    identityOk = false;
    careOk = false;
    sending = false;
    previous = null;
    peeked = false;
    deadText = '';
    const song = isSong();
    const t = Math.max(2, Math.min(7, ring.target));
    const drawn = Math.max(0, Math.min(ring.lineCount, t));
    // The measure (V3.46): where the poem stands, where it ends — a
    // station full for a line given, half for the one being written,
    // hollow for those still owed.
    measure.replaceChildren();
    for (let i = 0; i < t; i += 1) {
      const station = document.createElement('span');
      station.className = `station ${i < drawn ? 'is-drawn' : i === drawn ? 'is-now' : 'is-next'}`;
      measure.appendChild(station);
    }
    measureLine.textContent = song
      ? `PHRASE ${drawn + 1} SUR ${t} — LA DERNIÈRE REFERME LA CHANSON`
      : `LIGNE ${drawn + 1} SUR ${t} — LA DERNIÈRE REFERME LE POÈME`;
    stateLine.textContent = stateText(ring);
    countdown.textContent = ring.state === 'OPEN' ? countdownText(ring.createdAt, Date.now()) : '';
    taps = [];
    clockStartMs = 0;
    padNote.textContent = '';
    lineInput.value = '';
    renderPad();
    refreshComposer();
    renderDoor();
    show(write);
    if (!song) requestAnimationFrame(() => lineInput.focus());
    void peek();
  }

  // The classic rule, sonorous or written: one CONTINUES. The tail of
  // the poem shows itself before the line is given — never the whole.
  // The same ask is the door's truth: a KENOS_* refusal kills the offer
  // honestly (the ring is dead, closed or locked); anything else is the
  // sky being far — fail-open, the send will say its own truth.
  async function peek(): Promise<void> {
    const asked = ring;
    const key = door?.inviteToken;
    if (asked === null) return;
    let line: CorpseLine | null = null;
    let refused = '';
    try {
      line = await repository.peekPrevious(asked.id, key);
      if (asked.state !== 'OPEN') line = null;
    } catch (error) {
      if (isCorpseRefusal(error)) refused = contributeRefusalMessage(error);
    }
    // The sheet moved on while the ether answered.
    if (ring !== asked || which !== 'write') return;
    previous = line;
    peeked = true;
    if (refused === '' && asked.state !== 'OPEN') refused = 'LE POÈME S\'EST REFERMÉ AILLEURS.';
    deadText = refused;
    if (refused !== '') void sync.refresh();
    renderDoor();
  }

  // The phrase that precedes is heard as it will be continued — seen on
  // its line under its name; the hand plays it, and stops it.
  listenButton.onclick = () => {
    if (listening !== null && listening.button === listenButton) {
      stopListening();
      return;
    }
    const phrase = previous === null ? null : parsePhrase(previous.text);
    if (phrase === null) return;
    startListening(previousBreath, breathOf(phraseSlots(phrase)), phrase, listenButton, LISTEN_WORD, false);
  };

  async function give(): Promise<void> {
    if (sending || ring === null || deadText !== '') return;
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
    const key = door?.inviteToken;
    try {
      const result: ContributeResult = await repository.contribute({ id: given.id, text: payload, inviteToken: key });
      // One line per stranger per corpse, remembered: the sky will never
      // again OFFER composition to hands that already gave.
      if (store.memory !== null) store.memory.markContributed(given.id);
      // A line given is a seal (constellation_sheets.dart).
      pulse('seal');
      const closed = result.count >= given.target;
      hud.machineWhisper(givenWord(song, closed));
      if (onGiven !== undefined) onGiven(given, { count: result.count, closed });
      // The ether's truth settles on the sky (map_screen.dart).
      void sync.refresh();
      // The sheet goes last — and the door it stood behind is told, the
      // line given (constellation_sheets.dart: the ack, then the pop).
      shut('given');
    } catch (error) {
      sending = false;
      refreshGive();
      if (isCorpseRefusal(error)) {
        // The ether's truth becomes ours: when it says these hands already
        // gave, the memory learns it — the offer never returns.
        if (error.code === 'alreadyContributed' && store.memory !== null) store.memory.markContributed(given.id);
        // The writer deserves the ether's actual reason, never a shrug.
        hud.machineWhisper(contributeRefusalMessage(error));
        if (error.code === 'closed' || error.code === 'notFound') {
          void sync.refresh();
          // The sheet opens again on the ether's truth — behind the same
          // door, which is told only when this sheet is left for good.
          const behind = door ?? undefined;
          door = null;
          openContribute(store.ringById(given.id) ?? given, behind);
        }
      } else {
        // The sky is far: nothing was refused — said so, and the line
        // stays with its author.
        hud.machineWhisper(contributeRefusalMessage(error));
      }
    }
  }

  giveButton.onclick = () => void give();
  silenceButton.onclick = close;
  deadBack.onclick = close;
  lineInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void give();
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
    const lines = readLines;
    if (lines.length === 0) return;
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
    // The line under the figure starts with the song — the same instant.
    songStartedAtMs = performance.now();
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

  // A song is known by its first line: a sealed note phrase, not text.
  // Its line of breath under the figure (breath.ts): the cursor crosses
  // the phrases in order, each lighting as it sounds — stepped, without
  // animation, under a reduced motion.
  function startSongLine(phrases: ParsedPhrase[], delayMs: number): void {
    songLine = breathOf(songSlots(phrases, SONG_PHRASE_GAP_MS));
    // Armed: the song begins by its own timer — the line's clock will be
    // the song's own instant (playSong), never a guess beside it.
    songArmedAtMs = performance.now();
    songStartedAtMs = null;
    songSteppedAt = -1;
    renderBreath(songBreath, songLine);
    moveCursor(songBreath, null);
    lightPhrase(-1);
    wake();
    // The delay is the caller's own; it is only remembered for the wait.
    songArmedWaitMs = delayMs;
  }

  function tickSong(nowMs: number): boolean {
    const line = songLine;
    if (line === null) return false;
    if (!songAlive) {
      // Not begun yet: the cursor waits, a breath at most; a song stopped
      // before it began lets the line go.
      const armedAt = songArmedAtMs;
      if (songStartedAtMs === null && armedAt !== null && nowMs - armedAt < songArmedWaitMs + SONG_ARMED_GRACE_MS) return true;
      moveCursor(songBreath, null);
      lightPhrase(-1);
      return false;
    }
    const startedAt = songStartedAtMs;
    // Alive: its start is written the same instant — the next frame has it.
    if (startedAt === null) return true;
    const elapsedMs = nowMs - startedAt;
    if (elapsedMs >= line.totalMs) {
      moveCursor(songBreath, null);
      lightPhrase(-1);
      return false;
    }
    const cursor = cursorAt(line, elapsedMs);
    if (wantsReducedMotion()) {
      if (cursor.phrase !== null && cursor.phrase !== songSteppedAt) {
        songSteppedAt = cursor.phrase;
        moveCursor(songBreath, line.segments.find((segment) => segment.group === cursor.phrase)?.from ?? 0);
      }
    } else {
      moveCursor(songBreath, cursor.x);
    }
    lightPhrase(cursor.phrase ?? -1);
    return true;
  }

  function phrasesOf(lines: readonly CorpseLine[]): ParsedPhrase[] | null {
    const parsed = lines.map((line) => parsePhrase(line.text));
    return parsed.length > 0 && parsed.every((phrase) => phrase !== null) ? parsed : null;
  }

  // The artifact's lines, opened on this device. A kept relic re-reads
  // from the reliquaire and never asks the ether; gone with the moon, a
  // ring THIS traveller kept re-reads the same way (map_screen.dart,
  // _onConstellationTap).
  async function linesOf(target: CorpseRing): Promise<readonly CorpseLine[] | null> {
    const kept = store.memory?.keptById(target.id) ?? null;
    if (target.reliquary === true || kept !== null) {
      const texts = target.reliquary === true ? target.lines : (kept?.texts ?? []);
      return texts.map((text, index) => ({ number: index + 1, text }));
    }
    return repository.read(target.id);
  }

  let opening = false;
  async function openReading(target: CorpseRing): Promise<void> {
    // The ether is asked once: a second tap while the artifact travels
    // does not ask it twice.
    if (opening) return;
    opening = true;
    try {
      await readArtifact(target);
    } finally {
      opening = false;
    }
  }

  async function readArtifact(target: CorpseRing): Promise<void> {
    let lines: readonly CorpseLine[] | null = null;
    try {
      lines = await linesOf(target);
    } catch {
      // Only the sky being far throws: the reading waits, said once.
      hud.machineWhisper(ETHER_VOICES.unreachable);
      return;
    }
    if (lines === null || lines.length === 0) {
      // Gone with the moon: the sky tells the truth again.
      void sync.refresh();
      return;
    }
    close();
    which = 'read';
    ring = target;
    readLines = lines;
    const phrases = phrasesOf(lines);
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
    // A curated ring NAMES the poet: it never pretends strangers wrote
    // public-domain poetry (V3.14b).
    foot.textContent = target.curatedBy !== null
      ? `— ${target.curatedBy} —`
      : song ? words.footSong : words.footPoem;
    replayButton.hidden = !song;
    songBreath.hidden = !song;
    moveCursor(songBreath, null);
    lightPhrase(-1);
    songState.hidden = true;
    songState.classList.remove('is-singing');
    // A live-ether reading may be flagged for the guardian (V3.51); a
    // kept relic re-read from the reliquaire may not.
    const relic = target.reliquary === true;
    reportButton.hidden = relic;
    reportButton.textContent = reports.poemDoor;
    keepButton.hidden = store.memory === null || relic || store.memory.isKept(target.id);
    keepAck.hidden = true;
    keepAck.textContent = '';
    // The read outlives the session — a memory, not a burn.
    if (store.memory !== null) store.memory.markRead(target.id);
    show(reading);
    paintFigure(-1);
    if (song) {
      songState.hidden = false;
      songState.textContent = words.songIdle;
      startSongLine(phrases, SONG_FIRST_DELAY_MS);
      later(() => playSong(phrases), SONG_FIRST_DELAY_MS);
    }
  }

  replayButton.onclick = () => {
    if (ring === null) return;
    const phrases = phrasesOf(readLines);
    if (phrases === null) return;
    // The song in the air dies first; the replay lets its tail go.
    still();
    startSongLine(phrases, REPLAY_DELAY_MS);
    later(() => playSong(phrases), REPLAY_DELAY_MS);
  };

  // LE GARDER DANS MON CIEL: the reliquaire — everything needed to render
  // and re-read it locally, long after the moon takes the original back.
  keepButton.onclick = () => {
    if (ring === null || store.memory === null) return;
    const lines = readLines;
    if (lines.length === 0) return;
    const released = store.keep({
      id: ring.id,
      kind: 'constellation',
      x: ring.seed.x,
      y: ring.seed.y,
      texts: lines.map((line) => line.text),
      target: lines.length,
      keptAt: Date.now(),
      curatedBy: ring.curatedBy,
    });
    keepButton.hidden = true;
    keepAck.hidden = false;
    keepAck.textContent = released === null ? words.kept : words.keptReleased;
  };

  readBack.onclick = close;

  // SIGNALER CE POÈME (constellation_sheets.dart, _reportArtifact): the
  // quiet civic gesture — the closed poem is the only user content the
  // ether shows in clear to everyone; the guardian reads it, never a
  // name. One report per hand, a reason code, never a text.
  reportButton.onclick = async () => {
    if (ring === null || reporting || which !== 'read') return;
    reporting = true;
    reportButton.textContent = reports.sending;
    const chosen = await guards.choose({
      title: reports.poemTitle,
      body: reports.poemBody,
      choices: reportReasons(speak),
      cancelLabel: reports.cancel,
    });
    reporting = false;
    reportButton.textContent = reports.poemDoor;
    // The reading may have left while the question stood.
    if (which !== 'read' || ring === null || typeof chosen !== 'string') return;
    const reason = REPORT_REASONS.find((candidate) => candidate.value === chosen)?.value;
    if (reason === undefined) return;
    try {
      const recorded = await repository.report(ring.id, reason);
      hud.machineWhisper(recorded ? reports.poemFiled : reports.poemAlready);
    } catch (error) {
      hud.machineWhisper(reportRefusalMessage(error));
    }
  };

  // A tap on a ring: closed, it is read — an artifact, by anyone, again
  // and again; open, it takes a line (map_screen.dart, _onConstellationTap
  // — whose single pulse, themePick, the ritual's tap already gave).
  async function touch(target: CorpseRing): Promise<void> {
    if (target.state === 'CLOSED') {
      await openReading(target);
      return;
    }
    // One line per stranger per corpse — and the OFFER never comes for
    // hands that already gave. Two truths, in order: the device's memory
    // first (instant), then the ether itself (the only truth across
    // devices and sessions).
    const memory = store.memory;
    if (memory !== null && memory.contributedTo(target.id)) {
      hud.machineWhisper(words.already);
      return;
    }
    const etherSays = await repository.hasContributed(target.id);
    if (etherSays === true) {
      memory?.markContributed(target.id);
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
