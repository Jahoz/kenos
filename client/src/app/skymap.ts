import { PALETTE, THEMES, BODIES, WANDERERS } from '../sky/tokens';
import { BLACK_HOLE, BLACK_HOLE_EXCLUSION, ECHO_FAR_BAND, POLARIS, RECEPTION_RADIUS, TAU, WANDERER_COUNT, clamp, echoPosition, planetPosition, wandererPosition, type Vec2 } from '../sky/laws';
import type { TravelRig } from '../sky/rig';
import type { Echo, Vestige } from '../ether/echo';

// LA CARTE DU CIEL (V3.28 — sky_map_sheet.dart): the organization, told
// at a glance. A sheet as the product's own: the whole [0,1] sky at true
// scale in a square hublot — the void's heart and its exclusion, the two
// anchor lanes with their live positions, the beacon, the far country's
// rings, the resting field, the traveller's own eye with its reception
// radius — then the consigne, the seven departures, the legend and
// REFERMER. Every named body is a departure: the sheet closes and the eye
// glides to its living place. On a desk the pointer names the body under
// it (the plan's dérive 19); a finger never hovers.
//
// What the V4 adds beneath the schematic, quietly: the living sky itself
// — the ether's stars at their place, the vestiges at rest, the rings'
// stations — so the map is a window on the sky, never a diagram alone.

function hex(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}

const INK = {
  light: hex(PALETTE.pureLight),
  voidDeep: hex(PALETTE.voidBlackDeep),
  cyan: hex(PALETTE.cyan),
  teal: hex(PALETTE.teal),
  indigo: hex(PALETTE.indigo),
  ember: hex(PALETTE.ember),
  rose: hex(PALETTE.rose),
};

/** AppColors.fade — a colour at an alpha. */
function fade(color: string, alpha: number): string {
  return `${color}${Math.round(clamp(alpha, 0, 1) * 255).toString(16).padStart(2, '0')}`;
}

// The slice of the live sky the map draws — sky.ts owns the real thing;
// this structural view is all the map needs.
export interface SkyMapSky {
  readonly stations: readonly Vec2[];
  readonly ether: { readonly echoes: readonly Echo[]; readonly vestiges: readonly Vestige[] };
  readonly consumed: ReadonlySet<string>;
  readonly signalled: ReadonlySet<string>;
}

export interface SkyMapInput {
  /** The square the schematic is painted on (a 2D canvas). */
  readonly canvas: HTMLCanvasElement;
  /** The sheet itself: the page's `#skymap`, shown and hidden by the HUD. */
  readonly sheet: HTMLElement;
  readonly sky: SkyMapSky;
  readonly rig: TravelRig;
  readonly wantsReducedMotion: () => boolean;
  /** The sheet closes — the page's own hand (the pressed gate comes back). */
  readonly onClose: () => void;
}

// The map: a draw per frame, and the touch that travels the eye.
export interface SkyMap {
  draw(nowMs: number): void;
  onTap(event: MouseEvent): void;
}

// sky_map_sheet.dart: named bodies carry generous hit zones (0.07 sky
// units) — fat fingers at dusk. Anchors and the beacon first (they own
// the lanes), then the wanderers.
export const BODY_HIT_RADIUS = 0.07;

// sky_map_sheet.dart — the sheet's own measures: the card's greatest
// width, by the window's (V3.44 — past 700 px the schematic breathes).
export const SHEET_WIDE_FROM = 700;
export const SHEET_WIDTH = Object.freeze({ phone: 380, wide: 460 });

/** The card's greatest width for a window — the Dart's two measures. Pure. */
export function sheetWidthFor(windowWidth: number): number {
  return windowWidth >= SHEET_WIDE_FROM ? SHEET_WIDTH.wide : SHEET_WIDTH.phone;
}

// heavens.dart, orbitRadiusOf — the two anchor lanes (Lune inside, Vénus
// outside); the ring each wanderer flies (0.98 + 0.05 × (i mod 3) — the
// plan's dérive 9: the product's schematic drew them at 0.55, the port
// draws them where the lunes are).
export function laneRadiusOf(index: number): number {
  return index === 0 ? 0.42 : 0.72;
}

