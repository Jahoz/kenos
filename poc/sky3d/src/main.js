import * as THREE from 'three';
import { createAudio } from './audio.js';
import { createAuthor } from './author.js';
import { breathLine, headline, silentSegments } from './breath.js';
import { CARE_MOMENT, HELP_LINES } from './care.js';
import { createCorpseStore } from './corpse.js';
import { CORPSE_WORDS, createCorpseSheets } from './corpse-sheets.js';
import { createCursor } from './cursor.js';
import { createStarKeys } from './focus.js';
import { buildDemoEther } from './ether.js';
import { createGuards } from './guards.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { makeDemoAudio, makeDemoImage } from './media.js';
import { createMirrorSide } from './mirror.js';
import { PLAQUE_WORDS, orbitLine } from './plaque.js';
import { createPost } from './post.js';
import { createReportLedger } from './report.js';
import { createRitual } from './ritual.js';
import { createSealedStore, sealedToEcho } from './sealed.js';
import { awakeningLines, createLedger, hasAwakeningToTell, receptionsSinceLastVisit, signalsLine } from './stats.js';
import { createSymphony } from './symphony.js';
import { TravelRig, BASE_DISTANCE, MAX_ZOOM, MIN_ZOOM, degToRad } from './rig.js';
import { Sky } from './sky.js';
import { createSkyMap } from './skymap.js';
import { createTilt } from './tilt.js';
import { PALETTE, BODIES, STANCE } from './tokens.js';
import { TERRITORIES, TAU, StableRandom, clamp, displayScale, droneFactor, echoPosition, etherPresence, parallaxCalm, planetPosition } from './laws.js';

// Proof-of-concept switches, for the judgment only:
//   ?pitch=90      the sky stance (the 2D map) instead of the oblique one
//   ?yaw=30        a turned stance
//   ?zoom=4        an opening zoom
//   ?flat=1        every orbit back in the plane (the strict 2D law)
//   ?motion=reduce forces « reduce animations »
//   ?bloom=0       the sky without its halo of light
const params = new URLSearchParams(window.location.search);
const options = {
  flatCourts: params.get('flat') === '1',
  forcedReducedMotion: params.get('motion') === 'reduce',
  bloom: params.get('bloom') !== '0',
  pitchDeg: params.has('pitch') ? Number(params.get('pitch')) : STANCE.obliquePitchDeg,
  yawDeg: params.has('yaw') ? Number(params.get('yaw')) : 0,
  zoom: params.has('zoom') ? Number(params.get('zoom')) : 1,
};

// A shooting star every 9 to 22 s (map_screen.dart) — decoration, absent
// under « reduce animations ».
const METEOR_MIN_MS = 9000;
const METEOR_SPAN_MS = 13000;
const METEOR_FIRST_MS = 9000;
const HINT_DISMISS_MS = 14000;
// V3.73 (map_screen.dart): « reduce animations » calms the heavens, it
// never stills them — the orbit tick goes from 12 to 48 ms, the beat
// slows fivefold. A frozen ether reads as a broken sky.
const REDUCED_STRIDE = 0.2;
// The fold of the doors of writing (map_screen.dart, V3.70): under the
// survey zoom plus this breath they kneel into the pebble; the pebble's
// tap pins them, and a pinch of more than the release (V3.71) un-pins.
const GATE_FOLD_ZOOM = 0.12;
const GATE_PIN_RELEASE = 0.02;
// The HUD's lines do not need every frame: a quarter second is quicker
// than the eye travels.
const HUD_CADENCE_MS = 250;
// The ritual's phases that open a sheet at the foot of the sky.
const SHEET_PHASES = new Set(['reading', 'fate', 'trace', 'sent', 'reception', 'lecture', 'plaque']);

const canvas = document.getElementById('sky');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const wantsReducedMotion = () => options.forcedReducedMotion || motionQuery.matches;
const hud = createHud(document.body, { wantsReducedMotion });
// The traveller's ledger: what has resonated, kept on the device.
const ledger = createLedger(window.localStorage);

