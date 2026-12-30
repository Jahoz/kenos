import * as THREE from 'three';
import { careMoment, careThemes, carriesIdentity, helpLines, piiWarning } from '../guards/care';
import { reportReasons, reportWords } from '../guards/report';
import { DURATIONS, PALETTE } from '../sky/tokens';
import { driftLabel, echoPosition } from '../sky/laws';
import { holdRingRadiusPx } from './hold-ring';
import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import type { Echo, Vestige } from '../ether/echo';
import type { ConsumedEcho, EtherRepository } from '../ether/repository';
import { ETHER_VOICES, EtherError, etherFailure } from '../ether/wire';
import type { ReadScar } from '../state/read-scars';
import type { KenosPulse } from './haptics';
import type { Guards } from '../guards/guards';
import type { TravelRig } from '../sky/rig';

// The reading ritual — the product's own sheet (reveal_sheet.dart), phase
// by phase: the Mindful Hold, the single reading, then — on the ashes —
// the fate (V3.91): RELANCER (the phoenix), REPOSER (the trace offer) or
// REPARTIR SANS RIEN. What never burns — a vestige, a poem — and the
// signal of a reception open through the same hold.
//
// Before a trace drifts in clear, the two guards of the device stand
// (V3.88): the anonymity look, then the care moment — WARN, never block.
// And under the reading, the reader's SIGNALER: contentless, one per
// hand, the guardian's entry into the ether.
//
// The ether is whichever the page opened — the production one or the
// demo — behind one contract (ether/repository.ts): the hold's end asks
// it for the echo, and only the single winner reads (map_controller.dart,
// consume); the phoenix, the trace and the report go through it too.

// The echo the ritual holds when it reads: one it has opened — its text
// is in clear. The HUD's port defines the same type. On the sky, before
// the hold, an echo never carries its text: the ether gives it to the
// single winner (map_controller.dart, consume).
export type ReadEcho = Echo & { readonly text: string };

// The ritual's phases: the sheet states of the reading.
export type RitualPhase =
  | 'idle'
  | 'holding'
  // The hold completed: the ether is asked, the hand waits for its word.
  | 'consuming'
  | 'reading'
  | 'fate'
  | 'trace'
  | 'sent'
  | 'rebounded'
  | 'refused'
  | 'lecture'
  | 'reception'
  | 'plaque';

// A place in the sky's world space — x, z on the plane, y the lift.
export interface RitualWorld {
  x: number;
  y: number;
  z: number;
}

// Where an echo's star stands on the screen — the sight the sky paints
// per echo, each frame.
export interface RitualEchoSight {
  readonly alive: boolean;
  readonly onScreen: boolean;
  readonly sx: number;
  readonly sy: number;
  readonly radiusPx: number;
  // The box the star shares with its charge ring (parallax_math.dart,
  // starDiameter): the hold ring is measured on it (app/hold-ring.ts).
  readonly boxPx: number;
  readonly world: RitualWorld;
}

// Where a resting thing — a poem's station, a vestige — stands on screen.
export interface RitualRestSight {
  readonly onScreen: boolean;
  readonly sx: number;
  readonly sy: number;
}

// Where a held light stands: an echo's full sight, or a resting one —
// radiusPx and boxPx exist only on the echo's (the hold's own ring reads
// them).
export interface RitualHoldSight {
  readonly onScreen: boolean;
  readonly sx: number;
  readonly sy: number;
  readonly radiusPx?: number | undefined;
  readonly boxPx?: number | undefined;
}

// Where a named world stands on screen, and how far a tap on it reaches —
// the plaque reads its name and its place.
export interface RitualBodySight {
  readonly name: string;
  readonly family: 'planet' | 'wanderer';
  readonly onScreen: boolean;
  readonly sx: number;
  readonly sy: number;
  readonly reach: number;
  readonly disc: number;
  readonly x: number;
  readonly y: number;
}

// A ring of the Exquisite Corpse — the ritual only forwards it.
export interface RitualRing {
  readonly id: string;
}

// A poem resting in the sky, closed and credited — the ritual only reads
// it aloud (sky.ts owns the real thing).
export interface RitualArtifact {
  readonly poet: string;
  readonly title: string;
  readonly note: string;
  readonly lines: readonly string[];
}

// What sky.pick() hands back: the nearest holdable light, a ring, a
// poem's station, or a vestige (sky.js).
export type RitualPick =
  | {
      readonly kind: 'echo';
      readonly index: number;
      readonly echo: Echo;
      readonly inRange: boolean;
      readonly signalled: boolean;
    }
  | {
      readonly kind: 'constellation';
      readonly index?: undefined;
      readonly ring: RitualRing;
      readonly inRange: boolean;
    }
  | {
      readonly kind: 'artifact';
      readonly index: number;
      readonly station: RitualRestSight;
      readonly inRange: boolean;
    }
  | {
      readonly kind: 'vestige';
      readonly index: number;
      readonly inRange: boolean;
    };

