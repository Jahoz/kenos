// KENOS haptic vocabulary (lib/core/haptics/kenos_haptics.dart) — one
// pulse per meaning, never noise. Fire-and-forget by design (the audio
// layer's own rule): a haptic must never block or delay the UI.
//
// The web's only hand is `navigator.vibrate`, in milliseconds. Flutter's
// intensities are read as durations: a light impact is a tap, a heavy
// one a strike. One accessibility rule: when the platform asks to reduce
// motion, ESSENTIAL single pulses survive (the product's friction and
// feedback), REPETITIVE or purely decorative patterns stop.

export type KenosPulse =
  // Fingertip lands on a star of the ether.
  | 'holdStart'
  // Slow heartbeat while the Mindful Hold charges (decorative).
  | 'holdBeat'
  // The 3 s hold completes — the interception begins.
  | 'holdComplete'
  // An echo just got decrypted in front of one's eyes.
  | 'reveal'
  // The reading window closes: the echo is burning.
  | 'burn'
  // Someone else read it first — it dissolved elsewhere.
  | 'intercepted'
  // A bottle-in-the-sea signal just landed for one of our echoes.
  | 'signal'
  // The Mirror seals the text.
  | 'seal'
  // The sealed echo leaves the device for the ether.
  | 'launch'
  // A color theme is picked in the Mirror — and a shard is read in the
  // library of the void (vestige_library_sheet.dart, _read).
  | 'themePick'
  // A wave is emitted into the Symphonie Collective (decorative).
  | 'waveEmit';

export type Vibrate = (pattern: number | number[]) => boolean;

// Flutter's HapticFeedback, read as durations.
const TAP = 10; // lightImpact
const CLICK = 6; // selectionClick
const PRESS = 18; // mediumImpact
const STRIKE = 40; // heavyImpact

function defaultVibrate(pattern: number | number[]): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    return navigator.vibrate(pattern);
  }
  return false;
}

/** The pulse, asked and forgotten. */
export function pulse(name: KenosPulse, reduceMotion = false, vibrate: Vibrate = defaultVibrate): void {
  switch (name) {
    case 'holdStart':
      vibrate(TAP);
      break;
    case 'holdBeat':
      if (!reduceMotion) vibrate(CLICK);
      break;
    case 'holdComplete':
      vibrate(PRESS);
      break;
    case 'reveal':
      vibrate(CLICK);
      break;
    case 'burn':
      // Mourning: one heavy strike, then the void — a second tap follows
      // it 200 ms later, unless the platform asks for calm.
      vibrate(reduceMotion ? STRIKE : [STRIKE, 200, TAP]);
      break;
    case 'intercepted':
      vibrate(CLICK);
      break;
    case 'signal':
      vibrate(TAP);
      break;
    case 'seal':
      vibrate(CLICK);
      break;
    case 'launch':
      vibrate(reduceMotion ? TAP : [TAP, 140, PRESS]);
      break;
    case 'themePick':
      if (!reduceMotion) vibrate(CLICK);
      break;
    case 'waveEmit':
      if (!reduceMotion) vibrate(CLICK);
      break;
  }
}