// The 2D sky is canvas-painted with no linear workflow: the proof keeps
// that law — every colour blends as authored.
THREE.ColorManagement.enabled = false;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(PALETTE.voidBlack, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 40);
const rig = new TravelRig();
const tilt = createTilt();
// The sky keeps its own clock, started at load: the real time's stride,
// a fifth of it under « reduce animations » — never a freeze, never a
// jump when the flag turns.
const epochMs = Date.now();
// The demo ether's scenery: a fragment of image and a fragment of voice,
// drawn at load — a comfort, never a point of failure.
function demoScenery() {
  try {
    return { image: makeDemoImage(), audio: makeDemoAudio() };
  } catch {
    return {};
  }
}
const ether = buildDemoEther(epochMs, 7, demoScenery());

// The traveller's own stars come back at every start (LocalEchoStore):
// the ether never returns them, in real life as in the demo. The product
// takes them off the map again at its first sync past two minutes — they
// stay here, where the hand can find its way back to them.
const sealed = createSealedStore(window.localStorage);
for (const echo of sealed.all().map(sealedToEcho)) {
  if (!ether.echoes.some((live) => live.id === echo.id)) ether.echoes.push(echo);
}
const sky = new Sky({ ether, flatCourts: options.flatCourts, renderer, epochMs });
scene.add(sky.group);

// The Exquisite Corpse: its rings rest in serene real estate, laid after
// the vestiges and the artifacts — never stacked on another body.
const corpses = createCorpseStore({
  storage: window.localStorage,
  occupied: [...ether.vestiges, ...ether.artifacts].map((body) => body.at),
});
sky.setConstellations(corpses);

// The frame goes through a composer: the sky, then its bloom. The
// counters read the whole pipeline, not the last pass.
renderer.info.autoReset = false;
const post = createPost(renderer, scene, camera);
post.bloom.enabled = options.bloom;

const audio = createAudio();
// Haptics is a comfort, not a law.
function vibrate(ms) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Nothing felt.
  }
}

const view = {
  camera,
  rig,
  width: 1,
  height: 1,
  tanHalfFov: 0.25,
  dScale: 1,
  reducedMotion: false,
  heldId: null,
  frozenAt: null,
  presence: 1,
};
let entered = false;
let mapVisible = false;
let lastTerritory = null;
let lastWallMs = performance.now();
let lastStanceShown = null;
let lastHudMs = 0;
let lastFolded = null;
let gatePinned = false;
let gatePinnedZoom = 1;
let symphonyFailed = false;

rig.pitch = degToRad(clamp(options.pitchDeg, 30, 90));
rig.yaw = degToRad(options.yawDeg);
rig.zoom = clamp(options.zoom, MIN_ZOOM, MAX_ZOOM);

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  post.setSize(width, height, dpr);
  camera.aspect = width / height;
  rig.attach(width, height);
  sky.setResolution(width * dpr, height * dpr, dpr);
  view.width = width;
  view.height = height;
  view.dScale = displayScale(Math.min(width, height));
}

