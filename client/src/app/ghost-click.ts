// The click a touch makes of itself. A sheet the sky opens on the release
// of a touch stands under the finger when the browser makes a click of
// that touch, a few milliseconds later — on whatever is under the point:
// the sheet, whose tap is its own door. Seen 31/12 on a phone: a vestige's
// sheet opened and closed in the same gesture, where a mouse's click goes
// to what was pressed (the canvas) and leaves it open. The sky's gesture
// tells the guard where the finger went down, once something opened under
// it; the guard takes the click that follows at that place, once.

// How long after the release its click may come (a slow phone still makes
// it in the same breath), and how far from the press it may land — the
// finger's own shift between press and release.
export const GHOST_CLICK_MS = 700;
export const GHOST_CLICK_PX = 48;

/** Whether a click is the one the press at (x, y) is about to make. */
export function isGhostClick(clientX: number, clientY: number, x: number, y: number): boolean {
  return Math.hypot(clientX - x, clientY - y) <= GHOST_CLICK_PX;
}

export interface GhostClickGuard {
  /** Something opened under the touch pressed at (x, y): its click is taken, once. */
  arm(x: number, y: number): void;
  /** Whether a click is still waited for. */
  readonly armed: boolean;
}

export function createGhostClickGuard(): GhostClickGuard {
  let timer: number | null = null;
  let pressed: { x: number; y: number } | null = null;
  const standDown = (): void => {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    pressed = null;
    window.removeEventListener('click', take, true);
  };
  // Taken at the window, in capture: nothing under the finger hears it.
  const take = (event: MouseEvent): void => {
    if (pressed === null || !isGhostClick(event.clientX, event.clientY, pressed.x, pressed.y)) return;
    event.stopPropagation();
    event.preventDefault();
    standDown();
  };
  return {
    arm(x, y) {
      standDown();
      pressed = { x, y };
      window.addEventListener('click', take, true);
      timer = window.setTimeout(standDown, GHOST_CLICK_MS);
    },
    get armed() {
      return pressed !== null;
    },
  };
}
