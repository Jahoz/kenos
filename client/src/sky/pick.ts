import type { CorpseRing } from '../culture/corpse';
import type { Echo } from '../ether/echo';
import type { ArtifactStation, EchoSight, RingSight, ScreenSpot } from './sky';

// A pick result: the thing under a screen point, by kind.
export interface EchoPick {
  readonly kind: 'echo';
  readonly index: number;
  readonly echo: Echo;
  readonly distance: number;
  readonly reach: number;
  readonly inRange: boolean;
  readonly signalled: boolean;
}

export interface ConstellationPick {
  readonly kind: 'constellation';
  readonly ring: CorpseRing;
  readonly color: number;
  readonly distance: number;
  readonly reach: number;
  readonly inRange: boolean;
}

export interface ArtifactPick {
  readonly kind: 'artifact';
  readonly index: number;
  readonly station: ArtifactStation;
  readonly distance: number;
  readonly reach: number;
  readonly inRange: boolean;
}

export interface VestigePick {
  readonly kind: 'vestige';
  readonly index: number;
  readonly distance: number;
  readonly reach: number;
  readonly inRange: boolean;
}

export type SkyPick = EchoPick | ConstellationPick | ArtifactPick | VestigePick;

// What the sky lays under the point: one sight per echo (at the ether's
// order), the echoes, the rings' gates, the shards, the stations.
export interface PickField {
  readonly sights: readonly EchoSight[];
  readonly echoes: readonly Echo[];
  // Own echoes whose reception waits to be seen: the star pulses ember.
  readonly signalled: ReadonlySet<string>;
  readonly rings: readonly Readonly<{ ring: CorpseRing; sight: RingSight }>[];
  readonly vestiges: readonly ScreenSpot[];
  readonly stations: readonly ArtifactStation[];
}

// map_screen.dart: the touch target barely grows — 1.35 keeps the comfort,
// loses the plague; never under 22 px, with thirteen pixels of air.
const LIGHT_REACH_MIN_PX = 22;
const LIGHT_REACH_GROWTH = 1.35;
const LIGHT_REACH_AIR_PX = 13;
// A shard's box: the finger's courtesy (V3.75).
const SHARD_REACH_PX = 28;
const STATION_REACH_PX = 30;

interface Reached {
  readonly distance: number;
}

// The nearest of two things under the point; the first one keeps a tie.
function nearest<T extends Reached>(found: T | null, candidate: T): T {
  return found === null || candidate.distance < found.distance ? candidate : found;
}

// The lights: the nearest living star on the screen within reach.
function nearestLight(field: PickField, x: number, y: number, touchScale: number): EchoPick | null {
  let best: EchoPick | null = null;
  field.sights.forEach((sight, index) => {
    const echo = field.echoes[index];
    if (echo === undefined || !sight.alive || !sight.onScreen) return;
    const reach = Math.max(LIGHT_REACH_MIN_PX, sight.radiusPx * LIGHT_REACH_GROWTH + LIGHT_REACH_AIR_PX) * touchScale;
    const distance = Math.hypot(sight.sx - x, sight.sy - y);
    if (distance <= reach) {
      const light: EchoPick = { kind: 'echo', index, echo, distance, reach, inRange: sight.reception > 0, signalled: field.signalled.has(echo.id) };
      best = nearest(best, light);
    }
  });
  return best;
}

// A ring's gate: the whole square around the ring's place, half the gate's
// side — a positioned box in the Dart, and every point of it is the target.
function nearestGate(field: PickField, x: number, y: number, touchScale: number): ConstellationPick | null {
  let best: ConstellationPick | null = null;
  for (const { ring, sight } of field.rings) {
    if (!sight.onScreen) continue;
    const half = sight.reach * touchScale;
    if (Math.abs(sight.sx - x) > half || Math.abs(sight.sy - y) > half) continue;
    const gate: ConstellationPick = { kind: 'constellation', ring, color: sight.color, distance: Math.hypot(sight.sx - x, sight.sy - y), reach: half, inRange: true };
    best = nearest(best, gate);
  }
  return best;
}

function nearestShard(field: PickField, x: number, y: number, touchScale: number): VestigePick | null {
  let best: VestigePick | null = null;
  const reach = SHARD_REACH_PX * touchScale;
  field.vestiges.forEach((sight, index) => {
    if (!sight.onScreen) return;
    const distance = Math.hypot(sight.sx - x, sight.sy - y);
    if (distance <= reach) {
      const shard: VestigePick = { kind: 'vestige', index, distance, reach, inRange: true };
      best = nearest(best, shard);
    }
  });
  return best;
}

function nearestStation(field: PickField, x: number, y: number, touchScale: number): ArtifactPick | null {
  let best: ArtifactPick | null = null;
  const reach = STATION_REACH_PX * touchScale;
  field.stations.forEach((station) => {
    if (!station.onScreen) return;
    const distance = Math.hypot(station.sx - x, station.sy - y);
    if (distance <= reach) {
      const found: ArtifactPick = { kind: 'artifact', index: station.artifactIndex, station, distance, reach, inRange: true };
      best = nearest(best, found);
    }
  });
  return best;
}

// The thing under a screen point, layer by layer — the Dart's own order
// (map_screen.dart, the sky's Stack read from the top): one's own sealed
// star, the rings' gates, the shards of culture, then the lights and the
// stations. Every layer above the lights is opaque there: a tap that falls
// in a gate is the gate's, whatever star lies behind it. Seen 30/12: the
// lights were asked first, and a star within reach of a ring's centre took
// the tap and answered nothing — one tap in nine at a gate's own centre,
// by the drift of the sky.
export function pickUnderPoint(field: PickField, x: number, y: number, touchScale: number): SkyPick | null {
  const light = nearestLight(field, x, y, touchScale);
  if (light !== null && light.echo.isMine) return light;
  const gate = nearestGate(field, x, y, touchScale);
  if (gate !== null) return gate;
  const shard = nearestShard(field, x, y, touchScale);
  if (shard !== null) return shard;
  if (light !== null) return light;
  return nearestStation(field, x, y, touchScale);
}