// The stance: the 2D sky's framing law (the SHORT side carries 1/zoom
// world units at the eye) plus a pitch, a yaw and a distance. The tilt
// parallax sways the camera while the eye stays: near lights slide, the
// far sky holds — real parallax needs no per-star trick.
function placeCamera(sway) {
  const pitch = rig.pitch;
  const yaw = rig.yaw;
  const distance = BASE_DISTANCE / rig.zoom;
  const eyeX = rig.x - 0.5;
  const eyeZ = rig.y - 0.5;
  camera.fov = (2 * Math.atan(0.5 / (Math.min(1, camera.aspect) * BASE_DISTANCE)) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  view.tanHalfFov = Math.tan(degToRad(camera.fov) / 2);

  const calm = parallaxCalm(rig.zoom);
  // CSS pixels per world unit at the eye.
  const pxPerWorldAtEye = (view.height * 0.5) / (view.tanHalfFov * distance);
  const swayWorld = (26 * view.dScale * calm) / pxPerWorldAtEye;
  const swayX = sway.x * swayWorld;
  const swayY = sway.y * swayWorld;

  camera.position.set(
    eyeX + distance * Math.cos(pitch) * Math.sin(yaw) + Math.cos(yaw) * swayX,
    distance * Math.sin(pitch) + swayY * 0.5,
    eyeZ + distance * Math.cos(pitch) * Math.cos(yaw) - Math.sin(yaw) * swayX,
  );
  camera.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  camera.lookAt(eyeX, 0, eyeZ);
  camera.updateMatrixWorld(true);
}

let skyMs = epochMs;
let lastSkyWallMs = performance.now();

// Whole milliseconds, as Date.now() gave them: the laws count them as
// Dart does (ridesAMoon wants an integer).
function skyNowMs() {
  return Math.floor(skyMs);
}

function tickSky(wallMs) {
  const elapsed = Math.max(0, wallMs - lastSkyWallMs);
  lastSkyWallMs = wallMs;
  skyMs += view.reducedMotion ? elapsed * REDUCED_STRIDE : elapsed;
}

function currentStance() {
  return rig.pitch >= degToRad(89.5) ? 'sky' : 'oblique';
}

function setStance(name) {
  const pitchDeg = name === 'sky' ? STANCE.skyPitchDeg : STANCE.obliquePitchDeg;
  rig.setStance(pitchDeg, 0, !wantsReducedMotion());
}

// The guards' dialog, and the Mirror's side: what travels with the
// thought, and the origin line.
const guards = createGuards(document.body);
const mirrorSide = createMirrorSide(document.body, {
  onWord: (text) => hud.mirrorWord(text),
  onAttached: (attached) => hud.setMirrorAttached(attached),
});

// The author's side and the reading ritual: two hands on the same sky —
// and every act of theirs a line in the ledger.
const author = createAuthor({
  sky,
  hud,
  audio,
  skyNowMs,
  mirrorSide,
  guards,
  onLaunched: (echo) => {
    ledger.recordEchoSent();
    sealed.add(echo);
  },
  onReception: () => ledger.recordReceptionReceived(),
});
const reports = createReportLedger();
const ritual = createRitual({
  sky,
  hud,
  audio,
  rig,
  wantsReducedMotion,
  skyNowMs,
  // A phoenix is one's own sealed star too: it is remembered the same.
  onRebound: (rebound) => {
    author.addRebound(rebound);
    sealed.add(rebound);
  },
  // The signal of a reception: seeing it is not burning it — BRÛLER is,
  // PLUS TARD leaves the star pulsing (reception_sheet.dart).
  onViewSignal: (echo) =>
    author.viewSignal(echo, {
      onBurn: () => {
        author.burnSignal(echo);
        ritual.closeReception();
      },
      onLater: () => ritual.closeReception(),
      // The author's quiet door under the trace (reception_sheet.dart).
      onCare: () => offerReaderCare(),
    }),
  onRead: () => ledger.recordEchoRead(),
  onTrace: () => ledger.recordTraceLeft(),
  // A tap on a ring of the Exquisite Corpse opens it.
  onConstellation: (ring) => corpse.touch(ring),
  // The plaque of a world (celestial_plaque.dart): its words; for an
  // anchor, what orbits it — the loaded echoes of its intention, never
  // one's own — and VOYAGER VERS, which closes first, then carries the
  // eye to where the world stands.
  onPlaque: (sight) => {
    const words = PLAQUE_WORDS[sight.name];
    if (words === undefined) {
      ritual.closePlaque();
      return;
    }
    const index = BODIES.findIndex((body) => body.name === sight.name);
    let anchor = null;
    if (index >= 0) {
      const body = BODIES[index];
      let orbiting = 0;
      for (const echo of ether.echoes) {
        if (!echo.isMine && echo.theme.planetIndex === index) orbiting += 1;
      }
      anchor = {
        intention: body.intention,
        color: `color-mix(in srgb, ${body.theme.core} 85%, transparent)`,
        orbitText: orbitLine(body.intention, orbiting),
      };
    }
    hud.openPlaque({
      title: words.title,
      kind: words.kind,
      poem: words.poem,
      anchor,
      onTravel: () => {
        ritual.closePlaque();
        if (anchor !== null) rig.travelTo(sight.x, sight.y, !wantsReducedMotion());
      },
    });
  },
  // A fall fed the gouffre: said when the hole is out of frame — more
  // than forty pixels away (map_screen.dart) — so the eye knows what it
  // missed. A phoenix stays silent.
  onFall: () => {
    const hole = new THREE.Vector3(0, 0, 0).project(camera);
    const sx = (hole.x + 1) * 0.5 * window.innerWidth;
    const sy = (1 - hole.y) * 0.5 * window.innerHeight;
    const margin = 40;
    if (hole.z > 1 || sx < -margin || sx > window.innerWidth + margin || sy < -margin || sy > window.innerHeight + margin) {
      hud.machineWhisper("LE GOUFFRE S'EST NOURRI.");
    }
  },
  // SIGNALER: the demo ether keeps one report per hand and per echo
  // (LocalEchoRepository, `_reported`).
  onReport: (echo) => reports.file(echo.id),
  // A vestige read leaves the count of the HUD (artifact_memory.dart).
  onVestigeRead: (id) => {
    if (corpses.memory !== null) corpses.memory.markRead(id);
  },
  guards,
  vibrate,
});
const skymap = createSkyMap({ canvas: hud.mapCanvas(), sky, rig, wantsReducedMotion });
// The Symphonie Collective: the sky as an instrument, heard in space.
const symphony = createSymphony({ sky, audio, hud, rig, camera });

// V3.45 — a corpse these hands helped write has closed: told ONCE, then
// the ember orbit and the souffle carry it. A poem already lived with
// (read, kept) is remembered without a word.
function tellClosure(ring) {
  if (ring === null) return;
  const memory = corpses.memory;
  if (memory === null || !memory.contributedTo(ring.id) || memory.closureTold(ring.id)) return;
  memory.markClosureTold(ring.id);
  if (memory.isRead(ring.id) || memory.isKept(ring.id)) return;
  hud.territoryWhisper(CORPSE_WORDS.closureTitle, CORPSE_WORDS.closureLine);
}

// The rings' sheets: sowing, the blind line, the reading of what closed.
const corpse = createCorpseSheets(document.body, {
  store: corpses,
  storage: window.localStorage,
  audio,
  guards,
  hud,
  rig,
  vibrate,
  wantsReducedMotion,
  // A line accepted: one constellation touched — and a closure of these
  // hands is told at once.
  onGiven: (ring, result) => {
    ledger.recordConstellationTouched();
    if (result.closed) tellClosure(ring);
  },
});

// The hand: what the reticle frames — the light under the pointer, its
// reach and its hue — but only while the page is free to hold it.
const PICK_SCALE = 0.9; // ritual.js: the touch target's scale
const cursor = createCursor(document.documentElement, {
  wantsReducedMotion,
  probe(x, y) {
    if (!skyIsFree() || mapVisible || hud.impactOpen) return null;
      const target = sky.pick(x, y, PICK_SCALE);
      if (target === null) return null;
      // A thought wears its theme's halo; a ring its own colour.
      const picked = /** @type {any} */ (target);
      return {
        reach: target.reach,
        inRange: target.inRange,
        color: picked.kind === 'echo' ? picked.echo.theme.halo : picked.kind === 'constellation' ? picked.color : PALETTE.pureLight,
      };
  },
});

// ── The Seuil, crossed once ──────────────────────────────────────────
// Three rules, one door: the first gesture also wakes the sound.
function enter() {
  if (entered) return;
  entered = true;
  audio.ensureStarted();
  // The door's own note: the seal's E5.
  audio.bell('seal');
  hud.closeSeuil();
  setTimeout(() => hud.dismissHint(), HINT_DISMISS_MS);
}

// L'Aube (awakening_sas.dart): what happened during the absence, told
// once at the threshold — never a notification afterwards; and, for a
// traveller who never signed it, the pact, which only its button crosses.
function showAube() {
  const stats = ledger.stats;
  const pactPending = !ledger.hasPact();
  const news = hasAwakeningToTell(stats);
  if (!pactPending && !news) return Promise.resolve();
  // The demo ether keeps its waiting signals in memory: the line says
  // "a signal waits" only where a star still pulses.
  const waiting = news ? Math.min(receptionsSinceLastVisit(stats), author.waitingSignals) : 0;
  return hud.showAube({ lines: news ? awakeningLines(stats) : [], signal: signalsLine(waiting), pactPending }).then(() => {
    // The visit is recorded only when the sas has spoken: what was
    // unseen becomes seen, next time it stays silent about it.
    if (news) ledger.recordVisit();
    if (pactPending) ledger.recordPact();
  });
}

function crossTheSeuil() {
  enter();
  ledger.recordOnboarded();
  afterTheAube();
}
hud.onEnter(crossTheSeuil);

// The rings explain themselves once, after the Aube has spoken — never
// over it (map_screen.dart, the corpse guide).
let guideAsked = false;
function showGuideOnce() {
  if (guideAsked || !entered || aubeSpeaking) return;
  guideAsked = true;
  if (!corpse.hasSeenGuide()) corpse.showGuide();
}

let aubeSpeaking = false;
function afterTheAube() {
  aubeSpeaking = true;
  return showAube().finally(() => {
    aubeSpeaking = false;
    showGuideOnce();
  });
}

// ── The gates ──────────────────────────────────────────────────────────
function setMapVisible(visible) {
  mapVisible = visible;
  hud.setMapVisible(visible);
  hud.setGateActive('map', visible);
}

function toggleGate(gate) {
  if (gate === 'mirror') {
    if (author.mirrorOpen) author.close();
    else author.open();
  } else if (gate === 'sow') {
    // The seed's sheet stands on a free sky; a second touch takes it back.
    if (corpse.open) corpse.close();
    else if (skyIsFree()) corpse.openSeed();
  } else if (gate === 'map') {
    setMapVisible(!mapVisible);
  } else if (gate === 'sound') {
    hud.setSoundMuted(audio.toggleMute());
  } else if (gate === 'impact') {
    hud.toggleImpact(ledger.stats);
  } else if (gate === 'waves' && !symphonyFailed) {
    symphony.toggle();
  }
}
hud.onGate(toggleGate);
// The keyboard's hand over the sky: a stop per live star.
const starKeys = createStarKeys({ host: document.getElementById('star-keys'), sky, ritual });
hud.onMirrorSubmit(() => author.submit());
hud.onMirrorRenounce(() => author.close());

// The reader's care moment (care_moment.dart, the reader variant): one
// door, REVENIR AU VIDE — nothing of theirs is about to drift. Beside
// the reading, the window waits while the lines listen.
function offerReaderCare() {
  const openedAt = performance.now();
  return guards
    .confirm({
      title: CARE_MOMENT.readerTitle,
      body: CARE_MOMENT.readerBody,
      lines: HELP_LINES,
      confirmLabel: 'Revenir au vide',
      takeBackLabel: 'Revenir au vide',
      single: true,
    })
    .then(() => ritual.extendReading(performance.now() - openedAt));
}
hud.onRevealCare(offerReaderCare);
hud.onRevealReport(() => ritual.report());

// The ledger, drawn where it lives: the origin node, always; the impact
// while it is open. Its one destructive gesture asks first, then returns
// the traveller to the Seuil — an extinguished body may be born a stranger.
function drawLedger(stats) {
  hud.renderOrigin(stats.stardust);
  if (hud.impactOpen) hud.renderImpact(stats);
}
ledger.subscribe(drawLedger);
hud.onOriginTap(() => hud.openImpact(ledger.stats));
hud.onImpactClose(() => hud.closeImpact());
hud.onImpactExtinguish(() => {
  ledger.eraseAll();
  // The body's own stars go with it.
  sealed.erase();
  hud.closeImpact();
  window.location.reload();
});
hud.onStance((name) => setStance(name));
hud.onRecenter(() => rig.recenter());
hud.onPebble(() => {
  gatePinned = true;
  gatePinnedZoom = rig.zoom;
});
hud.onLectureClose(() => ritual.closeLecture());

// Échap closes what is open — the page, a ring's sheet, the lecture, the
// signal, the map, or the sheet of a fate not yet decided (it leaves,
// carrying its event).
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (guards.open) guards.takeBack();
  else if (mirrorSide.escape()) {
    // The door's dialog closed empty.
  } else if (author.mirrorOpen) author.close();
  else if (corpse.escape()) {
    // The ring's sheet closed — a song in the air with it.
  } else if (ritual.phase === 'lecture') ritual.closeLecture();
  else if (ritual.phase === 'plaque') ritual.closePlaque();
  else if (ritual.phase === 'reception') ritual.closeReception();
  else if (mapVisible) setMapVisible(false);
  else if (hud.impactOpen) hud.closeImpact();
  else if (symphony.open) symphony.setOpen(false);
  else ritual.leave();
});

