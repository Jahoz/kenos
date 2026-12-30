// THE EYE'S GUIDE (map_screen.dart, _readEyeGuide / _dismissEyeWhisper,
// V3.17): the wheel whisper. Desktop eyes have no pinch to teach them the
// zoom — one quiet breath, once, never blocking the map; gone on its own
// after eight seconds, or at the first turn of the wheel — "the whisper
// taught, it disappears — seen either way, it never speaks twice". Mobile
// eyes learn the pinch by hand: they never see it, and never mark it.
//
// The key is the product's own, `kenos.eye_guide`, holding `1` once seen
// (the grammar of the corpse and Symphonie guides). On the web the Dart
// keeps it in flutter_secure_storage; the page reads it through the
// keystore (D5): a traveller who crossed on the product never reads it twice.

/** local_echo_store.dart, _kEyeGuide: the wheel whisper's key. */
export const EYE_GUIDE_KEY = 'kenos.eye_guide';
/** map_screen.dart: the whisper's timer — eight seconds, then it goes. */
export const EYE_WHISPER_MS = 8000;
const SEEN = '1';

// Anything with the hands of a key-value store (the keystore,
// window.localStorage) — nothing here needs the window.
export interface EyeGuideStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface EyeGuide {
  /** True while the whisper stands. */
  readonly showing: boolean;
  /**
   * _readEyeGuide: on a desktop eye that never saw the whisper, it shows
   * now — true. On any other eye, or a second time, nothing: false.
   */
  read(): boolean;
  /**
   * _dismissEyeWhisper: the whisper goes, and is seen for good — but only
   * if it stood (the Dart marks it from its own dismissal alone). True if
   * it was marked.
   */
  dismiss(): boolean;
}

/** Opens the device's memory of the whisper over a storage; a forbidden storage never stops the page. */
export function createEyeGuide(storage: EyeGuideStorage, desktopEye: () => boolean): EyeGuide {
  let showing = false;
  const seen = (): boolean => {
    try {
      return storage.getItem(EYE_GUIDE_KEY) === SEEN;
    } catch {
      // Forbidden: never seen — the whisper may speak, and simply not be kept.
      return false;
    }
  };
  const markSeen = (): void => {
    try {
      storage.setItem(EYE_GUIDE_KEY, SEEN);
    } catch {
      // Not kept: the page goes on.
    }
  };
  return {
    get showing(): boolean {
      return showing;
    },
    read(): boolean {
      if (showing || !desktopEye() || seen()) return false;
      showing = true;
      return true;
    },
    dismiss(): boolean {
      if (!showing) return false;
      showing = false;
      markSeen();
      return true;
    },
  };
}
