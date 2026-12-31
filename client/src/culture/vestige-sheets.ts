// The Vestiges' sheets (widgets/vestige.dart, vestige_library_sheet.dart).
// The panel of a shard read on the sky — its nature, its text, its credit,
// and the reliquaire's door; and LA BIBLIOTHÈQUE DU VIDE (V3.30): a long
// press on CARTE opens the whole field of the day's drift — every shard at
// its true place in the [0,1] sky, readable at leisure. On the map a shard
// is a fragment you discover; here the library is a PLACE: the traveller
// who drifts alone may also sit and read. Read shards rest dimmer; the
// unread still wait.
//
// French only, by law: the vestiges never wore the voice (AGENTS.md — the
// list « jamais traduit »). Every word goes in by textContent.

import type { KenosPulse } from '../app/haptics';
import type { TravelRig } from '../sky/rig';
import { PALETTE } from '../sky/tokens';
import type { ArtifactMemory } from '../state/artifact-memory';
import type { Vestige } from '../ether/echo';
import { isFresh, kindOfLabel } from './vestige-repository';
import { libraryAngle, type Vestiges } from './vestiges';

// The words, as the Dart writes them (vestige.dart, vestige_library_sheet.dart).
export const VESTIGE_WORDS = Object.freeze({
  fresh: ' · TOUT NOUVEAU',
  kept: ' · GARDÉ',
  keptLong: ' · GARDÉ DANS TON CIEL',
  read: ' · LU',
  keep: 'LE GARDER DANS MON CIEL',
  keptAck: 'GARDÉ DANS TON CIEL',
  keptReleased: 'GARDÉ — LE PLUS ANCIEN EST RETOURNÉ AU CIEL',
  note: 'CECI NE BRÛLE PAS — IL REVIENDRA',
  resume: 'REPRENDRE LA DÉRIVE',
  close: 'Fermer',
});

// Flutter's kLongPressTimeout: what turns a press on CARTE into the library.
export const LONG_PRESS_MS = 500;
const LONG_PRESS_SLOP_PX = 10;

// ── The words, pure ────────────────────────────────────────────────────

/** The panel's header: the nature, then the newborn's and the reliquaire's marks (V3.58, V3.58b). */
export function panelHeader(vestige: Vestige, nowMs: number): string {
  const words = VESTIGE_WORDS;
  return `VESTIGE — ${vestige.kind}${isFresh(vestige.createdAt, nowMs) ? words.fresh : ''}${vestige.kept === true ? words.kept : ''}`;
}

/** The library's plaque header: the three lives of a shard in one quiet line. */
export function plaqueHeader(vestige: Vestige, nowMs: number): string {
  const words = VESTIGE_WORDS;
  const kept = vestige.kept === true;
  return `${vestige.kind}${isFresh(vestige.createdAt, nowMs) && !kept ? words.fresh : ''}${kept ? words.keptLong : ''}${vestige.read === true && !kept ? words.read : ''}`;
}

export interface DiamondInk {
  readonly color: number;
  readonly alpha: number;
  readonly radius: number;
}

/**
 * A shard as the library paints it (_LibraryPainter): GARDÉ burns ember,
 * unread glows teal, read RESTS — visibly but quietly (V3.58g); the fresh
 * burn a touch brighter, one notch larger; the selected nearly full.
 */
export function diamondInk(vestige: Vestige, selected: boolean, nowMs: number): DiamondInk {
  const kept = vestige.kept === true;
  const read = vestige.read === true;
  const fresh = isFresh(vestige.createdAt, nowMs) && !read && !kept;
  const alpha = selected ? 0.95 : kept ? 0.85 : read ? 0.32 : fresh ? 0.86 : 0.72;
  return {
    color: kept ? PALETTE.ember : read ? PALETTE.pureLight : PALETTE.teal,
    alpha,
    radius: selected ? 5.2 : fresh ? 4.3 : 3.6,
  };
}

/** The letterboxed square of a field (constraints.maxWidth × maxHeight): where the [0,1] sky stands on screen. */
export function letterbox(width: number, height: number): { side: number; x: number; y: number } {
  const side = Math.max(0, Math.min(width, height));
  return { side, x: (width - side) / 2, y: (height - side) / 2 };
}

// vestige_library_sheet.dart, onTapUp: a touch takes the nearest shard
// within 0.045 of the [0,1] sky — two shards close together (the ether's
// harvests) are told apart by the finger's own aim, never by their order.
export const LIBRARY_REACH = 0.045;