// What a hold takes: an echo, a poem's station or a vestige — never a
// ring of the Exquisite Corpse (a tap opens it, never a hold).
export type RitualHoldTarget = Exclude<RitualPick, { kind: 'constellation' }>;

// The sky the ritual reads — sky.ts owns the whole one.
export interface RitualSky {
  readonly sights: readonly RitualEchoSight[];
  readonly vestigeSights: readonly RitualRestSight[];
  readonly bodySights: readonly RitualBodySight[];
  readonly ether: {
    readonly echoes: readonly Echo[];
    readonly vestiges: readonly Vestige[];
    readonly artifacts: readonly RitualArtifact[];
  };
  pick(x: number, y: number, touchScale: number): RitualPick | null;
  consume(id: string): void;
  dissolve(world: RitualWorld, color: THREE.Color, wallMs: number): void;
  feedHole(
    origin: { readonly x: number; readonly y: number },
    color: THREE.Color,
    wallMs: number,
    rising: boolean,
  ): void;
}

// The HUD the ritual speaks through — hud.ts owns the whole one.
export interface RitualHud {
  openLecture(spec: { readonly kind: string; readonly text: string; readonly source: string; readonly note: string }): void;
  // The voyage in lines of its own (reveal_sheet.dart, V3.26): each
  // already speaks the page's voice; empty when there is nothing to say.
  openReveal(spec: { readonly voyage: { readonly origin: string; readonly drift: string; readonly launch: string } }): void;
  revealText(text: string, instant: boolean): void;
  revealAttachments(echo: ReadEcho, spec: { readonly instant: boolean }): void;
  showFate(spec: { readonly onDecide: (verdict: boolean | null) => void }): void;
  showTrace(spec: { readonly onDecide: (text: string | null) => void }): void;
  showVerdict(spec: { readonly text: string; readonly tone: 'teal' | 'neutral' }): void;
  machineWhisper(text: string): void;
  // The hold's ring: where the light stands, the ring's radius, the charge
  // from 0 to 1, and the halo the arc wears (the echo's theme).
  holdRing(visible: boolean, x?: number, y?: number, radiusPx?: number, progress?: number, color?: number): void;
  setCountdown(seconds: number): void;
  hideFate(): void;
  hideTrace(): void;
  closeReveal(instant: boolean): void;
  closeLecture(): void;
  closePlaque(): void;
  closeReception(): void;
}

// The audio engine the ritual rings — audio.ts owns the whole one.
export interface RitualAudio {
  bell(name: 'reveal' | 'burn' | 'send', pan?: number): void;
  setDronePitch(value: number): void;
}

// A hold in flight.
export interface HoldState {
  target: RitualHoldTarget;
  startMs: number;
  // The heartbeat's next beat (mindful_hold_star.dart, _startBeats).
  beatAtMs: number;
  frozenAt: number;
  x: number;
  y: number;
}

// A reading in flight: the echo as the ether gave it to its single
// reader — text, attachments, momentum and shore in clear.
export interface ReadingState {
  echo: ReadEcho;
  world: RitualWorld;
  skyX: number;
  skyY: number;
  endMs: number;
  readAtMs: number;
  // When the countdown arms (reveal_sheet.dart: 700 ms after the sheet opened).
  armedAtMs: number;
  color: THREE.Color;
  pan: number;
}

/**
 * reveal_sheet.dart, _buildReading — the seconds left, to the tenth:
 * `(10 * (1 - _burn.value))`. Before the arming the whole window shows;
 * the burn reads the wall from the moment it armed.
 */
export function burnSecondsLeft(endMs: number, armedAtMs: number, nowMs: number): number {
  return Math.max(0, endMs - Math.max(nowMs, armedAtMs)) / 1000;
}

// What createRitual takes — the sky's hands, the ether and the ledger's
// doors.
export interface RitualOptions {
  readonly sky: RitualSky;
  readonly hud: RitualHud;
  readonly audio: RitualAudio;
  readonly ether: EtherRepository;
  readonly rig: TravelRig;
  readonly wantsReducedMotion: () => boolean;
  readonly skyNowMs: () => number;
  readonly onRebound: (echo: Echo) => boolean | void;
  readonly onViewSignal: (echo: Echo) => unknown;
  // The echo leaves the sky for good (map_controller.dart, forget): read
  // to its end, or intercepted elsewhere — the caller drops it from the
  // list the sky paints, and the ether stops returning it.
  readonly onForget: (id: string) => void;
  // The reading leaves its mark (read_scar_controller.dart, record): a
  // contentless scar where the star stood when the ether said yes — the
  // reader's trail, local only. The page owns the store (state/read-scars.ts).
  readonly onScar?: ((scar: ReadScar) => void) | undefined;
  readonly onRead?: (() => void) | undefined;
  readonly onTrace?: (() => void) | undefined;
  // A report the ether recorded (PORT_WEB_V4, S4).
  readonly onReport?: (() => void) | undefined;
  readonly onConstellation?: ((ring: RitualRing) => void) | undefined;
  readonly onVestigeRead?: ((id: string) => void) | undefined;
  // ── Vestiges ── A shard held to its end: the page may draw its own
  // panel — the reliquaire's door lives there (showVestigeSheet). It
  // returns what closes it, and the ritual then only stands in its
  // lecture phase; null hands the shard to the HUD's sheet, marked read.
  readonly openVestige?: ((vestige: Vestige) => (() => void) | null) | undefined;
  // ── End of the vestiges ──
  readonly onPlaque?: ((sight: RitualBodySight) => void) | undefined;
  readonly onFall?: (() => void) | undefined;
  readonly guards: Guards;
  // The hand's haptic vocabulary (haptics.ts) — the page carries the
  // device's hand and the rule of calm.
  readonly pulse: (name: KenosPulse) => void;
  // The interface voice (kenos_voice.dart): the reading sheet, its fate
  // and its trace speak English on an English platform — French
  // canonical everywhere else.
  readonly speak?: Speaker | undefined;
}

