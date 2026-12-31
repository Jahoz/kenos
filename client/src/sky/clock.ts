// The sky's clock (map_screen.dart, the orbit ticker): `DateTime.now()`,
// every tick — the heavens are where they are, whoever looks, whenever.
// Every device draws the same sky; a thought's drift is its true age.
//
// Seen live on the local stack (30/12): a sky counted frame by frame stood
// still in a background tab, and drew an echo 30–50 s from where the
// Flutter's own sky had it — the thought read younger than it was. And
// reduced motion CALMS the drift (the ticker's stride), it never slows
// the clock: a frozen ether reads as a broken sky (V3.73).

export interface SkyClock {
  /** Whole milliseconds since the epoch, as Date.now() gives them — the laws count them as Dart does. */
  now(): number;
}

/** A clock pinned to the epoch at boot and read off the wall ever after. */
export function createSkyClock(epochMs: number, wallNow: () => number = () => performance.now()): SkyClock {
  const bornWallMs = wallNow();
  return {
    now(): number {
      // The wall only ever runs forward; a machine that was asleep still
      // comes back to the true time.
      return Math.floor(epochMs + Math.max(0, wallNow() - bornWallMs));
    },
  };
}
