import { careThemes } from '../guards/care';
import { EXCERPT_LABELS, doorUrl } from '../ether/excerpt';
import { mediaWords, playAudio, stopPlayback } from '../ether/media';
import { distanceLabel, receptionDriftLabel } from '../ether/reception-words';
import { PLAQUE_LINES } from '../sky/plaque';
import { DURATIONS, THEMES, type ThemeWire } from '../sky/tokens';
import { resonanceMessage, type UserStats } from '../stats/stats';
import { HOLD_ARC_SLICES, HOLD_ARC_STROKE_PX, HOLD_GLOW_ALPHA, HOLD_GLOW_BLUR_PX, arcPath, arcPoint, cssFade, sweepColor } from './hold-ring';
import { createSlingTracker, SLING_SLOP_PX } from './sling';
import { pactWords, seuilWords } from '../voice/threshold';
import { tutorialWords } from '../voice/tutorial';
import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import { setNoteName } from './note-label';
import { dress } from './naked';
import { WAVE_TIMBRES } from '../audio/symphony';
import { CONDUCT_LINES, SKY_INVITE, type ConductStep } from '../audio/symphony-conduct';
import type { Echo } from '../ether/echo';
import type { KenosPulse } from './haptics';
import type { SilentSegment } from './breath';

const MACHINE_WHISPER_MS = 2600;
const TERRITORY_WHISPER_MS = 7000;
// reveal_sheet.dart: the attachments stay SIGNAL BROUILLÉ for 3 500 ms.
const CLARITY_MS = 3500;
// The veiled image's field of dots: a fixed grain (seed 7919).
const VEIL_SEED = 7919;
const VEIL_STEP_PX = 14;
const VEIL_JITTER_PX = 5;
// scramble_text.dart: the machine's glyphs — blocks, signs, strokes —
// never a letter or a digit of ours.
const SCRAMBLE_GLYPHS = '█▓▒░#%&@*<>~^/\\|=+';
const SCRAMBLE_FRAME_MS = 40;
// origin_node.dart: nine motes at most, the warmth of the ember.
const MAX_MOTES = 9;
// impact_screen.dart: the four counters, in order, each in its colour —
// and its glyph, the Material icon the Dart draws beside the number. The
// glyphs live in index.html as inline symbols; the ledger poses them by
// reference (renderImpact).
const IMPACT_CARDS = Object.freeze([
  { field: 'totalEchosSent', label: 'Échos créés', color: '#14b8a6', icon: 'sparks' },
  { field: 'totalReceptionsReceived', label: 'Réceptions reçues', color: '#6366f1', icon: 'mail' },
  { field: 'totalTracesLeft', label: 'Traces laissées', color: '#22d3ee', icon: 'pen' },
  { field: 'readCount', label: 'Échos lus', color: '#8b5cf6', icon: 'eye' },
] as const);

