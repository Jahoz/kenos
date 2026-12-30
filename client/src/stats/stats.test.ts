import { describe, expect, it } from 'vitest';
import { createLedger, type LedgerStorage } from './stats';

// A storage that is only a map — nothing here needs the window.
function memory(): LedgerStorage & { readonly keys: Set<string> } {
  const keys = new Set<string>();
  return {
    keys,
    getItem: (key) => (keys.has(key) ? '1' : null),
    setItem: (key) => void keys.add(key),
    removeItem: (key) => void keys.delete(key),
  };
}

describe('the Symphonie’s veil (frequencies_screen.dart)', () => {
  it('is shown once per body — unseen until the veil has spoken', () => {
    const ledger = createLedger(memory());
    expect(ledger.hasSeenSymphonyGuide()).toBe(false);
    ledger.markSymphonyGuideSeen();
    expect(ledger.hasSeenSymphonyGuide()).toBe(true);
  });

  it('is taken with the body — a re-born body hears the Symphonie again', () => {
    const storage = memory();
    const ledger = createLedger(storage);
    ledger.markSymphonyGuideSeen();
    ledger.recordOnboarded();
    const left = ledger.eraseAll();
    expect(left).toBe(2);
    expect(ledger.hasSeenSymphonyGuide()).toBe(false);
    expect(ledger.hasOnboarded()).toBe(false);
  });
});
