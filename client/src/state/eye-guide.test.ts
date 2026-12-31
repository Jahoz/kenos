// The eye's guide (map_screen.dart, V3.17): the wheel whisper shows once
// on a desktop eye, never on a mobile one; it is seen for good when it
// goes — by its timer or by the wheel — and never speaks twice.
import { describe, expect, it } from 'vitest';
import { EYE_GUIDE_KEY, createEyeGuide, type EyeGuideStorage } from './eye-guide';

function memoryStorage(initial: Record<string, string> = {}): EyeGuideStorage & { raw: Map<string, string> } {
  const raw = new Map(Object.entries(initial));
  return {
    raw,
    getItem: (key) => raw.get(key) ?? null,
    setItem: (key, value) => {
      raw.set(key, value);
    },
  };
}

describe('the wheel whisper', () => {
  it('shows once on a desktop eye, and is seen for good when it goes', () => {
    const storage = memoryStorage();
    const guide = createEyeGuide(storage, () => true);
    expect(guide.read()).toBe(true);
    expect(guide.showing).toBe(true);
    // While it stands, nothing asks again.
    expect(guide.read()).toBe(false);
    expect(guide.dismiss()).toBe(true);
    expect(storage.raw.get(EYE_GUIDE_KEY)).toBe('1');
    expect(guide.showing).toBe(false);
    // Never speaks twice: the same page, then the next one.
    expect(guide.read()).toBe(false);
    expect(createEyeGuide(storage, () => true).read()).toBe(false);
  });

  it('is read in the product’s own format: a `1` the Dart wrote is a whisper already heard', () => {
    const storage = memoryStorage({ [EYE_GUIDE_KEY]: '1' });
    expect(createEyeGuide(storage, () => true).read()).toBe(false);
    // Anything else is not seen.
    expect(createEyeGuide(memoryStorage({ [EYE_GUIDE_KEY]: '0' }), () => true).read()).toBe(true);
  });

  it('never shows on a mobile eye — and never marks anything there', () => {
    const storage = memoryStorage();
    const guide = createEyeGuide(storage, () => false);
    expect(guide.read()).toBe(false);
    expect(guide.showing).toBe(false);
    // A dismissal without a whisper marks nothing (the Dart's own guard).
    expect(guide.dismiss()).toBe(false);
    expect(storage.raw.has(EYE_GUIDE_KEY)).toBe(false);
  });

  it('a dismissal before any whisper marks nothing', () => {
    const storage = memoryStorage();
    const guide = createEyeGuide(storage, () => true);
    expect(guide.dismiss()).toBe(false);
    expect(storage.raw.has(EYE_GUIDE_KEY)).toBe(false);
  });

  it('never throws over a forbidden storage', () => {
    const guide = createEyeGuide(
      {
        getItem: () => {
          throw new Error('forbidden');
        },
        setItem: () => {
          throw new Error('forbidden');
        },
      },
      () => true,
    );
    expect(guide.read()).toBe(true);
    expect(guide.dismiss()).toBe(true);
  });
});
