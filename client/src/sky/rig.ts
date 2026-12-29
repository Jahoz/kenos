// The traveller's eye — lib/features/cosmic_map/application/travel_camera.dart
// ported whole (zoom bounds, the traversable void, the focal law, the
// drift ledger, DriftGlide) — plus the stance a 3D sky needs: a pitch, a
// yaw and a camera distance. At pitch 90° and yaw 0 the stance IS the 2D
// sky: the short side carries 1/zoom world units, north up.

import { STANCE } from './tokens';
import { TERRITORIES, clamp, territoryAt, type Territory, type Vec2 } from './laws';

export const MIN_ZOOM = 0.9;
export const MAX_ZOOM = 8;
// travel_camera.dart: surveyLongSpan — the long side carries at most this
// many world units at the deepest gaze (the immensity budget).
const SURVEY_LONG_SPAN = 1.6;
// travel_camera.dart: margin — the eye rides well past the known ether.
const MARGIN = 0.7;
// DriftGlide: multiplicative decay per 16 ms step, dead below this step.
const GLIDE_DECAY = 0.94;
const GLIDE_STEP_MS = 16;
const GLIDE_DEAD_STEP = 0.0005;

// The camera's distance from the eye at zoom 1: far enough that the
// top-down stance stays near-orthographic, like the 2D sky it mirrors.
export const BASE_DISTANCE = 2.2;
export const MIN_PITCH_DEG = 30;
const STANCE_EASE_MS = 700;
const TRAVEL_EASE_MS = 900;

// A travelTo still in flight.
interface RigJourney {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  elapsedMs: number;
}

// A setStance still in flight.
interface RigTransition {
  pitch: number;
  yaw: number;
  fromPitch: number;
  fromYaw: number;
  elapsedMs: number;
}

export const degToRad = (deg: number): number => (deg * Math.PI) / 180;

export function zoomFloorFor(width: number, height: number): number {
  const aspect = Math.max(width, height) / Math.max(1, Math.min(width, height));
  const bySpan = aspect / SURVEY_LONG_SPAN;
  return bySpan <= MIN_ZOOM ? MIN_ZOOM : clamp(bySpan, MIN_ZOOM, MAX_ZOOM);
}

export class TravelRig {
  x: number;
  y: number;
  zoom: number;
  zoomFloor: number;
  width: number;
  height: number;
  drift: number;
  pitch: number;
  yaw: number;
  velocity: { x: number; y: number };
  journey: RigJourney | null;
  transition: RigTransition | null;

  constructor() {
    this.x = 0.5;
    this.y = 0.5;
    this.zoom = 1;
    this.zoomFloor = MIN_ZOOM;
    this.width = 1;
    this.height = 1;
    this.drift = 0;
    this.pitch = degToRad(STANCE.obliquePitchDeg);
    this.yaw = 0;
    this.velocity = { x: 0, y: 0 };
    this.journey = null;
    this.transition = null;
  }

  attach(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.zoomFloor = zoomFloorFor(width, height);
    this.zoom = clamp(this.zoom, this.zoomFloor, MAX_ZOOM);
    const center = this.clampEye(this.x, this.y);
    this.x = center.x;
    this.y = center.y;
  }

  // Half of the visible world along each axis — the short side carries
  // 1/zoom, the long one more world, never a stretch (V3.65).
  get halfW(): number {
    return (1 / this.zoom / 2) * (this.width / Math.max(1, Math.min(this.width, this.height)));
  }

  get halfH(): number {
    return (1 / this.zoom / 2) * (this.height / Math.max(1, Math.min(this.width, this.height)));
  }

  clampEye(x: number, y: number): { x: number; y: number } {
    return { x: this.clampAxis(x, this.halfW), y: this.clampAxis(y, this.halfH) };
  }

  // V3.70 — past the survey a tall window swallows the whole traversable
  // band: the eye then holds the middle, travel rides the free axis.
  clampAxis(value: number, half: number): number {
    const lo = -MARGIN + half;
    const hi = 1 + MARGIN - half;
    if (lo > hi) return (lo + hi) / 2;
    return clamp(value, lo, hi);
  }

  // Dragging the void moves the eye the opposite way — the sky follows
  // the finger. Returns the applied world delta.
  panBy(dx: number, dy: number): { x: number; y: number } {
    // A hand on the void ends any journey the map started.
    this.journey = null;
    const next = this.clampEye(this.x + dx, this.y + dy);
    const applied = { x: next.x - this.x, y: next.y - this.y };
    this.x = next.x;
    this.y = next.y;
    this.drift += Math.hypot(applied.x, applied.y);
    return applied;
  }