// The ritual's hand — what main.ts and the keyboard hold.
export interface Ritual {
  readonly phase: RitualPhase;
  readonly heldId: string | null;
  readonly frozenAt: number | null;
  holdStart(x: number, y: number): boolean;
  holdEnd(): void;
  holdCancel(): void;
  holdMove(x: number, y: number): void;
  extendReading(ms: number): void;
  report(): Promise<void>;
  tap(x: number, y: number): void;
  // The world under a hovering pointer — its name is whispered (map_screen.dart, _onFieldHover); null under the void.
  hoverBody(x: number, y: number): RitualBodySight | null;
  keyHoldStart(index: number): void;
  keyHoldEnd(): void;
  closeLecture(): void;
  closePlaque(): void;
  closeReception(): void;
  leave(): void;
  update(wallMs: number): void;
}

// The hold's ring around a light that has no box of the Dart's — a
// resting shard, a poem's station: a quiet circle of the sky's own.
const RESTING_RING_PX = 26;
// The drone's pitch rises from 1.0 to 1.5 over the hold (audio_controller.dart).
const PITCH_RISE = 0.5;
// reveal_sheet.dart: how long a verdict stays before the sheet leaves.
const REBOUNDED_MS = 1700;
const REFUSED_MS = 1400;
const SENT_MS = 1600;
// V3.86 — the celestial event waits for the curtain: fed once the sheet
// has left (styles.css: the sheet takes 550 ms to go).
const CURTAIN_MS = 550;
// reveal_sheet.dart, initState: "Let the decryption breathe before arming
// the countdown" — the window arms 700 ms after the sheet opens, then
// burns for its whole ten seconds.
export const COUNTDOWN_ARM_MS = 700;
// mindful_hold_star.dart, _startBeats: a slow heartbeat while the hold
// charges — the friction has a pulse.
const HOLD_BEAT_MS = 600;
// map_controller.dart, rebound: the comet relaunches from where it was
// intercepted, never lower than this.
const REBOUND_MIN_Z = 0.3;
// mindful_hold_star.dart: the hold is steady — the measure is the
// distance to the star's CURRENT centre (it orbits while you hold), not
// to where the finger first landed. 42 px, 28 when the star has no box.
const HOLD_DRIFT_PX = 42;
const HOLD_DRIFT_UNBOXED_PX = 28;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// The sound comes from where the light is: the screen's horizontal offset.
function panForScreen(x: number): number {
  return clamp((x / window.innerWidth) * 2 - 1, -1, 1) * 0.7;
}

