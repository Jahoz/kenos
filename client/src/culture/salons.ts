// LE SALON — the sheets and the anchors (V3.19, V3.31, V3.53): the invited
// guest's threshold (salon_claim_screen.dart), the link shown once
// (salon_share_sheet.dart), the untouched door's question
// (constellation_sheets.dart), and the doors this device holds on the sky
// (salon_anchor_store.dart, map_screen.dart — _corpseSeeded,
// _loadSalonDoors, _onSalonDoorTap, _reseedSalonKey).
//
// The salons were never translated (the « jamais traduit » law): French in
// both voices. The pure machines are salon-claim.ts and salon-share.ts;
// the memory is state/salon-anchors.ts; this file only speaks them to the
// page — every word through textContent, never a byte of HTML.

import { Vector3, type Camera } from 'three';
import type { KenosPulse } from '../app/haptics';
import type { Hud } from '../app/hud';
import type { ShareHost } from '../app/share';
import type { AnchorKind, SalonAnchor, SalonAnchors } from '../state/salon-anchors';
import type { ArtifactMemory } from '../state/artifact-memory';
import { displayScale, resolveResting, zoomScale, type Vec2 } from '../sky/laws';
import { GENRES, ringOf, starAt, type CorpseRing, type RingStore } from './corpse';
import type { ContributeDoor } from './corpse-sheets';
import type { ConstellationRepository, SeededConstellation } from './repository';
import type { ConstellationSync } from './sync';
import { DOOR_WORDS, SALON_WORDS, createSalonClaim, invitedWords, salonWord, type SalonClaim, type SalonClaimView } from './salon-claim';
import { SALON_SHARE_WORDS, createSalonShare, salonShareBody, type SalonShare, type SalonShareView } from './salon-share';
import { isCorpseRefusal, reseedRefusalMessage } from './wire';
import type { ConstellationMeta } from './wire';

// map_screen.dart, the salon anchors' gate: a constellation's own — 68 CSS
// px, grown by the eye's approach (V3.17: zoom^0.6, the display scale
// floored at 0.8) — and culled 72 px outside the screen.
const GATE_PX = 68;
const GATE_DISPLAY_FLOOR = 0.8;
const GATE_CULL_PX = 72;
// salon_claim_screen.dart, _SalonFigurePainter: 150 logical px, painted at
// twice the density.
const FIGURE_CSS_PX = 150;
const FIGURE_DPR = 2;

const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

// What the untouched door's question answered (constellation_sheets.dart,
// UntouchedDoorChoice): enter as a stranger, cut a fresh key — or nothing
// (the question may be walked away from: no key is on screen yet).
type UntouchedDoorChoice = 'contribute' | 'reseed';

// The untouched door's words (constellation_sheets.dart, showUntouchedDoorChoice).
const UNTOUCHED_WORDS: Readonly<{ title: string; body: (song: boolean) => string; pose: (song: boolean) => string; reseed: string }> = Object.freeze({
  title: 'LA PORTE N\'A PAS ENCORE ÉTÉ TOUCHÉE',
  body: (song) => `Personne n'a ${song ? 'posé de phrase' : 'écrit de ligne'}. Tu peux entrer comme un inconnu — ou tailler une nouvelle clé : la précédente mourra, et quiconque la tient encore perdra la porte.`,
  pose: (song) => (song ? 'POSER MA PHRASE' : 'POSER MA LIGNE'),
  reseed: 'TAILLER UNE NOUVELLE CLÉ',
});