/** The index of the shard a touch reads — null when the touch fell in the void. */
export function shardAt(shards: readonly Vestige[], box: { side: number; x: number; y: number }, px: number, py: number): number | null {
  if (box.side <= 0) return null;
  const x = (px - box.x) / box.side;
  const y = (py - box.y) / box.side;
  let best = LIBRARY_REACH;
  let hit: number | null = null;
  shards.forEach((shard, index) => {
    const distance = Math.hypot(shard.x - x, shard.y - y);
    if (distance < best) {
      best = distance;
      hit = index;
    }
  });
  return hit;
}

// ── The sheets ─────────────────────────────────────────────────────────

const byId = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`The page lacks #${id}.`);
  return found as T;
};

const rgba = (color: number, alpha: number): string => `rgba(${(color >> 16) & 0xff}, ${(color >> 8) & 0xff}, ${color & 0xff}, ${alpha})`;

export interface VestigeSheetsOptions {
  readonly vestiges: Vestiges;
  // The page's one memory of artifacts (the rings' instance).
  readonly memory: () => ArtifactMemory | null;
  // The eye's stance, drawn faint in the library (the map's "you are here").
  readonly rig: TravelRig;
  // The hand's haptic vocabulary (haptics.ts).
  readonly pulse: (name: KenosPulse) => void;
  // A shard was read or kept: the page lays the day again.
  readonly onChange: () => void;
  // The ritual closes its lecture — the panel is the ritual's to close.
  readonly onClose: () => void;
  // CARTE: the long press opens the library; the focus comes back there.
  readonly gate: HTMLElement;
  readonly now?: () => number;
}

export interface VestigeSheets {
  /** The ritual's hook (ritual.ts, openVestige): the shard's panel. Returns what closes it. */
  openPanel(vestige: Vestige): () => void;
  readonly panelOpen: boolean;
  /** LA BIBLIOTHÈQUE DU VIDE (a long press on CARTE). */
  openLibrary(): void;
  closeLibrary(): void;
  readonly libraryOpen: boolean;
  /** Échap: the library goes. Whether it was open. */
  escape(): boolean;
}