export function createRitual({
  sky,
  hud,
  audio,
  ether,
  rig,
  wantsReducedMotion,
  skyNowMs,
  onRebound,
  onViewSignal,
  onForget,
  // A reading leaves its scar: the page remembers the place.
  onScar,
  onRead,
  onTrace,
  onReport,
  onConstellation,
  // A vestige opened is a vestige read: the inventory stops counting it.
  onVestigeRead,
  openVestige,
  // A tap on a world opens its plaque.
  onPlaque,
  // A fall rode out with the verdict: the gouffre is fed.
  onFall,
  guards,
  pulse,
  speak = FRENCH_SPEAKER,
}: RitualOptions): Ritual {
  // idle | holding | consuming | reading | fate | trace | sent | rebounded
  // | refused | lecture | reception | plaque
  let phase: RitualPhase = 'idle';
  let hold: HoldState | null = null; // { target, startMs, frozenAt }
  let reading: ReadingState | null = null; // { echo, world, skyX, skyY, endMs, readAtMs, color, pan }
  // ── Vestiges ── what closes the page's own vestige panel, while it stands.
  let closeVestigePanel: (() => void) | null = null;
  // ── End of the vestiges ──
  // The event the closing sheet carries out: the burn's fall, or the
  // phoenix's streak when the rebound took.
  let pendingFall: 'rest' | 'phoenix' | null = null; // 'rest' | 'phoenix'
  let verdictTimer = 0;
  let curtainTimer = 0;
  let slinging = false;
  let farWhispered = false;
  // The trace's guards ask once per writing (reveal_sheet.dart:
  // _piiAcknowledged, _careAcknowledged); a report is in the air or not.
  let traceIdentityOk = false;
  let traceCareOk = false;
  let traceSending = false;
  let reporting = false;

  const touchScale = (): number => 0.9;

  // Where a held light stands on the screen, this frame.
  function sightOf(target: RitualHoldTarget): RitualHoldSight {
    if (target.kind === 'echo') return sky.sights[target.index]!;
    return target.kind === 'artifact' ? target.station : sky.vestigeSights[target.index]!;
  }

  // The charge armed: the hold's clock, the star's orbit frozen, the
  // hand's haptic — the finger and the keyboard share this path.
  function armHold(target: RitualHoldTarget, x: number, y: number): void {
    const nowMs = performance.now();
    hold = { target, startMs: nowMs, beatAtMs: nowMs + HOLD_BEAT_MS, frozenAt: skyNowMs(), x, y };
    phase = 'holding';
    pulse('holdStart');
  }

  // Only what the eye reaches arms the hold — and never a ring of the
  // Exquisite Corpse: a tap opens it (map_screen.dart). One's own sealed
  // star holds nothing (mindful_hold_star.dart, _onPointerDown): the
  // gesture stays a travel toward it, and only a deliberate tap consults
  // the signal — one never relives one's own thought. A shard of culture
  // neither (map_screen.dart: its own GestureDetector answers onTap): a
  // press on it never arms the hold, so its release in place is the tap
  // that opens it — seen 30/12: the armed hold swallowed every tap.
  function holdStart(x: number, y: number): boolean {
    if (phase !== 'idle') return false;
    const target = sky.pick(x, y, touchScale());
    if (target === null || target.kind === 'constellation' || target.kind === 'vestige') return false;
    if (target.kind === 'echo' && target.echo.isMine) return false;
    if (!target.inRange) return false;
    armHold(target, x, y);
    return true;
  }

  // The finger strays: past the reach of the star's current centre, the
  // hold lets go — it never chases the hand.
  function holdMove(x: number, y: number): void {
    if (phase !== 'holding' || hold === null) return;
    const sight = sightOf(hold.target);
    const boxed = sight !== undefined && sight !== null && sight.sx !== undefined;
    const reach = boxed ? HOLD_DRIFT_PX : HOLD_DRIFT_UNBOXED_PX;
    const centreX = boxed ? sight.sx : hold.x;
    const centreY = boxed ? sight.sy : hold.y;
    if (Math.hypot(x - centreX, y - centreY) > reach) holdEnd();
  }

  function openLecture(target: RitualHoldTarget): void {
    if (target.kind === 'vestige') {
      const vestige = sky.ether.vestiges[target.index]!;
      // ── Vestiges ── the page's panel (the reliquaire's door) stands in
      // for the HUD's sheet when the page draws one; it marks the read.
      if (openVestige !== undefined) {
        const closer = openVestige(vestige);
        if (closer !== null) {
          closeVestigePanel = closer;
          phase = 'lecture';
          return;
        }
      }
      // ── End of the vestiges ──
      if (onVestigeRead !== undefined) onVestigeRead(vestige.id);
      hud.openLecture({
        kind: `VESTIGE — ${vestige.kind}`,
        text: vestige.text,
        source: vestige.source,
        note: 'CECI NE BRÛLE PAS — IL REVIENDRA',
      });
    } else {
      const poem = sky.ether.artifacts[target.index]!;
      const lines = poem.lines.map((line, index) => `${index + 1}. ${line}`).join('\n');
      hud.openLecture({
        kind: 'ARTEFACT — UN POÈME REFERMÉ',
        text: `${poem.title}\n\n${lines}\n\n— ${poem.poet} —`,
        source: poem.note,
        note: 'IL RESTE, REFERMÉ — RE-LISIBLE',
      });
    }
    phase = 'lecture';
  }

  // The hold completed (mindful_hold_star.dart, _onHoldEnd → consume):
  // the ether is asked. Where the star stood is taken BEFORE the wait —
  // the list beneath may be rebuilt meanwhile (V3.87). To the single
  // winner, the reading; to whoever came second, the fall and a word.
  async function completeHold(target: RitualHoldTarget): Promise<void> {
    if (target.kind !== 'echo') {
      openLecture(target);
      return;
    }
    const { echo } = target;
    pulse('holdComplete');
    const sight = sky.sights[target.index]!;
    const world: RitualWorld = { ...sight.world };
    const pan = panForScreen(sight.sx);
    phase = 'consuming';
    let content: ConsumedEcho | null;
    try {
      content = await ether.consumeEcho(echo.id);
    } catch (error) {
      // The ether refused the ask — too fast, unreachable: the star stays
      // where it drifted, the hand will come back.
      phase = 'idle';
      hud.machineWhisper(ETHER_VOICES[etherFailure(error).code]);
      return;
    }
    if (phase !== 'consuming') return;
    if (content === null) {
      // Someone else had it: the star still falls into the black hole —
      // its thought is gone from this sky too (V3.12b).
      sky.consume(echo.id);
      onForget(echo.id);
      pulse('intercepted');
      if (!wantsReducedMotion()) {
        sky.feedHole({ x: world.x + 0.5, y: world.z + 0.5 }, new THREE.Color(echo.theme.core), performance.now(), false);
      }
      hud.machineWhisper("CET ÉCHO S'EST DISSOUS AILLEURS.");
      phase = 'idle';
      return;
    }
    sky.consume(echo.id);
    // The reading leaves its mark (mindful_hold_star.dart, _consume): pinned
    // where the star stood when the ether said yes, in the sky's square —
    // the reader's trail, local only, never a word of what was read.
    if (onScar !== undefined) {
      const spot = echoPosition(echo, skyNowMs());
      onScar({ echoId: echo.id, worldX: clamp(spot.x, 0, 1), worldY: clamp(spot.y, 0, 1), readAt: Date.now() });
    }
    // The interception: one echo read (map_controller → recordEchoRead).
    if (onRead !== undefined) onRead();
    // The echo as its single reader now holds it (map_controller.dart,
    // consume): text, attachments, momentum and shore in clear.
    const read: ReadEcho = {
      ...echo,
      text: content.text,
      media: content.media,
      excerpt: content.excerpt,
      momentum: content.momentum,
      origin: content.origin ?? '',
    };
    const openedAtMs = performance.now();
    reading = {
      echo: read,
      world,
      skyX: world.x + 0.5,
      skyY: world.z + 0.5,
      endMs: openedAtMs + COUNTDOWN_ARM_MS + DURATIONS.burnWindowMs,
      readAtMs: 0,
      armedAtMs: openedAtMs + COUNTDOWN_ARM_MS,
      color: new THREE.Color(echo.theme.halo),
      pan,
    };
    // V3.26 — the drift as the ether counts it, where it set out from when
    // its author chose to say (origin_whisper), and where it was launched
    // from the eye's own place. Three lines in the Dart's order
    // (reveal_sheet.dart, _buildReading); the intention is not among them.
    const ageSeconds = Math.max(0, (skyNowMs() - echo.createdAt) / 1000);
    const launchDistance = Math.hypot(echo.coordX - rig.x, echo.coordY - rig.y);
    const drift = speak.pick(`DÉRIVÉ PENDANT ${driftLabel(ageSeconds)}`, `DRIFTED FOR ${driftLabel(ageSeconds)}`);
    const launch =
      launchDistance > 0.01
        ? speak.pick(`LANCÉ À ${launchDistance.toFixed(2)} A.L. DE TON ŒIL`, `LAUNCHED ${launchDistance.toFixed(2)} LY FROM YOUR EYE`)
        : '';
    const origin = read.origin ? speak.pick(`PARTI DE ${read.origin.toUpperCase()}`, `SET OUT FROM ${read.origin.toUpperCase()}`) : '';
    hud.openReveal({ voyage: { origin, drift, launch } });
    hud.revealText(read.text, wantsReducedMotion());
    // What travelled with it — image, voice, door — stays SIGNAL BROUILLÉ
    // for 3 500 ms (reveal_sheet.dart).
    hud.revealAttachments(read, { instant: wantsReducedMotion() });
    audio.bell('reveal', reading.pan);
    pulse('reveal');
    phase = 'reading';
  }

  function endReading(wallMs: number): void {
    if (reading === null) return;
    // The reading window closes on the ashes: the fate is decided there.
    reading.readAtMs = performance.now();
    if (!wantsReducedMotion()) sky.dissolve(reading.world, reading.color, wallMs);
    // Low bell + mourning strike: the sound and feel of the burn.
    audio.bell('burn', reading.pan);
    pulse('burn');
    // V3.12b — accretion: the burned thought falls into the black hole.
    pendingFall = 'rest';
    hud.showFate({ onDecide: decideFate });
    phase = 'fate';
  }

  // The Sling-Shot (phoenix): re-seal the just-read echo and give it
  // velocity (reveal_sheet.dart, _rebound; map_controller.dart, rebound).
  // The ether decides — the window, the lineage; a refusal is told, never
  // loud.
  async function rebound(): Promise<void> {
    if (slinging || reading === null) return;
    slinging = true;
    audio.bell('send', reading.pan);
    pulse('launch');
    const { echo } = reading;
    let ok = false;
    try {
      // The comet relaunches from where it was intercepted.
      const phoenix = await ether.reboundEcho({
        sourceId: echo.id,
        parentMomentum: echo.momentum,
        text: echo.text,
        coordX: echo.coordX,
        coordY: echo.coordY,
        coordZ: Math.max(REBOUND_MIN_Z, echo.coordZ),
      });
      // The phoenix keeps its parent's hue — the comet, its colour. It is
      // one's own sealed star whatever became of the sheet meanwhile.
      ok = onRebound({ ...phoenix, theme: echo.theme }) !== false;
    } catch {
      // The ether refused: the UI stays honest, never loud.
    }
    // The sheet left during the wait: the verdict has no stage left.
    if (phase !== 'fate') return;
    if (ok) pendingFall = 'phoenix';
    phase = ok ? 'rebounded' : 'refused';
    showVerdict(
      ok
        ? speak.pick('relancée vers l’éther pour un autre inconnu', 'released back into the ether for another stranger')
        : speak.pick('l’éther a refusé le rebond — repose un instant', 'the ether refused the rebound — rest a moment'),
      ok ? 'teal' : 'neutral',
      ok ? REBOUNDED_MS : REFUSED_MS,
    );
  }

  // REPOSER: the burn already rang its bell — resting is the silence
  // that follows, and the trace offer.
  function rest(): void {
    traceIdentityOk = false;
    traceCareOk = false;
    traceSending = false;
    hud.showTrace({ onDecide: decideTrace });
    phase = 'trace';
  }

  // The trace's guards (reveal_sheet.dart, _sendTrace): the trace is the
  // only clear line the ether ever sees, and the device holds it one
  // moment before it drifts — the anonymity look, then the care moment.
  // Each asks once; a line taken back stays in its field.
  async function decideTrace(text: string | null): Promise<void> {
    if (text === null) {
      closeReveal();
      return;
    }
    if (phase !== 'trace' || traceSending) return;
    traceSending = true;
    const pii = piiWarning(speak);
    if (!traceIdentityOk && carriesIdentity(text)) {
      const goOn = await guards.confirm({
        title: pii.title,
        body: pii.traceBody,
        confirmLabel: pii.confirm,
        takeBackLabel: speak.pick('Reprendre ma ligne', 'TAKE MY LINE BACK'),
      });
      if (!goOn || phase !== 'trace') {
        traceSending = false;
        return;
      }
      traceIdentityOk = true;
    }
    const themes = traceCareOk ? [] : careThemes(text);
    if (themes.length > 0) {
      const care = careMoment(speak);
      const goOn = await guards.confirm({
        title: care.title,
        body: care.authorBody,
        lines: helpLines(speak),
        confirmLabel: speak.pick('Laisser la trace', 'LEAVE THE TRACE'),
        takeBackLabel: speak.pick('Reprendre ma ligne', 'TAKE MY LINE BACK'),
      });
      if (!goOn || phase !== 'trace') {
        traceSending = false;
        return;
      }
      traceCareOk = true;
    }
    // One ask at a time: the flag stands until the ether has answered.
    await leaveTrace(text);
    traceSending = false;
  }

  // SIGNALER (reveal_sheet.dart, _reportEcho): the reader's quiet civic
  // gesture — contentless, one per hand. The guardian reads the echo,
  // never a name; four fixed reasons. The ether says whether it was
  // recorded — or has already heard of it.
  async function report(): Promise<void> {
    if (phase !== 'reading' || reporting || reading === null) return;
    reporting = true;
    const openedAt = performance.now();
    const words = reportWords(speak);
    const reason = await guards.choose({
      title: words.echoTitle,
      body: words.echoBody,
      choices: reportReasons(speak),
      cancelLabel: words.cancel,
    });
    reporting = false;
    // The question holds the window open, as the care moment does.
    if (phase === 'reading') extendReading(performance.now() - openedAt);
    if (typeof reason !== 'string' || phase !== 'reading' || reading === null) return;
    const word = reportReasons(speak).find((candidate) => candidate.value === reason);
    if (word === undefined) return;
    const echoId = reading.echo.id;
    try {
      const recorded = await ether.reportEcho(echoId, word.value);
      if (recorded && onReport !== undefined) onReport();
      if (phase === 'reading') hud.machineWhisper(recorded ? words.echoFiled : words.echoAlready);
    } catch (error) {
      // A KenosException keeps its French hudMessage in both tongues
      // (echo_repository.dart); a nameless failure is the Dart's one
      // voiced « injoignable » here.
      if (phase === 'reading') {
        hud.machineWhisper(
          error instanceof EtherError
            ? ETHER_VOICES[error.code]
            : speak.pick("L'ÉTHER EST INJOIGNABLE.", 'THE ETHER IS UNREACHABLE.'),
        );
      }
    }
  }

  // true: relaunch · false: rest · null: REPARTIR SANS RIEN.
  function decideFate(verdict: boolean | null): void {
    if (verdict === true) void rebound();
    else if (verdict === false) rest();
    else closeReveal();
  }

  // The trace reaches the ether (reveal_sheet.dart, _sendTrace; the ether
  // alone says whether it was left). A failure is silence: "silence is
  // also an answer — close without guilt".
  async function leaveTrace(text: string | null): Promise<void> {
    if (text === null) {
      closeReveal();
      return;
    }
    if (phase !== 'trace' || reading === null) return;
    const echoId = reading.echo.id;
    let left = false;
    let failed = false;
    try {
      left = await ether.leaveTrace(echoId, text);
    } catch {
      failed = true;
    }
    if (phase !== 'trace') return;
    if (failed) {
      // Silence is also an answer: close without guilt.
      closeReveal();
      return;
    }
    // The ether's word is not asked twice: a false still rang the bell
    // (reveal_sheet.dart leaves it to the ether).
    if (left && onTrace !== undefined) onTrace();
    audio.bell('send');
    pulse('launch');
    phase = 'sent';
    showVerdict(speak.pick('trace larguée dans le vide', 'a trace released into the void'), 'neutral', SENT_MS);
  }

  function showVerdict(text: string, tone: 'teal' | 'neutral', holdMs: number): void {
    hud.showVerdict({ text, tone });
    clearTimeout(verdictTimer);
    verdictTimer = window.setTimeout(closeReveal, holdMs);
  }

  // A tap on a world opens its plaque (map_screen.dart, _onVoidTap):
  // the wanderers are asked first, then the three anchors — the first
  // one that holds the point. On the disc itself (`discOnly`), or
  // within the tap's reach around it.
  function bodyAt(x: number, y: number, discOnly: boolean, scale = touchScale()): RitualBodySight | null {
    for (const family of ['wanderer', 'planet']) {
      for (const sight of sky.bodySights) {
        if (sight.family !== family || !sight.onScreen) continue;
        const reach = (discOnly ? sight.disc : sight.reach) * scale;
        if (reach > 0 && Math.hypot(x - sight.sx, y - sight.sy) <= reach) return sight;
      }
    }
    return null;
  }

  // Each tap opens it; nothing is remembered. The tap on the world is a
  // tap on a door (map_screen.dart: themePick).
  function openPlaque(sight: RitualBodySight | null): void {
    if (sight === null || onPlaque === undefined) return;
    phase = 'plaque';
    pulse('themePick');
    onPlaque(sight);
  }

  // The desktop's hover (map_screen.dart, _onFieldHover): the world under
  // the pointer whispers its name — the same hit tests as the tap, the
  // wanderers first, at the reach of the tap itself (no touch scale: a
  // pointer that hovers needs no larger target).
  function hoverBody(x: number, y: number): RitualBodySight | null {
    return bodyAt(x, y, false, 1);
  }

  function closeReveal(): void {
    clearTimeout(verdictTimer);
    slinging = false;
    hud.hideFate();
    hud.hideTrace();
    hud.closeReveal(wantsReducedMotion());
    // The curtain lifts: the celestial event rides out with the verdict.
    // A fall feeds the gouffre: told in main.ts, where the eye's camera
    // knows whether the hole is out of frame.
    if (pendingFall !== null && reading !== null && !wantsReducedMotion()) {
      if (pendingFall === 'rest' && onFall !== undefined) onFall();
      const rising = pendingFall === 'phoenix';
      const event = { origin: { x: reading.skyX, y: reading.skyY }, color: reading.color, rising };
      clearTimeout(curtainTimer);
      curtainTimer = window.setTimeout(() => sky.feedHole(event.origin, event.color, performance.now(), event.rising), CURTAIN_MS);
    }
    pendingFall = null;
    // The sheet has said all it had: the echo leaves the sky for good
    // (mindful_hold_star.dart — forget, once the sheet has returned).
    if (reading !== null) onForget(reading.echo.id);
    reading = null;
    phase = 'idle';
    audio.setDronePitch(1);
  }

  // A care moment, or the report's question, beside the reading holds
  // the window open: the time it stood is given back — the burn and its
  // arming alike — and the ten seconds wait while the lines listen.
  function extendReading(ms: number): void {
    if (phase === 'reading' && reading !== null) {
      reading.endMs += ms;
      reading.armedAtMs += ms;
    }
  }

  function holdEnd(): void {
    if (phase !== 'holding') return;
    hold = null;
    phase = 'idle';
    hud.holdRing(false);
    audio.setDronePitch(1);
  }

  function update(wallMs: number): void {
    if (phase === 'holding') {
      if (hold === null) return;
      const progress = clamp((wallMs - hold.startMs) / DURATIONS.mindfulHoldMs, 0, 1);
      audio.setDronePitch(1 + PITCH_RISE * progress);
      // The friction has a pulse: a slow heartbeat while the charge rises.
      if (wallMs >= hold.beatAtMs) {
        hold.beatAtMs += HOLD_BEAT_MS;
        pulse('holdBeat');
      }
      if (progress >= 1) {
        const { target } = hold;
        hold = null;
        hud.holdRing(false);
        audio.setDronePitch(1);
        // The completed hold asks the ether; the phase it opens is its own.
        phase = 'idle';
        void completeHold(target);
        return;
      }
      const sight = sightOf(hold.target);
      // The charge ring (ring_painters.dart, HoldRingPainter): measured on
      // the star's own box, two pixels in; the arc wears the echo's halo —
      // a resting thing wears the light.
      const radiusPx = sight.boxPx !== undefined ? holdRingRadiusPx(sight.boxPx) : RESTING_RING_PX;
      const halo = hold.target.kind === 'echo' ? hold.target.echo.theme.halo : PALETTE.pureLight;
      hud.holdRing(true, sight.sx, sight.sy, radiusPx, progress, halo);
      return;
    }
    if (phase === 'reading') {
      // A question standing beside the reading — the lines that listen,
      // the report — holds the window: it never ends under the dialog.
      if (guards !== undefined && guards.open) return;
      if (reading === null) return;
      const remaining = reading.endMs - wallMs;
      hud.setCountdown(burnSecondsLeft(reading.endMs, reading.armedAtMs, wallMs));
      if (remaining <= 0) endReading(wallMs);
    }
  }

  return {
    get phase(): RitualPhase {
      return phase;
    },

    get heldId(): string | null {
      return phase === 'holding' && hold !== null && hold.target.kind === 'echo' ? hold.target.echo.id : null;
    },

    get frozenAt(): number | null {
      return phase === 'holding' && hold !== null ? hold.frozenAt : null;
    },

    holdStart,

    holdEnd,

    holdCancel: holdEnd,

    holdMove,

    // A care moment beside the reading holds the window open: the ten
    // seconds wait while the lines listen.
    extendReading,

    // The reader's SIGNALER — under the reading, muted by design.
    report,

    // The world under a hovering pointer, or null.
    hoverBody,

    // A tap on a light beyond the field says so, once. A tap on a ring
    // of the Exquisite Corpse opens it — open, it takes a line; closed,
    // it is read. A tap on one's own sealed star opens the signal, the
    // field notwithstanding.
    tap(x: number, y: number): void {
      if (phase !== 'idle') return;
      // One's own sealed star answers a deliberate tap — a quick release
      // in place, whatever the ether said since, and before the world's
      // disc it drifts in front of: its gesture is opaque, the sky
      // behind it hears nothing (mindful_hold_star.dart, _onSealedTap).
      // A pan that starts on it opens nothing. The haptic is the hold's
      // own start; the bell is the author's.
      const picked = sky.pick(x, y, touchScale());
      if (picked !== null && picked.kind === 'echo' && picked.echo.isMine) {
        pulse('holdStart');
        if (onViewSignal(picked.echo)) phase = 'reception';
        return;
      }
      // A world's disc wins over whatever drifts behind it.
      const world = bodyAt(x, y, true);
      if (world !== null) {
        openPlaque(world);
        return;
      }
      const target = picked;
      if (target === null) {
        openPlaque(bodyAt(x, y, false));
        return;
      }
      if (target.kind === 'constellation') {
        pulse('themePick');
        if (onConstellation !== undefined) onConstellation(target.ring);
        return;
      }
      // A shard is public culture, not a confidence: a tap opens it
      // (map_screen.dart, the shard's own GestureDetector) — the press
      // armed nothing, so the release in place is that tap.
      if (target.kind === 'vestige') {
        openLecture(target);
        return;
      }
      if (!target.inRange && !farWhispered) {
        farWhispered = true;
        hud.machineWhisper('TROP LOIN. RAPPROCHE-TOI.');
      }
    },

    // ESPACE on the focused star (mindful_hold_star.dart, _onFocusKey):
    // the finger's own path. Beyond the field, said once, then the
    // hand waits; one's own stars are never a stop.
    keyHoldStart(index: number): void {
      if (phase !== 'idle') return;
      const sight = sky.sights[index];
      const echo = sky.ether.echoes[index];
      if (sight === undefined || echo === undefined || !sight.alive || !sight.onScreen || echo.isMine) return;
      const target = sky.pick(sight.sx, sight.sy, touchScale());
      if (target === null || target.index !== index || !target.inRange) {
        if (!farWhispered) {
          farWhispered = true;
          hud.machineWhisper('TROP LOIN. RAPPROCHE-TOI.');
        }
        return;
      }
      armHold(target, sight.sx, sight.sy);
    },

    // ESPACE released: the star is let go — an unfinished charge empties.
    keyHoldEnd(): void {
      holdEnd();
    },

    closeLecture(): void {
      if (phase !== 'lecture') return;
      // ── Vestiges ── the page's panel goes by its own hand.
      if (closeVestigePanel !== null) {
        const close = closeVestigePanel;
        closeVestigePanel = null;
        close();
      } else {
        hud.closeLecture();
      }
      // ── End of the vestiges ──
      phase = 'idle';
    },

    // The plaque of a world goes — by its own door, or Échap.
    closePlaque(): void {
      if (phase !== 'plaque') return;
      hud.closePlaque();
      phase = 'idle';
    },

    // The reception sheet goes, carrying its verdict: burnt, or later.
    closeReception(): void {
      hud.closeReception();
      if (phase === 'reception') phase = 'idle';
    },

    // Échap or the system's back: the sheet goes, carrying its event. The
    // reading itself goes the same way (mindful_hold_star.dart: a back
    // press returns the dialog — no celestial event, the echo forgotten
    // all the same). Seen 30/12: Échap stood for nothing for the whole
    // window.
    leave(): void {
      if (phase === 'reading' || phase === 'fate' || phase === 'trace') closeReveal();
    },

    update,
  };
}
