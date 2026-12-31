// The body's memory of the first sky's tutorial (state/tutorial.ts): one
// key, `kenos.tutorial`, read and written the way the guide veils are — and
// a forbidden storage never stops the page.
import { describe, expect, it } from 'vitest';
import { BODY_KEYS, TUTORIAL_KEY } from '../stats/keys';
import { createTutorial } from './tutorial';

function kept(): { values: Map<string, string>; getItem(key: string): string | null; setItem(key: string, value: string): void } {
  const values = new Map<string, string>();
  return { values, getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value) };
}

describe('the first sky’s tutorial, remembered', () => {
  it('a fresh body has not met it; marked once, it has for good', () => {
    const storage = kept();
    const tutorial = createTutorial(storage);
    expect(tutorial.seen()).toBe(false);
    tutorial.markSeen();
    expect(tutorial.seen()).toBe(true);
    expect([...storage.values.entries()]).toEqual([[TUTORIAL_KEY, '1']]);
    // Said again: nothing changes.
    tutorial.markSeen();
    expect(storage.values.size).toBe(1);
  });

  it('a body that met it is read as such by the next page', () => {
    const storage = kept();
    createTutorial(storage).markSeen();
    expect(createTutorial(storage).seen()).toBe(true);
  });

  it('a forbidden storage never stops the page — never seen, and marking changes nothing', () => {
    const refused = {
      getItem: (): string | null => { throw new Error('SecurityError'); },
      setItem: (): void => { throw new Error('SecurityError'); },
    };
    const tutorial = createTutorial(refused);
    expect(() => tutorial.seen()).not.toThrow();
    expect(tutorial.seen()).toBe(false);
    expect(() => tutorial.markSeen()).not.toThrow();
    expect(tutorial.seen()).toBe(false);
  });

  it('its key is a body’s — erased with the body, as the guide veils are', () => {
    expect(TUTORIAL_KEY).toBe('kenos.tutorial');
    expect(BODY_KEYS.filter((key) => key === TUTORIAL_KEY)).toHaveLength(1);
  });
});
