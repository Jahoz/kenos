// The HUD's two lines (map_screen.dart: `_hudHeadline`, `_readableSilent`,
// `_breathLine`; poem_breath.dart): the one state that matters, then the
// quiet inventory — presence, never urgency. Pure: the frame hands it
// values, the page draws what it answers.

import { RECEPTION_FADE, RECEPTION_RADIUS, type Vec2, type OrbitEcho } from '../sky/laws';

export { SKY_LAW_STAMP } from '../law/stamp';
import { SKY_LAW_STAMP } from '../law/stamp';

// Without a backend the machine says DÉMO; with one, LIAISON.
export const BOOT_LABEL = 'DÉMO';
export const LIVE_LABEL = 'LIAISON';
// A sky with nothing to read: a hand extended, never a tally.
export const EMPTY_SKY_WORD = 'LE CIEL ATTEND TON ÉCHO';
// V3.44: below this width the counts fold away — drift, place and the
// breath stay (the way home and the where-am-I).
export const COMPACT_BELOW = 430;

// parallax_math.dart, clockDirection: the hour on a clock face — 12 up
// (screen north), 3 right, clockwise like the sky's own hours. A
// direction told, never a GPS. Dart rounds halves away from zero and
// its modulo never goes negative: both are written out.
export function clockDirection(dx: number, dy: number): number {
  const raw = (Math.atan2(dx, -dy) / (2 * Math.PI)) * 12;
  const rounded = Math.sign(raw) * Math.round(Math.abs(raw));
  const hours = ((rounded % 12) + 12) % 12;
  return hours === 0 ? 12 : hours;
}

export interface HeadlineInput {
  readonly signals: number;
  readonly skyKnown: boolean;
  readonly readable: number;
  // The mode's label: DÉMO without a backend, LIAISON with one.
  readonly label?: string;
}

// The headline, by priority: a signal that waits outranks everything
// (and the mode's label steps aside); a sky not yet known says the mode
// alone; an empty sky is spoken to; else the count — always « ÉCHOS »,
// one or many, as the product pinned it.
export function headline({ signals, skyKnown, readable, label = BOOT_LABEL }: HeadlineInput): string {
  if (signals > 0) return signals === 1 ? '1 SIGNAL — KENOS' : `${signals} SIGNAUX — KENOS`;
  if (!skyKnown) return label;
  const sky = readable === 0 ? EMPTY_SKY_WORD : `${readable} ÉCHOS`;
  return `${sky} — ${label}`;
}

export interface SilentSegment {
  readonly text: string;
  // The three counts: the page folds them away on a narrow phone.
  readonly count?: true;
}

export interface SilentInput {
  readonly drift: string;
  readonly territory: string;
  readonly sealed: number;
  readonly constellations: number;
  readonly vestiges: number;
  readonly breath: string | null;
}

// The second line's segments, in the product's order; the page joins
// them with breath marks. The three counts come wrapped for the page to
// fold away on a narrow phone; they are left out when empty.
export function silentSegments({ drift, territory, sealed, constellations, vestiges, breath }: SilentInput): SilentSegment[] {
  const parts: SilentSegment[] = [{ text: `DÉRIVE ${drift}` }, { text: territory }];
  if (sealed > 0) parts.push({ text: `${sealed} SCELLÉES`, count: true });
  if (constellations > 0) parts.push({ text: `${constellations} CONSTELLATIONS`, count: true });
  if (vestiges > 0) parts.push({ text: `${vestiges} VESTIGES`, count: true });
  if (breath !== null) parts.push({ text: breath });
  parts.push({ text: SKY_LAW_STAMP });
  return parts;
}

// A closed ring as the breath reads it, and the memory of a hand.
export interface BreathRing {
  readonly id: string;
  readonly state: string;
  readonly seed: Vec2;
}

export interface ArtifactMemoryLike {
  contributedTo(id: string): boolean;
  isRead(id: string): boolean;
  isKept(id: string): boolean;
}

export type BreathEcho = OrbitEcho & { readonly isMine: boolean };
type PlaceAt<T> = (subject: T, nowMs: number) => Vec2;

export interface BreathInput {
  readonly echoes: readonly BreathEcho[];
  readonly rings: readonly BreathRing[];
  readonly memory: ArtifactMemoryLike | null;
  readonly eye: Vec2;
  readonly nowMs: number;
  readonly echoPosition: PlaceAt<OrbitEcho>;
  readonly planetPosition: (index: number, nowMs: number) => Vec2;
}

// V3.30 — the breath toward the ether: the client only knows what it
// loaded, so the whisper points at the nearest LOADED light, else at the
// nearest world — the lights gravitate around them by law. V3.45 — a
// poem these hands helped write, closed and unread, outranks everything
// until read: the participant can FIND their own artifact. A light
// drifting within the eye's field silences the breath.
export function breathLine({ echoes, rings, memory, eye, nowMs, echoPosition, planetPosition }: BreathInput): string | null {
  let nearest: BreathRing | null = null;
  let best = Infinity;
  for (const ring of rings) {
    if (ring.state !== 'CLOSED' || memory === null) continue;
    if (!memory.contributedTo(ring.id) || memory.isRead(ring.id) || memory.isKept(ring.id)) continue;
    const d = Math.hypot(ring.seed.x - eye.x, ring.seed.y - eye.y);
    if (d < best) {
      best = d;
      nearest = ring;
    }
  }
  if (nearest !== null) {
    return `UN POÈME DE TA MAIN S'EST REFERMÉ — SOUFFLE VERS ${clockDirection(nearest.seed.x - eye.x, nearest.seed.y - eye.y)} H`;
  }

  best = Infinity;
  let nearestEcho: BreathEcho | null = null;
  for (const echo of echoes) {
    if (echo.isMine) continue;
    const at = echoPosition(echo, nowMs);
    const d = Math.hypot(at.x - eye.x, at.y - eye.y);
    // A light drifts here — no whisper needed.
    if (d <= RECEPTION_RADIUS + RECEPTION_FADE) return null;
    if (d < best) {
      best = d;
      nearestEcho = echo;
    }
  }
  if (nearestEcho !== null) {
    const at = echoPosition(nearestEcho, nowMs);
    const hour = clockDirection(at.x - eye.x, at.y - eye.y);
    return `SOUFFLE VERS ${hour} H — ${best.toFixed(2)} A.L.`;
  }

  // Nothing loaded nearby: the worlds carry the lights — the two first
  // (La Lune, Vénus), never the fixed star.
  let nearestWorld = 0;
  best = Infinity;
  for (let index = 0; index < 2; index += 1) {
    const at = planetPosition(index, nowMs);
    const d = Math.hypot(at.x - eye.x, at.y - eye.y);
    if (d < best) {
      best = d;
      nearestWorld = index;
    }
  }
  const at = planetPosition(nearestWorld, nowMs);
  return `LES LUMIÈRES GRAVITENT — SOUFFLE VERS ${clockDirection(at.x - eye.x, at.y - eye.y)} H`;
}
