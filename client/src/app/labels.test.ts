// The hovered world's name (map_screen.dart, _onFieldHover): a desktop
// pointer resting on a named body hears its name float beside it — the
// tap zone's own geometry, the Dart's own clamps.
import { describe, expect, it } from 'vitest';
import { labelPlace, type LabelSight } from './hud';

const moon: LabelSight = { name: 'LA LUNE', onScreen: true, sx: 400, sy: 300, reach: 24 };

describe('the hovered world’s name', () => {
  it('floats beside the body’s tap zone — ten past its right edge, thirty-four above its top', () => {
    expect(labelPlace(moon, 1280, 800)).toEqual({ x: 434, y: 242 });
  });

  it('is kept inside the frame by the Dart’s own clamps', () => {
    // A body at the frame's top-left: the label stays ten past its zone, never nearer than eight.
    expect(labelPlace({ ...moon, sx: 10, sy: 10, reach: 20 }, 1280, 800)).toEqual({ x: 40, y: 8 });
    expect(labelPlace({ ...moon, sx: -20, sy: -10, reach: 5 }, 1280, 800)).toEqual({ x: 8, y: 8 });
    // Bottom-right: the frame minus the label's own room (150 wide, 40 high) —
    // pulled back from the right edge, left where its body stands.
    expect(labelPlace({ ...moon, sx: 1270, sy: 790, reach: 20 }, 1280, 800)).toEqual({ x: 1130, y: 736 });
    expect(labelPlace({ ...moon, sx: 1270, sy: 830, reach: 20 }, 1280, 800)).toEqual({ x: 1130, y: 760 });
    // A narrow phone keeps the label's right edge inside.
    const phone = labelPlace({ ...moon, sx: 370, sy: 500, reach: 20 }, 390, 844);
    expect(phone.x).toBe(240);
    expect(phone.x + 150).toBeLessThanOrEqual(390);
  });

  it('follows its body: the heavens’ beat moves the label with it', () => {
    const before = labelPlace(moon, 1280, 800);
    const after = labelPlace({ ...moon, sx: moon.sx + 6, sy: moon.sy - 4 }, 1280, 800);
    expect(after).toEqual({ x: before.x + 6, y: before.y - 4 });
  });
});