export function wandererRingRadius(index: number): number {
  const lune = ((index % WANDERER_COUNT) + WANDERER_COUNT) % WANDERER_COUNT;
  return 0.98 + 0.05 * (lune % 3);
}

// sky_map_sheet.dart, _SkyMapPainter: the resting field — a deterministic
// scatter that never touches the heart (a schematic of the vestige sea):
// thirty-four points of one seed, each kept out of the exclusion and a
// breath beyond it. Pure.
export const FIELD_SEED = 104729;
export const FIELD_COUNT = 34;
export const FIELD_CLEARANCE = 0.03;

/** The Dart's _StableHash: a Lehmer generator, the same points everywhere. Pure. */
export function restingField(seed: number = FIELD_SEED, count: number = FIELD_COUNT): Vec2[] {
  let state = seed % 2147483647;
  const next = (): number => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  const points: Vec2[] = [];
  for (let i = 0; i < count; i += 1) {
    const p = { x: 0.06 + next() * 0.88, y: 0.06 + next() * 0.88 };
    if (Math.hypot(p.x - BLACK_HOLE.x, p.y - BLACK_HOLE.y) < BLACK_HOLE_EXCLUSION + FIELD_CLEARANCE) continue;
    points.push(p);
  }
  return points;
}

export interface MapBody {
  /** The body's living place — where the eye lands. */
  readonly at: Vec2;
  readonly name: string;
}

/** The named body under a point of the sky, if any. Pure. */
export function bodyUnder(point: Vec2, nowMs: number): MapBody | null {
  for (const [index, body] of BODIES.entries()) {
    const at = planetPosition(index, nowMs);
    if (Math.hypot(point.x - at.x, point.y - at.y) < BODY_HIT_RADIUS) return { at, name: body.name };
  }
  for (const [index, name] of WANDERERS.entries()) {
    const at = wandererPosition(index, nowMs);
    if (Math.hypot(point.x - at.x, point.y - at.y) < BODY_HIT_RADIUS) return { at, name };
  }
  return null;
}

/** Where a tap on the map travels: the named body under the finger, at
 *  its exact place — else the point itself. Pure. */
export function mapTarget(point: Vec2, nowMs: number): Vec2 {
  return bodyUnder(point, nowMs)?.at ?? point;
}

/** A touch over the square, in sky units — the Dart's own division
 *  (localPosition / size). Pure. */
export function diagramPoint(offsetX: number, offsetY: number, size: number): Vec2 {
  return { x: offsetX / size, y: offsetY / size };
}

// Where a body is pointed on the square, in CSS pixels: its own place
// when it stands inside; else the square's edge in its direction — Vénus
// (lane 0.72) and Polaris (−0.10) never enter the [0,1] square, and the
// product paints them past its card's border. Here they are marked at
// the hublot's edge: beyond it, that way — found by travelling.
export const EDGE_MARGIN = 4;

/** Pure. */
export function bodySpot(at: Vec2, size: number, margin: number = EDGE_MARGIN): Vec2 {
  const x = at.x * size;
  const y = at.y * size;
  if (x >= margin && x <= size - margin && y >= margin && y <= size - margin) return { x, y };
  const half = size / 2;
  const dx = x - half;
  const dy = y - half;
  const reach = Math.min(dx === 0 ? Infinity : (half - margin) / Math.abs(dx), dy === 0 ? Infinity : (half - margin) / Math.abs(dy));
  return { x: half + dx * reach, y: half + dy * reach };
}

/** The zone a body's point answers to on the square: the Dart's 0.07 sky
 *  units, never under 22 CSS pixels (a 44 px target on any hublot). Pure. */
export function bodyReach(size: number): number {
  return Math.max(BODY_HIT_RADIUS * size, 22);
}

/** The named body whose point — its own, or its edge mark — stands under
 *  a touch on the square, if any. Anchors first, then the wanderers. Pure. */