// ── Gestures ───────────────────────────────────────────────────────────
// While a sheet speaks — the reading, the Mirror, a ring's — the sky
// listens but does not travel.
const skyIsFree = () => ritual.phase === 'idle' && !author.mirrorOpen && !corpse.open;

const actions = {
  holdStart(x, y) {
    return ritual.holdStart(x, y);
  },
  holdEnd() {
    ritual.holdEnd();
  },
  holdCancel() {
    ritual.holdCancel();
  },
  // The held star's own law: past 42 px of its current centre, the hold lets go.
  holdMove(x, y) {
    ritual.holdMove(x, y);
  },
  tap(x, y) {
    ritual.tap(x, y);
  },
  panBy(dx, dy) {
    if (!skyIsFree()) return;
    rig.panBy(dx, dy);
    hud.dismissHint();
  },
  // DriftGlide — except under « reduce animations »: the voyage then rides
  // successive taps, never inertia (V3.7's guard). Nor while a sheet
  // speaks: a blocked pan leaves no momentum.
  release(velocity) {
    const glide = wantsReducedMotion() || !skyIsFree() ? { x: 0, y: 0 } : velocity;
    rig.velocity.x = glide.x;
    rig.velocity.y = glide.y;
  },
  zoomBy(factor, focal) {
    if (skyIsFree()) rig.zoomBy(factor, focal);
  },
  orbitBy(dX, dY) {
    if (skyIsFree()) rig.orbitBy(dX, dY);
  },
  // The Symphonie's hand: only on a sky no sheet is speaking over.
  symphonyPress(x, y) {
    return !symphonyFailed && skyIsFree() && symphony.press(x, y);
  },
  symphonyDrag(x, y) {
    symphony.drag(x, y);
  },
  symphonyRelease() {
    symphony.release();
  },
  toggleStance() {
    setStance(currentStance() === 'sky' ? 'oblique' : 'sky');
  },
  recenter() {
    rig.recenter();
  },
};
createInput(canvas, camera, actions);