const clamp01 = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
// A hex colour at an alpha — the cards' borders and labels.
function rgba(hex: string, alpha: number): string {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

// The HUD's tuning: whether the traveller asked for less motion.
export interface HudOptions {
  readonly wantsReducedMotion: () => boolean;
  // The hand's haptic vocabulary (haptics.ts) — the page carries the
  // device's hand and the rule of calm.
  readonly pulse?: ((name: KenosPulse) => void) | undefined;
  // The interface voice (kenos_voice.dart): the first journey's doors —
  // the Seuil, L'Aube's pact, the Mirror, the reading and its fate —
  // speak English on an English platform, French everywhere else.
  // Absent, the canonical French answers.
  readonly speak?: Speaker | undefined;
  // A song door's borrowed voice (reveal_sheet.dart, _togglePreview):
  // the ether lends a preview's URL for the track — best-effort, null
  // keeps the voice outside the void. Absent, no voice is ever lent.
  readonly doorPreview?: ((trackId: string) => Promise<string | null>) | undefined;
}

// An echo as the READER holds it: the single read handed its text over.
export type ReadEcho = Echo & { readonly text: string };

// L'Aube: what happened during the absence, and whether the pact waits.
export interface AubeOptions {
  readonly lines: readonly string[];
  readonly signal: string;
  readonly pactPending: boolean;
  // The step through (awakening_sas.dart, _enter): the page's hand feels it.
  readonly onEnter?: (() => void) | undefined;
}

// The seal's state the page reports back between the page and the cadence.
export interface MirrorBusyOptions {
  readonly sealing?: boolean | undefined;
  readonly cooldownSeconds?: number | undefined;
}

// The Mirror's page: what was written, and the intention chosen.
export interface MirrorDraft {
  readonly text: string;
  readonly theme: ThemeWire;
}

// The reading's voyage, in lines of its own (reveal_sheet.dart, V3.26):
// where the light set out from — empty when its author said nothing —,
// how long it drifted, and how far from the eye it was launched — empty
// when it stood closer than a hundredth. Each line already speaks the
// page's voice.
export interface ReadingVoyage {
  readonly origin: string;
  readonly drift: string;
  readonly launch: string;
}

export interface RevealOptions {
  readonly voyage: ReadingVoyage;
}

// Whether the attachments skip the clarity wait.
export interface RevealExtraOptions {
  readonly instant: boolean;
}

// The fate moment: the reader's decision — relaunch, rest, or leave.
export interface FateOptions {
  readonly onDecide: (rest: boolean | null) => void;
}

// The trace moment: the line left, or nothing.
export interface TraceOptions {
  readonly onDecide: (trace: string | null) => void;
}

// A verdict line, and its tint.
export interface VerdictOptions {
  readonly text: string;
  readonly tone: string;
}

// What never burns: a vestige, a poem.
export interface LectureOptions {
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly note: string;
}

// What orbits a world, as the plaque shows it.
export interface PlaqueAnchor {
  readonly intention: string;
  readonly color: string;
  readonly orbitText: string;
}

// A world's plaque, and the way back — and, where the world stands, the
// place made a link (celestial_plaque.dart, V3.49).
export interface PlaqueOptions {
  readonly title: string;
  readonly kind: string;
  readonly poem: string;
  readonly anchor: PlaqueAnchor | null;
  readonly onTravel: () => void;
  // Absent when the world's live position is not known: no link, no door.
  readonly onShare?: (() => void) | undefined;
}

// The signal: the drift told, the trace, and the two ways out.
export interface ReceptionOptions {
  readonly drift: string;
  readonly distance: string;
  readonly trace: string;
  readonly hasTrace: boolean;
  readonly onBurn: () => void;
  readonly onLater: () => void;
  readonly onCare: () => void;
}

// The signal before anyone read the echo (reception_sheet.dart,
// reception == null): when the star was sealed, and the way back.
export interface SignalWaitingOptions {
  readonly createdAtMs: number;
  readonly onBack: () => void;
}

// A note on the Symphonie's desk (symphony.ts): an answer glyph, or a
// played note — height for pitch, hue for timbre. The composer owns the
// entries; the page draws what each carries.
export interface DeskNote {
  readonly note?: number | undefined;
  readonly timbre?: number | undefined;
  readonly mine?: boolean | undefined;
  readonly rest?: boolean | undefined;
  readonly answer?: boolean | undefined;
  readonly hue?: string | undefined;
}

// A body's screen sight (sky.ts), as the labels read it.
export interface LabelSight {
  readonly name: string;
  readonly onScreen: boolean;
  readonly sx: number;
  readonly sy: number;
  // The tap zone's radius: the hover label anchors outside it (map_screen.dart).
  readonly reach: number;
}

// Where the hover label stands (map_screen.dart, _onFieldHover): beside
// the body's tap zone — ten past its right edge, thirty-four above its
// top — kept inside the frame by the Dart's own clamps.
const LABEL_GAP_X_PX = 10;
const LABEL_LIFT_PX = 34;
const LABEL_MARGIN_PX = 8;
const LABEL_WIDTH_PX = 150;
const LABEL_HEIGHT_PX = 40;

/** The hover label's place for a body's sight, in CSS pixels. */
export function labelPlace(sight: LabelSight, width: number, height: number): { x: number; y: number } {
  return {
    x: Math.min(Math.max(sight.sx + sight.reach + LABEL_GAP_X_PX, LABEL_MARGIN_PX), width - LABEL_WIDTH_PX),
    y: Math.min(Math.max(sight.sy - sight.reach - LABEL_LIFT_PX, LABEL_MARGIN_PX), height - LABEL_HEIGHT_PX),
  };
}

// Every voice of the proof over the canvas, as the page drives them.
export interface Hud {
  setHeadline(text: string, signal: boolean): void;
  setSilent(segments: readonly SilentSegment[]): void;
  setFolded(folded: boolean): void;
  setFoldAway(away: boolean): void;
  onPebble(callback: () => void): void;
  setActiveStance(stance: string): void;
  onStance(callback: (stance: string) => void): void;
  onRecenter(callback: () => void): void;
  onGate(callback: (gate: string) => void): void;
  setGateActive(gate: string, active: boolean): void;
  setSoundMuted(muted: boolean): void;
  setSymphonyOpen(open: boolean): void;
  /** The Symphonie explains itself once (frequencies_screen.dart): a veil over the sky, gone at the first touch. */
  showSymphonyGuide(onUnderstood: () => void): void;
  symphonyStatus(count: string, bearing: string): void;
  symphonyDesk(entries: readonly DeskNote[]): void;
  /** LA CHANSON ET LES ONDES — the note under the hand and its timbre while it plays; null, null once it lets go. The desk lights the timbre's legend and names the note. */
  symphonyTouch(note: number | null, timbre: number | null): void;
  /** The hand's conduct over the desk (audio/symphony-conduct.ts): the next gesture's line — and, at the first step, the sky's own invitation at the centre of the void (frequencies_screen.dart, _Hint). */
  symphonyConduct(step: ConductStep): void;
  // The world under a hovering pointer (map_screen.dart, _onFieldHover):
  // its name floats beside it — and only then. The names are never
  // permanent, and a touch never hovers.
  labels(sights: readonly LabelSight[], hovered: LabelSight | null): void;
  // The hold's ring: where the light stands, the ring's radius, the charge
  // from 0 to 1, and the halo the arc wears (the echo's theme).
  holdRing(visible: boolean, x?: number, y?: number, radiusPx?: number, progress?: number, color?: number): void;
  machineWhisper(text: string): void;
  territoryWhisper(title: string, line: string): void;
  dismissHint(): void;
  /** The wheel whisper stands (map_screen.dart, _EyeWhisper) — the guide alone decides when. */
  showEyeWhisper(): void;
  onEnter(callback: () => void): void;
  closeSeuil(): void;
  skipSeuil(): void;
  renderOrigin(stardust: number): void;
  setSignalWaiting(count: number): void;
  onOriginTap(callback: () => void): void;
  /** The hidden door (origin_node.dart, onLongPress): a press held on the node — or Maj+Entrée on the focused one. */
  onOriginHold(callback: () => void): void;
  toggleImpact(stats: UserStats): void;
  openImpact(stats: UserStats): void;
  closeImpact(): void;
  readonly impactOpen: boolean;
  renderImpact(stats: UserStats): void;
  onImpactClose(callback: () => void): void;
  // ── Braise (LA BRAISE) ──
  // The extinction has no line of its own on the Impact: the Dart offers
  // the one destructive gesture on a single road — the forge, refused by
  // the ether for a body that already transmitted (impact_screen.dart,
  // _forge) — behind the ember's rose barrier (braise/forge.ts).
  /** The Impact's discreet line (impact_screen.dart, _forge): TRANSMETTRE LA BRAISE — muted while the ether mints. */
  onImpactForge(callback: () => Promise<void>): void;
  setImpactForging(forging: boolean): void;
  /** A lifted Seuil stands again — a fresh device met a mourning before its rules. */
  standSeuil(): void;
  showAube(options: AubeOptions): Promise<void>;
  /** LE PREMIER CIEL — the first sky's tutorial (the port's own, 31/12): three veils in one, each left by a touch anywhere or by its door; PASSER leaves them all. Resolves when the last lifts — or is passed. The page marks it seen, or not (shown again from LA CARTE). */
  showTutorial(): Promise<void>;
  /** LA CARTE's door: the tutorial again. */
  onTutorialReplay(callback: () => void): void;
  onMirrorSubmit(callback: () => void): void;
  onMirrorRenounce(callback: () => void): void;
  mirrorValue(maxChars: number): MirrorDraft;
  setMirrorBusy(options: MirrorBusyOptions): void;
  setMirrorAttached(attached: boolean): void;
  mirrorWord(text: string): void;
  openMirror(): void;
  closeMirror(): void;
  readonly mirrorOpen: boolean;
  mirrorScramble(text: string): Promise<void>;
  // A refused launch: the draft returns to the page.
  restoreMirrorDraft(text: string): void;
  openReveal(options: RevealOptions): void;
  revealText(text: string, instant: boolean): Promise<void>;
  revealAttachments(echo: ReadEcho, options: RevealExtraOptions): void;
  onRevealCare(callback: (echo: ReadEcho) => void): void;
  onRevealReport(callback: () => void): void;
  setCountdown(seconds: number): void;
  showFate(options: FateOptions): void;
  hideFate(): void;
  showTrace(options: TraceOptions): void;
  hideTrace(): void;
  showVerdict(options: VerdictOptions): Promise<void>;
  closeReveal(instant: boolean): void;
  openLecture(options: LectureOptions): void;
  onLectureClose(callback: () => void): void;
  closeLecture(): void;
  openPlaque(options: PlaqueOptions): void;
  closePlaque(): void;
  openReception(options: ReceptionOptions): void;
  openSignalWaiting(options: SignalWaitingOptions): void;
  closeReception(): void;
  setMapVisible(visible: boolean): void;
  mapCanvas(): HTMLCanvasElement;
  scramble(node: HTMLElement, text: string, mode: 'in' | 'out', ms?: number): Promise<void>;
}

// Every voice of the proof over the canvas — the machine whisper, the
// hold ring, the Seuil, the Mirror, the reveal and its fate, the lecture
// of what never burns, the reception — in the product's own tongues:
// Space Mono for the machine, the serif for the human.
export function createHud(root: HTMLElement, options: HudOptions = { wantsReducedMotion: () => false }): Hud {
  const byId = <T extends Element>(id: string): T => root.querySelector<T>(`#${id}`)!;
  const hudBox = byId<HTMLElement>('hud');
  const headlineLine = byId<HTMLElement>('headline');
  const silenceLine = byId<HTMLElement>('silence');
  const fold = byId<HTMLElement>('fold');
  const pebble = byId<HTMLButtonElement>('pebble');
  const hint = byId<HTMLElement>('hint');
  const labelsRoot = byId<HTMLElement>('labels');
  const ring = byId<SVGSVGElement>('hold-ring');
  // ── The hold ring ── ring_painters.dart, HoldRingPainter: the glow, the
  // arc in twelve slices of the sweep, the slice in progress, the round
  // ends (app/hold-ring.ts carries the law).
  const ringGlow = byId<SVGCircleElement>('hold-glow');
  const ringArcs = byId<SVGGElement>('hold-arcs');
  const svgNs = 'http://www.w3.org/2000/svg';
  const arcSlices: SVGPathElement[] = [];
  for (let k = 0; k < HOLD_ARC_SLICES; k += 1) {
    const slice = document.createElementNS(svgNs, 'path');
    slice.setAttribute('class', 'arc');
    slice.setAttribute('d', arcPath(50, 50, 50, (k / HOLD_ARC_SLICES) * Math.PI * 2, ((k + 1) / HOLD_ARC_SLICES) * Math.PI * 2));
    ringArcs.appendChild(slice);
    arcSlices.push(slice);
  }
  const arcPartial = document.createElementNS(svgNs, 'path');
  arcPartial.setAttribute('class', 'arc');
  ringArcs.appendChild(arcPartial);
  const capStart = document.createElementNS(svgNs, 'circle');
  const capTip = document.createElementNS(svgNs, 'circle');
  for (const cap of [capStart, capTip]) {
    cap.setAttribute('class', 'cap');
    ringArcs.appendChild(cap);
  }
  let ringHalo = -1;
  // ── End of the hold ring ──
  const machineWhisper = byId<HTMLElement>('machine-whisper');
  const territoryWhisper = byId<HTMLElement>('territory-whisper');
  const seuil = byId<HTMLElement>('seuil');
  const reveal = byId<HTMLElement>('reveal');
  const revealTitle = byId<HTMLElement>('reveal-title');
  const revealMeta = byId<HTMLElement>('reveal-meta');
  const revealText = byId<HTMLElement>('reveal-text');
  const revealReading = byId<HTMLElement>('reveal-reading');
  const revealCount = byId<HTMLElement>('reveal-count');
  // ── The reading's end ── the bar of the window (reveal_sheet.dart).
  const revealBurnFill = byId<HTMLElement>('reveal-burn-fill');
  // ── End of the reading's end ──
  const revealFate = byId<HTMLElement>('reveal-fate');
  const revealTrace = byId<HTMLElement>('reveal-trace');
  const revealExtra = byId<HTMLElement>('reveal-extra');
  const revealCare = byId<HTMLButtonElement>('reveal-care');
  const revealReport = byId<HTMLButtonElement>('reveal-report');
  const traceInput = byId<HTMLInputElement>('trace-input');
  const traceCount = byId<HTMLElement>('trace-count');
  const lecture = byId<HTMLElement>('lecture');
  const plaque = byId<HTMLElement>('plaque');
  const plaqueKind = byId<HTMLElement>('plaque-kind');
  const plaqueName = byId<HTMLElement>('plaque-name');
  const plaquePoem = byId<HTMLElement>('plaque-poem');
  const plaqueOrbit = byId<HTMLElement>('plaque-orbit');
  const plaqueIntention = byId<HTMLElement>('plaque-intention');
  const plaqueOrbitText = byId<HTMLElement>('plaque-orbit-text');
  const plaqueIdle = byId<HTMLElement>('plaque-idle');
  const plaqueTravel = byId<HTMLButtonElement>('plaque-travel');
  const plaqueShare = byId<HTMLButtonElement>('plaque-share');
  const reception = byId<HTMLElement>('reception');
  const receptionKicker = byId<HTMLElement>('reception-kicker');
  const receptionTale = byId<HTMLElement>('reception-tale');
  const receptionMeta = byId<HTMLElement>('reception-meta');
  const receptionTrace = byId<HTMLElement>('reception-trace');
  const receptionLabel = byId<HTMLElement>('reception-label');
  const receptionBurn = byId<HTMLButtonElement>('reception-burn');
  const receptionFoot = byId<HTMLElement>('reception-foot');
  const receptionLater = byId<HTMLButtonElement>('reception-later');
  const receptionCare = byId<HTMLButtonElement>('reception-care');
  const mirror = byId<HTMLElement>('mirror');
  const mirrorText = byId<HTMLTextAreaElement>('mirror-text');
  const mirrorCount = byId<HTMLElement>('mirror-count');
  const mirrorSeal = byId<HTMLButtonElement>('mirror-seal');
  const mirrorTale = byId<HTMLElement>('mirror-tale');
  const intentionHint = byId<HTMLElement>('intention-hint');
  const skymap = byId<HTMLElement>('skymap');
  const skymapLegend = byId<HTMLElement>('skymap-legend');
  // ── LA CARTE DU CIEL ── the sheet is `#skymap`; its square is the canvas inside.
  const skymapCanvas = byId<HTMLCanvasElement>('skymap-canvas');
  const soundButton = root.querySelector<HTMLButtonElement>('[data-gate="sound"]')!;
  const symphonyBar = byId<HTMLElement>('symphony');
  const symphonyStatusLine = byId<HTMLElement>('symphony-status');
  const symphonyBearingLine = byId<HTMLElement>('symphony-bearing');
  const symphonyDeskLine = byId<HTMLElement>('symphony-desk');
  const symphonyGuide = byId<HTMLElement>('symphony-guide');
  const symphonyConductLine = byId<HTMLElement>('symphony-conduct');
  const symphonyInvite = byId<HTMLElement>('symphony-invite');
  const symphonyLeave = byId<HTMLElement>('symphony-leave');
  let symphonyShown = false;
  const origin = byId<HTMLButtonElement>('origin');
  const originMotes = origin.querySelector<HTMLElement>('.motes')!;
  const originBead = origin.querySelector<HTMLElement>('.bead')!;
  const impact = byId<HTMLElement>('impact');
  const impactMessage = byId<HTMLElement>('impact-message');
  const impactLedger = byId<HTMLElement>('impact-ledger');
  const aube = byId<HTMLElement>('aube');
  const aubeLines = byId<HTMLElement>('aube-lines');
  const aubeSignal = byId<HTMLElement>('aube-signal');
  const aubePact = byId<HTMLElement>('aube-pact');
  const aubeEnter = byId<HTMLButtonElement>('aube-enter');
  const aubeTouch = byId<HTMLElement>('aube-touch');
  // ── LE PREMIER CIEL ── the first sky's tutorial: one veil, three steps.
  const tutorialVeil = byId<HTMLElement>('tutorial');
  const tutorialName = byId<HTMLElement>('tutorial-name');
  const tutorialStep = byId<HTMLElement>('tutorial-step');
  const tutorialLine = byId<HTMLElement>('tutorial-line');
  const tutorialBody = byId<HTMLElement>('tutorial-body');
  const tutorialEnter = byId<HTMLButtonElement>('tutorial-enter');
  const tutorialSkip = byId<HTMLButtonElement>('tutorial-skip');
  const stanceButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-stance]')];
  const intentionButtons = [...root.querySelectorAll<HTMLButtonElement>('#intentions [data-theme]')];
  const labelNodes: HTMLSpanElement[] = [];
  const moteNodes: HTMLSpanElement[] = [];
  const timers = new Map<HTMLElement, number>();
  // ── Braise ── the Impact's forge line. The extinction has no line of
  // its own here: it is the forge's refusal, behind the ember's barrier.
  const impactForge = byId<HTMLButtonElement>('impact-forge');

  // The interface voice: French when no speaker came — never the
  // platform's, here (voice.ts resolves the platform, the page decides).
  const speak = options.speak ?? FRENCH_SPEAKER;

  // While the Seuil stands, the sky's furniture waits in the dark; it
  // comes with the crossing (skipSeuil and closeSeuil let it in).
  root.classList.add('is-seuil');

  // ── Observatoire: the hidden door (origin_node.dart, onLongPress) ──
  // A press held on the node opens the guardian's threshold
  // (observatory/sheets.ts); the tap keeps opening the Impact. A long
  // press is not a tap: the click that follows it is swallowed before
  // the door hears it. The keyboard holds the node with Maj+Entrée —
  // the way of a button that must not be found by accident.
  // Flutter's kLongPressTimeout, and the slop beyond which a finger is
  // travelling, not holding.
  const ORIGIN_HOLD_MS = 500;
  const ORIGIN_HOLD_SLOP_PX = 10;
  // The click that follows a long press comes as the finger lifts: it is
  // swallowed only within this breath of the hold. Past it, a click is
  // a click again — the keyboard's Entrée never follows a press.
  const ORIGIN_HOLD_CLICK_MS = 1000;
  let originPress = 0;
  let originHeld = false;
  let originHeldAt = 0;
  let originPressX = 0;
  let originPressY = 0;
  const originHolds: (() => void)[] = [];
  const holdOrigin = (): void => {
    window.clearTimeout(originPress);
    originHeld = true;
    originHeldAt = performance.now();
    for (const listener of originHolds) listener();
  };
  const cancelOriginPress = (): void => window.clearTimeout(originPress);
  origin.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    // The flag is reset at each new press: a click only ever follows
    // the press that began it.
    originHeld = false;
    originPressX = event.clientX;
    originPressY = event.clientY;
    cancelOriginPress();
    originPress = window.setTimeout(holdOrigin, ORIGIN_HOLD_MS);
  });
  origin.addEventListener('pointermove', (event) => {
    if (Math.hypot(event.clientX - originPressX, event.clientY - originPressY) > ORIGIN_HOLD_SLOP_PX) cancelOriginPress();
  });
  origin.addEventListener('pointerup', cancelOriginPress);
  origin.addEventListener('pointercancel', cancelOriginPress);
  origin.addEventListener('pointerleave', cancelOriginPress);
  origin.addEventListener('contextmenu', (event) => event.preventDefault());
  // The capture phase runs first on the target: the tap's own listener
  // (onOriginTap) never hears the click of a long press.
  origin.addEventListener(
    'click',
    (event) => {
      if (!originHeld) return;
      originHeld = false;
      if (performance.now() - originHeldAt > ORIGIN_HOLD_CLICK_MS) return;
      event.stopImmediatePropagation();
      event.preventDefault();
    },
    true,
  );
  origin.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || !event.shiftKey || event.repeat) return;
    event.preventDefault();
    holdOrigin();
  });
  // ── End of the observatoire ──

  // ── The first journey's static doors ─────────────────────────────
  // The Seuil's three rules and door, L'Aube's pact, the Mirror's own
  // words, the reading's fate and trace — the words the Dart voices
  // (onboarding_screen.dart, awakening_sas.dart, map_screen.dart,
  // mirror_screen.dart, reveal_sheet.dart) live in index.html; the HUD
  // dresses them once at init in the speaker's tongue. What the Dart
  // leaves French stays French (the reception sheet, the plaque, the
  // lecture, the territories).
  function voiceStatic(): void {
    const seuil = seuilWords(speak);
    byId<HTMLElement>('seuil-motto').textContent = seuil.motto;
    for (const [index, rule] of seuil.rules.entries()) {
      byId<HTMLElement>(`seuil-rule-${index + 1}`).textContent = rule;
    }
    byId<HTMLElement>('seuil-teach').textContent = seuil.teach;
    byId<HTMLButtonElement>('enter').textContent = seuil.enter;

    const pact = pactWords(speak);
    byId<HTMLElement>('aube-pact-name').textContent = pact.name;
    byId<HTMLElement>('aube-terms').replaceChildren(
      ...pact.terms.map((term) => {
        const node = document.createElement('p');
        node.textContent = term;
        return node;
      }),
    );
    byId<HTMLButtonElement>('aube-enter').textContent = pact.accept;

    // LE PREMIER CIEL: its name to the screen reader, and LA CARTE's way back to it.
    const tutorial = tutorialWords(speak);
    tutorialVeil.setAttribute('aria-label', tutorial.title);
    byId<HTMLButtonElement>('skymap-tutorial').textContent = tutorial.again;

    // The two doors of writing and their pebble (map_screen.dart).
    const pebbleWord = speak.pick('Écrire', 'WRITE');
    byId<HTMLElement>('pebble-name').textContent = pebbleWord;
    pebble.setAttribute('aria-label', pebbleWord);
    const sowDoor = root.querySelector<HTMLElement>('[data-gate="sow"]');
    const echoDoor = root.querySelector<HTMLElement>('[data-gate="mirror"]');
    if (sowDoor !== null) sowDoor.textContent = speak.pick('Semer une constellation', 'SOW A CONSTELLATION');
    if (echoDoor !== null) echoDoor.textContent = speak.pick('Formuler un écho', 'FORMULATE AN ECHO');

    // The Mirror's own words (mirror_screen.dart).
    byId<HTMLElement>('mirror-kicker').textContent = speak.pick('MIROIR', 'MIRROR');
    byId<HTMLElement>('mirror-sub').textContent = speak.pick('La formulation du vide', 'The shaping of the void');
    byId<HTMLButtonElement>('mirror-renounce').textContent = speak.pick('Renoncer', 'RENOUNCE');
    byId<HTMLElement>('intention-label').textContent = speak.pick('L\'INTENTION', 'THE INTENTION');
    for (const button of intentionButtons) {
      const theme = THEMES[button.dataset.theme as ThemeWire];
      const label = button.querySelector<HTMLElement>('b');
      if (theme !== undefined && label !== null) label.textContent = speak.pick(theme.intention, theme.intentionEn);
    }
    mirrorText.placeholder = speak.pick(
      'Écris ce que tu ne dis nulle part.\nPersonne ne saura. Même pas toi, après.',
      'Write what you say nowhere else.\nNo one will know. Not even you, after.',
    );
    byId<HTMLElement>('attach-line').textContent = speak.pick(
      'Une seule chose peut voyager avec elle, scellée sous la même clé :',
      'One single thing may travel with it, sealed under the same key:',
    );
    byId<HTMLElement>('mirror-law').textContent = speak.pick(
      'UNE SEULE LECTURE — AUCUNE TRACE DE TOI — TU SAURAS QU\'ON T\'A LU',
      'ONE SINGLE READING — NO TRACE OF YOU — YOU WILL KNOW IT WAS READ',
    );

    // The reading's furniture (reveal_sheet.dart).
    revealTitle.textContent = speak.pick('ÉCHO INTERCEPTÉ — LECTURE UNIQUE', 'ECHO INTERCEPTED — ONE SINGLE READING');
    revealCare.textContent = speak.pick('Si ces mots pèsent — un soutien existe', 'IF THESE WORDS WEIGH — SUPPORT EXISTS');
    revealReport.textContent = speak.pick('Signaler', 'REPORT');
    byId<HTMLButtonElement>('fate-relaunch').textContent = `↗ ${speak.pick('Relancer — un autre la lira', 'RELAUNCH — ANOTHER WILL READ IT')}`;
    byId<HTMLButtonElement>('fate-rest').textContent = `↓ ${speak.pick('Reposer — le laisser en paix', 'LAY IT TO REST — LET IT SLEEP')}`;
    byId<HTMLElement>('fate-hint').textContent = speak.pick(
      'GLISSE VERS LE HAUT POUR RELANCER — VERS LE BAS POUR REPOSER',
      'SWIPE UP TO RELAUNCH — DOWN TO LET IT REST',
    );
    byId<HTMLButtonElement>('fate-leave').textContent = speak.pick('Repartir sans rien', 'LEAVE WITH NOTHING');
    // The trace's two lines (reveal_sheet.dart): the page breaks where
    // the Dart does.
    const traceHint = byId<HTMLElement>('trace-hint');
    traceHint.replaceChildren();
    const traceLines = speak.pick(
      'Laisse une trace — une ligne, sans réponse possible.\nCelui qui a lancé cet écho ne saura jamais qui tu es.',
      'Leave a trace — one line, no reply possible.\nWhoever released this echo will never know who you are.',
    ).split('\n');
    traceLines.forEach((line, index) => {
      if (index > 0) traceHint.appendChild(document.createElement('br'));
      traceHint.appendChild(document.createTextNode(line));
    });
    traceInput.placeholder = speak.pick('une ligne, puis le vide', 'one line, then the void');
    byId<HTMLButtonElement>('trace-send').textContent = speak.pick('Envoyer la trace', 'SEND THE TRACE');
    byId<HTMLButtonElement>('trace-skip').textContent = speak.pick('Repartir sans rien', 'LEAVE WITH NOTHING');
  }
  voiceStatic();

  // The seal's state, between the page and the cadence (SealEcho.canSend):
  // an empty page seals nothing — the door stays shut and dimmed, it
  // never scolds.
  const mirrorState = { sealing: false, cooldownSeconds: 0, attached: false };
  function refreshMirrorSeal(): void {
    // SealEcho.canSend: a page with nothing to seal, and nothing travelling
    // with it, keeps the door shut.
    const canSend = mirrorState.attached || mirrorText.value.trim().length > 0;
    mirrorSeal.disabled = mirrorState.sealing || mirrorState.cooldownSeconds > 0 || !canSend;
    mirrorSeal.textContent = mirrorState.sealing
      ? speak.pick('Scellement…', 'SEALING…')
      : mirrorState.cooldownSeconds > 0
        ? `Le ciel souffle — ${mirrorState.cooldownSeconds} s`
        : speak.pick('Sceller & lancer', 'SEAL & RELEASE');
    mirrorSeal.classList.toggle('is-busy', mirrorState.sealing);
  }

  // The counter under the page: how much of the allotted length is written
  // — as the Dart's own counter writes it, with no space around the bar.
  mirrorText.addEventListener('input', () => {
    mirrorCount.textContent = `${mirrorText.value.length}/${mirrorText.maxLength}`;
    refreshMirrorSeal();
  });

  // The three intentions: a radio group (mirror_screen.dart) — one is
  // always chosen, teal first; each label wears its own tint.
  function chooseIntention(wire: ThemeWire): void {
    for (const other of intentionButtons) {
      const chosen = other.dataset.theme === wire;
      other.classList.toggle('is-active', chosen);
      other.setAttribute('aria-checked', String(chosen));
      if (chosen) intentionHint.textContent = speak.pick(THEMES[wire].hint, THEMES[wire].hintEn);
    }
  }
  for (const button of intentionButtons) {
    button.addEventListener('click', () => {
      // A pick is a tap on a door (mirror_screen.dart: themePick).
      options.pulse?.('themePick');
      chooseIntention(button.dataset.theme as ThemeWire);
    });
  }

  function flash(node: HTMLElement, ms: number): void {
    node.classList.add('is-on');
    clearTimeout(timers.get(node));
    timers.set(node, window.setTimeout(() => node.classList.remove('is-on'), ms));
  }

  function show(node: HTMLElement, visible: boolean): void {
    node.hidden = !visible;
  }

  // The machine's word (the HUD's showHud): said, then gone.
  function whisper(text: string): void {
    machineWhisper.textContent = text;
    flash(machineWhisper, MACHINE_WHISPER_MS);
  }

  // The care line beside the reading (reveal_sheet.dart): shown when the
  // words carry a theme (care_guard.dart), never quoting them.
  let careOpener: ((echo: ReadEcho) => void) | null = null;
  // The reader's SIGNALER: the ritual knows which echo is being read.
  let reportOpener: (() => void) | null = null;
  // ── The sling ── what lets go of a drag in flight when the fate leaves.
  let releaseSling: (() => void) | null = null;
  // ── End of the sling ──
  let veilFrame = 0;
  function showCare(echo: ReadEcho): void {
    const carries = careThemes(echo.text).length > 0;
    show(revealCare, carries);
    revealCare.onclick = carries ? () => careOpener!(echo) : null;
  }

  function clearRevealExtra(): void {
    cancelAnimationFrame(veilFrame);
    clearTimeout(timers.get(revealExtra));
    stopPlayback();
    // The trace had the door between its lines and its field: the block
    // goes back where the reading wants it.
    reveal.classList.remove('is-trace');
    reveal.insertBefore(revealExtra, revealReading);
    revealExtra.replaceChildren();
    revealExtra.classList.remove('is-clear', 'is-instant', 'is-fate', 'is-burned');
    delete revealExtra.dataset.echo;
    show(revealExtra, false);
    show(revealCare, false);
    revealCare.onclick = null;
  }

  // The veil's field of dots (reveal_sheet.dart): a fixed grain — step
  // 14 px, jitter ±5, radii 1.2 to 3.4, black — positions seeded once.
  function paintVeilDots(canvas: HTMLCanvasElement, veil: HTMLElement): void {
    const width = veil.clientWidth;
    const height = veil.clientHeight;
    if (width === 0 || height === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const context = canvas.getContext('2d');
    if (context === null) return;
    let seed = VEIL_SEED;
    const next = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    context.scale(ratio, ratio);
    context.fillStyle = 'rgba(0, 0, 0, 0.85)';
    for (let y = 0; y < height + VEIL_STEP_PX; y += VEIL_STEP_PX) {
      for (let x = 0; x < width + VEIL_STEP_PX; x += VEIL_STEP_PX) {
        const px = x + (next() - 0.5) * 2 * VEIL_JITTER_PX;
        const py = y + (next() - 0.5) * 2 * VEIL_JITTER_PX;
        context.beginPath();
        context.arc(px, py, 1.2 + next() * 2.2, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  // ScrambleText — map_screen's security theatre: a frontier travels the
  // text; letters behind it are resolved, a band of machine glyphs rides
  // it, what lies ahead is not there yet. In: the text surfaces. Out: it
  // dissolves.
  // `ms` is the whole travel — the Aube staggers its lines.
  function scramble(node: HTMLElement, text: string, mode: 'in' | 'out', ms: number = DURATIONS.scrambleMs): Promise<void> {
    const frames = Math.max(1, Math.round(ms / SCRAMBLE_FRAME_MS));
    const band = 0.08;
    let frame = 0;
    return new Promise<void>((resolve) => {
      function paint(): void {
        frame += 1;
        const t = frame / frames;
        const frontier = mode === 'in' ? t : 1 - t;
        let out = '';
        for (let i = 0; i < text.length; i += 1) {
          const letter = text[i]!;
          if (letter === '\n' || letter === ' ') {
            out += letter;
            continue;
          }
          const position = i / text.length;
          if (position < frontier - band) out += letter;
          else if (position < frontier + band) out += SCRAMBLE_GLYPHS[(frame * 7 + i * 13) % SCRAMBLE_GLYPHS.length]!;
        }
        // The blocks are dressed (app/naked.ts): no font of the page carries
        // them, and a bare one would ask for a whole slice of either.
        dress(node, out);
        if (frame < frames) {
          setTimeout(paint, SCRAMBLE_FRAME_MS);
        } else {
          node.textContent = mode === 'in' ? text : '';
          resolve();
        }
      }
      if (options.wantsReducedMotion()) {
        node.textContent = mode === 'in' ? text : '';
        resolve();
        return;
      }
      paint();
    });
  }

  // ── LA CHANSON ET LES ONDES: the desk speaks ───────────────────────
  // The four timbres as a legend (symphony.ts: WAVE_TIMBRES — verre,
  // cristal, archet, souffle, each in its hue), the one under the hand
  // lit while it plays, the note named live (note-name.ts). The legend
  // is dressed once, the first time a hand lands.
  const symphonyLegend = byId<HTMLElement>('symphony-legend');
  const symphonyNote = byId<HTMLElement>('symphony-note');
  let timbreChips: HTMLElement[] = [];

  function dressSymphonyLegend(): void {
    if (timbreChips.length > 0) return;
    timbreChips = WAVE_TIMBRES.map((timbre, index) => {
      const chip = document.createElement('span');
      chip.className = 'timbre';
      chip.dataset.timbre = String(index);
      chip.style.setProperty('--hue', `#${timbre.color.toString(16).padStart(6, '0')}`);
      chip.textContent = timbre.name;
      symphonyLegend.appendChild(chip);
      return chip;
    });
  }

  // The sky's own invitation while the hand has not played
  // (frequencies_screen.dart, _Hint): the centre of the void, dressed
  // once — shown and hidden by the hand's conduct.
  function dressSymphonyInvite(): void {
    if (symphonyInvite.childElementCount > 0) return;
    const word = document.createElement('span');
    word.className = 'invite-word';
    const line = document.createElement('span');
    line.className = 'invite-line';
    dress(word, SKY_INVITE.word);
    dress(line, SKY_INVITE.line);
    symphonyInvite.replaceChildren(word, line);
  }

  // The note under the hand — or none, once it lets go — named beside
  // the legend, in the hue of the timbre that sounds.
  function symphonyTouch(note: number | null, timbre: number | null): void {
    dressSymphonyLegend();
    setNoteName(symphonyNote, note);
    const hue = timbre === null ? undefined : WAVE_TIMBRES[timbre];
    symphonyNote.style.color = hue === undefined ? '' : `#${hue.color.toString(16).padStart(6, '0')}`;
    timbreChips.forEach((chip, index) => chip.classList.toggle('is-lit', index === timbre));
  }
  // ── End of LA CHANSON ET LES ONDES ─────────────────────────────────

  // ── The signal's sheet helpers (reception_sheet.dart) ──────────────
  // Two measures, two lines: the drift in the light at 65 hundredths,
  // the distance travelled — kilometres, then astronomical units
  // (reception.dart) — in cyan, eight under it. The tale: lines of the
  // serif, one under the other.
  function paintReceptionMeasures(drift: string, distance: string): void {
    receptionMeta.replaceChildren();
    const drifted = document.createElement('p');
    drifted.className = 'reception-drift';
    const travelled = document.createElement('p');
    travelled.className = 'reception-distance';
    // The French thousands wear the narrow space no font of the page
    // carries (app/naked.ts).
    dress(drifted, `DÉRIVÉ PENDANT ${drift}`);
    dress(travelled, `DISTANCE PARCOURUE ≈ ${distance}`);
    receptionMeta.append(drifted, travelled);
  }

  function receptionTaleLines(lines: readonly string[]): void {
    receptionTale.replaceChildren();
    lines.forEach((line, index) => {
      if (index > 0) receptionTale.appendChild(document.createElement('br'));
      receptionTale.appendChild(document.createTextNode(line));
    });
  }

  // The veil is a way out too (reception_sheet.dart:
  // barrierDismissible — a tap outside lets the sheet go the way PLUS
  // TARD does, nothing burnt; the reading's veil is not one,
  // reveal_sheet.dart). The tap that opened the sheet ends in a click
  // of its own: its press began before the sheet — it never closes it.
  let veilWay: (() => void) | null = null;
  let veilOpenedAtMs = -Infinity;
  let veilPressAtMs = -Infinity;
  window.addEventListener(
    'pointerdown',
    (event) => {
      veilPressAtMs = event.timeStamp;
    },
    { capture: true, passive: true },
  );
  document.addEventListener('click', (event) => {
    if (veilWay === null || veilPressAtMs < veilOpenedAtMs) return;
    if (event.target instanceof Node && reception.contains(event.target)) return;
    veilWay();
  });
  // ── End of the signal's sheet helpers ──────────────────────────────

  return {
    // ── The HUD's two lines (map_screen.dart) ───────────────────────
    // The headline: the one state that matters — teal when a signal
    // waits, cyan the rest of the time.
    setHeadline(text: string, signal: boolean): void {
      if (headlineLine.textContent !== text) headlineLine.textContent = text;
      headlineLine.classList.toggle('is-signal', signal);
    },

    // The quiet second line: the segments the law answers, joined by
    // breath marks. The counts are wrapped so a narrow phone folds them
    // away (V3.44); only what changed is redrawn.
    setSilent(segments: readonly SilentSegment[]): void {
      const line = segments.map((segment) => segment.text).join('·');
      if (silenceLine.dataset.line === line) return;
      silenceLine.dataset.line = line;
      silenceLine.replaceChildren();
      segments.forEach((segment, index) => {
        const piece = document.createElement('span');
        if (segment.count) piece.className = 'wide-only';
        piece.textContent = `${index === 0 ? '' : ' · '}${segment.text}`;
        silenceLine.appendChild(piece);
      });
    },

    // The fold (V3.70): under the survey zoom the two doors of writing
    // kneel into the pebble; `folded` says which side stands.
    setFolded(folded: boolean): void {
      fold.classList.toggle('is-folded', folded);
    },

    // A sheet, a desk or a map takes the foot of the sky: the doors of
    // writing step back.
    setFoldAway(away: boolean): void {
      fold.classList.toggle('is-away', away);
    },

    // The pebble's tap pins the doors open.
    onPebble(callback: () => void): void {
      pebble.addEventListener('click', callback);
    },

    setActiveStance(stance: string): void {
      for (const button of stanceButtons) {
        button.classList.toggle('is-active', button.dataset.stance === stance);
      }
    },

    onStance(callback: (stance: string) => void): void {
      for (const button of stanceButtons) {
        button.addEventListener('click', () => callback(button.dataset.stance!));
      }
    },

    onRecenter(callback: () => void): void {
      byId('recenter').addEventListener('click', callback);
    },

    onGate(callback: (gate: string) => void): void {
      for (const button of root.querySelectorAll<HTMLButtonElement>('[data-gate]')) {
        button.addEventListener('click', () => callback(button.dataset.gate!));
      }
    },

    setGateActive(gate: string, active: boolean): void {
      root.querySelector(`[data-gate="${gate}"]`)!.classList.toggle('is-active', active);
    },

    // The sound's door says its state (map_screen.dart, _SoundToggle) — its
    // rule dressed: Space Mono carries no « ─ », and asks for a slice for it.
    setSoundMuted(muted: boolean): void {
      dress(soundButton, muted ? 'Son ─ off' : 'Son ─ on');
      soundButton.setAttribute('aria-pressed', String(muted));
    },

    // The Symphonie: the desk rises, the travel hint steps aside — its
    // legend of timbres with it. The way back (frequencies_screen.dart:
    // ← LA CARTE) stands first of the header's row, and only then. Closed,
    // the first-time veil and the sky's invitation go with the desk:
    // neither was understood — the veil stands again next time, the
    // invitation while the hand has not played.
    setSymphonyOpen(open: boolean): void {
      symphonyShown = open;
      symphonyBar.hidden = !open;
      symphonyLeave.hidden = !open;
      symphonyInvite.hidden = true;
      if (!open) {
        symphonyGuide.hidden = true;
        symphonyGuide.onclick = null;
      }
      root.classList.toggle('is-symphony', open);
      if (open) {
        dressSymphonyLegend();
        dressSymphonyInvite();
      }
    },

    // The hand's conduct: the desk names the next gesture; at the first
    // step it stays quiet and the sky itself invites, at the centre of the
    // void.
    symphonyConduct(step: ConductStep): void {
      const line = CONDUCT_LINES[step];
      if (symphonyConductLine.textContent !== line) symphonyConductLine.textContent = line;
      symphonyConductLine.dataset.step = step;
      symphonyConductLine.hidden = line === '';
      symphonyInvite.hidden = !symphonyShown || step !== 'first';
    },

    // Three lines that make the Symphonie legible, once: the veil
    // takes the touch that dismisses it — never a note.
    showSymphonyGuide(onUnderstood: () => void): void {
      symphonyGuide.hidden = false;
      symphonyGuide.onclick = () => {
        symphonyGuide.hidden = true;
        symphonyGuide.onclick = null;
        onUnderstood();
      };
    },

    // Two lines: how many waves the ear holds, and where the nearest
    // stands. The bearing is empty when the void listens.
    symphonyStatus(count: string, bearing: string): void {
      if (symphonyStatusLine.textContent !== count) symphonyStatusLine.textContent = count;
      if (symphonyBearingLine.textContent !== bearing) symphonyBearingLine.textContent = bearing;
      symphonyBearingLine.hidden = bearing === '';
    },

    // The desk: the last notes as glyphs — height for pitch, hue for
    // timbre, lit for one's own hand, a bar for the ether's chord. The
    // conversation reads without ears.
    symphonyDesk(entries: readonly DeskNote[]): void {
      symphonyDeskLine.replaceChildren(
        ...entries.map((entry) => {
          const glyph = document.createElement('span');
          if (entry.answer) {
            glyph.className = 'desk-note is-answer';
          } else {
            glyph.className = `desk-note${entry.mine ? ' is-mine' : ''}${entry.rest ? ' is-rest' : ''}`;
            glyph.style.setProperty('--hue', entry.hue ?? '');
            glyph.style.transform = `translateY(-${Math.round(((entry.note ?? 0) / 19) * 34)}px)`;
          }
          return glyph;
        }),
      );
    },
    symphonyTouch,

    // ── The hovered world's name (map_screen.dart, _onFieldHover) ── One
    // label per body, shown only while the pointer rests on it: it rides
    // its body (the heavens' beat, the camera's pulse) and anchors outside
    // the body's tap zone, as the Dart's does. A name the HUD would cover
    // is not whispered.
    labels(sights: readonly LabelSight[], hovered: LabelSight | null): void {
      const hudBottom = hudBox.getBoundingClientRect().bottom;
      const width = window.innerWidth;
      const height = window.innerHeight;
      sights.forEach((sight, index) => {
        let node = labelNodes[index];
        if (node === undefined) {
          node = document.createElement('span');
          node.className = 'body-label';
          node.textContent = sight.name;
          labelsRoot.appendChild(node);
          labelNodes[index] = node;
        }
        const over = hovered !== null && hovered.name === sight.name;
        // A name the HUD would cover, or the hint below, is not whispered;
        // the frame's edges are the Dart's own clamps (labelPlace).
        node.classList.toggle('is-off', !over || !sight.onScreen || sight.sy < hudBottom + 8 || sight.sy > height - 92);
        if (over) {
          const place = labelPlace(sight, width, height);
          node.style.transform = `translate(${place.x.toFixed(1)}px, ${place.y.toFixed(1)}px)`;
        }
      });
    },

    // ── The hold ring ── HoldRingPainter: the circle is the star's box two
    // pixels in; the strokes are a fixed count of pixels whatever the box,
    // as the Dart's painter draws. The glow wakes with the charge; the arc
    // grows clockwise from the top, in slices of the sweep, its ends round.
    holdRing(visible, x, y, radiusPx, progress, color = 0xf4f4f6): void {
      ring.classList.toggle('is-on', visible);
      if (!visible || x === undefined || y === undefined || radiusPx === undefined || progress === undefined) return;
      // The SVG is the circle's own square (the viewBox's 100 units).
      const diameter = radiusPx * 2;
      const unitsPerPx = 100 / diameter;
      ring.style.width = `${diameter.toFixed(1)}px`;
      ring.style.height = `${diameter.toFixed(1)}px`;
      ring.style.transform = `translate(${(x - radiusPx).toFixed(1)}px, ${(y - radiusPx).toFixed(1)}px)`;
      // Another star, another halo: the slices take their colours once.
      if (color !== ringHalo) {
        ringHalo = color;
        arcSlices.forEach((slice, k) => {
          slice.style.stroke = sweepColor(color, (k + 0.5) / HOLD_ARC_SLICES);
        });
      }
      ringGlow.style.stroke = cssFade(color, progress * HOLD_GLOW_ALPHA);
      ringGlow.style.filter = `blur(${(HOLD_GLOW_BLUR_PX * unitsPerPx).toFixed(2)}px)`;
      // The whole slices stand; the one in progress is cut to the charge.
      const units = progress * HOLD_ARC_SLICES;
      const whole = Math.floor(units);
      const part = units - whole;
      arcSlices.forEach((slice, k) => {
        slice.style.display = k < whole ? '' : 'none';
      });
      if (whole < HOLD_ARC_SLICES && part > 0) {
        const from = (whole / HOLD_ARC_SLICES) * Math.PI * 2;
        arcPartial.style.display = '';
        arcPartial.setAttribute('d', arcPath(50, 50, 50, from, from + (part / HOLD_ARC_SLICES) * Math.PI * 2));
        arcPartial.style.stroke = sweepColor(color, (whole + part / 2) / HOLD_ARC_SLICES);
      } else {
        arcPartial.style.display = 'none';
      }
      // The round ends: a dot at the start, a dot at the tip — half the stroke wide.
      const shown = progress > 0;
      capStart.style.display = shown ? '' : 'none';
      capTip.style.display = shown ? '' : 'none';
      if (shown) {
        const capRadius = ((HOLD_ARC_STROKE_PX / 2) * unitsPerPx).toFixed(3);
        const tip = arcPoint(50, 50, 50, progress * Math.PI * 2);
        capStart.setAttribute('cx', '50');
        capStart.setAttribute('cy', '0');
        capStart.setAttribute('r', capRadius);
        capStart.style.fill = sweepColor(color, 0);
        capTip.setAttribute('cx', tip.x.toFixed(3));
        capTip.setAttribute('cy', tip.y.toFixed(3));
        capTip.setAttribute('r', capRadius);
        capTip.style.fill = sweepColor(color, progress);
      }
    },
    // ── End of the hold ring ──

    machineWhisper(text: string): void {
      whisper(text);
    },

    territoryWhisper(title: string, line: string): void {
      territoryWhisper.querySelector('.title')!.textContent = title;
      territoryWhisper.querySelector('.line')!.textContent = line;
      flash(territoryWhisper, TERRITORY_WHISPER_MS);
      root.classList.add('is-whispering');
      clearTimeout(timers.get(labelsRoot));
      timers.set(
        labelsRoot,
        window.setTimeout(() => root.classList.remove('is-whispering'), TERRITORY_WHISPER_MS),
      );
    },

    dismissHint(): void {
      hint.classList.remove('is-on');
      hint.classList.add('is-off');
    },

    // ── The wheel whisper ── (map_screen.dart, _EyeWhisper): the one
    // breath a desktop eye hears about the zoom — shown by the guide
    // alone (state/eye-guide.ts), never by the page's own will.
    showEyeWhisper(): void {
      hint.classList.remove('is-off');
      hint.classList.add('is-on');
    },
    // ── End of the wheel whisper ──

    // ── The Seuil ────────────────────────────────────────────────────
    onEnter(callback: () => void): void {
      byId('enter').addEventListener('click', callback);
    },

    closeSeuil(): void {
      seuil.classList.add('is-crossed');
      root.classList.remove('is-seuil');
    },

    // The Seuil shows once (kenos.onboarded): a traveller who crossed it
    // lands on the sky, without a flash of the door.
    skipSeuil(): void {
      seuil.classList.add('is-instant', 'is-crossed');
      root.classList.remove('is-seuil');
    },

    // ── The origin node ──────────────────────────────────────────────
    // origin_node.dart: the ember's warmth grows with the stardust, nine
    // motes at most ride around it — impact made visible, capped so the
    // sky stays a void, never a trophy shelf.
    renderOrigin(stardust: number): void {
      const shown = Math.min(stardust, MAX_MOTES);
      origin.style.setProperty('--warmth', clamp01(0.35 + 0.05 * stardust, 0.35, 0.85).toFixed(3));
      origin.setAttribute(
        'aria-label',
        `Ton nœud d'origine — ${stardust} poussière${stardust > 1 ? 's' : ''} d'étoile`,
      );
      while (moteNodes.length < shown) {
        const index = moteNodes.length;
        const mote = document.createElement('span');
        mote.className = 'mote';
        mote.style.setProperty('--seed', `${((index * 137.508) % 360).toFixed(1)}deg`);
        mote.style.setProperty('--radius', `${(16 + ((8 * ((index % 3) + 1)) / 3) * 2).toFixed(2)}px`);
        mote.style.setProperty('--period', `${9 + index}s`);
        originMotes.appendChild(mote);
        moteNodes.push(mote);
      }
      moteNodes.forEach((mote, index) => {
        mote.hidden = index >= shown;
      });
    },

    // A trace waits at home: the ember says where.
    setSignalWaiting(count: number): void {
      originBead.hidden = count <= 0;
    },

    onOriginTap(callback: () => void): void {
      origin.addEventListener('click', callback);
    },

    // ── Observatoire ── The hidden door's listeners are armed at init
    // (the block under the Seuil's furniture, above); this only listens.
    onOriginHold(callback: () => void): void {
      originHolds.push(callback);
    },
    // ── End of the observatoire ──

    // ── The impact ───────────────────────────────────────────────────
    // impact_screen.dart: the quiet observation, its four counters, and
    // the one way out of a body.
    toggleImpact(stats: UserStats): void {
      if (this.impactOpen) this.closeImpact();
      else this.openImpact(stats);
    },

    openImpact(stats: UserStats): void {
      this.renderImpact(stats);
      impact.classList.add('is-open');
      root.classList.add('is-impact');
    },

    closeImpact(): void {
      impact.classList.remove('is-open');
      root.classList.remove('is-impact');
    },

    get impactOpen(): boolean {
      return impact.classList.contains('is-open');
    },

    renderImpact(stats: UserStats): void {
      impactMessage.textContent = resonanceMessage(stats);
      impactLedger.replaceChildren(
        ...IMPACT_CARDS.map((card) => {
          const item = document.createElement('li');
          item.style.borderColor = rgba(card.color, 0.3);
          const label = document.createElement('span');
          label.className = 'impact-label';
          label.style.color = rgba(card.color, 0.6);
          label.textContent = card.label;
          const value = document.createElement('b');
          value.className = 'impact-value';
          value.style.color = card.color;
          value.textContent = String(stats[card.field]);
          // ── The card's glyph ── impact_screen.dart, _StatCard: the icon
          // at 28, in the card's colour at 0.72. The inline symbol of
          // index.html, posed by reference — built node by node, never a
          // string of markup.
          const glyph = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          glyph.setAttribute('class', 'impact-icon');
          glyph.setAttribute('viewBox', '0 0 24 24');
          glyph.setAttribute('aria-hidden', 'true');
          const reference = document.createElementNS('http://www.w3.org/2000/svg', 'use');
          reference.setAttribute('href', `#impact-icon-${card.icon}`);
          glyph.append(reference);
          glyph.style.color = rgba(card.color, 0.72);
          // ── End of the card's glyph ──
          item.append(label, value, glyph);
          return item;
        }),
      );
    },

    onImpactClose(callback: () => void): void {
      byId('impact-close').addEventListener('click', callback);
    },

    // ── Braise (LA BRAISE) ────────────────────────────────────────────
    // The Impact's discreet forge line, muted while the ether mints (the
    // Dart had no such guard: two taps, two sheets, the first link dead).
    onImpactForge(callback: () => Promise<void>): void {
      impactForge.addEventListener('click', () => {
        if (impactForge.disabled) return;
        this.setImpactForging(true);
        const quiet = (): void => this.setImpactForging(false);
        void callback().then(quiet, quiet);
      });
    },

    setImpactForging(forging: boolean): void {
      impactForge.disabled = forging;
      impactForge.setAttribute('aria-busy', forging ? 'true' : 'false');
    },

    // The rules stand again on a device that never crossed them: its Seuil
    // was lifted by a link that carried its own threshold — or by a
    // mourning — and the way back to the void is the door's.
    standSeuil(): void {
      seuil.classList.remove('is-crossed');
      root.classList.add('is-seuil');
    },

    // ── L'Aube ───────────────────────────────────────────────────────
    // What happened during the absence, told once at the threshold; and,
    // for a traveller who never signed it, the pact — a barrier that
    // only the button crosses. Resolves when the traveller enters.
    showAube({ lines, signal, pactPending, onEnter }: AubeOptions): Promise<void> {
      return new Promise<void>((resolve) => {
        let open = true;
        const close = (): void => {
          if (!open) return;
          open = false;
          onEnter?.();
          aube.hidden = true;
          aube.onpointerdown = null;
          aubeEnter.onclick = null;
          aubeTouch.onclick = null;
          // The furniture comes back with the traveller.
          root.classList.remove('is-aube');
          resolve();
        };
        aubeLines.replaceChildren();
        aubeSignal.textContent = signal;
        show(aubeSignal, signal !== '');
        show(aubePact, pactPending);
        show(aubeEnter, pactPending);
        show(aubeTouch, !pactPending);
        aubeEnter.onclick = close;
        // News may be dismissed at a touch; the accord may not. The touch's
        // own door answers the keyboard the same.
        aube.onpointerdown = pactPending ? null : close;
        aubeTouch.onclick = pactPending ? null : close;
        // The sky's furniture waits while the Aube speaks.
        root.classList.add('is-aube');
        aube.hidden = false;
        // The lines emerge one after the other, like decryption.
        lines.forEach((line, index) => {
          const node = document.createElement('p');
          node.className = 'aube-line';
          aubeLines.appendChild(node);
          setTimeout(() => scramble(node, line, 'in', 900 + index * 350), 120 + index * 350);
        });
      });
    },

    // ── LE PREMIER CIEL ───────────────────────────────────────────────
    // The first sky's tutorial (the port's own, 31/12): three veils in one
    // — to travel, to read, where the doors stand. A touch anywhere but on
    // PASSER leaves a veil, as the rings' guide's does; the doors answer
    // the keyboard (a pointer's touch is the veil's — a door would else
    // count it twice); PASSER leaves all three. A mouse's eye is taught
    // the wheel, a finger's the pinch. Resolves when the last lifts — or
    // is passed.
    showTutorial(): Promise<void> {
      return new Promise<void>((resolve) => {
        const words = tutorialWords(speak);
        const coarse = window.matchMedia('(pointer: coarse)').matches;
        const total = words.veils.length;
        let at = 0;
        let open = true;
        const close = (): void => {
          if (!open) return;
          open = false;
          tutorialVeil.onpointerdown = null;
          tutorialEnter.onclick = null;
          tutorialSkip.onclick = null;
          tutorialVeil.hidden = true;
          // The furniture comes back with the traveller.
          root.classList.remove('is-aube');
          resolve();
        };
        const dress = (): void => {
          const veil = words.veils[at]!;
          const last = at === total - 1;
          tutorialName.textContent = veil.name;
          tutorialStep.textContent = `${at + 1} / ${total}`;
          tutorialLine.textContent = veil.line;
          const lines = coarse ? veil.body : (veil.bodyDesk ?? veil.body);
          tutorialBody.replaceChildren(
            ...lines.map((line) => {
              const node = document.createElement('p');
              node.className = veil.places === true ? 'guide-body tutorial-place' : 'guide-body';
              node.textContent = line;
              return node;
            }),
          );
          tutorialVeil.classList.toggle('is-plan', veil.places === true);
          tutorialEnter.textContent = last ? words.enter : words.next;
        };
        const advance = (): void => {
          if (!open) return;
          at += 1;
          if (at >= total) {
            close();
            return;
          }
          dress();
        };
        // The keyboard's click alone (detail 0): a pointer's press already
        // stepped through the veil.
        const fromKeyboard = (event: MouseEvent): void => {
          if (event.detail === 0) advance();
        };
        tutorialVeil.onpointerdown = (event) => {
          // PASSER is left to its own click — a press on it is not a step.
          if (event.target instanceof Element && event.target.closest('#tutorial-skip') !== null) return;
          advance();
        };
        tutorialEnter.onclick = fromKeyboard;
        tutorialSkip.textContent = words.skip;
        tutorialSkip.onclick = close;
        dress();
        // The sky's furniture waits while the tutorial speaks.
        root.classList.add('is-aube');
        tutorialVeil.hidden = false;
      });
    },

    // LA CARTE's foot: the tutorial again (the page closes the sheet).
    onTutorialReplay(callback: () => void): void {
      byId<HTMLButtonElement>('skymap-tutorial').addEventListener('click', callback);
    },

    // ── The Mirror ───────────────────────────────────────────────────
    onMirrorSubmit(callback: () => void): void {
      mirrorSeal.addEventListener('click', () => callback());
    },

    onMirrorRenounce(callback: () => void): void {
      byId('mirror-renounce').addEventListener('click', callback);
    },

    mirrorValue(maxChars: number): MirrorDraft {
      const text = mirrorText.value.trim().slice(0, maxChars);
      const selected = root.querySelector<HTMLElement>('#intentions .is-active');
      return { text, theme: selected === null ? 'TEAL' : (selected.dataset.theme as ThemeWire) };
    },

    setMirrorBusy({ sealing, cooldownSeconds }: MirrorBusyOptions): void {
      if (sealing !== undefined) mirrorState.sealing = sealing;
      if (cooldownSeconds !== undefined) mirrorState.cooldownSeconds = cooldownSeconds;
      refreshMirrorSeal();
    },

    // Something travels with the thought — or nothing does any more.
    setMirrorAttached(attached: boolean): void {
      mirrorState.attached = attached;
      refreshMirrorSeal();
    },

    // The Mirror's own word (the product's HUD): a refusal, a verdict —
    // said, then gone.
    mirrorWord(text: string): void {
      mirrorTale.textContent = text;
      clearTimeout(timers.get(mirrorTale));
      if (text !== '') {
        timers.set(
          mirrorTale,
          window.setTimeout(() => {
            mirrorTale.textContent = '';
          }, MACHINE_WHISPER_MS),
        );
      }
    },

    // The Mirror opens blank every time: a page, teal by default.
    openMirror(): void {
      mirror.classList.add('is-open');
      root.classList.add('is-mirror');
      mirrorText.value = '';
      mirrorTale.textContent = '';
      chooseIntention('TEAL');
      mirrorState.attached = false;
      mirrorText.dispatchEvent(new Event('input'));
      mirrorText.focus();
    },

    closeMirror(): void {
      mirror.classList.remove('is-open');
      root.classList.remove('is-mirror');
      // The page gives the keys back to the sky.
      if (document.activeElement === mirrorText) mirrorText.blur();
    },

    get mirrorOpen(): boolean {
      return mirror.classList.contains('is-open');
    },

    // The sealing theatre: the thought leaves the page at once — only the
    // theatre shows it, dissolving into machine glyphs.
    mirrorScramble(text: string): Promise<void> {
      mirrorText.value = '';
      mirrorText.dispatchEvent(new Event('input'));
      return scramble(mirrorTale, text, 'out');
    },

    // The ether refused the thought: the page gives it back whole — the
    // product's own controller never let it go (mirror_screen.dart).
    restoreMirrorDraft(text: string): void {
      mirrorText.value = text;
      mirrorText.dispatchEvent(new Event('input'));
    },

    // ── The reveal: reading, then fate, then the trace ───────────────
    openReveal({ voyage }: RevealOptions): void {
      clearRevealExtra();
      // The voyage in the Dart's order, a line each (reveal_sheet.dart,
      // _buildReading): under the text and what travelled with it, over
      // the end. The title in teal stands for the reading alone.
      reveal.insertBefore(revealMeta, revealReading);
      revealMeta.replaceChildren();
      for (const [className, words] of [['reveal-origin', voyage.origin], ['reveal-drift', voyage.drift], ['reveal-launch', voyage.launch]] as const) {
        if (words === '') continue;
        const line = document.createElement('p');
        line.className = className;
        line.textContent = words;
        revealMeta.appendChild(line);
      }
      show(revealTitle, true);
      // A fresh reading: the page forgets the last fate's italics.
      revealText.className = '';
      show(revealReading, true);
      show(revealFate, false);
      show(revealTrace, false);
      // ── The reading's end ── a fresh window: the whole ten seconds, the bar empty.
      revealCount.textContent = '10.0 S';
      revealBurnFill.style.width = '0%';
      // ── End of the reading's end ──
      // The reading carries no decision furniture — the text, the
      // countdown, the quiet doors: the care, and SIGNALER (V3.91).
      show(revealReport, true);
      revealReport.onclick = () => reportOpener!();
      reveal.classList.remove('is-instant');
      reveal.classList.add('is-open');
    },

    revealText(text: string, instant: boolean): Promise<void> {
      revealText.dataset.instant = instant ? 'yes' : 'no';
      return scramble(revealText, text, 'in', DURATIONS.readingScrambleMs);
    },

    // What travelled with the thought (reveal_sheet.dart): the veiled
    // image, the voice fragment, the cultural door — SIGNAL BROUILLÉ
    // for 3 500 ms, then clear. The care line stands beside the reading
    // when the words carry a theme: it never quotes, it only listens.
    revealAttachments(echo: ReadEcho, { instant }: RevealExtraOptions): void {
      clearRevealExtra();
      const hasMedia = echo.media !== null;
      const hasDoor = echo.excerpt !== null;
      show(revealExtra, hasMedia || hasDoor);
      if (!hasMedia && !hasDoor) {
        showCare(echo);
        return;
      }
      revealExtra.dataset.echo = echo.id;

      if (hasMedia && echo.media.kind === 'image') {
        const piece = document.createElement('div');
        piece.className = 'reveal-piece is-image';
        const veil = document.createElement('div');
        veil.className = 'veil';
        const image = document.createElement('img');
        image.alt = '';
        image.src = echo.media.dataUrl;
        const blur = document.createElement('span');
        blur.className = 'veil-blur';
        const dots = document.createElement('canvas');
        dots.className = 'veil-dots';
        veil.append(image, blur, dots);
        piece.appendChild(veil);
        revealExtra.appendChild(piece);
        // The field of dots, drawn once the veil has its size.
        requestAnimationFrame(() => paintVeilDots(dots, veil));
      } else if (hasMedia) {
        const piece = document.createElement('div');
        piece.className = 'reveal-piece is-audio';
        const scrambled = document.createElement('p');
        scrambled.className = 'piece-scrambled';
        scrambled.textContent = speak.pick('SIGNAL BROUILLÉ…', 'SIGNAL SCRAMBLED…');
        piece.appendChild(scrambled);
        const body = document.createElement('div');
        body.className = 'piece-body';
        const play = document.createElement('button');
        play.type = 'button';
        play.className = 'piece-play';
        play.setAttribute('aria-label', 'Écouter le fragment');
        play.textContent = '▷';
        play.onclick = () => {
          const playing = play.classList.toggle('is-on');
          play.textContent = playing ? '□' : '▷';
          if (!playing) {
            stopPlayback();
            return;
          }
          playAudio(
            echo.media!.dataUrl,
            () => {
              play.classList.remove('is-on');
              play.textContent = '▷';
            },
            () => {
              play.classList.remove('is-on');
              play.textContent = '▷';
              const word = document.createElement('p');
              word.className = 'piece-word';
              word.textContent = mediaWords(speak).fragmentDissolved;
              piece.appendChild(word);
            },
          );
        };
        body.appendChild(play);
        piece.appendChild(body);
        revealExtra.appendChild(piece);
      }

      if (hasDoor) {
        const piece = document.createElement('div');
        piece.className = 'reveal-piece is-door';
        // The door's veil stays French (reveal_sheet.dart speaks the
        // fragment's, never the door's).
        const scrambled = document.createElement('p');
        scrambled.className = 'piece-scrambled';
        scrambled.textContent = 'SIGNAL BROUILLÉ…';
        piece.appendChild(scrambled);
        const body = document.createElement('div');
        body.className = 'piece-body';
        // A song lends a borrowed voice inside the void (reveal_sheet.dart,
        // _PreviewListen): a thirty-second preview the ether resolves for
        // the track the reader alone unsealed. It never plays unasked —
        // the ear asks, like the eye holds — and it burns with the echo.
        if (echo.excerpt.kind === 'song') {
          const hear = speak.pick('ÉCOUTER UN FRAGMENT', 'LISTEN TO A FRAGMENT');
          const silence = speak.pick('TAIRE LA VOIX', 'SILENCE THE VOICE');
          const listen = document.createElement('button');
          listen.type = 'button';
          listen.className = 'attach-act';
          listen.textContent = hear;
          let lending = false;
          const rest = (): void => {
            listen.classList.remove('is-on');
            listen.textContent = hear;
          };
          listen.onclick = () => {
            if (listen.classList.contains('is-on')) {
              stopPlayback();
              rest();
              return;
            }
            if (lending) return;
            // The ether is asked once; a reading that closed meanwhile
            // is never answered with a voice.
            lending = true;
            listen.disabled = true;
            const trackId = echo.excerpt!.id;
            const asked = options.doorPreview === undefined ? Promise.resolve(null) : options.doorPreview(trackId);
            void asked
              .catch(() => null)
              .then((url) => {
                lending = false;
                listen.disabled = false;
                if (!piece.isConnected || revealExtra.dataset.echo !== echo.id) return;
                if (url === null) {
                  whisper(speak.pick('LA VOIX RESTE HORS DU VIDE.', 'THE VOICE STAYS OUTSIDE THE VOID.'));
                  return;
                }
                playAudio(
                  url,
                  rest,
                  () => {
                    rest();
                    whisper(speak.pick('LA VOIX S\u2019EST DISSOUTE.', 'THE VOICE HAS DISSOLVED.'));
                  },
                );
                listen.classList.add('is-on');
                listen.textContent = silence;
              });
          };
          const legend = document.createElement('p');
          legend.className = 'piece-legend';
          legend.textContent = speak.pick('LA VOIX EMPRUNTÉE BRÛLE AVEC L\u2019ÉCHO', 'THE BORROWED VOICE BURNS WITH THE ECHO');
          const voice = document.createElement('div');
          voice.className = 'piece-voice';
          voice.append(listen, legend);
          body.appendChild(voice);
        }
        const label = document.createElement('p');
        label.className = 'piece-label';
        label.textContent = EXCERPT_LABELS[echo.excerpt.kind];
        const tale = document.createElement('p');
        tale.className = 'piece-tale';
        tale.textContent = speak.pick(
          'La porte s\u2019ouvre hors du vide — elle ne reviendra pas.',
          'The door opens outside the void — it will not return.',
        );
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'attach-act';
        open.textContent = speak.pick('Ouvrir la porte', 'OPEN THE DOOR');
        open.onclick = () => {
          // Outside the void, in the traveller's own browser or app.
          const tab = window.open(doorUrl(echo.excerpt!), '_blank', 'noopener,noreferrer');
          if (tab === null) {
            const word = document.createElement('p');
            word.className = 'piece-word';
            word.textContent = speak.pick('LA PORTE EST FERMÉE.', 'THE DOOR IS SHUT.');
            piece.appendChild(word);
          }
        };
        body.append(label, tale, open);
        piece.appendChild(body);
        revealExtra.appendChild(piece);
      }


      // The clarity: 3 500 ms from the opening of the sheet — the veil
      // thins as it goes, the door and the fragment come at its end.
      const veil = revealExtra.querySelector<HTMLElement>('.veil');
      if (instant || options.wantsReducedMotion()) {
        revealExtra.classList.add('is-instant', 'is-clear');
      } else {
        const startedAt = performance.now();
        const unveil = (wallMs: number): void => {
          const veilLeft = Math.max(0, 1 - (wallMs - startedAt) / CLARITY_MS);
          if (veil !== null) veil.style.setProperty('--veil', veilLeft.toFixed(3));
          if (veilLeft > 0) veilFrame = requestAnimationFrame(unveil);
        };
        veilFrame = requestAnimationFrame(unveil);
        timers.set(
          revealExtra,
          window.setTimeout(() => {
            if (revealExtra.dataset.echo === echo.id) revealExtra.classList.add('is-clear');
          }, CLARITY_MS),
        );
      }
      showCare(echo);
    },

    // The door comes back on the ashes (reveal_sheet.dart: it shows at
    // the reading and at the trace, never at the fate).
    onRevealCare(callback: (echo: ReadEcho) => void): void {
      careOpener = callback;
    },

    onRevealReport(callback: () => void): void {
      reportOpener = callback;
    },

    // ── The reading's end ── reveal_sheet.dart, _buildReading: the seconds
    // to the tenth over « S », and the bar filling with the window as it
    // burns — rose, the one colour destruction owns. The ritual hands the
    // seconds left; the whole window is ten.
    setCountdown(seconds: number): void {
      revealCount.textContent = `${seconds.toFixed(1)} S`;
      revealBurnFill.style.width = `${(clamp01(1 - seconds / (DURATIONS.burnWindowMs / 1000), 0, 1) * 100).toFixed(2)}%`;
    },
    // ── End of the reading's end ──

    // The fate moment (V3.91): two hands — RELANCER, REPOSER — the sling
    // (swipe up relaunches, down lets it rest) and the quiet exit.
    showFate({ onDecide }: FateOptions): void {
      show(revealTitle, false);
      // The Dart's fate panel (_buildFate) opens with the word: the line
      // goes back above the text for the fate and stays there for the trace.
      reveal.insertBefore(revealMeta, revealText);
      revealMeta.textContent = speak.pick('L’ÉCHO S’EST DISSOUS.', 'THE ECHO HAS DISSOLVED.');
      revealText.className = 'is-italic';
      revealText.textContent = speak.pick('son destin t\'appartient', 'its fate is yours now');
      show(revealReading, false);
      show(revealTrace, false);
      show(revealFate, true);
      // On the ashes, only the door stays (reveal_sheet.dart): the
      // borrowed voice burned with the text, at the fate and at the trace.
      revealExtra.classList.add('is-fate', 'is-burned');
      stopPlayback();
      show(revealCare, false);
      show(revealReport, false);
      byId<HTMLButtonElement>('fate-relaunch').onclick = () => onDecide(true);
      byId<HTMLButtonElement>('fate-rest').onclick = () => onDecide(false);
      byId<HTMLButtonElement>('fate-leave').onclick = () => onDecide(null);
      // ── The sling (reveal_sheet.dart, V3.91; sling.ts) ── The panel
      // follows the hand while it decides: a travel of ninety damped
      // pixels or a flick of 650 px/s decides — a slip of the finger never
      // does. The pointer is held once the hand means it: until then, a
      // tap stays a tap for the doors above.
      const sling = createSlingTracker();
      let slingPointer: number | null = null;
      const unFollow = (): void => {
        reveal.classList.remove('is-slinging');
        reveal.style.removeProperty('--sling');
      };
      const release = (): void => {
        const held = slingPointer;
        slingPointer = null;
        if (held !== null && reveal.hasPointerCapture(held)) reveal.releasePointerCapture(held);
        unFollow();
      };
      releaseSling = release;
      reveal.onpointerdown = (event) => {
        if (event.button !== 0) return;
        slingPointer = event.pointerId;
        sling.start(event.clientY, event.timeStamp);
      };
      reveal.onpointermove = (event) => {
        if (event.pointerId !== slingPointer) return;
        const offsetPx = sling.move(event.clientY, event.timeStamp);
        if (Math.abs(sling.travelPx) <= SLING_SLOP_PX) return;
        try {
          if (!reveal.hasPointerCapture(event.pointerId)) reveal.setPointerCapture(event.pointerId);
        } catch {
          // The pointer is gone: the release will end the gesture.
        }
        reveal.classList.add('is-slinging');
        reveal.style.setProperty('--sling', `${offsetPx.toFixed(1)}px`);
      };
      const endSling = (event: PointerEvent, cancelled: boolean): void => {
        if (event.pointerId !== slingPointer) return;
        const verdict = cancelled ? null : sling.end(event.timeStamp);
        release();
        if (verdict !== null) onDecide(verdict === 'relaunch');
      };
      reveal.onpointerup = (event) => endSling(event, false);
      reveal.onpointercancel = (event) => endSling(event, true);
      // A capture taken away (the sheet hidden, the window blurred) ends
      // the gesture without a decision.
      reveal.onlostpointercapture = () => {
        if (slingPointer !== null) release();
      };
    },

    hideFate(): void {
      show(revealFate, false);
      reveal.onpointerdown = null;
      reveal.onpointermove = null;
      reveal.onpointerup = null;
      reveal.onpointercancel = null;
      reveal.onlostpointercapture = null;
      releaseSling?.();
      releaseSling = null;
    },

    showTrace({ onDecide }: TraceOptions): void {
      show(revealTitle, false);
      revealMeta.textContent = '';
      revealText.className = 'is-italic';
      revealText.textContent = speak.pick('As-tu été touché ?', 'Were you touched?');
      show(revealFate, false);
      show(revealTrace, true);
      revealExtra.classList.remove('is-fate');
      // The Dart's trace (reveal_sheet.dart, _buildTrace): the question,
      // fourteen, the two lines, eighteen, the door the echo carried — it
      // stands until the panel closes —, twenty-six, the line to write.
      reveal.classList.add('is-trace');
      revealTrace.insertBefore(revealExtra, traceInput);
      traceInput.value = '';
      // The count of the allotted length (reveal_sheet.dart, maxLength's
      // counter): under the field, at the right, out of the ear's way.
      const countTrace = (): void => {
        traceCount.textContent = `${traceInput.value.length}/${traceInput.maxLength}`;
      };
      countTrace();
      traceInput.oninput = countTrace;
      byId<HTMLButtonElement>('trace-send').onclick = () => onDecide(traceInput.value.trim());
      byId<HTMLButtonElement>('trace-skip').onclick = () => onDecide(null);
      traceInput.onkeydown = (event) => {
        if (event.key === 'Enter') onDecide(traceInput.value.trim());
      };
    },

    hideTrace(): void {
      show(revealTrace, false);
      traceInput.oninput = null;
      if (document.activeElement === traceInput) traceInput.blur();
    },

    // The verdict of a gesture — the phoenix, a refusal, a trace — stays
    // a moment, then the sheet leaves.
    showVerdict({ text, tone }: VerdictOptions): Promise<void> {
      show(revealTitle, false);
      revealMeta.textContent = '';
      show(revealReading, false);
      show(revealFate, false);
      show(revealTrace, false);
      show(revealExtra, false);
      show(revealCare, false);
      show(revealReport, false);
      stopPlayback();
      revealText.className = tone === 'teal' ? 'is-italic is-teal' : 'is-italic';
      revealText.dataset.instant = 'no';
      return scramble(revealText, text, 'in');
    },

    closeReveal(instant: boolean): void {
      clearRevealExtra();
      reveal.classList.toggle('is-instant', instant);
      reveal.classList.remove('is-open');
    },

    // ── What never burns: a vestige, a poem ──────────────────────────
    openLecture({ kind, text, source, note }: LectureOptions): void {
      byId('lecture-kind').textContent = kind;
      byId('lecture-text').textContent = text;
      byId('lecture-source').textContent = source;
      byId('lecture-note').textContent = note;
      lecture.classList.add('is-open');
    },

    onLectureClose(callback: () => void): void {
      lecture.addEventListener('click', callback);
    },

    closeLecture(): void {
      lecture.classList.remove('is-open');
    },

    // ── The plaque of a world (celestial_plaque.dart) ────────────────
    // Nature, name, two lines — and, for an anchor, what orbits it and
    // the way there; for a wanderer, that nothing orbits it yet. And
    // the place, shareable: a link that lands another eye right here.
    openPlaque({ title, kind, poem, anchor, onTravel, onShare }: PlaqueOptions): void {
      plaqueKind.textContent = kind;
      plaqueName.textContent = title;
      plaquePoem.textContent = poem;
      const hasAnchor = anchor !== null;
      plaqueOrbit.hidden = !hasAnchor;
      plaqueIdle.hidden = hasAnchor;
      if (hasAnchor) {
        plaqueIntention.textContent = `INTENTION — ${anchor.intention}`;
        plaqueIntention.style.color = anchor.color;
        plaqueOrbitText.textContent = anchor.orbitText;
      }
      plaqueTravel.textContent = hasAnchor ? PLAQUE_LINES.travel : PLAQUE_LINES.back;
      plaqueTravel.onclick = onTravel;
      plaqueShare.hidden = onShare === undefined;
      plaqueShare.onclick = onShare ?? null;
      plaque.classList.add('is-open');
    },

    closePlaque(): void {
      plaque.classList.remove('is-open');
    },

    // ── The signal ───────────────────────────────────────────────────
    // reception_sheet.dart: the title, the tale, the two measures, and
    // two ways out — BRÛLER by the hand, or PLUS TARD (the star keeps
    // pulsing). V3.88 — the author's quiet door: a stranger's line can
    // land on a wound; it stands only when the words carried weight,
    // never in the face of the trace. The sheet speaks French to
    // everyone, as the Dart writes it: none of its words are picked. Its
    // measures, its tale's lines and its veil's tap are dressed above,
    // among the sheet's helpers.
    openReception({ drift, distance, trace, hasTrace, onBurn, onLater, onCare }: ReceptionOptions): void {
      reception.classList.remove('is-waiting');
      veilOpenedAtMs = performance.now();
      veilWay = onLater;
      receptionKicker.textContent = 'TON ÉCHO A ÉTÉ LU';
      receptionTaleLines(['Un inconnu l’a intercepté quelque part dans le vide.', 'L’écho n’existe plus — ce signal est tout ce qui revient.']);
      paintReceptionMeasures(drift, distance);
      // The stranger's line deciphering (ScrambleText, 1 100 ms), and
      // its name under it — both only when a line came back.
      const reply = receptionTrace;
      reply.textContent = trace;
      reply.classList.toggle('is-silence', !hasTrace);
      show(reply, true);
      receptionLabel.hidden = !hasTrace;
      if (hasTrace) void scramble(reply, trace, 'in', DURATIONS.readingScrambleMs);
      receptionBurn.textContent = 'Brûler le signal';
      receptionBurn.onclick = onBurn;
      show(receptionBurn, true);
      show(receptionFoot, true);
      receptionLater.onclick = onLater;
      show(receptionLater, true);
      const carries = hasTrace && careThemes(trace).length > 0;
      show(receptionCare, carries);
      receptionCare.onclick = carries ? onCare : null;
      reception.classList.add('is-open');
    },

    // The same sheet before anyone reads the echo (reception_sheet.dart,
    // reception == null): the star still drifts — nobody read it, it
    // floats intact —, its measures read live at this very moment, and
    // one door back to the void. The Dart reads them once, at its build.
    openSignalWaiting({ createdAtMs, onBack }: SignalWaitingOptions): void {
      reception.classList.add('is-waiting');
      veilOpenedAtMs = performance.now();
      veilWay = onBack;
      receptionKicker.textContent = 'TON ÉCHO DÉRIVE ENCORE';
      receptionTaleLines(['Personne ne l’a lu. Il flotte,', 'quelque part, intact.']);
      const seconds = Math.max(0, (Date.now() - createdAtMs) / 1000);
      paintReceptionMeasures(receptionDriftLabel(seconds), distanceLabel(seconds));
      show(receptionTrace, false);
      show(receptionLabel, false);
      show(receptionCare, false);
      receptionCare.onclick = null;
      receptionBurn.textContent = 'Revenir au vide';
      receptionBurn.onclick = onBack;
      show(receptionBurn, true);
      show(receptionFoot, false);
      show(receptionLater, false);
      reception.classList.add('is-open');
    },

    closeReception(): void {
      reception.classList.remove('is-open');
      veilWay = null;
      show(receptionCare, false);
      receptionCare.onclick = null;
    },

    // ── The CARTE DU CIEL ────────────────────────────────────────────
    setMapVisible(visible: boolean): void {
      skymap.hidden = !visible;
      skymapLegend.hidden = !visible;
      root.classList.toggle('is-map', visible);
    },

    mapCanvas(): HTMLCanvasElement {
      return skymapCanvas;
    },

    scramble,
  };
}