export function bodyAtPoint(point: Vec2, size: number, nowMs: number): MapBody | null {
  const own = bodyUnder(point, nowMs);
  if (own !== null) return own;
  const reach = bodyReach(size);
  const px = point.x * size;
  const py = point.y * size;
  const near = (at: Vec2): boolean => {
    const spot = bodySpot(at, size);
    return Math.hypot(px - spot.x, py - spot.y) < reach;
  };
  for (const [index, body] of BODIES.entries()) {
    const at = planetPosition(index, nowMs);
    if (near(at)) return { at, name: body.name };
  }
  for (const [index, name] of WANDERERS.entries()) {
    const at = wandererPosition(index, nowMs);
    if (near(at)) return { at, name };
  }
  return null;
}

// The schematic's type, in CSS pixels (the Dart's logical ones): the
// names wear the mono voice, never under eleven — the product's seven
// grew so a phone could read them.
export const LABEL = Object.freeze({ font: 11, letterSpacing: 1.5, lineHeight: 14, alpha: 0.5, dx: 5, dy: -3, margin: 2 });

/** Where a name is painted so it never leaves the square: the Dart paints
 *  it beside its body (5 px right, 3 up) — Polaris, beyond the corner,
 *  is named inside it. Pure. */
export function labelSpot(at: Vec2, size: number, textWidth: number): Vec2 {
  return {
    x: clamp(at.x * size + LABEL.dx, LABEL.margin, Math.max(LABEL.margin, size - textWidth - LABEL.margin)),
    y: clamp(at.y * size + LABEL.dy, LABEL.margin, Math.max(LABEL.margin, size - LABEL.lineHeight - LABEL.margin)),
  };
}

const MONO = '11px "Space Mono", monospace';

