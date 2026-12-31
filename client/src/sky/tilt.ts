// The living sway — lib/features/cosmic_map/application/motion_service.dart:
// the accelerometer's gravity vector, low-passed (α = 0.08), or on
// sensor-less platforms a slow sinusoidal drift at the same 33 ms stride.
// low_pass_filter.dart: y += α · (x − y), at each 33 ms step.

// sensors_plus is native-only and the browser's Generic Sensor API is
// not in the DOM lib: the minimal face the sway actually reads.
interface AccelerometerSensor {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  addEventListener(type: 'reading', listener: () => void): void;
  start(): void;
}

declare const Accelerometer: { new (options?: { readonly frequency?: number }): AccelerometerSensor };

const STRIDE_MS = 33;
const ALPHA = 0.08;

/**
 * map_screen.dart (the scenery's build): "Ambient parallax calms down
 * (×0.15) but stays alive: the ether is not a screenshot." Under « reduce
 * animations » the sway is damped to a sixth and keeps breathing — never
 * zeroed.
 */
export const REDUCED_MOTION_SCALE = 0.15;

function lowPass(): (x: number) => number {
  let y = 0;
  return (x: number): number => {
    y += ALPHA * (x - y);
    return y;
  };
}

// What the frame reads each step: the sway, and whether a sensor feeds it.
export interface Tilt {
  readonly sensor: boolean;
  update(wallMs: number, reducedMotion: boolean): { x: number; y: number };
}

export function createTilt(): Tilt {
  const state = { x: 0, y: 0 };
  const filterX = lowPass();
  const filterY = lowPass();
  let lastStepMs = -Infinity;
  let rawX = 0;
  let rawY = 0;
  let sensor = false;

  // The product reads no sensor on the web (sensors_plus is native-only):
  // the proof only tries on a touch device, where a tilt means something.
  if (navigator.maxTouchPoints > 0 && typeof Accelerometer !== 'undefined') {
    try {
      const meter = new Accelerometer({ frequency: 30 });
      meter.addEventListener('reading', () => {
        const magnitude = Math.hypot(meter.x, meter.y, meter.z);
        if (magnitude < 0.01) return;
        rawX = clamp((meter.x / magnitude) * 1.6);
        rawY = clamp((meter.y / magnitude) * 1.6);
      });
      meter.start();
      sensor = true;
    } catch {
      sensor = false;
    }
  }

  function clamp(v: number): number {
    return Math.max(-1, Math.min(1, v));
  }

  return {
    get sensor(): boolean {
      return sensor;
    },
    update(wallMs: number, reducedMotion: boolean): { x: number; y: number } {
      // The sway itself is untouched — the filter keeps its own memory;
      // only what the frame reads is damped.
      const scale = reducedMotion ? REDUCED_MOTION_SCALE : 1;
      if (sensor) {
        if (wallMs - lastStepMs >= STRIDE_MS) {
          lastStepMs = wallMs;
          state.x = filterX(rawX);
          state.y = filterY(rawY);
        }
        return { x: state.x * scale, y: state.y * scale };
      }
      const t = wallMs / 1000;
      return { x: Math.sin(t * 0.21) * 0.32 * scale, y: Math.cos(t * 0.13) * 0.27 * scale };
    },
  };
}