// V3.35 — the territory of birth is never saluted; crossing back, yes.
function watchTerritory() {
  const key = rig.territory;
  if (lastTerritory === null) {
    lastTerritory = key;
    return;
  }
  if (key === lastTerritory) return;
  lastTerritory = key;
  hud.territoryWhisper(TERRITORIES[key].title, TERRITORIES[key].line);
}

// Shooting stars cross the visible sky at their own pace.
const meteorDice = new StableRandom(3);
let nextMeteorMs = -1;
function updateMeteors(wallMs) {
  if (view.reducedMotion) return;
  if (nextMeteorMs < 0) nextMeteorMs = wallMs + METEOR_FIRST_MS;
  if (wallMs < nextMeteorMs) return;
  nextMeteorMs = wallMs + METEOR_MIN_MS + meteorDice.next() * METEOR_SPAN_MS;
  const x = rig.x + (meteorDice.next() * 2 - 1) * rig.halfW * 0.7;
  const y = rig.y + (meteorDice.next() * 2 - 1) * rig.halfH * 0.7;
  sky.emitMeteor(x, y, meteorDice.next() * TAU, Math.max(rig.halfW, rig.halfH) * 0.9, wallMs);
}

// Frame counter, read by the judgment (window.__sky3d.stats) — nothing
// leaves the page.
const stats = { fps: 0, frames: 0, windowStartMs: performance.now(), bloom: options.bloom ? 'on' : 'off' };
function countFrame(wallMs) {
  stats.frames += 1;
  const elapsed = wallMs - stats.windowStartMs;
  if (elapsed >= 1000) {
    stats.fps = (stats.frames * 1000) / elapsed;
    stats.frames = 0;
    stats.windowStartMs = wallMs;
  }
}