export function createSkyMap({ canvas, sheet, sky, rig, wantsReducedMotion, onClose }: SkyMapInput): SkyMap {
  const canvasContext = canvas.getContext('2d');
  if (canvasContext === null) throw new Error('The CARTE has no canvas to paint on.');
  const context: CanvasRenderingContext2D = canvasContext;
  const veil = document.getElementById('skymap-veil');
  const bodies = sheet.querySelector<HTMLElement>('#skymap-bodies');
  const close = sheet.querySelector<HTMLButtonElement>('#skymap-close');
  if (bodies === null || close === null) throw new Error('The page lacks the CARTE\u2019s departures.');
  const field = restingField();
  let hovered: MapBody | null = null;
  let size = 0;

  // The eye's departure: the sheet closes, then the glide (the Dart pops
  // first and travels — the traveller sees the sky arrive).
  const depart = (at: Vec2): void => {
    onClose();
    rig.travelTo(at.x, at.y, !wantsReducedMotion());
  };

  // The seven departures, built by hand: the three anchors in their
  // theme's halo, the wanderers in the light at half (sky_map_sheet.dart).
  for (const [index, body] of BODIES.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'skymap-body';
    button.dataset.index = String(index);
    button.textContent = body.name;
    button.style.color = fade(hex(body.theme.halo), 0.8);
    button.addEventListener('click', () => depart(planetPosition(index, Date.now())));
    bodies.append(button);
  }
  for (const [index, name] of WANDERERS.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'skymap-body is-wanderer';
    button.dataset.index = String(index);
    button.textContent = name;
    button.style.color = fade(INK.light, 0.5);
    button.addEventListener('click', () => depart(wandererPosition(index, Date.now())));
    bodies.append(button);
  }
  close.addEventListener('click', onClose);
  // The veil is the Dart's barrier: a touch outside closes, nothing else.
  veil?.addEventListener('click', onClose);

  // The sheet is modal (a root dialog in the Dart): its keys stay its own
  // — Tab cycles inside, the arrows never reach the sky beneath.
  sheet.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      const focusable = [...sheet.querySelectorAll<HTMLElement>('button:not([disabled])')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (first === undefined || last === undefined) return;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === sheet || !sheet.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !sheet.contains(active))) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.key.startsWith('Arrow') || event.key === '+' || event.key === '=' || event.key === '-') event.stopPropagation();
  });
  // Shown: the first departure takes the focus (the gate's comes back on close).
  let returnTo: HTMLElement | null = null;
  new MutationObserver(() => {
    if (sheet.hidden) {
      returnTo?.focus({ preventScroll: true });
      returnTo = null;
      return;
    }
    returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    bodies.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });

  function pointOf(event: MouseEvent): Vec2 {
    const rect = canvas.getBoundingClientRect();
    return diagramPoint(event.clientX - rect.left, event.clientY - rect.top, rect.width);
  }

  function circle(x: number, y: number, radius: number, stroke: string | null, fill: string | null = null, lineWidth = 1): void {
    context.beginPath();
    context.arc(x, y, Math.max(0, radius), 0, TAU);
    if (fill !== null) {
      context.fillStyle = fill;
      context.fill();
    }
    if (stroke !== null) {
      context.strokeStyle = stroke;
      context.lineWidth = lineWidth;
      context.stroke();
    }
  }

  // The Dart's _dashedCircle: fifty-six segments, every other one drawn.
  function dashedCircle(x: number, y: number, radius: number, stroke: string, lineWidth: number): void {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.beginPath();
    for (let i = 0; i < 56; i += 2) {
      const a0 = (TAU * i) / 56;
      const a1 = (TAU * (i + 1)) / 56;
      context.moveTo(x + radius * Math.cos(a0), y + radius * Math.sin(a0));
      context.arc(x, y, radius, a0, a1);
    }
    context.stroke();
  }

  function label(text: string, at: Vec2, ink: string): void {
    context.font = MONO;
    context.letterSpacing = `${LABEL.letterSpacing}px`;
    context.textBaseline = 'top';
    context.fillStyle = ink;
    const spot = labelSpot(at, size, context.measureText(text).width);
    context.fillText(text, spot.x, spot.y);
    context.letterSpacing = '0px';
  }

  function draw(nowMs: number): void {
    // The bitmap follows its CSS room, at the screen's own ratio (three at
    // most): the type is sized in CSS pixels, the Dart's logical ones.
    const css = canvas.clientWidth;
    if (css < 2) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const bitmap = Math.round(css * ratio);
    if (canvas.width !== bitmap || canvas.height !== bitmap) {
      canvas.width = bitmap;
      canvas.height = bitmap;
    }
    size = css;
    const scale = bitmap / css;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, size, size);
    const s = size;
    const px = (value: number): number => value * s;
    const hole = { x: px(BLACK_HOLE.x), y: px(BLACK_HOLE.y) };

    // ── The living sky, beneath the schematic ── the rings' stations,
    // the vestiges at rest, the ether's stars at their place.
    for (const station of sky.stations) circle(px(station.x), px(station.y), 1.6, null, fade(INK.indigo, 0.9));
    // The vestiges at rest, as the sky wears them (31/12): an engraved
    // diamond — a hairline edge and a heart. The newborn in the pure
    // light, the kept in ember, the read a visible ghost.
    for (const vestige of sky.ether.vestiges) {
      const mx = px(vestige.at.x);
      const my = px(vestige.at.y);
      const kept = vestige.kept === true;
      const read = vestige.read === true && !kept;
      const ink = fade(kept ? INK.ember : INK.light, kept ? 1 : read ? 0.4 : 0.85);
      context.beginPath();
      context.moveTo(mx, my - 3.4);
      context.lineTo(mx + 3.4, my);
      context.lineTo(mx, my + 3.4);
      context.lineTo(mx - 3.4, my);
      context.closePath();
      context.strokeStyle = ink;
      context.lineWidth = 1;
      context.stroke();
      circle(mx, my, 0.7, null, ink);
    }
    for (const echo of sky.ether.echoes) {
      if (sky.consumed.has(echo.id)) continue;
      const p = echoPosition(echo, nowMs);
      const color = hex(echo.theme.core);
      if (echo.isMine) {
        circle(px(p.x), px(p.y), 3.2, sky.signalled.has(echo.id) ? INK.ember : INK.teal, null, 1.4);
        continue;
      }
      if (echo.momentum > 0) {
        const q = echoPosition(echo, nowMs - 1500);
        context.beginPath();
        context.moveTo(px(q.x), px(q.y));
        context.lineTo(px(p.x), px(p.y));
        context.strokeStyle = fade(color, 0.5);
        context.lineWidth = 1.2;
        context.stroke();
      }
      circle(px(p.x), px(p.y), 1.7, null, fade(color, 0.85));
    }

    // ── The schematic (sky_map_sheet.dart, _SkyMapPainter) ──
    // The resting field: culture washed ashore.
    const fieldInk = fade(INK.light, 0.1);
    for (const p of field) circle(px(p.x), px(p.y), 1.2, null, fieldInk);

    // The two anchor lanes, their live positions and their far bands (the
    // beacon owns no lane). A body beyond the square is pointed at the edge.
    for (const [index, body] of BODIES.entries()) {
      if (index === 2) continue;
      const halo = hex(body.theme.halo);
      const core = hex(body.theme.core);
      dashedCircle(hole.x, hole.y, px(laneRadiusOf(index)), fade(halo, 0.22), 0.7);
      const p = planetPosition(index, nowMs);
      const spot = bodySpot(p, s);
      circle(px(p.x), px(p.y), px(ECHO_FAR_BAND), fade(halo, 0.13), null, 0.5);
      circle(spot.x, spot.y, 3.2, null, core);
      label(body.name, { x: spot.x / s, y: spot.y / s }, fade(INK.light, LABEL.alpha));
    }

    // The beacon: fixed, the north corner — beyond the square, marked at its edge.
    const beacon = bodySpot(POLARIS, s);
    circle(beacon.x, beacon.y, 2.6, null, hex(THEMES.LUMEN.core));
    label('POLARIS', { x: beacon.x / s, y: beacon.y / s }, fade(INK.light, LABEL.alpha));

    // The wanderers' far country: three slow rings, four named dots —
    // where they fly (beyond the square: found by travelling).
    const wanderInk = fade(INK.light, 0.1);
    for (let index = 0; index < WANDERER_COUNT; index += 1) {
      dashedCircle(hole.x, hole.y, px(wandererRingRadius(index)), wanderInk, 0.5);
      const mark = bodySpot(wandererPosition(index, nowMs), s);
      circle(mark.x, mark.y, 2, null, fade(INK.light, 0.55));
    }

    // The heart: darker than the void, its exclusion told.
    circle(hole.x, hole.y, px(BLACK_HOLE_EXCLUSION), fade(INK.rose, 0.3), null, 0.6);
    circle(hole.x, hole.y, 4.5, null, INK.voidDeep);
    circle(hole.x, hole.y, 4.5, fade(INK.rose, 0.55), null, 1.2);

    // The traveller's eye and its reception field (V3.40: held at the
    // square's edge when it rides beyond the ether's rim).
    const eye = { x: clamp(rig.x, 0.03, 0.97), y: clamp(rig.y, 0.03, 0.97) };
    circle(px(eye.x), px(eye.y), px(RECEPTION_RADIUS), fade(INK.cyan, 0.45), null, 0.8);
    circle(px(eye.x), px(eye.y), 2.4, null, INK.cyan);

    // On a desk the pointer says what the finger will hit: the body's
    // name burns brighter, and its generous zone shows its edge.
    if (hovered !== null) {
      const spot = bodySpot(hovered.at, s);
      circle(spot.x, spot.y, bodyReach(s), fade(INK.light, 0.14), null, 1);
      label(hovered.name, { x: spot.x / s, y: spot.y / s }, fade(INK.light, 0.9));
    }
  }

  function onTap(event: MouseEvent): void {
    // A named body under the touch travels to the body, at its exact
    // place (sky_map_sheet.dart, _hit); the void of the square does
    // nothing — the sheet stands, as the product's does.
    const body = bodyAtPoint(pointOf(event), size, Date.now());
    if (body !== null) depart(body.at);
  }

  canvas.addEventListener('click', onTap);
  // Only a real pointer hovers: a finger never names what it is about to hit.
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    hovered = bodyAtPoint(pointOf(event), size, Date.now());
    canvas.style.cursor = hovered === null ? '' : 'pointer';
  });
  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    canvas.style.cursor = '';
  });

  return { draw, onTap };
}
