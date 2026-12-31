import * as THREE from 'three';
import { closeWheel, openWheelWindow, pushWheel, WHEEL_COALESCE_MS } from './wheel';

// The gestures' callbacks, wired by main.ts (not ported yet) — only the
// members this file calls are listed.
export interface InputActions {
  holdStart(x: number, y: number): boolean;
  holdEnd(): void;
  holdCancel(): void;
  holdMove(x: number, y: number): void;
  tap(x: number, y: number): void;
  panBy(dx: number, dy: number): void;
  release(velocity: { x: number; y: number }): void;
  zoomBy(factor: number, focal: { x: number; y: number } | null): void;
  orbitBy(dX: number, dY: number): void;
  symphonyPress(x: number, y: number): boolean;
  symphonyDrag(x: number, y: number): void;
  symphonyRelease(): void;
  toggleStance(): void;
  recenter(): void;
}

// Gestures → the product's verbs. Glisser le vide (pan, then glide),
// pincer ou molette (approach), incliner la vue (two fingers, shift-drag
// or right-drag), tenir une étoile (the Mindful Hold, timed by main.js).
// The void is grabbed on the orbital plane: the point under the finger
// stays under the finger, at any stance.

const HOLD_SLOP_PX = 9;
const PAN_STEP_CAP = 0.15;
const VELOCITY_BLEND = 0.4;
const STILL_RELEASE_MS = 80;

// The drag in progress: which pointer, where it started, what it does.
interface DragState {
  pointerId: number;
  x: number;
  y: number;
  ground: THREE.Vector3 | null;
  orbit: boolean;
  play: boolean;
  moved: boolean;
  velocity: { x: number; y: number };
  lastMoveMs: number;
}

// The two-finger state, from the pointer pair.
interface PinchState {
  distance: number;
  x: number;
  y: number;
}