// The bloom is a luxury the frame rate grants: under 48 fps for two
// seconds (after the shaders have warmed), it steps down — the sky
// itself never does.
const SLOW_FPS = 48;
const WARM_UP_MS = 4000;
const SLOW_HOLD_MS = 2000;
const statsStartMs = stats.windowStartMs;
let slowSinceMs = 0;
function guardBloom(wallMs) {
  if (!post.bloom.enabled || wallMs - statsStartMs < WARM_UP_MS) return;
  if (stats.fps > 0 && stats.fps < SLOW_FPS) {
    if (slowSinceMs === 0) slowSinceMs = wallMs;
    else if (wallMs - slowSinceMs > SLOW_HOLD_MS) {
      post.bloom.enabled = false;
      stats.bloom = 'stepped-down';
    }
  } else {
    slowSinceMs = 0;
  }
}

window.__sky3d = {
  stats,
  rig,
  camera,
  sky,
  hud,
  audio,
  ledger,
  ritual,
  author,
  symphony,
  corpses,
  corpse,
  sealed,
  guards,
  post,
  enter,
  setMapVisible,
  get mapVisible() {
    return mapVisible;
  },
  get entered() {
    return entered;
  },
  get drawCalls() {
    return renderer.info.render.calls;
  },
  // The sky's clock — a fifth of the real stride under « reduce animations ».
  get skyNow() {
    return skyNowMs();
  },
};