  // Pinch: zoom by `factor`, keeping the focal world point where it is.
  zoomBy(factor: number, focal: Vec2 | null): void {
    this.journey = null;
    const previous = this.zoom;
    this.zoom = clamp(this.zoom * factor, this.zoomFloor, MAX_ZOOM);
    const applied = this.zoom / previous;
    if (applied === 1 || focal === null) return;
    const target = {
      x: focal.x - (focal.x - this.x) / applied,
      y: focal.y - (focal.y - this.y) / applied,
    };
    const center = this.clampEye(target.x, target.y);
    this.x = center.x;
    this.y = center.y;
  }

  // RECALIBRER: recentre on the heart of the ether.
  recenter(): void {
    this.journey = null;
    this.x = 0.5;
    this.y = 0.5;
    this.velocity.x = 0;
    this.velocity.y = 0;
  }

  // The CARTE DU CIEL's call (V3.28): the eye glides to the point of the
  // map. The journey is a placement, not a drift — the ledger holds only
  // what the hand travelled. Instant under « reduce animations ».
  travelTo(x: number, y: number, animate: boolean): void {
    const center = this.clampEye(x, y);
    this.velocity.x = 0;
    this.velocity.y = 0;
    if (!animate) {
      this.journey = null;
      this.x = center.x;
      this.y = center.y;
      return;
    }
    this.journey = { x: center.x, y: center.y, fromX: this.x, fromY: this.y, elapsedMs: 0 };
  }

  easeTravel(dtMs: number): void {
    const j = this.journey;
    if (j === null) return;
    j.elapsedMs += dtMs;
    const k = clamp(j.elapsedMs / TRAVEL_EASE_MS, 0, 1);
    const eased = 1 - Math.pow(1 - k, 3);
    this.x = j.fromX + (j.x - j.fromX) * eased;
    this.y = j.fromY + (j.y - j.fromY) * eased;
    if (k >= 1) this.journey = null;
  }

  // DriftGlide: a released pan keeps gliding, 0.94 per 16 ms step.
  glide(dtMs: number): void {
    const vx = this.velocity.x;
    const vy = this.velocity.y;
    if (vx === 0 && vy === 0) return;
    const stepX = (vx * GLIDE_STEP_MS) / 1000;
    const stepY = (vy * GLIDE_STEP_MS) / 1000;
    if (Math.hypot(stepX, stepY) < GLIDE_DEAD_STEP) {
      this.velocity.x = 0;
      this.velocity.y = 0;
      return;
    }
    this.panBy((vx * dtMs) / 1000, (vy * dtMs) / 1000);
    const decayed = Math.pow(GLIDE_DECAY, dtMs / GLIDE_STEP_MS);
    this.velocity.x = vx * decayed;
    this.velocity.y = vy * decayed;
  }

  // "0.42 A.L." — 1 world unit = 1 A.L., the speed of the void.
  get driftLabel(): string {
    if (this.drift < 0.01) return '0.00 A.L.';
    if (this.drift >= 100) return `${this.drift.toFixed(0)} A.L.`;
    return `${this.drift.toFixed(2)} A.L.`;
  }

  get territory(): Territory {
    return territoryAt(this.x, this.y);
  }

  // The two stances the proof judges: oblique (depth) and sky (the 2D
  // map). An eased glide unless the traveller asked to reduce motion.
  setStance(pitchDeg: number, yawDeg: number, animate: boolean): void {
    const target = { pitch: degToRad(clamp(pitchDeg, MIN_PITCH_DEG, 90)), yaw: degToRad(yawDeg) };
    if (!animate) {
      this.pitch = target.pitch;
      this.yaw = target.yaw;
      this.transition = null;
      return;
    }
    this.transition = { ...target, fromPitch: this.pitch, fromYaw: this.yaw, elapsedMs: 0 };
  }

  easeStance(dtMs: number): void {
    const t = this.transition;
    if (t === null) return;
    t.elapsedMs += dtMs;
    const k = clamp(t.elapsedMs / STANCE_EASE_MS, 0, 1);
    const eased = k * k * (3 - 2 * k);
    this.pitch = t.fromPitch + (t.pitch - t.fromPitch) * eased;
    this.yaw = t.fromYaw + (t.yaw - t.fromYaw) * eased;
    if (k >= 1) this.transition = null;
  }

  orbitBy(dXPx: number, dYPx: number): void {
    if (this.transition !== null) return;
    this.yaw = wrapAngle(this.yaw + dXPx * 0.005);
    this.pitch = clamp(this.pitch - dYPx * 0.004, degToRad(MIN_PITCH_DEG), Math.PI / 2);
  }
}

function wrapAngle(angle: number): number {
  const tau = Math.PI * 2;
  let a = angle % tau;
  if (a > Math.PI) a -= tau;
  if (a < -Math.PI) a += tau;
  return a;
}

export function territoryLabel(key: Territory): string {
  return TERRITORIES[key].hud;
}
