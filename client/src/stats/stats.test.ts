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

describe('the phoenix, the report, the wave (PORT_WEB_V4 S4)', () => {
  it('the ledger counts what the ether counts — once per gesture', () => {
    const ledger = createLedger(memory());
    ledger.recordRebound();
    ledger.recordRebound();
    ledger.recordReportFiled();
    ledger.recordWave('played');
    ledger.recordWave('played');
    ledger.recordWave('joined');
    ledger.recordWave('answer');
    expect(ledger.stats).toMatchObject({ reboundCount: 2, reportsFiled: 1, wavesPlayed: 2, wavesJoined: 1, answersHeld: 1 });
    // The Impact keeps its four figures.
    expect(ledger.stats.totalEchosSent).toBe(0);
  });

  it('an older ledger — the Flutter’s own nine fields — opens with the new ones at zero', () => {
    const storage = memory();
    const ledger = createLedger(storage);
    ledger.recordEchoSent();
    const kept = ledger.stats;
    const reopened = createLedger({
      getItem: (key) => (key === 'kenos.user_stats' ? JSON.stringify({ totalEchosSent: kept.totalEchosSent, readCount: 3 }) : null),
      setItem: () => undefined,
      removeItem: () => undefined,
    });
    expect(reopened.stats).toMatchObject({ totalEchosSent: 1, readCount: 3, reboundCount: 0, reportsFiled: 0, wavesPlayed: 0, wavesJoined: 0, answersHeld: 0 });
  });
});
