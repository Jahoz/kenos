// KENOS — the web client V4's bootstrap (docs/PORT_WEB_V4.md): one cycle
// carries the sky, the hand and the ritual; the DOM carries the sheets.
// Ported from the proof (poc/sky3d/src/main.js), with the ether behind
// one contract — the production one or the demo, whichever the page
// opened (ether/service.ts) — and the sky's sync (ether/sync.ts).

import './fonts.css';
import * as THREE from 'three';
import { createAudio } from './audio/audio';
import { createSymphony } from './audio/symphony';
import { carriesRpc, createSupabaseWaves } from './audio/waves-ether';
import { createBraise } from './braise/braise';
import { doorsOver } from './braise/anchor';
import { linkOrigin } from './braise/link';
import { createBraiseSheets } from './braise/sheets';
import { createAuthor, type Author } from './ether/author';
import { breathLine, headline, silentSegments, BOOT_LABEL, LIVE_LABEL } from './app/breath';
import { CARE_MOMENT, helpLines, readerCare } from './guards/care';
import { createRingStore, untoldClosure, type CorpseRing } from './culture/corpse';
import { CORPSE_WORDS, createCorpseSheets } from './culture/corpse-sheets';
import { createDemoConstellations, DemoConstellations } from './culture/demo';
import type { ConstellationRepository } from './culture/repository';
import type { Echo } from './ether/echo';
import { SupabaseConstellations, wireOf } from './culture/supabase';
import { createConstellationSync } from './culture/sync';
import { createSalons } from './culture/salons';
import { createCursor } from './app/cursor';
import { createSkyClock } from './sky/clock';
import { createStarKeys } from './app/focus';
import { pulse as haptic, type KenosPulse } from './app/haptics';
import { createGuards } from './guards/guards';
import { createHud, type Hud } from './app/hud';
import { createInput } from './sky/input';
// ── Observatoire ──
import { openGuardianRepository } from './observatory/repository';
import { createObservatorySheets } from './observatory/sheets';
// ── End of the observatoire ──
import { makeDemoAudio, makeDemoImage } from './ether/media';
import { createMirrorSide } from './ether/mirror';
import { orbitLine, plaqueWord } from './sky/plaque';
import { createPost } from './sky/post';
import { createRitual, type Ritual } from './app/ritual';
import { mountPortraitVeil } from './app/portrait';
import { createHashRouter, HASH_SPACE, hashOf, parseHash, shareLink, SPACE, windowHost, type Route, type RouteKind } from './app/router';
import { shareOrCopy, webShareHost } from './app/share';
import { mountShell, tellShell, webShellHost } from './app/shell';
import { watchVeils } from './app/veil';
import { createGhostClickGuard } from './app/ghost-click';
import { createSealedStore, sealedToEcho } from './ether/sealed';
import { awakeningLines, createLedger, hasAwakeningToTell, receptionsSinceLastVisit, signalsLine, type Ledger, type UserStats } from './stats/stats';
import { TravelRig, BASE_DISTANCE, MAX_ZOOM, MIN_ZOOM, degToRad } from './sky/rig';
import { Sky, type Artifact, type SkyEther, type SkyView } from './sky/sky';
import { createSkyMap } from './app/skymap';
import { createTilt } from './sky/tilt';
import { BODIES, PALETTE, STANCE } from './sky/tokens';
import { StableRandom, TAU, TERRITORIES, clamp, displayScale, droneFactor, echoPosition, etherPresence, parallaxCalm, planetPosition } from './sky/laws';
import { createVestigeRepository, vestigeClientOf } from './culture/vestige-repository';
import { createVestigeSheets } from './culture/vestige-sheets';
import { createVestiges, VESTIGE_BREATH_MS } from './culture/vestiges';
import { bootEther, readEtherEnv, type BootedEther } from './ether/service';
import { ETHER_VOICES, etherFailure } from './ether/wire';
import { QUIET_BEAT_MS, VIEW_BUDGET, createMapSync, type SkyRect } from './ether/sync';
import { openKeystore } from './state/keystore';
import { createEyeGuide, EYE_WHISPER_MS, type EyeGuide } from './state/eye-guide';
import { openReadScars, type ReadScars } from './state/read-scars';
import { openSalonAnchors, type SalonAnchors } from './state/salon-anchors';
import { createTutorial } from './state/tutorial';
import { createSpeaker, readPlatformLanguages } from './voice/voice';

// Switches for the judgment only (the proof's, kept):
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
// The page's handle for the harness (window.__sky3d) — never handed to a
// traveller: only under the development server, or when asked for.
const exposeHandle = import.meta.env.DEV || params.has('debug');

// A shooting star every 9 to 22 s (map_screen.dart) — decoration, absent
// under « reduce animations ».
const METEOR_MIN_MS = 9000;
const METEOR_SPAN_MS = 13000;
const METEOR_FIRST_MS = 9000;
// The fold of the doors of writing (map_screen.dart, V3.70): under the
// survey zoom plus this breath they kneel into the pebble; the pebble's
// tap pins them, and a pinch of more than the release (V3.71) un-pins.
const GATE_FOLD_ZOOM = 0.12;
const GATE_PIN_RELEASE = 0.02;
// The HUD's lines do not need every frame: a quarter second is quicker
// than the eye travels.
const HUD_CADENCE_MS = 250;
// reception_controller.dart: the author's signals are polled every
// thirty seconds (an arrival: haptics and the pastille).
const RECEPTION_POLL_MS = 30000;
// An ether that cannot be reached is said once in a while — never at
// every quiet beat of a long travel.
const UNREACHABLE_WHISPER_MS = 10000;
// The ritual's phases that open a sheet at the foot of the sky.
const SHEET_PHASES = new Set(['consuming', 'reading', 'fate', 'trace', 'sent', 'reception', 'lecture', 'plaque']);

function byId<T extends Element>(id: string): T {
  const found = document.querySelector<T>(`#${id}`);
  if (found === null) throw new Error(`The page lacks #${id}.`);
  return found;
}

// What the page tells the harness: read-only introspection, and the
// proof's few controls.
export interface Sky3dHandle {
  readonly stats: { fps: number; frames: number; bloom: string };
  readonly rig: TravelRig;
  readonly camera: THREE.PerspectiveCamera;
  readonly sky: Sky;
  readonly hud: Hud;
  readonly audio: ReturnType<typeof createAudio>;
  readonly ledger: Ledger;
  readonly ritual: Ritual;
  readonly author: Author;
  readonly symphony: ReturnType<typeof createSymphony>;
  readonly rings: ReturnType<typeof createRingStore>;
  readonly corpse: ReturnType<typeof createCorpseSheets>;
  // ── Salons ── the doors this device holds, their layers, and their memory.
  readonly salons: ReturnType<typeof createSalons>;
  readonly salonAnchors: SalonAnchors;
  readonly sealed: ReturnType<typeof createSealedStore>;
  // ── Reading scars ── The reader's trail, in the product's own format.
  readonly readScars: ReadScars;
  // ── The wheel whisper ── the eye's guide: whether the whisper stands.
  readonly eyeGuide: EyeGuide;
  readonly guards: ReturnType<typeof createGuards>;
  readonly post: ReturnType<typeof createPost>;
  readonly mode: 'demo' | 'live';
  enter(): void;
  setMapVisible(visible: boolean): void;
  readonly mapVisible: boolean;
  readonly entered: boolean;
  readonly drawCalls: number;
  // The sky's clock — the wall's own stride, under « reduce animations »
  // as ever (clock.ts).
  readonly skyNow: number;
}

declare global {
  interface Window {
    __sky3d?: Sky3dHandle;
  }
}

// The demo ether's scenery: a fragment of image and a fragment of voice,
// drawn at load — a comfort, never a point of failure.
function demoScenery(): { image?: ReturnType<typeof makeDemoImage>; audio?: ReturnType<typeof makeDemoAudio> } {
  try {
    return { image: makeDemoImage(), audio: makeDemoAudio() };
  } catch {
    return {};
  }
}