function frame(wallMs) {
  const dtMs = Math.min(64, wallMs - lastWallMs);
  lastWallMs = wallMs;
  view.reducedMotion = wantsReducedMotion();
  tickSky(wallMs);
  rig.glide(dtMs);
  rig.easeStance(dtMs);
  rig.easeTravel(dtMs);
  placeCamera(tilt.update(wallMs, view.reducedMotion));
  view.heldId = ritual.heldId;
  view.frozenAt = ritual.frozenAt;
  // The hold's own ring is the hand: the reticle steps aside.
  cursor.setHold(ritual.phase === 'holding');
  view.presence = etherPresence({ x: rig.x, y: rig.y });

  sky.update(skyNowMs(), wallMs, view);
  starKeys.update(entered);
  ritual.update(wallMs);
  author.update();
  if (entered) {
    // Sound is half the experience, never a point of failure: if the
    // Symphonie throws, it falls silent for the session — the sky goes on.
    if (!symphonyFailed) {
      try {
        symphony.update(wallMs);
      } catch (error) {
        symphonyFailed = true;
        hud.setSymphonyOpen(false);
        console.error('The Symphonie fell silent.', error);
      }
    }
    updateMeteors(wallMs);
  }
  // The ether's clock: the purge, and the ghosts' lines — a corpse these
  // hands helped write that just closed is told, once.
  for (const event of corpses.tick()) {
    if (event.type === 'line' && event.closed) tellClosure(event.ring);
  }
  // The drone thins as the eye leaves the heart (audio_controller.dart).
  audio.setDroneDepth(droneFactor(Math.hypot(rig.x - 0.5, rig.y - 0.5)));
  watchTerritory();
  if (mapVisible) skymap.draw(skyNowMs());

  const stance = currentStance();
  // The HUD's two lines (map_screen.dart): what waits, then the quiet
  // inventory — sealed stars, rings, vestiges not yet read — and the
  // breath toward the nearest light.
  if (wallMs - lastHudMs >= HUD_CADENCE_MS) {
    lastHudMs = wallMs;
    let mine = 0;
    for (const echo of ether.echoes) {
      if (echo.isMine) mine += 1;
    }
    const signals = author.waitingSignals;
    hud.setHeadline(headline({ signals, skyKnown: true, readable: ether.echoes.length - mine }), signals > 0);
    hud.setSilent(
      silentSegments({
        drift: rig.driftLabel,
        territory: TERRITORIES[rig.territory].hud,
        sealed: mine,
        constellations: corpses.shown().length,
        vestiges: ether.vestiges.filter((vestige) => corpses.memory === null || !corpses.memory.isRead(vestige.id)).length,
        breath: breathLine({
          echoes: ether.echoes,
          rings: corpses.shown(),
          memory: corpses.memory,
          eye: { x: rig.x, y: rig.y },
          nowMs: skyNowMs(),
          echoPosition,
          planetPosition,
        }),
      }),
    );
  }
  // The fold rides the eye: the pin never survives a pinch.
  if (gatePinned && Math.abs(rig.zoom - gatePinnedZoom) > GATE_PIN_RELEASE) gatePinned = false;
  const folded = rig.zoom <= rig.zoomFloor + GATE_FOLD_ZOOM && !gatePinned;
  if (folded !== lastFolded) {
    lastFolded = folded;
    hud.setFolded(folded);
  }
  // Whatever takes the foot of the sky — a sheet of the ritual, the
  // Mirror, a ring, the impact, the map, the desk, a question — makes
  // the doors of writing step back.
  hud.setFoldAway(
    SHEET_PHASES.has(ritual.phase) ||
      author.mirrorOpen ||
      corpse.open ||
      hud.impactOpen ||
      mapVisible ||
      symphony.open ||
      guards.open,
  );
  // The page's reduced stance, for what only CSS can hold.
  document.body.classList.toggle('is-reduced', view.reducedMotion);
  if (stance !== lastStanceShown) {
    lastStanceShown = stance;
    hud.setActiveStance(stance);
  }
  hud.setGateActive('mirror', author.mirrorOpen);
  hud.setGateActive('sow', corpse.open);
  hud.setGateActive('impact', hud.impactOpen);
  hud.setGateActive('waves', !symphonyFailed && symphony.open);
  // A trace waits at home: the origin's ember says where.
  hud.setSignalWaiting(author.waitingSignals);
  hud.labels(sky.bodySights);

  renderer.info.reset();
  post.render();
  guardBloom(wallMs);
  countFrame(wallMs);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();

// The Seuil shows once (kenos.onboarded). A traveller who has crossed it
// lands on the sky: there is no door, so the first gesture — anywhere —
// wakes the sound, and L'Aube waits at the threshold if it has anything
// to tell. While the door stands, it alone enters: a listener on the
// first touch would close the door before its button heard the click.
const returning = ledger.hasOnboarded();
if (returning) {
  hud.skipSeuil();
  window.addEventListener('pointerdown', () => enter(), { capture: true, once: true });
  window.addEventListener('keydown', () => enter(), { once: true });
  // The Aube waits at the threshold if it has anything to tell; the
  // guide to the rings follows it — or the first gesture, whichever.
  afterTheAube();
  window.addEventListener(
    'pointerdown',
    () => {
      setTimeout(showGuideOnce, 900);
    },
    { once: true },
  );
}

requestAnimationFrame(frame);
