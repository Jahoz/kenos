// The wheel's coalescing (map_screen.dart, V3.22). A trackpad flick
// fires dozens of signals a second, each one rebuilding the whole sky —
// so the zoom eases at about thirty times a second instead: the factors
// multiply, the anchor stays the freshest cursor's, and the sky rebuilds
// once per window.

export const WHEEL_COALESCE_MS = 32;

// What a window gathers between two rebuilds. `anchor` is null until a
// signal comes.
export interface WheelWindow<A> {
  factor: number;
  anchor: A | null;
}

export function openWheelWindow<A>(): WheelWindow<A> {
  return { factor: 1, anchor: null };
}

/** A signal arrives: its factor multiplies the window's, its anchor replaces the freshest one. */
export function pushWheel<A>(batch: WheelWindow<A>, factor: number, anchor: A): void {
  batch.factor *= factor;
  batch.anchor = anchor;
}

/** The window closes: what it gathered — a factor of 1 and no anchor when nothing came. */
export function closeWheel<A>(batch: WheelWindow<A>): { readonly factor: number; readonly anchor: A | null } {
  const gathered = { factor: batch.factor, anchor: batch.anchor };
  batch.factor = 1;
  batch.anchor = null;
  return gathered;
}
