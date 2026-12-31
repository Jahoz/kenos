// The eye's floor, against the Dart probe (TravelCamera.zoomFloorFor).
import { describe, expect, it } from 'vitest';
import { DART_PARITY } from './dart-parity.fixture';
import { zoomFloorFor } from './rig';

describe('the eye', () => {
  it('its zoom floor follows the frame — the Dart probe’s two frames', () => {
    expect(zoomFloorFor(390, 844)).toBeCloseTo(DART_PARITY.zoomFloor[0] ?? Number.NaN, 12);
    expect(zoomFloorFor(1280, 800)).toBeCloseTo(DART_PARITY.zoomFloor[1] ?? Number.NaN, 12);
  });
});