export interface SalonsOptions {
  readonly repository: Pick<ConstellationRepository, 'fetchInvited' | 'reseedKey' | 'hasContributed'>;
  readonly anchors: SalonAnchors;
  // The device's memory of what these hands wrote; null where there is none.
  readonly memory: ArtifactMemory | null;
  // The rings as the sky holds them: the anchors never stack on one, and
  // a closed door reads its artifact through them.
  readonly store: RingStore;
  // What rests on the sky besides the rings (the shards, the artifacts).
  readonly occupied: readonly Vec2[];
  readonly hud: Pick<Hud, 'machineWhisper'>;
  readonly pulse: (name: KenosPulse) => void;
  readonly shareHost: ShareHost;
  // Where links point (salonLinkOrigin): the current origin speaks.
  readonly origin: () => string;
  readonly onboarded: () => boolean;
  // The anonymous session must exist before a door is knocked.
  readonly awaitSession: () => Promise<void>;
  // The blind line behind a door — the corpse's own sheet (corpse-sheets.ts,
  // openContribute).
  readonly contribute: (ring: CorpseRing, door: ContributeDoor) => void;
  // A closed artifact, read whole (corpse-sheets.ts, openReading).
  readonly readArtifact: (ring: CorpseRing) => Promise<void>;
  // The ether's truth settles on the sky (culture/sync.ts).
  readonly sync: Pick<ConstellationSync, 'refresh'>;
  // Leaving the door's route for the sky (router.replace(SPACE)).
  readonly toVoid: () => void;
  // The demo's guests may come once a link left this device (demo.ts,
  // inviteGuests); absent on the production ether — there, the strangers
  // are real.
  readonly onLinkShared?: ((id: string) => void) | undefined;
}

// The eye, as the sky sees it this frame: where each anchor stands on screen.
export interface SalonView {
  readonly camera: Camera;
  readonly width: number;
  readonly height: number;
  readonly zoom: number;
}

export interface Salons {
  // The landing (router: `#/c/<token>`): the claim resolves its key —
  // seven states, each told honestly (salon_claim_screen.dart).
  claim(token: string): Promise<void>;
  // A ring sown behind a door (corpse-sheets.ts): the anchor is held from
  // the drop, the first line is given behind the door, then the link —
  // once (map_screen.dart, _corpseSeeded).
  seeded(sown: SeededConstellation, at: Vec2): void;
  // The doors this device holds, oldest first.
  doors(): SalonAnchor[];
  // A tap on an anchor of the sky (map_screen.dart, _onSalonDoorTap).
  touchDoor(id: string): Promise<void>;
  // Each held door asked the ether's truth in the background: a ring
  // closed into its artifact drops its anchor, a reaped one goes too,
  // quietly (map_screen.dart, _loadSalonDoors).
  refreshDoors(): Promise<void>;
  // The anchors follow the eye — each frame's.
  layout(view: SalonView): void;
  // A claim layer, the untouched door's question, or the share panel stands.
  readonly open: boolean;
  // What the claim resolved, for the harness and the curious.
  readonly claimView: SalonClaimView;
  // The keyboard's Échap: the share panel never closes; the claim's and
  // the question's do.
  escape(): boolean;
  // Leaving the door's route (main.ts, leaveDoors): the claim goes, the
  // question goes — the share panel stands until its own word.
  leave(): void;
  // The body's honest death: every held door goes dark at once.
  eraseAll(): void;
}