// Without a backend the shards are the ones the app bundles
// (assets/vestiges.json): the Vestiges block below lays them (culture/vestiges.ts).

async function boot(): Promise<void> {
  const canvas = byId<HTMLCanvasElement>('sky');
  // The page holds still behind the veils of the first journey, whatever
  // stands when the boot begins.
  watchVeils();
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wantsReducedMotion = (): boolean => options.forcedReducedMotion || motionQuery.matches;
  // Haptics is a comfort, not a law: the vocabulary is the product's, the
  // rule of calm is the platform's.
  const pulse = (name: KenosPulse): void => haptic(name, wantsReducedMotion());
  // The voice (kenos_voice.dart): French canonical; English dresses the
  // first journey only, and only on a platform that speaks it.
  const speak = createSpeaker(readPlatformLanguages());
  // A song door's borrowed voice: asked of the ether when the ear asks
  // (the repository stands below, before any reading can).
  const hud = createHud(document.body, { wantsReducedMotion, pulse, speak, doorPreview: (trackId) => repository.fetchDoorPreview(trackId) });

  // The traveller's ledger and stars: the device's keys, in the Flutter
  // app's own format — a traveller crossing keeps everything (D5).
  const storage = await openKeystore(window.localStorage);
  const ledger = createLedger(storage);
  // ── The wheel whisper ── map_screen.dart, _isDesktopEye: the PWA on a
  // desktop OS is the only place a wheel exists — the web says it with a
  // pointer that hovers and is fine. The guide keeps the memory under
  // `kenos.eye_guide` (state/eye-guide.ts).
  const desktopEye = window.matchMedia('(hover: hover) and (pointer: fine)');
  const eyeGuide = createEyeGuide(storage, () => desktopEye.matches);
  // ── End of the wheel whisper ──
  // LE PREMIER CIEL (the port's own, 31/12): the first sky's tutorial,
  // remembered under `kenos.tutorial` (state/tutorial.ts).
  const tutorial = createTutorial(storage);

  // The 2D sky is canvas-painted with no linear workflow: the client
  // keeps that law — every colour blends as authored.
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(PALETTE.voidBlack, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 40);
  const rig = new TravelRig();
  const tilt = createTilt();
  // The sky keeps its own clock, started at load and read off the wall
  // ever after: the real time's stride, under « reduce animations » too —
  // never a freeze, never a jump when the flag turns (clock.ts).
  const epochMs = Date.now();

  // Which ether, and its sky. The author is told of a demo signal the
  // moment it lands (the variable is set before any can).
  let author: Author | null = null;
  const booted: BootedEther = await bootEther(readEtherEnv(), {
    storage,
    scenery: demoScenery(),
    onReception: (reception) => author?.receive(reception),
  });
  const repository = booted.repository;
  const live = booted.mode === 'live';
  // ── Vestiges ──────────────────────────────────────────────────────────
  // The curated culture drifting in the void (map_screen.dart:
  // _loadVestiges, _layRestingBodies, _skyBreath). The repository is the
  // ether's when the page has one — fetch_vestiges, then the bundle — and
  // the bundle's otherwise; the day's rotation and the reliquaire are the
  // page's hand (culture/vestiges.ts). The first lay is the bundle's; the
  // ether's library arrives with the session (V3.58c) and on the 90 s
  // breath. The shards' sheets: the panel the ritual opens — the
  // reliquaire's door — and the library a long press on CARTE opens.
  const vestigeRepository = createVestigeRepository(live ? vestigeClientOf(booted.repository.client) : null);
  const vestiges = createVestiges({ repository: vestigeRepository, storage, memory: () => rings.memory, now: Date.now });
  const carteGate = document.querySelector<HTMLElement>('[data-gate="map"]');
  if (carteGate === null) throw new Error('The page lacks the CARTE door.');
  const vestigeSheets = createVestigeSheets({
    vestiges,
    memory: () => rings.memory,
    rig,
    pulse,
    // A shard read or kept: the day is laid again — the sky's marks, the HUD's count.
    onChange: () => vestiges.refresh(),
    // The panel is the ritual's lecture: it closes by the ritual's hand.
    onClose: () => ritual.closeLecture(),
    gate: carteGate,
  });
  const vestigeBreath = (): void => void vestiges.load();
  vestigeRepository.onSessionSettled(vestigeBreath);
  window.setInterval(vestigeBreath, VESTIGE_BREATH_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') vestigeBreath();
  });
  vestigeBreath();
  // ── End of the vestiges ────────────────────────────────────────────────
  const skyEther: SkyEther = live
    ? { echoes: [], vestiges: vestiges.sky, artifacts: [] as Artifact[] }
    : { ...booted.sky, vestiges: vestiges.sky };
  const echoes = skyEther.echoes;

  // The traveller's own stars come back at every start (LocalEchoStore):
  // the ether never returns them. They stay for good here, where the
  // hand can find its way back to them (docs/PORT_WEB_V4.md, dérive 3).
  const sealed = createSealedStore(storage);
  for (const row of sealed.all()) {
    const echo = sealedToEcho(row);
    if (!echoes.some((known) => known.id === echo.id)) echoes.push(echo);
  }
  // ── Reading scars ── The reader's trail (read_scar_controller.dart):
  // the device's store under `kenos.read_scars`, in the product's own
  // format (D5) — local only, contentless, fading with the ether's thirty
  // days. The sky paints what it holds, nothing of its own.
  const readScars = openReadScars(storage);
  const sky = new Sky({ ether: skyEther, flatCourts: options.flatCourts, renderer, epochMs });
  sky.setScars(readScars.all());
  // ── End of the reading scars ──
  scene.add(sky.group);

  // The frame goes through a composer: the sky, then its bloom. The
  // counters read the whole pipeline, not the last pass.
  renderer.info.autoReset = false;
  const post = createPost(renderer, scene, camera);
  post.bloom.enabled = options.bloom;

  const audio = createAudio();

  type MutableView = { -readonly [K in keyof SkyView]: SkyView[K] };
  const view: MutableView = {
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
  let lastTerritory: string | null = null;
  let lastWallMs = performance.now();
  let lastStanceShown: string | null = null;
  let lastHudMs = 0;
  let lastFolded: boolean | null = null;
  let gatePinned = false;
  let gatePinnedZoom = 1;
  let symphonyFailed = false;
  // The ether's state, told by the headline: unknown until the first
  // answer of the production ether; the demo's sky is known at once.
  let skyKnown = !live;

  rig.pitch = degToRad(clamp(options.pitchDeg, 30, 90));
  rig.yaw = degToRad(options.yawDeg);
  rig.zoom = clamp(options.zoom, MIN_ZOOM, MAX_ZOOM);

  function resize(): void {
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
  function placeCamera(sway: { x: number; y: number }): void {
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

  // The sky's clock is the wall (clock.ts — map_screen.dart's orbit
  // ticker reads DateTime.now() at every tick). V3.73: « reduce
  // animations » calms the heavens' effects (the twinkles, the glides),
  // it never stills nor slows their clock — a frozen ether reads as a
  // broken sky.
  const skyClock = createSkyClock(epochMs);

  // Whole milliseconds, as Date.now() gave them: the laws count them as
  // Dart does (ridesAMoon wants an integer).
  function skyNowMs(): number {
    return skyClock.now();
  }

  function currentStance(): string {
    return rig.pitch >= degToRad(89.5) ? 'sky' : 'oblique';
  }

  function setStance(name: string): void {
    const pitchDeg = name === 'sky' ? STANCE.skyPitchDeg : STANCE.obliquePitchDeg;
    rig.setStance(pitchDeg, 0, !wantsReducedMotion());
  }

  // ── The sky's sync (map_controller.dart, map_screen.dart) ───────────
  // The hand outranks the ether: an answer that lands mid-gesture waits
  // for the sky to be still.
  let handOnSky = false;
  let lastPulseMs = performance.now();
  let lastPulseKey = '';
  let lastUnreachableWhisperMs = -Infinity;
  const isQuiet = (): boolean => !handOnSky && performance.now() - lastPulseMs >= QUIET_BEAT_MS;
  const visibleRect = (): SkyRect => ({ minX: rig.x - rig.halfW, maxX: rig.x + rig.halfW, minY: rig.y - rig.halfH, maxY: rig.y + rig.halfH });
  const sync = createMapSync({
    echoes,
    fetch: async (rect) => {
      try {
        const fresh = await repository.fetchStarMapInSector(rect.loX, rect.loY, rect.hiX, rect.hiY, VIEW_BUDGET);
        skyKnown = true;
        return fresh;
      } catch (cause) {
        // The sync keeps the sky as it stands; the traveller hears why.
        const wallMs = performance.now();
        if (wallMs - lastUnreachableWhisperMs >= UNREACHABLE_WHISPER_MS) {
          lastUnreachableWhisperMs = wallMs;
          hud.machineWhisper(ETHER_VOICES[etherFailure(cause).code]);
        }
        throw cause;
      }
    },
    isQuiet,
  });
  // A camera pulse arms the quiet beat — only the production ether is
  // asked: the demo's sky is already whole. The ether is not asked before
  // its session is born: the first ask would only take a 401.
  function cameraPulse(wallMs: number): void {
    const key = `${rig.x.toFixed(6)}|${rig.y.toFixed(6)}|${rig.zoom.toFixed(6)}|${rig.pitch.toFixed(6)}|${rig.yaw.toFixed(6)}`;
    if (key === lastPulseKey) return;
    lastPulseKey = key;
    lastPulseMs = wallMs;
    if (live && sessionReady) sync.schedule(visibleRect());
  }

  // The production ether's session: one silent attempt at boot; a
  // failure is spoken, and RECALIBRER asks again.
  let sessionReady = !live;
  async function reachEther(): Promise<void> {
    if (!live) return;
    try {
      await repository.ensureSession();
      sessionReady = true;
      await sync.refreshViewport(visibleRect());
      // The rings ride the first gaze (the Constellations block below):
      // the session is the ether's door for them too.
      await ringSync.refresh();
    } catch (cause) {
      hud.machineWhisper(ETHER_VOICES[etherFailure(cause).code]);
    }
  }

  // The author's signals, every thirty seconds (reception_controller.dart).
  async function pollReceptions(): Promise<void> {
    if (!live || !sessionReady) return;
    try {
      for (const reception of await repository.fetchReceptions()) author?.receive(reception);
    } catch {
      // The next poll asks again.
    }
  }

  // The guards' dialog, and the Mirror's side: what travels with the
  // thought, and the origin line.
  const guards = createGuards(document.body);

  // ── Constellations (real ether) ──────────────────────────────────────
  // The Exquisite Corpse behind one contract (culture/repository.ts): the
  // production ether or the demo, whichever the page opened — the same
  // law. The page holds what the sync lands (culture/sync.ts), and the sky
  // paints that and nothing else: on the production ether the rings are
  // strangers' own, never a bundled poem.
  const rings = createRingStore({
    storage,
    occupied: [...skyEther.vestiges, ...skyEther.artifacts].map((body) => body.at),
  });
  const culture: ConstellationRepository = booted.mode === 'live'
    ? new SupabaseConstellations(wireOf(booted.repository.client))
    : await createDemoConstellations({ held: (id) => rings.isHeld(id) });
  // The demo's choir of ghosts (null on the production ether: there, the
  // strangers are real).
  const ghosts = culture instanceof DemoConstellations ? culture : null;

  // V3.45 — a corpse these hands helped write has closed: told ONCE, then
  // the ember orbit and the souffle carry it. A poem already lived with
  // (read, kept) is remembered without a word.
  function tellClosure(closed: CorpseRing | null): void {
    if (closed === null) return;
    const memory = rings.memory;
    if (memory === null || !memory.contributedTo(closed.id) || memory.closureTold(closed.id)) return;
    memory.markClosureTold(closed.id);
    if (memory.isRead(closed.id) || memory.isKept(closed.id)) return;
    hud.territoryWhisper(CORPSE_WORDS.closureTitle, CORPSE_WORDS.closureLine);
  }
  // After every landing — the breath, the return to the sky, a line given
  // — a ring of these hands that closed meanwhile is told: one poem at a
  // time, the next landing tells the next (map_screen.dart, _tellClosedPoems).
  function tellClosedPoems(): void {
    tellClosure(untoldClosure(rings.rings, rings.memory));
  }
  // The doors this device holds are read before the sync: an open salon
  // is hidden by law, and the sync must not take its absence for a death.
  const salonAnchors = openSalonAnchors(storage);
  const ringSync = createConstellationSync({
    repository: culture,
    store: rings,
    onLanded: tellClosedPoems,
    held: () => salonAnchors.open().map((anchor) => anchor.id),
  });
  sky.setConstellations(rings);

  // The rings' sheets: sowing, the blind line, the reading of what closed.
  const corpse = createCorpseSheets(document.body, {
    repository: culture,
    store: rings,
    sync: ringSync,
    storage,
    audio,
    guards,
    hud,
    rig,
    pulse,
    speak,
    wantsReducedMotion,
    // A line accepted: one constellation touched — and a closure of these
    // hands is told at once.
    onGiven: (ring, given) => {
      ledger.recordConstellationTouched();
      if (given.closed) tellClosure(ring);
    },
    // ── Salons ── a ring sown behind a door: the anchor, the first line
    // behind the door, then the link — once (the Salons block below).
    onSalonSeeded: (seeded, at) => salons.seeded(seeded, at),
  });

  // The demo ether's clock — the purge, the ghosts' lines — lands as the
  // ether's truth; a closure of these hands is told as it lands.
  async function settleGhosts(): Promise<void> {
    if (ghosts === null || !ghosts.dueNow()) return;
    if ((await ghosts.tick()).length === 0) return;
    await ringSync.refresh();
  }
  // The sky breathes every ninety seconds, and back from the background
  // the ether has written meanwhile (map_screen.dart, _skyBreath and
  // didChangeAppLifecycleState). On the production ether the first ask
  // rides the first gaze, once the session stands (reachEther).
  ringSync.start();
  if (!live) void ringSync.refresh();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sessionReady) void ringSync.refresh();
  });
  // ── End of the Constellations block ──────────────────────────────────
  // ── Salons ──────────────────────────────────────────────────────────
  // LE SALON (V3.19, V3.31, V3.53): the doors this device holds — ember
  // seeds on the sky, visible to their holder alone — the invited guest's
  // threshold on `#/c/<key>`, and the link, shown once (culture/salons.ts;
  // the memory is state/salon-anchors.ts, in the product's own format —
  // opened above, where the rings' sync reads it).
  const salons = createSalons(document.body, {
    repository: culture,
    anchors: salonAnchors,
    memory: rings.memory,
    store: rings,
    occupied: [...skyEther.vestiges, ...skyEther.artifacts].map((body) => body.at),
    hud,
    pulse,
    shareHost: webShareHost(),
    origin: () => window.location.origin,
    onboarded: () => ledger.hasOnboarded(),
    // The anonymous session must exist before a door is knocked — the
    // ether's own attempt, one at a time.
    awaitSession: async () => {
      if (live) await repository.ensureSession();
    },
    contribute: (ring, door) => corpse.openContribute(ring, door),
    readArtifact: (ring) => corpse.openReading(ring),
    sync: ringSync,
    toVoid: () => router.replace(SPACE),
    // The demo's guests may come once a link left this device; on the
    // production ether the strangers are real.
    onLinkShared: ghosts === null ? undefined : (id) => ghosts.inviteGuests(id),
  });
  // Each held door is asked the ether's truth in the background once the
  // session stands, and again when the traveller comes back to the sky
  // (map_screen.dart, _loadSalonDoors) — on the boot's own reach, never a
  // second one.
  void reachEther().then(() => salons.refreshDoors());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sessionReady) void salons.refreshDoors();
  });
  // ── End of the Salons block ────────────────────────────────────────
  const mirrorSide = createMirrorSide(document.body, {
    onWord: (text) => hud.mirrorWord(text),
    onAttached: (attached) => hud.setMirrorAttached(attached),
    speak,
  });

  // The author's side and the reading ritual: two hands on the same sky —
  // and every act of theirs a line in the ledger.
  // ── The falls ── V3.82, THE HOLE FED UNSEEN (map_screen.dart): a fall
  // fed while the gouffre sits outside the frame still happens, and the
  // sky says it once — the death is never rumor. Phoenix rises stay silent.
  const HOLE_OFFSTAGE_MARGIN_PX = 40;
  function holeOffStage(): boolean {
    const hole = new THREE.Vector3(0, 0, 0).project(camera);
    const sx = (hole.x + 1) * 0.5 * window.innerWidth;
    const sy = (1 - hole.y) * 0.5 * window.innerHeight;
    return hole.z > 1 || sx < -HOLE_OFFSTAGE_MARGIN_PX || sx > window.innerWidth + HOLE_OFFSTAGE_MARGIN_PX || sy < -HOLE_OFFSTAGE_MARGIN_PX || sy > window.innerHeight + HOLE_OFFSTAGE_MARGIN_PX;
  }
  function whisperTheHoleFedUnseen(): void {
    if (holeOffStage()) hud.machineWhisper("LE GOUFFRE S'EST NOURRI.");
  }
  // The burned signal's fall (mindful_hold_star.dart, _onSealedTap, V3.86):
  // fed once the sheet's future resolves — the curtain fully lifted, the
  // whole spiral visible — from where the star stands, in its theme's core.
  // Never under « reduce animations », as every fall of the client.
  const SHEET_CURTAIN_MS = 550;
  function feedTheBurnedFall(echo: Echo): void {
    if (wantsReducedMotion()) return;
    const at = echoPosition(echo, skyNowMs());
    const color = new THREE.Color(echo.theme.core);
    window.setTimeout(() => {
      sky.feedHole({ x: at.x, y: at.y }, color, performance.now(), false);
      whisperTheHoleFedUnseen();
    }, SHEET_CURTAIN_MS);
  }
  // ── End of the falls ──
  author = createAuthor({
    sky,
    hud,
    audio,
    ether: repository,
    mirrorSide,
    guards,
    pulse,
    speak,
    onLaunched: (echo) => {
      ledger.recordEchoSent();
      sealed.add(echo);
    },
    // A new signal lands: the device feels it (map_screen.dart). It is
    // received once on this device — a signal left for later pulses
    // again after a reload, it is not received twice.
    onReception: (echoId) => {
      if (ledger.countReception(echoId)) ledger.recordReceptionReceived();
      pulse('signal');
    },
    // ── The falls ── BRÛLER lets the signal fall; PLUS TARD never does.
    onBurnedFall: (burned) => feedTheBurnedFall(burned),
    // ── End of the falls ──
  });
  const ritual = createRitual({
    sky,
    hud,
    audio,
    ether: repository,
    rig,
    wantsReducedMotion,
    skyNowMs,
    pulse,
    speak,
    // The phoenix is one's own sealed star too: it is remembered the same.
    // The demo ether already seats it in its sky — the page shows it once.
    onRebound: (phoenix) => {
      if (!echoes.some((known) => known.id === phoenix.id)) author?.addRebound(phoenix);
      sealed.add(phoenix);
      // The server counts the rebirth; so does the ledger (S4).
      ledger.recordRebound();
      return true;
    },
    // A report the ether recorded (S4).
    onReport: () => ledger.recordReportFiled(),
    // The echo leaves the sky for good: read to its end, or intercepted
    // elsewhere. The ether stops returning it, the page stops painting it.
    onForget: (id) => sync.forget(id),
    // ── Reading scars ── the reading leaves its mark: the trail grows by
    // one place, and the sky paints it at once.
    onScar: (mark) => {
      readScars.record(mark);
      sky.setScars(readScars.all());
    },
    // ── End of the reading scars ──
    // The signal of a reception: seeing it is not burning it — BRÛLER is,
    // PLUS TARD leaves the star pulsing (reception_sheet.dart).
    onViewSignal: (echo) =>
      author?.viewSignal(echo, {
        onBurn: () => {
          author?.burnSignal(echo);
          ritual.closeReception();
        },
        onLater: () => ritual.closeReception(),
        // The author's quiet door under the trace (reception_sheet.dart).
        onCare: () => offerReaderCare(),
      }) ?? false,
    onRead: () => ledger.recordEchoRead(),
    onTrace: () => ledger.recordTraceLeft(),
    // A tap on a ring of the Exquisite Corpse opens it.
    onConstellation: (ring) => {
      const held = rings.ringById(ring.id);
      if (held !== null) void corpse.touch(held);
    },
    // The plaque of a world (celestial_plaque.dart): its words; for an
    // anchor, what orbits it — the loaded echoes of its intention, never
    // one's own — and VOYAGER VERS, which closes first, then carries the
    // eye to where the world stands.
    onPlaque: (sight) => {
      const words = plaqueWord(sight.name);
      if (words === null) {
        ritual.closePlaque();
        return;
      }
      const body = BODIES.find((candidate) => candidate.name === sight.name);
      let anchor = null;
      if (body !== undefined) {
        let orbiting = 0;
        for (const echo of echoes) {
          if (!echo.isMine && echo.theme.planetIndex === body.theme.planetIndex) orbiting += 1;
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
          // The door's tap (celestial_plaque.dart).
          pulse('themePick');
          ritual.closePlaque();
          if (anchor !== null) rig.travelTo(sight.x, sight.y, !wantsReducedMotion());
        },
        onShare: () => void shareThePlace(sight.x, sight.y),
      });
    },
    onFall: () => whisperTheHoleFedUnseen(),
    // A vestige opened — held or tapped: the page's panel — it marks the
    // read, and carries the reliquaire's door (showVestigeSheet).
    openVestige: (vestige) => vestigeSheets.openPanel(vestige),
    guards,
  });
  // ── LA CARTE DU CIEL ── the sheet as the product's (sky_map_sheet.dart):
  // the schematic, the seven departures, the legend, REFERMER; its veil
  // closes it, and a departure closes it before the eye glides.
  const skymap = createSkyMap({ canvas: hud.mapCanvas(), sheet: byId<HTMLElement>('skymap'), sky, rig, wantsReducedMotion, onClose: () => setMapVisible(false) });
  // ── End of LA CARTE DU CIEL ──
  // The Symphonie Collective: the sky as an instrument, heard in space.
  // On the production ether the others are real — the instrument speaks
  // through the client the page already holds (never a ghost passing
  // for a stranger); the demo keeps its choir, and pays for none of it.
  const rpcDoor = 'client' in repository ? repository.client : null;
  const symphony = createSymphony({
    sky,
    audio,
    hud,
    rig,
    camera,
    pulse,
    ether: live && carriesRpc(rpcDoor) ? createSupabaseWaves(rpcDoor) : undefined,
    // The ledger keeps the instrument's three gestures (S4).
    count: {
      wavePlayed: () => void ledger.recordWave('played'),
      waveJoined: () => void ledger.recordWave('joined'),
      answerHeld: () => void ledger.recordWave('answer'),
    },
  });

  // The hand: what the reticle frames — the light under the pointer, its
  // reach and its hue — but only while the page is free to hold it.
  const PICK_SCALE = 0.9; // ritual.ts: the touch target's scale
  const cursor = createCursor(document.documentElement, {
    wantsReducedMotion,
    probe(x, y) {
      if (!skyIsFree() || mapVisible || hud.impactOpen) return null;
      const target = sky.pick(x, y, PICK_SCALE);
      if (target === null) return null;
      // A thought wears its theme's halo; a ring its own colour.
      const color = target.kind === 'echo' ? target.echo.theme.halo : target.kind === 'constellation' ? target.color : PALETTE.pureLight;
      return { reach: target.reach, inRange: target.inRange, color };
    },
  });

  // ── The Seuil, crossed once ──────────────────────────────────────────
  // Three rules, one door: the first gesture also wakes the sound.
  function enter(): void {
    if (entered) return;
    entered = true;
    audio.ensureStarted();
    // The door's own note: the seal's E5.
    audio.bell('seal');
    hud.closeSeuil();
    // ── The wheel whisper ── map_screen.dart, _readEyeGuide: when the sky
    // opens, a desktop eye that never heard it hears it once.
    speakEyeWhisper();
    // ── End of the wheel whisper ──
  }

  // ── The wheel whisper ────────────────────────────────────────────────
  // map_screen.dart: eight seconds, then it goes by itself; or at the
  // first turn of the wheel — "the eye found the wheel: the whisper has
  // nothing left to teach". Seen either way: it never speaks twice.
  function speakEyeWhisper(): void {
    if (!eyeGuide.read()) return;
    hud.showEyeWhisper();
    window.setTimeout(closeEyeWhisper, EYE_WHISPER_MS);
  }
  function closeEyeWhisper(): void {
    if (eyeGuide.dismiss()) hud.dismissHint();
  }
  window.addEventListener('wheel', closeEyeWhisper, { passive: true, capture: true });
  // ── End of the wheel whisper ──

  // L'Aube (awakening_sas.dart): what happened during the absence, told
  // once at the threshold — never a notification afterwards; and, for a
  // traveller who never signed it, the pact, which only its button crosses.
  function showAube(): Promise<void> {
    const stats = ledger.stats;
    const pactPending = !ledger.hasPact();
    const news = hasAwakeningToTell(stats);
    // The page is told which door stands (shell_word_web.dart): no accord
    // waiting — the traveller stands on the sky; a waiting accord holds
    // the install bar aside until its own button crossed it. A traveller
    // who has not met the tutorial does not stand on the sky yet: the
    // page hears it when the tutorial lifts (showFirstSky) — the bar
    // never lands over the teaching.
    if (pactPending) tellShell('kenos-accord-waiting');
    else if (tutorial.seen()) tellShell('kenos-entered');
    if (!pactPending && !news) return Promise.resolve();
    // A signal waits only where a star still pulses.
    const waiting = news ? Math.min(receptionsSinceLastVisit(stats), author?.waitingSignals ?? 0) : 0;
    return hud
      .showAube({
        lines: news ? awakeningLines(stats) : [],
        signal: signalsLine(waiting),
        pactPending,
        // The step through: the device feels it (awakening_sas.dart, _enter).
        onEnter: () => pulse('holdComplete'),
      })
      .then(() => {
        // The visit is recorded only when the sas has spoken: what was
        // unseen becomes seen, next time it stays silent about it.
        if (news) ledger.recordVisit();
        // The accord closes only one way — the button: reaching here with
        // a pending pact means it was pressed, and the page may know.
        if (pactPending) {
          ledger.recordPact();
          if (tutorial.seen()) tellShell('kenos-entered');
        }
      });
  }

  function crossTheSeuil(): void {
    enter();
    ledger.recordOnboarded();
    // The threshold has spoken; the door the traveller came for opens back.
    void afterTheAube().then(() => router.replace(parseHash(returnTo)));
  }
  hud.onEnter(crossTheSeuil);

  // The first sky teaches itself once, after the Aube has spoken — never
  // over it: LE PREMIER CIEL (the port's own, 31/12), then the rings'
  // guide (map_screen.dart, the corpse guide). The tutorial is marked
  // seen when it lifts or is passed — and only then does the page hear
  // that the traveller entered: the install bar never lands over it.
  let firstSkyAsked = false;
  function showFirstSky(): void {
    if (firstSkyAsked || !entered || aubeSpeaking) return;
    firstSkyAsked = true;
    if (!tutorial.seen()) {
      void hud.showTutorial().then(() => {
        tutorial.markSeen();
        tellShell('kenos-entered');
        if (!corpse.hasSeenGuide()) void corpse.showGuide();
      });
      return;
    }
    if (!corpse.hasSeenGuide()) void corpse.showGuide();
  }

  let aubeSpeaking = false;
  function afterTheAube(): Promise<void> {
    aubeSpeaking = true;
    return showAube().finally(() => {
      aubeSpeaking = false;
      showFirstSky();
    });
  }

  // ── The routes (lib/app/router.dart, decision D3) ────────────────────
  // The links in circulation keep their shape. Each door registers its
  // landing; the threshold is read at each navigation — a fresh visitor
  // meets the rules first, and the door opens back after ENTRER.
  const landings = new Map<RouteKind, (route: Route) => void>();
  let returnTo: string = HASH_SPACE;
  const router = createHashRouter(
    {
      onboarded: () => ledger.hasOnboarded(),
      resolve: (route) => {
        if (route.kind === 'seuil') {
          returnTo = route.returnTo;
          return;
        }
        leaveDoors(route.kind);
        landings.get(route.kind)?.(route);
      },
    },
    windowHost(),
  );
  // The doors of the address bar: leaving one closes what it opened.
  function leaveDoors(except?: RouteKind): void {
    if (except !== 'mirror' && (author?.mirrorOpen ?? false)) author?.close();
    if (except !== 'impact' && hud.impactOpen) hud.closeImpact();
    if (except !== 'frequencies' && symphony.open) symphony.setOpen(false);
    if (except !== 'cadavre' && corpse.open) corpse.close();
    // ── Salons ── the claim and the question go; the link's panel stands until its own word.
    if (except !== 'salon') salons.leave();
    // ── LA CARTE DU CIEL ── the sheet is a root dialog in the Dart: a door
    // of the address bar that lands closes it first — nothing opens under its veil.
    if (mapVisible) setMapVisible(false);
    // ── End of LA CARTE DU CIEL ──
  }
  // A door that closed by its own hand leaves the address bar (router.dart
  // pops): read each frame — cheaper than a callback in every sheet.
  function reconcileRoute(): void {
    const kind = router.current().kind;
    const gone =
      (kind === 'mirror' && !(author?.mirrorOpen ?? false)) ||
      (kind === 'impact' && !hud.impactOpen) ||
      (kind === 'frequencies' && !symphony.open) ||
      (kind === 'cadavre' && !corpse.open);
    if (gone) router.replace(SPACE);
  }
  // A reading in progress wins over any door: the landing waits for a
  // free sky, and the frame brings the address bar back.
  const landDoor = (open: () => void) => (): void => {
    if (ritual.phase === 'idle') open();
  };
  landings.set('mirror', landDoor(() => author?.open()));
  landings.set('cadavre', landDoor(() => corpse.openSeed()));
  // ── One sheet at a time ── The Dart's routes are full screens: once one
  // stands, nothing beneath it can be reached (router.dart, _fade pages),
  // so the product never stacks the Impact over the Mirror. The page's
  // sheets stack in the DOM instead — the router's landing is the law:
  // leaveDoors closes the Mirror, a ring and the Symphonie first, and the
  // Impact opens alone. A sheet that will not leave yet (the Mirror
  // sealing — author.close refuses) keeps the sky to itself: the Dart's
  // node was out of reach under that route too.
  landings.set('impact', landDoor(() => {
    if (!(author?.mirrorOpen ?? false)) hud.openImpact(ledger.stats);
  }));
  // ── End of one sheet at a time ──
  // The Symphonie opens — the first time, it explains itself
  // (frequencies_screen.dart): the veil takes the touch that dismisses
  // it, never a note.
  function openSymphony(): void {
    if (symphonyFailed) return;
    // The instrument takes the sky: the pebble's doors fold back into it.
    gatePinned = false;
    symphony.setOpen(true);
    if (!ledger.hasSeenSymphonyGuide()) hud.showSymphonyGuide(() => ledger.markSymphonyGuideSeen());
  }
  landings.set('frequencies', landDoor(openSymphony));
  // ── Salons ── LE SALON carries its OWN threshold (router.dart): a fresh
  // guest on `#/c/<key>` reads the rules first — the Seuil already stands
  // — and the door opens back after ENTRER; a traveller who crossed it
  // meets the claim, which judges the key and says so.
  landings.set('salon', (route) => {
    if (route.kind !== 'salon') return;
    if (!ledger.hasOnboarded()) {
      returnTo = `#/c/${route.token}`;
      return;
    }
    void salons.claim(route.token);
  });
  // A place in the void (V3.49): the eye lands where a stranger stood —
  // and the HUD says so. Coordinates only: the sky's own public metadata.
  landings.set('ciel', (route) => {
    if (route.kind !== 'ciel' || route.at === null) return;
    rig.travelTo(route.at.x, route.at.y, false);
    hud.machineWhisper('UN ŒIL T\u2019A CONDUIT ICI.');
  });
  // « PARTAGER CE LIEU » (celestial_plaque.dart): the place as a link —
  // the system sheet where the device has one, the clipboard otherwise.
  async function shareThePlace(x: number, y: number): Promise<void> {
    const outcome = await shareOrCopy(webShareHost(), shareLink(window.location.origin, { kind: 'ciel', at: { x, y } }), 'KENOS');
    if (outcome === 'copied') hud.machineWhisper('LIEN COPIÉ.');
  }

  // ── Observatoire ──────────────────────────────────────────────────────
  // The guardian's Observatory (lib/features/observatory): the threshold,
  // the ledger and its nine panels, RETRANCHER, the CSV, the Shard Sower
  // (observatory/sheets.ts). Its repository follows the ether's own
  // branch — the production one when the page has an ether, the demo's
  // otherwise (observatory/repository.ts) — and its session is a second
  // client's, kept in memory only, alive as long as the tab: never the
  // celestial client's. The two landings are the router's two routes.
  const observatory = createObservatorySheets({
    repository: await openGuardianRepository(readEtherEnv()),
    pulse,
    toObservatory: () => router.replace({ kind: 'observatoire' }),
    toEclats: () => router.go({ kind: 'eclats' }),
    toSky: (x, y) => router.go({ kind: 'ciel', at: { x, y } }),
    toSpace: () => router.replace(SPACE),
  });
  landings.set('observatoire', () => {
    void observatory.open();
  });
  landings.set('eclats', () => {
    void observatory.openSower();
  });
  // The hidden door (origin_node.dart, onLongPress): a long press on the
  // origin node, or Maj+Entrée on the focused one. The tap keeps opening
  // the Impact.
  hud.onOriginHold(() => {
    pulse('themePick');
    router.go({ kind: 'observatoire' });
  });
  // ── End of the observatoire ──

  // ── The gates ──────────────────────────────────────────────────────────
  function setMapVisible(visible: boolean): void {
    mapVisible = visible;
    hud.setMapVisible(visible);
    hud.setGateActive('map', visible);
  }

  // The gates that are doors of the address bar walk the router: the
  // link is in the history, and the back button closes what it opened.
  function toggleGate(gate: string): void {
    if (gate === 'mirror') {
      if (author?.mirrorOpen) router.replace(SPACE);
      else router.go({ kind: 'mirror' });
    } else if (gate === 'sow') {
      // The seed's sheet stands on a free sky; a second touch takes it back.
      if (corpse.open) router.replace(SPACE);
      else router.go({ kind: 'cadavre' });
    } else if (gate === 'map') {
      setMapVisible(!mapVisible);
    } else if (gate === 'sound') {
      hud.setSoundMuted(audio.toggleMute());
    } else if (gate === 'impact') {
      if (hud.impactOpen) router.replace(SPACE);
      else router.go({ kind: 'impact' });
    } else if (gate === 'waves') {
      if (symphony.open) router.replace(SPACE);
      else router.go({ kind: 'frequencies' });
    } else if (gate === 'leave') {
      // The Symphonie's way back (frequencies_screen.dart: ← LA CARTE) —
      // the address bar's own road out, as the instrument's door is.
      if (symphony.open) router.replace(SPACE);
    }
  }
  hud.onGate(toggleGate);
  // LA CARTE's foot: the first sky's tutorial again — the sheet closes
  // first, and nothing is marked (it was seen, or it will be, by the page).
  hud.onTutorialReplay(() => {
    setMapVisible(false);
    void hud.showTutorial();
  });
  // The keyboard's hand over the sky: a stop per live star.
  const starKeys = createStarKeys({ host: byId('star-keys'), sky, ritual });
  hud.onMirrorSubmit(() => void author?.submit());
  hud.onMirrorRenounce(() => author?.close());

  // The reader's care moment (care_moment.dart, the reader variant): one
  // door, REVENIR AU VIDE — nothing of theirs is about to drift. Beside
  // the reading, the window waits while the lines listen.
  function offerReaderCare(): Promise<void> {
    const openedAt = performance.now();
    return guards
      .confirm({
        title: CARE_MOMENT.readerTitle,
        body: CARE_MOMENT.readerBody,
        lines: helpLines(speak),
        confirmLabel: readerCare(speak).confirmLabel,
        takeBackLabel: readerCare(speak).takeBackLabel,
        single: true,
      })
      .then(() => ritual.extendReading(performance.now() - openedAt));
  }
  hud.onRevealCare(() => offerReaderCare());
  hud.onRevealReport(() => void ritual.report());

  // The ledger, drawn where it lives: the origin node, always; the impact
  // while it is open. Its one destructive gesture asks first, then returns
  // the traveller to the Seuil — an extinguished body may be born a stranger.
  function drawLedger(stats: UserStats): void {
    hud.renderOrigin(stats.stardust);
    if (hud.impactOpen) hud.renderImpact(stats);
  }
  ledger.subscribe(drawLedger);
  // ── One sheet at a time ── origin_node.dart: the node's tap is
  // `context.push('/impact')` — a door of the address bar, over a free sky
  // and never over a sheet. The tap walks the router (as the HUD's IMPACT
  // door does): its landing closes what stood, then opens the Impact.
  hud.onOriginTap(() => {
    pulse('themePick');
    router.go({ kind: 'impact' });
  });
  // ── End of one sheet at a time ──
  hud.onImpactClose(() => {
    pulse('themePick');
    hud.closeImpact();
  });
  // The body goes dark — the ember's own extinction (LA BRAISE), the one
  // road the Dart offers: the forge refused by the ether for a body that
  // already transmitted, behind the rose barrier (impact_screen.dart,
  // _forge). The Impact has no other line for it.
  const extinguishBody = (): void => {
    ledger.eraseAll();
    // The body's own stars go with it.
    sealed.erase();
    // ── Salons ── every held door goes dark at once (impact_screen.dart, eraseAll).
    salons.eraseAll();
    hud.closeImpact();
    // The newborn lands on the sky, not on the door it just left.
    window.history.replaceState(window.history.state, '', HASH_SPACE);
    if (!live) {
      window.location.reload();
      return;
    }
    // S11: the anonymous session dies with the body. The product kept
    // it — the re-born inherited an extinguished body, and launch_echo
    // refused. The session leaves this device even when the ether
    // cannot be reached to hear it; the newborn opens another at the
    // next start. Nothing waits on the ether for more than a breath.
    const closed = repository.closeSession === undefined ? Promise.resolve() : repository.closeSession().catch(() => undefined);
    const breath = new Promise<void>((resolve) => window.setTimeout(resolve, 2500));
    void Promise.race([closed, breath]).then(() => window.location.reload());
  };

  // ── Braise (LA BRAISE) ──────────────────────────────────────────────
  // The ember's three stages (braise/sheets.ts) and the page's hand over
  // them (braise/braise.ts): the passage's landing, the Impact's forge
  // line, the extinction on the forge's refusal — behind the ember's
  // barrier, in the Dart's words. The doors this body holds are the
  // salons' own store, opened above where the rings' sync reads it: ONE
  // memory for the ember marks on the sky and for the doors the ballot
  // carries — a door the claim replants is seen by the sky at once, and
  // never overwritten by a list that ignored it.
  const braiseDoors = doorsOver(salonAnchors);
  const braiseSheets = createBraiseSheets(document.body, {
    share: webShareHost(),
    pixelRatio: () => Math.min(window.devicePixelRatio || 1, 2),
  });
  // A device the ballot vouched for never heard the Aube: its pact is
  // asked at the threshold of the sky, as every crossing asks it.
  let braiseArrival = false;
  const braise = createBraise({
    ether: repository,
    memory: ledger,
    doors: braiseDoors,
    sheets: braiseSheets,
    origin: () => linkOrigin(window.location),
    crossed: () => ledger.hasOnboarded(),
    showThreshold: () => hud.standSeuil(),
    liftThreshold: () => hud.closeSeuil(),
    enterAtFirstGesture: () => {
      braiseArrival = true;
      window.addEventListener('pointerdown', () => enter(), { capture: true, once: true });
      window.addEventListener('keydown', () => enter(), { once: true });
    },
    toTheVoid: () => {
      braiseSheets.hideClaim();
      // The rules stand again on a device that never crossed them: its
      // way back to the void is the door's.
      if (!ledger.hasOnboarded()) hud.standSeuil();
      if (braiseArrival) {
        braiseArrival = false;
        void afterTheAube().then(() => router.replace(SPACE));
        return;
      }
      router.replace(SPACE);
    },
    // The barrier said its word: the writes still pending land first,
    // so that none of them resurrects a key the extinction erases.
    extinguish: () => void storage.flush().then(extinguishBody),
    whisper: (word) => hud.machineWhisper(word),
  });
  hud.onImpactForge(() => braise.forge());
  landings.set('passage', (route) => {
    if (route.kind !== 'passage') return;
    // The claim carries its own threshold: on a fresh device, the Seuil's
    // ENTRER must open back on the passage.
    if (!ledger.hasOnboarded()) returnTo = hashOf(route);
    if (ritual.phase !== 'idle') ritual.leave();
    void braise.land(route.payload).then(() => {
      // The ether remapped the inherited echoes and rings to this body:
      // the gaze forgets what it saw and reads again, so the sky hides
      // its own — the author never re-reads, on this body as on the last.
      if (braise.phase === 'arrived' && live) {
        sync.invalidate();
        void sync.refreshViewport(visibleRect());
        void ringSync.refresh();
      }
    });
  });
  // The sky takes its stage back whenever the traveller lands on it.
  landings.set('space', () => braiseSheets.hideClaim());
  // ── End of the Braise ────────────────────────────────────────────────
  hud.onStance((name) => setStance(name));
  hud.onRecenter(() => {
    rig.recenter();
    // On the production ether, the way home asks the ether again.
    if (live && !sessionReady) void reachEther();
  });
  hud.onPebble(() => {
    gatePinned = true;
    gatePinnedZoom = rig.zoom;
  });
  hud.onLectureClose(() => ritual.closeLecture());

  // Échap closes what is open — the page, a ring's sheet, the lecture, the
  // signal, the map, the reading of an echo or the sheet of a fate not yet
  // decided (both leave, the second carrying its event).
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    // The library of the void stands over everything: it goes first.
    if (vestigeSheets.escape()) {
      // The library closed.
    } else if (guards.open) guards.takeBack();
    else if (mirrorSide.escape()) {
      // The door's dialog closed empty.
    } else if (author?.mirrorOpen) author.close();
    else if (corpse.escape()) {
      // The ring's sheet closed — a song in the air with it.
    } else if (salons.escape()) {
      // ── Salons ── the claim or the untouched door's question closed; the
      // link's panel never does, and nothing beneath it answers.
    } else if (ritual.phase === 'lecture') ritual.closeLecture();
    else if (ritual.phase === 'plaque') ritual.closePlaque();
    else if (ritual.phase === 'reception') ritual.closeReception();
    else if (mapVisible) setMapVisible(false);
    else if (hud.impactOpen) hud.closeImpact();
    else if (symphony.open) symphony.setOpen(false);
    // The pebble's doors, unpinned: Échap folds them back into the pebble
    // (V3.71 knew only the pinch).
    else if (gatePinned && ritual.phase === 'idle') gatePinned = false;
    else ritual.leave();
  });

  // ── Gestures ───────────────────────────────────────────────────────────
  // While a sheet speaks — the reading, the Mirror, a ring's — the sky
  // listens but does not travel.
  const skyIsFree = (): boolean => ritual.phase === 'idle' && !(author?.mirrorOpen ?? false) && !corpse.open && !vestigeSheets.libraryOpen && !salons.open;

  // ── The click a touch makes of itself ── a sheet the sky opens on the
  // release of a finger stands under it, and the browser makes a click of
  // that touch a few milliseconds later — on the sheet, whose tap is its
  // own door. Seen 31/12 on a phone: a vestige opened and closed in the
  // same gesture. The mouse is safe by construction (its click goes to
  // what was pressed — the canvas), so only a touch arms the guard.
  const ghostClick = createGhostClickGuard();
  let touchPress: { x: number; y: number } | null = null;
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') touchPress = { x: event.clientX, y: event.clientY };
  }, true);
  const gestureOfTheSky = (gesture: () => void): void => {
    const before = ritual.phase;
    gesture();
    if (ritual.phase !== before && touchPress !== null) ghostClick.arm(touchPress.x, touchPress.y);
  };

  const actions = {
    // The Symphonie, open, is the whole sky: a press is a note, never a
    // reading (frequencies_screen.dart: a screen of its own, no star on
    // it) — seen 31/12 on a phone: a star under the finger swallowed the
    // note, and held, opened a reading over the instrument.
    // Then: a hand laid on the sky closes the pebble's unfolded doors —
    // the sky is not their door (map_screen.dart, V3.71: only the pinch
    // folded them). Every touch of one finger comes through here first.
    holdStart(x: number, y: number): boolean {
      if (symphony.open) return false;
      gatePinned = false;
      handOnSky = true;
      return ritual.holdStart(x, y);
    },
    holdEnd(): void {
      handOnSky = false;
      gestureOfTheSky(() => ritual.holdEnd());
    },
    holdCancel(): void {
      handOnSky = false;
      ritual.holdCancel();
    },
    // The held star's own law: past 42 px of its current centre, the hold lets go.
    holdMove(x: number, y: number): void {
      ritual.holdMove(x, y);
    },
    tap(x: number, y: number): void {
      gestureOfTheSky(() => ritual.tap(x, y));
    },
    panBy(dx: number, dy: number): void {
      if (!skyIsFree()) return;
      rig.panBy(dx, dy);
    },
    // DriftGlide — except under « reduce animations »: the voyage then rides
    // successive taps, never inertia (V3.7's guard). Nor while a sheet
    // speaks: a blocked pan leaves no momentum.
    release(velocity: { x: number; y: number }): void {
      handOnSky = false;
      const glide = wantsReducedMotion() || !skyIsFree() ? { x: 0, y: 0 } : velocity;
      rig.velocity.x = glide.x;
      rig.velocity.y = glide.y;
    },
    zoomBy(factor: number, focal: { x: number; y: number } | null): void {
      if (skyIsFree()) rig.zoomBy(factor, focal);
    },
    orbitBy(dX: number, dY: number): void {
      if (skyIsFree()) rig.orbitBy(dX, dY);
    },
    // The Symphonie's hand: only on a sky no sheet is speaking over.
    symphonyPress(x: number, y: number): boolean {
      return !symphonyFailed && skyIsFree() && symphony.press(x, y);
    },
    symphonyDrag(x: number, y: number): void {
      symphony.drag(x, y);
    },
    symphonyRelease(): void {
      symphony.release();
    },
    toggleStance(): void {
      setStance(currentStance() === 'sky' ? 'oblique' : 'sky');
    },
    recenter(): void {
      rig.recenter();
    },
  };
  createInput(canvas, camera, actions);

  // V3.35 — the territory of birth is never saluted; crossing back, yes.
  function watchTerritory(): void {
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
  function updateMeteors(wallMs: number): void {
    if (view.reducedMotion) return;
    if (nextMeteorMs < 0) nextMeteorMs = wallMs + METEOR_FIRST_MS;
    if (wallMs < nextMeteorMs) return;
    nextMeteorMs = wallMs + METEOR_MIN_MS + meteorDice.next() * METEOR_SPAN_MS;
    const x = rig.x + (meteorDice.next() * 2 - 1) * rig.halfW * 0.7;
    const y = rig.y + (meteorDice.next() * 2 - 1) * rig.halfH * 0.7;
    sky.emitMeteor(x, y, meteorDice.next() * TAU, Math.max(rig.halfW, rig.halfH) * 0.9, wallMs);
  }

  // Frame counter — read by the harness, nothing leaves the page.
  const stats = { fps: 0, frames: 0, windowStartMs: performance.now(), bloom: options.bloom ? 'on' : 'off' };
  function countFrame(wallMs: number): void {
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
  function guardBloom(wallMs: number): void {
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

  if (exposeHandle) {
    const pen = author;
    window.__sky3d = {
      stats,
      rig,
      camera,
      sky,
      hud,
      audio,
      ledger,
      ritual,
      author: pen,
      symphony,
      rings,
      corpse,
      salons,
      salonAnchors,
      sealed,
      readScars,
      eyeGuide,
      guards,
      post,
      mode: live ? 'live' : 'demo',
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
      get skyNow() {
        return skyNowMs();
      },
    };
  }

  // ── The hovered world's name ── map_screen.dart, _onFieldHover: on a
  // desktop the world under the pointer whispers its name — only then: a
  // touch never hovers (the Dart's own MouseRegion), and a sheet, the map
  // or the Impact speaking, the sky keeps its names.
  const hovering = window.matchMedia('(hover: hover)');
  let pointerAt: { x: number; y: number } | null = null;
  window.addEventListener(
    'pointermove',
    (event) => {
      pointerAt = event.pointerType === 'touch' ? null : { x: event.clientX, y: event.clientY };
    },
    { passive: true },
  );
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') pointerAt = null;
  });
  document.documentElement.addEventListener('pointerleave', () => {
    pointerAt = null;
  });
  window.addEventListener('blur', () => {
    pointerAt = null;
  });
  // ── End of the hovered world's name ──

  let skyDrawn = false;
  function frame(wallMs: number): void {
    const dtMs = Math.min(64, wallMs - lastWallMs);
    lastWallMs = wallMs;
    view.reducedMotion = wantsReducedMotion();
    rig.glide(dtMs);
    rig.easeStance(dtMs);
    rig.easeTravel(dtMs);
    placeCamera(tilt.update(wallMs, view.reducedMotion));
    view.heldId = ritual.heldId;
    view.frozenAt = ritual.frozenAt;
    // The hold's own ring is the hand: the reticle steps aside.
    cursor.setHold(ritual.phase === 'holding' || ritual.phase === 'consuming');
    view.presence = etherPresence({ x: rig.x, y: rig.y });
    cameraPulse(wallMs);

    sky.update(skyNowMs(), wallMs, view);
    // ── Salons ── the held doors follow the eye.
    salons.layout({ camera, width: view.width, height: view.height, zoom: rig.zoom });
    starKeys.update(entered);
    ritual.update(wallMs);
    author?.update();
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
    // The demo ether's clock: the purge, and the ghosts' lines — landed as
    // the ether's truth, a closure of these hands told as it lands.
    void settleGhosts();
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
      for (const echo of echoes) {
        if (echo.isMine) mine += 1;
      }
      const signals = author?.waitingSignals ?? 0;
      hud.setHeadline(headline({ signals, skyKnown, readable: echoes.length - mine, label: live ? LIVE_LABEL : BOOT_LABEL }), signals > 0);
      hud.setSilent(
        silentSegments({
          drift: rig.driftLabel,
          territory: TERRITORIES[rig.territory].hud,
          sealed: mine,
          // The ether's rings alone are counted (map_screen.dart:
          // _constellations.length) — a kept relic is not a ring in the sky.
          constellations: rings.rings.length,
          vestiges: vestiges.unread(),
          breath: breathLine({
            echoes,
            rings: rings.shown(),
            memory: rings.memory,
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
    hud.setFoldAway(SHEET_PHASES.has(ritual.phase) || (author?.mirrorOpen ?? false) || corpse.open || hud.impactOpen || mapVisible || symphony.open || guards.open || salons.open);
    // The page's reduced stance, for what only CSS can hold.
    document.body.classList.toggle('is-reduced', view.reducedMotion);
    if (stance !== lastStanceShown) {
      lastStanceShown = stance;
      hud.setActiveStance(stance);
    }
    hud.setGateActive('mirror', author?.mirrorOpen ?? false);
    hud.setGateActive('sow', corpse.open);
    hud.setGateActive('impact', hud.impactOpen);
    hud.setGateActive('waves', !symphonyFailed && symphony.open);
    reconcileRoute();
    // A trace waits at home: the origin's ember says where.
    hud.setSignalWaiting(author?.waitingSignals ?? 0);
    const over = pointerAt !== null && hovering.matches && skyIsFree() && !mapVisible && !hud.impactOpen ? ritual.hoverBody(pointerAt.x, pointerAt.y) : null;
    hud.labels(sky.bodySights, over);

    renderer.info.reset();
    // A held phone lying flat meets the portrait veil
    // (portrait_guard.dart): under it, the sky draws nothing.
    if (!portrait.standing()) {
      post.render();
      guardBloom(wallMs);
    }
    countFrame(wallMs);
    // The first frame the sky drew is the page's own: the branded veil
    // leaves (web/index.html listened for flutter-first-frame).
    if (!skyDrawn) {
      skyDrawn = true;
      shell.ready();
    }
    window.requestAnimationFrame(frame);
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
    // ── The wheel whisper ── a returning traveller's sky opens now
    // (map_screen.dart reads the guide at the map's init): a desktop eye
    // that never heard it hears it now, not at its first gesture.
    speakEyeWhisper();
    // ── End of the wheel whisper ──
    // The Aube waits at the threshold if it has anything to tell; the
    // first sky's teaching — the tutorial, then the rings' guide —
    // follows it, or the first gesture, whichever.
    void afterTheAube();
    window.addEventListener(
      'pointerdown',
      () => {
        window.setTimeout(showFirstSky, 900);
      },
      { once: true },
    );
  }
  // The address bar lands the traveller (router.dart): a door, a place,
  // or the sky — and walks with the back button from here on.
  router.start();

  // The production ether: the session, the first gaze, the signals' poll.
  void reachEther();
  window.setInterval(() => void pollReceptions(), RECEPTION_POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    // Coming back to the sky: the ether has written meanwhile.
    if (live) {
      void reachEther();
      void pollReceptions();
    }
  });

  window.requestAnimationFrame(frame);
}

// The portrait guard (portrait_guard.dart): a held phone lying flat meets
// the quiet veil — mounted first, above the branded veil itself.
const portrait = mountPortraitVeil(document);

// The page's shell (web/index.html): the branded veil until the sky's first
// frame, the invitation to install, the whisper of a fresher ether. It
// mounts before the sky opens — the veil's safety net (the first touch)
// must already listen, whatever the opening meets.
const shell = mountShell(document, webShellHost());

boot().catch((error: unknown) => {
  // A page that cannot open its sky says so, in its own tongue — and
  // leaves the console to the one who looks. The veil lifts: the word
  // must be readable.
  console.error('KENOS could not open its sky.', error);
  shell.ready();
  const headline = document.getElementById('headline');
  if (headline !== null) headline.textContent = ETHER_VOICES.unreachable;
});
