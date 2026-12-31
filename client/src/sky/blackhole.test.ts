// The gouffre's approach against the product's own measure
// (system_painter.dart: the heart is painted the same at every gaze — a
// black disc, a 1.2 px rose rim; it only grows with the zoom). At the rest
// zoom the V4 wears that measure; the lensing regains its glare as the eye
// nears, and keeps all of it up close.
import { describe, expect, it } from 'vitest';
import { APPROACH_SPAN, GLARE, approachOf } from './blackhole';
import { MIN_ZOOM, TravelRig, zoomFloorFor } from './rig';

describe('the gouffre at rest and up close', () => {
  it('at the rest zoom the approach is nil — the gouffre wears the product\u2019s hairline', () => {
    for (const [width, height] of [[390, 844], [1280, 800], [844, 390], [1024, 600]] as const) {
      const rig = new TravelRig();
      rig.attach(width, height);
      expect(rig.zoom).toBe(rig.zoomFloor);
      expect(approachOf(rig.zoom, rig.zoomFloor)).toBe(0);
    }
    expect(approachOf(1, 1)).toBe(0);
    // Below the floor (a rig not yet attached) the approach never turns negative.
    expect(approachOf(MIN_ZOOM - 0.2, MIN_ZOOM)).toBe(0);
  });

  it('a zoom unit above the floor the lensing has all its glare', () => {
    expect(APPROACH_SPAN).toBe(1);
    const phone = zoomFloorFor(390, 844);
    expect(approachOf(phone + APPROACH_SPAN, phone)).toBe(1);
    expect(approachOf(8, 1)).toBe(1);
  });

  it('the approach only grows with the zoom — an eased step, never a jump at the floor', () => {
    let previous = -1;
    for (let step = 0; step <= 20; step += 1) {
      const zoom = 1 + (step / 20) * APPROACH_SPAN;
      const value = approachOf(zoom, 1);
      expect(value).toBeGreaterThanOrEqual(previous);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
      previous = value;
    }
    // Halfway up the span the step is at its middle, and its slope there is steeper than at either end.
    expect(approachOf(1.5, 1)).toBeCloseTo(0.5, 10);
    const slope = (zoom: number) => approachOf(zoom + 0.01, 1) - approachOf(zoom - 0.01, 1);
    expect(slope(1.5)).toBeGreaterThan(slope(1.1));
    expect(slope(1.5)).toBeGreaterThan(slope(1.9));
  });

  it('the floor is the format\u2019s own — the rest is read against it, never against a fixed zoom', () => {
    const phone = zoomFloorFor(390, 844);
    const desk = zoomFloorFor(1280, 800);
    expect(phone).toBeGreaterThan(desk);
    expect(approachOf(phone, phone)).toBe(0);
    expect(approachOf(desk, desk)).toBe(0);
    // The phone\u2019s rest zoom is already a glide up from the desk\u2019s floor: the approach follows the eye\u2019s own floor.
    expect(approachOf(phone, desk)).toBeGreaterThan(0);
    expect(approachOf(desk + APPROACH_SPAN, desk)).toBe(approachOf(phone + APPROACH_SPAN, phone));
  });

  it('the halo at rest is the tighter one — a third of the breath, nearer than up close', () => {
    const [restReach, nearReach] = GLARE.haloReach;
    const [restBreath, nearBreath] = GLARE.haloBreath;
    const [restStream, nearStream] = GLARE.streamAlpha;
    expect(restReach).toBeLessThan(nearReach);
    expect(restBreath).toBeLessThan(nearBreath / 2);
    expect(restStream).toBeLessThan(nearStream);
    // Up close, the halo and the stream are the ones the proof knew: 3.6 radii, 0.07 of rose, the whole spark.
    expect(nearReach).toBe(3.6);
    expect(nearBreath).toBe(0.07);
    expect(nearStream).toBe(1);
    // At rest the halo keeps to the disc's neighbourhood: two radii, a whisper of rose.
    expect(restReach).toBe(2);
    expect(restReach).toBeLessThan(3);
  });
});