const kindOf = (meta: ConstellationMeta): AnchorKind => (meta.kind === GENRES.MELODY ? 'MELODY' : 'POEM');
const byIdOrder = (a: { readonly id: string }, b: { readonly id: string }): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// The salon's figure, waiting (salon_claim_screen.dart, _SalonFigurePainter):
// filled stars for the lines already given, hollow stations for those the
// poem still awaits — the same golden-angle arithmetic the map will draw
// once the artifact joins the sky. No stations of the hidden ring: the
// counts alone, never a line.
export function paintSalonFigure(canvas: HTMLCanvasElement, meta: ConstellationMeta): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  const size = FIGURE_CSS_PX * FIGURE_DPR;
  if (canvas.width !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  context.clearRect(0, 0, size, size);
  const centre = size / 2;
  const radius = size / 2 - 4 * FIGURE_DPR;
  const t = Math.max(2, Math.min(7, meta.target));
  const song = meta.kind === GENRES.MELODY;
  const stroke = song ? '34, 211, 238' : '99, 102, 241';
  const station = (k: number): { x: number; y: number } => {
    const unit = starAt(k, t, meta.id);
    return { x: centre + radius * unit.x, y: centre + radius * unit.y };
  };
  const dot = (p: { x: number; y: number }, r: number, fill: string): void => {
    context.fillStyle = fill;
    context.beginPath();
    context.arc(p.x, p.y, r * FIGURE_DPR, 0, Math.PI * 2);
    context.fill();
  };
  // The seed: the hand that invited, warm at the heart.
  dot({ x: centre, y: centre }, 1.4, 'rgba(245, 158, 11, 0.8)');
  const drawn = Math.max(0, Math.min(meta.lineCount, t));
  context.lineCap = 'round';
  context.lineWidth = 0.8 * FIGURE_DPR;
  context.strokeStyle = `rgba(${stroke}, 0.35)`;
  for (let k = 1; k < drawn; k += 1) {
    const from = station(k - 1);
    const to = station(k);
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
  }
  for (let k = 0; k < t; k += 1) {
    const p = station(k);
    if (k < drawn) {
      dot(p, 2.2, `rgba(${stroke}, 0.9)`);
    } else {
      context.strokeStyle = 'rgba(244, 244, 246, 0.3)';
      context.beginPath();
      context.arc(p.x, p.y, 2.2 * FIGURE_DPR, 0, Math.PI * 2);
      context.stroke();
    }
  }
}