export function createInput(canvas: HTMLCanvasElement, camera: THREE.Camera, actions: InputActions): void {
  const raycaster = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const pointers = new Map<number, { x: number; y: number }>();
  let drag: DragState | null = null;
  let pinch: PinchState | null = null;
  let holding: { pointerId: number } | null = null; // { pointerId } — the Mindful Hold, followed by its law

  function planePoint(clientX: number, clientY: number, out: THREE.Vector3): THREE.Vector3 | null {
    const rect = canvas.getBoundingClientRect();
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    return raycaster.ray.intersectPlane(ground, out);
  }

  function focalOf(clientX: number, clientY: number): { x: number; y: number } | null {
    const point = planePoint(clientX, clientY, hit);
    return point === null ? null : { x: point.x + 0.5, y: point.z + 0.5 };
  }

  function pairState(): PinchState {
    const [a, b] = [...pointers.values()];
    if (a === undefined || b === undefined) throw new Error('pairState expects two pointers');
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a comfort, not a law.
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      actions.holdEnd();
      actions.symphonyRelease();
      drag = null;
      holding = null;
      pinch = pairState();
      return;
    }
    if (pointers.size > 2) return;

    const orbit = event.shiftKey || event.button === 2 || event.button === 1;
    if (!orbit && actions.holdStart(event.clientX, event.clientY)) {
      holding = { pointerId: event.pointerId };
      return;
    }

    const grabbed = planePoint(event.clientX, event.clientY, new THREE.Vector3());
    // The Symphonie, when it is open, takes the void: a press is a note
    // and the drag a phrase — never a travel. Two fingers still travel.
    const play =
      !orbit && grabbed !== null && actions.symphonyPress(grabbed.x + 0.5, grabbed.z + 0.5) === true;
    drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      ground: grabbed,
      orbit,
      play,
      moved: false,
      velocity: { x: 0, y: 0 },
      lastMoveMs: event.timeStamp,
    };
  });

  canvas.addEventListener('pointermove', (event) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    if (pinch !== null && pointers.size >= 2) {
      const state = pairState();
      actions.zoomBy(state.distance / Math.max(1, pinch.distance), focalOf(state.x, state.y));
      actions.orbitBy(state.x - pinch.x, state.y - pinch.y);
      pinch = state;
      return;
    }
    // The hold keeps its own law: steady means near the star's current
    // centre (mindful_hold_star.dart) — the ritual says when it lets go.
    if (holding !== null && event.pointerId === holding.pointerId) {
      actions.holdMove(event.clientX, event.clientY);
      return;
    }
    if (drag === null || event.pointerId !== drag.pointerId) return;

    const dX = event.clientX - drag.x;
    const dY = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dX, dY) < HOLD_SLOP_PX) return;
    if (!drag.moved) {
      drag.moved = true;
      actions.holdCancel();
    }
    if (drag.play) {
      const now = planePoint(event.clientX, event.clientY, hit);
      if (now !== null) actions.symphonyDrag(now.x + 0.5, now.z + 0.5);
      drag.x = event.clientX;
      drag.y = event.clientY;
      return;
    }
    if (drag.orbit) {
      actions.orbitBy(dX, dY);
    } else if (drag.ground !== null) {
      const now = planePoint(event.clientX, event.clientY, hit);
      if (now !== null) {
        const stepX = clampStep(now.x - drag.ground.x);
        const stepZ = clampStep(now.z - drag.ground.z);
        actions.panBy(-stepX, -stepZ);
        const dtMs = Math.max(1, event.timeStamp - drag.lastMoveMs);
        drag.velocity.x = drag.velocity.x * (1 - VELOCITY_BLEND) + (-stepX / dtMs) * 1000 * VELOCITY_BLEND;
        drag.velocity.y = drag.velocity.y * (1 - VELOCITY_BLEND) + (-stepZ / dtMs) * 1000 * VELOCITY_BLEND;
        drag.ground.copy(now);
        drag.lastMoveMs = event.timeStamp;
      }
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
  });

  function release(event: PointerEvent): void {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    actions.holdEnd();
    if (holding !== null && event.pointerId === holding.pointerId) holding = null;
    if (drag !== null && event.pointerId === drag.pointerId) {
      if (drag.play) {
        actions.symphonyRelease();
      } else if (!drag.moved && !drag.orbit) {
        actions.tap(event.clientX, event.clientY);
      } else if (drag.moved && !drag.orbit) {
        const still = event.timeStamp - drag.lastMoveMs > STILL_RELEASE_MS;
        actions.release(still ? { x: 0, y: 0 } : drag.velocity);
      }
    }
    if (drag !== null && event.pointerId === drag.pointerId) drag = null;
  }

  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // Coalesced at 32 ms (map_screen.dart, V3.22): a trackpad flick fires
  // dozens of signals a second — the factors multiply, the anchor stays
  // the freshest cursor's, and the sky rebuilds once per window.
  const wheel = openWheelWindow<{ x: number; y: number }>();
  let wheelDue: number | null = null;
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const lines = event.deltaMode === 1 ? 16 : 1;
      pushWheel(wheel, Math.pow(1.0015, -event.deltaY * lines), focalOf(event.clientX, event.clientY));
      if (wheelDue !== null) return;
      wheelDue = window.setTimeout(() => {
        wheelDue = null;
        const gathered = closeWheel(wheel);
        if (gathered.anchor !== null && gathered.factor !== 1) actions.zoomBy(gathered.factor, gathered.anchor);
      }, WHEEL_COALESCE_MS);
    },
    { passive: false },
  );

  window.addEventListener('keydown', (event) => {
    // The Mirror's page and the trace's line keep their own keys.
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea')) return;
    const step = 0.08;
    switch (event.key) {
      case 'ArrowLeft':
        actions.panBy(-step, 0);
        break;
      case 'ArrowRight':
        actions.panBy(step, 0);
        break;
      case 'ArrowUp':
        actions.panBy(0, -step);
        break;
      case 'ArrowDown':
        actions.panBy(0, step);
        break;
      case '+':
      case '=':
        actions.zoomBy(1.25, null);
        break;
      case '-':
        actions.zoomBy(0.8, null);
        break;
      case 'v':
      case 'V':
        actions.toggleStance();
        break;
      case 'r':
      case 'R':
        actions.recenter();
        break;
      default:
    }
  });
}

function clampStep(value: number): number {
  return Math.max(-PAN_STEP_CAP, Math.min(PAN_STEP_CAP, value));
}