export function createVestigeSheets({ vestiges, memory, rig, pulse, onChange, onClose, gate, now = Date.now }: VestigeSheetsOptions): VestigeSheets {
  // ── The panel of a shard (showVestigeSheet, _VestigePanel) ───────────
  const panel = byId('vestige');
  const kind = byId('vestige-kind');
  const text = byId('vestige-text');
  const source = byId('vestige-source');
  const keepButton = byId<HTMLButtonElement>('vestige-keep');
  const keepAck = byId('vestige-keep-ack');
  let shown: Vestige | null = null;
  let panelOpen = false;

  function closePanel(): void {
    document.removeEventListener('pointerdown', onOutside, true);
    panel.classList.remove('is-open');
    panelOpen = false;
    shown = null;
  }

  // The panel is its own door: a touch anywhere closes it (the Dart's
  // dialog covers the whole screen — here a touch outside the sheet is
  // caught before it reaches the sky, and closes just the same).
  const onOutside = (event: PointerEvent): void => {
    if (event.target instanceof Node && panel.contains(event.target)) return;
    event.stopPropagation();
    event.preventDefault();
    if (panelOpen) onClose();
  };

  panel.addEventListener('click', () => {
    if (panelOpen) onClose();
  });

  // LE GARDER DANS MON CIEL: the reliquaire — everything needed to raise
  // the shard again, long after the rotation hides it.
  keepButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const memoryNow = memory();
    if (memoryNow === null || shown === null || memoryNow.isKept(shown.id)) return;
    const vestige = shown;
    const released = memoryNow.keep({
      id: vestige.id,
      kind: 'vestige',
      x: vestige.x,
      y: vestige.y,
      texts: [vestige.text],
      target: 0,
      keptAt: now(),
      source: vestige.source,
      vestigeKind: kindOfLabel(vestige.kind),
      curatedBy: null,
    });
    keepButton.hidden = true;
    keepAck.hidden = false;
    keepAck.textContent = released === null ? VESTIGE_WORDS.keptAck : VESTIGE_WORDS.keptReleased;
    // The reliquaire's mark rides the header: a kept shard says so, right where it is read.
    kind.textContent = panelHeader({ ...vestige, kept: true }, now());
    onChange();
  });

  function openPanel(vestige: Vestige): () => void {
    // A vestige opened is a vestige read: the memory, not the ether.
    const memoryNow = memory();
    if (memoryNow !== null) memoryNow.markRead(vestige.id);
    onChange();
    shown = vestige;
    kind.textContent = panelHeader(vestige, now());
    text.textContent = vestige.text;
    source.textContent = `— ${vestige.source}`;
    keepButton.textContent = VESTIGE_WORDS.keep;
    keepButton.hidden = memoryNow === null || memoryNow.isKept(vestige.id);
    keepAck.hidden = true;
    keepAck.textContent = '';
    panel.classList.add('is-open');
    panelOpen = true;
    document.addEventListener('pointerdown', onOutside, true);
    return closePanel;
  }

  // ── LA BIBLIOTHÈQUE DU VIDE (showVestigeLibrary, _LibraryPanel) ──────
  const library = byId('vestige-library');
  const closeButton = byId<HTMLButtonElement>('vestige-library-close');
  const field = byId('vestige-field');
  const canvas = byId<HTMLCanvasElement>('vestige-field-canvas');
  const context = canvas.getContext('2d');
  const stops = byId('vestige-shards');
  const plaque = byId('vestige-plaque');
  const plaqueKind = byId('vestige-plaque-kind');
  const plaqueText = byId('vestige-plaque-text');
  const plaqueSource = byId('vestige-plaque-source');
  const plaqueClose = byId<HTMLButtonElement>('vestige-plaque-close');

  let libraryOpen = false;
  let selected: number | null = null;
  let shards: readonly Vestige[] = [];
  let eye = { x: 0.5, y: 0.5 };
  let box = letterbox(0, 0);

  closeButton.textContent = VESTIGE_WORDS.close;
  plaqueClose.textContent = VESTIGE_WORDS.resume;

  function layout(): void {
    box = letterbox(field.clientWidth, field.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(field.clientWidth * ratio);
    canvas.height = Math.round(field.clientHeight * ratio);
    // One quiet stop per shard: a finger's courtesy box, and the keyboard's.
    const buttons = stops.querySelectorAll<HTMLButtonElement>('button');
    shards.forEach((shard, index) => {
      const button = buttons[index];
      if (button === undefined) return;
      button.style.left = `${box.x + shard.x * box.side}px`;
      button.style.top = `${box.y + shard.y * box.side}px`;
    });
  }

  function paint(): void {
    if (context === null) return;
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    const ratio = width / Math.max(1, field.clientWidth);
    context.save();
    context.scale(ratio, ratio);
    // The sky's own frame, hairline quiet.
    context.strokeStyle = rgba(PALETTE.pureLight, 0.08);
    context.lineWidth = 0.6;
    context.strokeRect(box.x, box.y, box.side, box.side);
    // The eye's last stance in the void.
    context.fillStyle = rgba(PALETTE.cyan, 0.5);
    context.beginPath();
    context.arc(box.x + eye.x * box.side, box.y + eye.y * box.side, 2.4, 0, Math.PI * 2);
    context.fill();
    for (const shard of shards) {
      const ink = diamondInk(shard, selected !== null && shards[selected]?.id === shard.id, now());
      context.save();
      context.translate(box.x + shard.x * box.side, box.y + shard.y * box.side);
      context.rotate(libraryAngle(shard.id));
      context.fillStyle = rgba(ink.color, ink.alpha);
      context.fillRect(-ink.radius, -ink.radius, ink.radius * 2, ink.radius * 2);
      context.restore();
    }
    context.restore();
  }

  // One quiet stop per shard, for the keyboard (Tab, then ESPACE or
  // ENTRER); the finger's touch is the field's own, resolved by aim.
  function rebuildStops(): void {
    stops.replaceChildren();
    shards.forEach((shard, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'library-shard';
      button.setAttribute('aria-label', `${shard.kind} — ${shard.source}`);
      button.setAttribute('aria-pressed', String(selected === index));
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        read(index);
      });
      stops.appendChild(button);
    });
  }

  // A touch on the field: the nearest shard within reach, or nothing —
  // a miss in the field never closes the library (GestureDetector opaque).
  field.addEventListener('click', (event) => {
    event.stopPropagation();
    const bounds = field.getBoundingClientRect();
    const index = shardAt(shards, box, event.clientX - bounds.left, event.clientY - bounds.top);
    if (index !== null) read(index);
  });

  // The reading plaque stands below the field: when it comes or goes,
  // the field changes size — the square is drawn again (the Dart's
  // LayoutBuilder, rebuilt by the AnimatedSwitcher).
  function showPlaque(shown: boolean): void {
    plaque.hidden = !shown;
    paintFrame();
  }

  // Reading here is the same memory as reading adrift: the map's
  // « N VESTIGES » counts what remains.
  function read(index: number): void {
    const shard = shards[index];
    const memoryNow = memory();
    if (shard === undefined) return;
    pulse('themePick');
    if (memoryNow !== null) memoryNow.markRead(shard.id);
    onChange();
    // The page laid the day again: the shards wear their marks — same order, new objects.
    shards = vestiges.drifting();
    selected = index;
    const current = shards[index] ?? shard;
    plaqueKind.textContent = plaqueHeader(current, now());
    plaqueText.textContent = current.text;
    plaqueSource.textContent = `— ${current.source}`;
    stops.querySelectorAll<HTMLButtonElement>('button').forEach((button, at) => button.setAttribute('aria-pressed', String(at === index)));
    showPlaque(true);
  }

  plaqueClose.addEventListener('click', (event) => {
    event.stopPropagation();
    selected = null;
    stops.querySelectorAll<HTMLButtonElement>('button').forEach((button) => button.setAttribute('aria-pressed', 'false'));
    showPlaque(false);
  });

  function paintFrame(): void {
    layout();
    paint();
  }

  function openLibrary(): void {
    if (libraryOpen) return;
    libraryOpenedAtMs = performance.now();
    eye = { x: rig.x, y: rig.y };
    shards = vestiges.drifting();
    selected = null;
    plaque.hidden = true;
    rebuildStops();
    library.hidden = false;
    libraryOpen = true;
    document.body.classList.add('is-library');
    paintFrame();
    library.focus({ preventScroll: true });
  }

  function closeLibrary(): void {
    if (!libraryOpen) return;
    library.hidden = true;
    libraryOpen = false;
    document.body.classList.remove('is-library');
    selected = null;
    plaque.hidden = true;
    stops.replaceChildren();
    // The focus goes back to the door it came from.
    if (library.contains(document.activeElement)) gate.focus({ preventScroll: true });
  }

  // The barrier (barrierDismissible): the void closes at a touch outside
  // the field and the plaque. The field itself absorbs its misses. The
  // barrier hears a tap only from a pointer that went DOWN on it: the
  // long press on CARTE opens the library under the finger, and the
  // click of its release is not a tap (seen with a finger, 30/12: the
  // library closed as the hand lifted).
  let pressAtMs = -Infinity;
  let libraryOpenedAtMs = -Infinity;
  window.addEventListener(
    'pointerdown',
    (event) => {
      pressAtMs = event.timeStamp;
    },
    { capture: true, passive: true },
  );
  library.addEventListener('click', (event) => {
    if (pressAtMs < libraryOpenedAtMs) return;
    if (event.target instanceof Node && !field.contains(event.target) && !plaque.contains(event.target) && event.target !== plaque) closeLibrary();
  });
  closeButton.addEventListener('click', closeLibrary);

  // The keyboard stays in the library while it is open: the sky's own
  // stops wait behind it.
  library.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusables = [library, ...Array.from(library.querySelectorAll<HTMLElement>('button'))].filter((element) => element.getClientRects().length > 0);
    const first = focusables[0];
    const last = focusables.at(-1);
    if (first === undefined || last === undefined) return;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === library)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || active === library)) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (libraryOpen) paintFrame();
  });

  // ── The long press on CARTE (hudDoorButton's onLongPress) ────────────
  let pressTimer = 0;
  let pressX = 0;
  let pressY = 0;
  // A long press is not a tap: the click that follows ITS OWN press is
  // swallowed before the door hears it. The flag is reset at each new
  // press — a click only ever follows the press that began it (seen live:
  // the library opens under the finger, the click landed elsewhere, and
  // a stale flag ate the next tap).
  let swallowClick = false;
  const cancelPress = (): void => window.clearTimeout(pressTimer);
  const armPress = (): void => {
    window.clearTimeout(pressTimer);
    pressTimer = window.setTimeout(() => {
      swallowClick = true;
      openLibrary();
    }, LONG_PRESS_MS);
  };
  gate.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    swallowClick = false;
    pressX = event.clientX;
    pressY = event.clientY;
    armPress();
  });
  gate.addEventListener('pointermove', (event) => {
    if (Math.hypot(event.clientX - pressX, event.clientY - pressY) > LONG_PRESS_SLOP_PX) cancelPress();
  });
  gate.addEventListener('pointerup', cancelPress);
  gate.addEventListener('pointercancel', cancelPress);
  gate.addEventListener('pointerleave', cancelPress);
  gate.addEventListener('contextmenu', (event) => event.preventDefault());
  // The keyboard's long press: ESPACE held on the door.
  gate.addEventListener('keydown', (event) => {
    if (event.key !== ' ' || event.repeat) return;
    swallowClick = false;
    armPress();
  });
  gate.addEventListener('keyup', (event) => {
    if (event.key === ' ') cancelPress();
  });
  // The capture phase runs first on the target: the door's own listener
  // (hud.ts) never hears the click of a long press.
  gate.addEventListener(
    'click',
    (event) => {
      if (!swallowClick) return;
      swallowClick = false;
      event.stopImmediatePropagation();
      event.preventDefault();
    },
    true,
  );

  return {
    openPanel,
    get panelOpen(): boolean {
      return panelOpen;
    },
    openLibrary,
    closeLibrary,
    get libraryOpen(): boolean {
      return libraryOpen;
    },
    escape(): boolean {
      if (!libraryOpen) return false;
      closeLibrary();
      return true;
    },
  };
}