export function createSalons(root: HTMLElement, options: SalonsOptions): Salons {
  const { repository, anchors, memory, store, occupied, hud, pulse, shareHost, origin, onboarded, awaitSession, contribute, readArtifact, sync, toVoid, onLinkShared } = options;

  // ── The claim's layer ───────────────────────────────────────────────
  const claimLayer = byId('salon-claim');
  const claimName = byId('salon-claim-name');
  const claimVoid = byId<HTMLButtonElement>('salon-claim-void');
  const claimResolving = byId('salon-claim-resolving');
  const claimWord = byId('salon-claim-word');
  const claimTitle = byId('salon-claim-title');
  const claimBody = byId('salon-claim-body');
  const claimAction = byId<HTMLButtonElement>('salon-claim-action');
  const claimInvited = byId('salon-claim-invited');
  const claimInvitedTitle = byId('salon-claim-invited-title');
  const claimInvitedBody = byId('salon-claim-invited-body');
  const claimProgress = byId('salon-claim-progress');
  const claimPose = byId<HTMLButtonElement>('salon-claim-pose');
  const claimFoot = byId('salon-claim-foot');
  const figure = byId<HTMLCanvasElement>('salon-figure');
  claimName.textContent = SALON_WORDS.name;
  claimVoid.textContent = SALON_WORDS.void;
  claimFoot.textContent = SALON_WORDS.foot;

  // ── The untouched door's question ───────────────────────────────────
  const question = byId('salon-door');
  const questionTitle = byId('salon-door-title');
  const questionBody = byId('salon-door-body');
  const questionContribute = byId<HTMLButtonElement>('salon-door-contribute');
  const questionReseed = byId<HTMLButtonElement>('salon-door-reseed');
  questionTitle.textContent = UNTOUCHED_WORDS.title;
  questionReseed.textContent = UNTOUCHED_WORDS.reseed;

  // ── The share panel ─────────────────────────────────────────────────
  const shareLayer = byId('salon-share');
  const shareName = byId('salon-share-name');
  const shareTitle = byId('salon-share-title');
  const shareBody = byId('salon-share-body');
  const shareLink = byId('salon-share-link');
  const shareNote = byId('salon-share-note');
  const shareGo = byId<HTMLButtonElement>('salon-share-go');
  const shareCopy = byId<HTMLButtonElement>('salon-share-copy');
  const shareDone = byId<HTMLButtonElement>('salon-share-done');
  shareName.textContent = SALON_SHARE_WORDS.name;
  shareTitle.textContent = SALON_SHARE_WORDS.title;
  shareGo.textContent = SALON_SHARE_WORDS.share;
  shareCopy.textContent = SALON_SHARE_WORDS.copy;
  shareDone.textContent = SALON_SHARE_WORDS.shared;

  // ── The anchors on the sky ──────────────────────────────────────────
  const anchorLayer = byId('salon-anchors');
  const marks = new Map<string, HTMLButtonElement>();
  let questionOpen = false;
  let claimShown = false;

  // While a salon layer stands, the sky's furniture waits in the dark
  // (styles.css, body.is-salon — as it does behind the Seuil).
  function dressBody(): void {
    root.classList.toggle('is-salon', claimShown || sharePanel.open);
  }

  // ── The doors' memory ───────────────────────────────────────────────

  function remember(anchor: SalonAnchor): void {
    anchors.remember(anchor);
  }

  function forget(id: string): void {
    anchors.forget(id);
  }

  // Where the doors rest on the sky: serene real estate, clear of what the
  // sky already holds — laid in ID order after the rings (map_screen.dart,
  // _layRestingBodies). Kept while the doors and the rings stand still.
  let placesCache: { doors: string; rings: number; places: Map<string, Vec2> } | null = null;
  function restingPlaces(): ReadonlyMap<string, Vec2> {
    const doors = [...anchors.open()].sort(byIdOrder);
    // The stamp says everything the places depend on: which doors, where
    // they were sown.
    const stamp = doors.map((door) => `${door.id}@${door.seedX},${door.seedY}`).join('|');
    if (placesCache !== null && placesCache.doors === stamp && placesCache.rings === store.version) return placesCache.places;
    const taken: Vec2[] = [...occupied, ...store.shown().map((ring) => ring.at)];
    const places = new Map<string, Vec2>();
    for (const door of doors) {
      const at = resolveResting({ x: door.seedX, y: door.seedY }, taken);
      places.set(door.id, at);
      taken.push(at);
    }
    placesCache = { doors: stamp, rings: store.version, places };
    return places;
  }

  // ── The share panel: the link, once ─────────────────────────────────

  function renderShare(view: SalonShareView | null): void {
    shareLayer.hidden = view === null;
    if (view !== null) {
      shareBody.textContent = salonShareBody(view.meta);
      // The key, once: on screen, selectable — never elsewhere.
      shareLink.textContent = view.link;
      shareNote.textContent = view.linkless ? SALON_SHARE_WORDS.linkless : SALON_SHARE_WORDS.shownOnce;
      shareGo.disabled = view.step === 'sharing';
    }
    dressBody();
  }

  const sharePanel: SalonShare = createSalonShare({ host: shareHost, origin, onChange: renderShare });

  // The clipboard carried the link: said, as the Dart's snack bar says it
  // after COPIER (salon_share_sheet.dart, _copy) — and after PARTAGER LE
  // LIEN where the clipboard IS the device's share.
  function saidCopied(): void {
    if (sharePanel.view?.step === 'copied') hud.machineWhisper(SALON_SHARE_WORDS.copied);
  }

  shareGo.onclick = () => void sharePanel.share().then(saidCopied);
  shareCopy.onclick = () => void sharePanel.copy().then(saidCopied);
  shareDone.onclick = () => sharePanel.acknowledge();

  // The panel stands until « J'AI PARTAGÉ » — then, on the demo, the
  // guests may come (map_screen.dart, _corpseSeeded and _reseedSalonKey).
  function showTheLink(meta: ConstellationMeta, token: string): void {
    void sharePanel.show(meta, token).then(() => onLinkShared?.(meta.id));
  }

  // ── The claim ───────────────────────────────────────────────────────

  function hideClaim(): void {
    claimShown = false;
    claimLayer.hidden = true;
    // A door's sheet that stood over the claim may have left it inert.
    claimLayer.classList.remove('is-behind');
    dressBody();
  }

  // Leaving the claim: the layer goes, and the address bar follows to the
  // sky (salon_claim_screen.dart: context.go('/space')).
  function leaveClaim(): void {
    hideClaim();
    toVoid();
  }

  function renderClaim(view: SalonClaimView): void {
    // The threshold is the Seuil's (main.ts: the rules stand, the door
    // opens back after ENTRER): nothing of the claim shows.
    claimShown = view.phase !== 'threshold';
    claimLayer.hidden = !claimShown;
    claimResolving.hidden = view.phase !== 'resolving';
    const word = salonWord(view.phase);
    claimWord.hidden = word === null;
    claimInvited.hidden = view.phase !== 'invited';
    if (word !== null) {
      claimTitle.textContent = word.title;
      claimBody.textContent = word.body;
      claimAction.textContent = word.action;
    }
    if (view.phase === 'invited' && view.meta !== null) {
      const words = invitedWords(view.meta);
      paintSalonFigure(figure, view.meta);
      claimInvitedTitle.textContent = words.title;
      claimInvitedBody.textContent = words.body;
      claimProgress.textContent = words.progress;
      claimPose.textContent = words.action;
    }
    dressBody();
  }

  const claim: SalonClaim = createSalonClaim({ repository, memory, onboarded, awaitSession, onChange: renderClaim });

  // LIRE LE POÈME (salon_claim_screen.dart, _readArtifact): the sky, then
  // the artifact read whole — public, by anyone, again and again.
  function readClosed(meta: ConstellationMeta): void {
    leaveClaim();
    void readArtifact(ringOf(meta, meta.seed));
  }

  claimVoid.onclick = leaveClaim;
  claimAction.onclick = () => {
    const view = claim.view;
    switch (view.phase) {
      case 'unreachable':
        // RÉESSAYER.
        void claim.resolve(view.token);
        return;
      case 'closed':
        if (view.meta !== null) readClosed(view.meta);
        return;
      case 'dead':
      case 'already':
        // RETOURNER AU VIDE.
        leaveClaim();
        return;
      default:
        // The door has not answered yet: nothing to do.
    }
  };
  claimPose.onclick = () => {
    const view = claim.view;
    if (view.phase !== 'invited' || view.meta === null) return;
    const meta = view.meta;
    const token = view.token;
    // The blind line stands over the claim: the claim no longer takes a touch.
    claimLayer.classList.add('is-behind');
    // The claim IS the contribution: the key is presented with the line.
    contribute(ringOf(meta, meta.seed), {
      inviteToken: token,
      onLeft: (given) => {
        // A claimed line makes the door OURS too: the guest keeps an ember
        // anchor on their own sky, and with it the ring they helped write
        // — no need to keep the link (salon_claim_screen.dart, _poseLine).
        if (given || memory?.contributedTo(meta.id) === true) {
          remember({ id: meta.id, token, seedX: meta.seed.x, seedY: meta.seed.y, kind: kindOf(meta), target: meta.target, heldSince: Date.now() });
        }
        leaveClaim();
      },
    });
  };

  // ── A ring sown behind a door ───────────────────────────────────────

  function seeded(sown: SeededConstellation, at: Vec2): void {
    const token = sown.inviteToken;
    if (token === null) return;
    const meta = sown.meta;
    // The door is held from the very drop — even a sower who closes both
    // sheets without copying the link keeps their ember anchor, and the
    // door with it.
    remember({ id: meta.id, token, seedX: meta.seed.x, seedY: meta.seed.y, kind: kindOf(meta), target: meta.target, heldSince: Date.now() });
    contribute(ringOf(meta, at, true), {
      inviteToken: token,
      // The first line is given behind the door, then the link — once.
      onLeft: () => showTheLink(meta, token),
    });
  }

  // ── The untouched door's question ───────────────────────────────────

  let answer: ((choice: UntouchedDoorChoice | null) => void) | null = null;

  function askTheUntouchedDoor(song: boolean): Promise<UntouchedDoorChoice | null> {
    return new Promise((resolve) => {
      questionBody.textContent = UNTOUCHED_WORDS.body(song);
      questionContribute.textContent = UNTOUCHED_WORDS.pose(song);
      // A question may be walked away from — no key is on screen yet. The
      // barrier keeps the touch from the sky beneath, as a dialog's does.
      const outside = (event: PointerEvent): void => {
        if (event.target instanceof Node && question.contains(event.target)) return;
        event.stopPropagation();
        event.preventDefault();
        settle(null);
      };
      const settle = (choice: UntouchedDoorChoice | null): void => {
        document.removeEventListener('pointerdown', outside, true);
        answer = null;
        question.hidden = true;
        questionOpen = false;
        resolve(choice);
      };
      question.hidden = false;
      questionOpen = true;
      answer = settle;
      questionContribute.onclick = () => settle('contribute');
      questionReseed.onclick = () => settle('reseed');
      document.addEventListener('pointerdown', outside, true);
    });
  }

  // ── A held door, knocked ────────────────────────────────────────────

  // V3.53 — the sower cuts a fresh key: the old one dies with the cut, the
  // anchor forgets it, the new link is shown ONCE (the V3.19 grammar) and
  // remembered on this device alone (map_screen.dart, _reseedSalonKey).
  async function cutFreshKey(anchor: SalonAnchor, meta: ConstellationMeta): Promise<void> {
    try {
      const token = await repository.reseedKey(meta.id);
      remember({ ...anchor, token });
      showTheLink(meta, token);
    } catch (error) {
      hud.machineWhisper(reseedRefusalMessage(error));
    }
  }

  // A door held on this device: the tap knocks. Open and these hands gave →
  // the honest state; open and empty-handed → the contribution offer (to
  // their own poem the sower is just another stranger); closed → the anchor
  // dissolves into its public artifact, read whole, right away; dead → it
  // goes (map_screen.dart, _onSalonDoorTap).
  async function touchDoor(id: string): Promise<void> {
    const anchor = anchors.byId(id);
    if (anchor === null) return;
    pulse('themePick');
    let meta: ConstellationMeta;
    try {
      await awaitSession();
      meta = await repository.fetchInvited(anchor.token);
    } catch (error) {
      if (!(isCorpseRefusal(error) && error.code === 'inviteUnknown')) {
        // The sky being far is not the door being dead.
        hud.machineWhisper(DOOR_WORDS.unreachable);
        return;
      }
      // The door died with its ring (reaped at seven days): the anchor was
      // a memory of a dead key — it goes too, and the sky says so.
      forget(id);
      hud.machineWhisper(DOOR_WORDS.reaped);
      return;
    }
    const places = restingPlaces();
    const at = places.get(anchor.id) ?? { x: anchor.seedX, y: anchor.seedY };
    if (meta.state === 'CLOSED') {
      // The artifact joins the public sky; the anchor dissolves into it.
      forget(id);
      void sync.refresh();
      await readArtifact(ringOf(meta, at));
      return;
    }
    if (memory?.contributedTo(id) === true) {
      hud.machineWhisper(DOOR_WORDS.already);
      return;
    }
    // V3.53 — an UNTOUCHED door offers the sower a second key: a silent
    // guest's seat is not a condemnation anymore. Nobody wrote — nobody
    // is replaced.
    if (meta.lineCount === 0) {
      const choice = await askTheUntouchedDoor(meta.kind === GENRES.MELODY);
      if (choice === null) return;
      if (choice === 'reseed') {
        await cutFreshKey(anchor, meta);
        return;
      }
    }
    contribute(ringOf(meta, at), {
      inviteToken: anchor.token,
      // The doors are asked the ether's truth again (map_screen.dart).
      onLeft: () => void refreshDoors(),
    });
  }

  // Each held door asked the ether's truth in the background: a ring closed
  // into its artifact drops its anchor (the artifact is public now, and
  // indistinguishable); a reaped one goes too, quietly. The sky being far
  // is not the door being dead: the anchor stays until the ether says
  // otherwise (or day seven) — map_screen.dart, _refreshSalonDoor.
  async function refreshDoors(): Promise<void> {
    const held = anchors.open();
    if (held.length === 0) return;
    try {
      await awaitSession();
    } catch {
      return;
    }
    for (const door of held) {
      try {
        const meta = await repository.fetchInvited(door.token);
        if (meta.state !== 'CLOSED') continue;
        forget(door.id);
        void sync.refresh();
      } catch (error) {
        if (isCorpseRefusal(error) && error.code === 'inviteUnknown') forget(door.id);
      }
    }
  }

  // The anchors follow the eye (map_screen.dart, the salon anchors' Stack):
  // ember seeds where hidden rings sleep, visible to their holder alone —
  // no stations, no segments. These hands already gave: a tighter second
  // orbit (the 'mine' grammar). Parsimonious and still by law.
  const point = new Vector3();
  function layout(view: SalonView): void {
    const doors = anchors.open();
    // The marks are the doors, no more, no less.
    for (const [id, mark] of marks) {
      if (doors.some((door) => door.id === id)) continue;
      mark.remove();
      marks.delete(id);
    }
    if (doors.length === 0) return;
    const places = restingPlaces();
    const side = GATE_PX * zoomScale(view.zoom) * Math.max(displayScale(Math.min(view.width, view.height)), GATE_DISPLAY_FLOOR);
    for (const door of doors) {
      let mark = marks.get(door.id);
      if (mark === undefined) {
        mark = document.createElement('button');
        mark.type = 'button';
        mark.className = 'salon-anchor';
        mark.dataset.id = door.id;
        mark.setAttribute('aria-label', 'Un salon que tu tiens');
        mark.appendChild(document.createElement('span')).className = 'salon-anchor-seed';
        mark.appendChild(document.createElement('span')).className = 'salon-anchor-halo';
        mark.appendChild(document.createElement('span')).className = 'salon-anchor-mine';
        mark.onclick = () => void touchDoor(door.id);
        anchorLayer.appendChild(mark);
        marks.set(door.id, mark);
      }
      const at = places.get(door.id) ?? { x: door.seedX, y: door.seedY };
      // A door without a place on the sky shows nothing — never a throw.
      const placed = Number.isFinite(at.x) && Number.isFinite(at.y);
      if (!placed) {
        mark.hidden = true;
        continue;
      }
      point.set(at.x - 0.5, 0, at.y - 0.5).project(view.camera);
      const sx = (point.x + 1) * 0.5 * view.width;
      const sy = (1 - point.y) * 0.5 * view.height;
      const on = point.z < 1 && sx >= -GATE_CULL_PX && sx <= view.width + GATE_CULL_PX && sy >= -GATE_CULL_PX && sy <= view.height + GATE_CULL_PX;
      mark.hidden = !on;
      if (!on) continue;
      mark.classList.toggle('is-mine', memory?.contributedTo(door.id) === true);
      mark.style.width = `${side}px`;
      mark.style.height = `${side}px`;
      mark.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  // ── Leaving, Échap, the body's death ────────────────────────────────

  function escape(): boolean {
    // The link is shown once: nothing closes that panel but its own word —
    // and nothing beneath it answers the keyboard either.
    if (sharePanel.open) return true;
    if (questionOpen) {
      answer?.(null);
      return true;
    }
    if (claimShown) {
      leaveClaim();
      return true;
    }
    return false;
  }

  function leave(): void {
    answer?.(null);
    if (claimShown) hideClaim();
  }

  return {
    claim: (token) => claim.resolve(token),
    seeded,
    doors: () => anchors.open(),
    touchDoor,
    refreshDoors,
    layout,
    get open(): boolean {
      return sharePanel.open || questionOpen || claimShown;
    },
    get claimView(): SalonClaimView {
      return claim.view;
    },
    escape,
    leave,
    eraseAll(): void {
      anchors.eraseAll();
    },
  };
}
