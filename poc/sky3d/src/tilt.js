// The living sway — lib/features/cosmic_map/application/motion_service.dart:
// the accelerometer's gravity vector, low-passed (α = 0.08), or on
// sensor-less platforms a slow sinusoidal drift at the same 33 ms stride.
// low_pass_filter.dart: y += α · (x − y), at each 33 ms step.

const STRIDE_MS = 33;
const ALPHA = 0.08;

function lowPass() {
  let y = 0;
  return (x) => {
    y += ALPHA * (x - y);
    return y;
  };
}

export function createTilt() {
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

  function clamp(v) {
    return Math.max(-1, Math.min(1, v));
  }

  return {
    get sensor() {
      return sensor;
    },
    update(wallMs, reducedMotion) {
      if (reducedMotion) {
        state.x = 0;
        state.y = 0;
        return state;
      }
      if (sensor) {
        if (wallMs - lastStepMs >= STRIDE_MS) {
          lastStepMs = wallMs;
          state.x = filterX(rawX);
          state.y = filterY(rawY);
        }
        return state;
      }
      const t = wallMs / 1000;
      state.x = Math.sin(t * 0.21) * 0.32;
      state.y = Math.cos(t * 0.13) * 0.27;
      return state;
    },
  };
}
