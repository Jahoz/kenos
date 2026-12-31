import { describe, expect, it } from 'vitest';
import { CORPSE_GUIDE_KEY, EYE_GUIDE_KEY, FREQ_GUIDE_KEY, SALON_ANCHORS_KEY, SEALED_KEY, UID_KEY, READ_SCARS_KEY, RECEPTIONS_KEY, ARTIFACT_MEMORY_KEY, COUNTED_KEY, BODY_KEYS } from './keys';
import { createLedger, emptyStats, mergeStats, type LedgerStorage, type UserStats } from './stats';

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

// A storage that keeps its values as a real one does — the ledger is
// reopened over it, as a reload reopens the page.
function keptStorage(): LedgerStorage & { readonly values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

describe('a signal is received once on this device', () => {
  it('a signal left for later pulses again at the next load — it is not received twice', () => {
    const storage = keptStorage();
    const first = createLedger(storage);
    expect(first.countReception('echo-1')).toBe(true);
    first.recordReceptionReceived();
    expect(first.stats.totalReceptionsReceived).toBe(1);

    const again = createLedger(storage);
    expect(again.countReception('echo-1')).toBe(false);
    expect(again.countReception('echo-2')).toBe(true);
    again.recordReceptionReceived();
    expect(again.stats.totalReceptionsReceived).toBe(2);
  });

  it('the memory is bounded — the last two hundred signals, never more', () => {
    const storage = keptStorage();
    const ledger = createLedger(storage);
    for (let at = 0; at < 205; at += 1) ledger.countReception(`echo-${at}`);
    expect(ledger.countReception('echo-0')).toBe(true);
    expect(ledger.countReception('echo-204')).toBe(false);
    expect(JSON.parse(storage.values.get('kenos.counted_signals') ?? '[]')).toHaveLength(200);
  });

  it('a corrupt memory is an empty one, never an error', () => {
    const storage = keptStorage();
    storage.values.set('kenos.counted_signals', '{not an array}');
    expect(createLedger(storage).countReception('echo-1')).toBe(true);
  });

  it('the body extinguished, the signals are forgotten with it', () => {
    const storage = keptStorage();
    const ledger = createLedger(storage);
    ledger.countReception('echo-1');
    ledger.eraseAll();
    expect(createLedger(storage).countReception('echo-1')).toBe(true);
  });
});

// ── LA BRAISE ───────────────────────────────────────────────────────────

describe('the same being, two bodies (braise_ballot.dart, mergedStats — S12)', () => {
  const OLDER = '2026-09-01T00:00:00.000Z';
  const NEWER = '2026-09-15T00:00:00.000Z';

  it('counters add up, watermarks take the latest, seenReceptions takes the max — the Dart test’s own figures', () => {
    const travelled: UserStats = { ...emptyStats(), totalEchosSent: 3, totalReceptionsReceived: 2, totalTracesLeft: 1, lastEchoSentAt: NEWER, readCount: 4, stardust: 6, seenReceptions: 2, constellationsTouched: 1, lastVisitAt: OLDER };
    const here: UserStats = { ...emptyStats(), totalEchosSent: 2, totalReceptionsReceived: 1, totalTracesLeft: 0, lastEchoSentAt: OLDER, readCount: 1, stardust: 1, seenReceptions: 5, constellationsTouched: 0, lastVisitAt: NEWER };
    expect(mergeStats(here, travelled)).toMatchObject({
      totalEchosSent: 5,
      totalReceptionsReceived: 3,
      totalTracesLeft: 1,
      readCount: 5,
      stardust: 7,
      constellationsTouched: 1,
      lastEchoSentAt: NEWER,
      lastVisitAt: NEWER,
      // The Aube never speaks again of what was seen (S12, kept on purpose).
      seenReceptions: 5,
    });
  });

  it('seenReceptions takes the max whichever side saw more', () => {
    const seenHere: UserStats = { ...emptyStats(), totalReceptionsReceived: 9, seenReceptions: 4 };
    const seenThere: UserStats = { ...emptyStats(), totalReceptionsReceived: 3, seenReceptions: 3 };
    expect(mergeStats(seenHere, seenThere).seenReceptions).toBe(4);
    expect(mergeStats(seenThere, seenHere).seenReceptions).toBe(4);
    expect(mergeStats(seenThere, seenHere).totalReceptionsReceived).toBe(12);
  });

  it('the six fields born at the port travel the same law — the seen one at the max, the rest at the sum', () => {
    const here: UserStats = { ...emptyStats(), seenConstellations: 5, reboundCount: 2, reportsFiled: 1, wavesPlayed: 4, wavesJoined: 1, answersHeld: 3 };
    const travelled: UserStats = { ...emptyStats(), constellationsTouched: 9, seenConstellations: 2, reboundCount: 1, reportsFiled: 4, wavesPlayed: 2, wavesJoined: 3, answersHeld: 1 };
    expect(mergeStats(here, travelled)).toMatchObject({ seenConstellations: 5, reboundCount: 3, reportsFiled: 5, wavesPlayed: 6, wavesJoined: 4, answersHeld: 4 });
    expect(mergeStats(travelled, here).seenConstellations).toBe(5);
  });

  it('a date on one side only is kept; on neither, none — and a newer ledger wins an equal one', () => {
    const dated: UserStats = { ...emptyStats(), lastEchoSentAt: OLDER, lastVisitAt: NEWER };
    const bare = emptyStats();
    expect(mergeStats(bare, dated)).toMatchObject({ lastEchoSentAt: OLDER, lastVisitAt: NEWER });
    expect(mergeStats(dated, bare)).toMatchObject({ lastEchoSentAt: OLDER, lastVisitAt: NEWER });
    expect(mergeStats(bare, bare)).toMatchObject({ lastEchoSentAt: null, lastVisitAt: null });
    const later: UserStats = { ...emptyStats(), lastEchoSentAt: NEWER };
    expect(mergeStats(later, dated).lastEchoSentAt).toBe(NEWER);
    expect(mergeStats(dated, later).lastEchoSentAt).toBe(NEWER);
  });

  it('merging changes neither body — a new ledger comes back', () => {
    const here = { ...emptyStats(), totalEchosSent: 1 };
    const travelled = { ...emptyStats(), totalEchosSent: 2 };
    const merged = mergeStats(here, travelled);
    expect(merged.totalEchosSent).toBe(3);
    expect(here.totalEchosSent).toBe(1);
    expect(travelled.totalEchosSent).toBe(2);
    expect(merged).not.toBe(here);
  });
});

describe('the transplant’s hands', () => {
  it('writeStats writes the ledger whole, and tells the ones who draw it', () => {
    const storage = keptStorage();
    const ledger = createLedger(storage);
    ledger.recordEchoSent();
    const seen: UserStats[] = [];
    ledger.subscribe((stats) => seen.push(stats));
    const whole: UserStats = { ...emptyStats(), totalEchosSent: 9, readCount: 2 };
    ledger.writeStats(whole);
    // Whole, not merged: the page's own count is gone, as writeStats replaces.
    expect(ledger.stats).toEqual(whole);
    expect(seen.at(-1)).toEqual(whole);
    expect(createLedger(storage).stats).toEqual(whole);
  });

  it('the three veils are read and marked under the product’s keys — the rings’ sheet reads the same one', () => {
    const storage = keptStorage();
    const ledger = createLedger(storage);
    expect([ledger.hasSeenGuide('freq'), ledger.hasSeenGuide('corpse'), ledger.hasSeenGuide('eye')]).toEqual([false, false, false]);
    ledger.markGuideSeen('corpse');
    ledger.markGuideSeen('eye');
    expect([ledger.hasSeenGuide('freq'), ledger.hasSeenGuide('corpse'), ledger.hasSeenGuide('eye')]).toEqual([false, true, true]);
    expect([...storage.values.keys()]).toEqual(['kenos.corpse_guide', 'kenos.eye_guide']);
    // The Symphonie's veil is the freq one, by its older name.
    ledger.markSymphonyGuideSeen();
    expect(ledger.hasSeenGuide('freq')).toBe(true);
    expect(storage.values.has(FREQ_GUIDE_KEY)).toBe(true);
  });
});

describe('one list of a body’s keys', () => {
  it('names the product’s eleven and the port’s three — nothing else', () => {
    expect([...BODY_KEYS]).toEqual([
      'kenos.onboarded',
      'kenos.uid',
      'kenos.sealed_echoes',
      'kenos.receptions',
      'kenos.freq_guide',
      'kenos.corpse_guide',
      'kenos.eye_guide',
      'kenos.user_stats',
      'kenos.read_scars',
      'kenos.aube_pact',
      'kenos.salon_anchors',
      'kenos.artifact_memory',
      'kenos.counted_signals',
      'kenos.tutorial',
    ]);
    expect(new Set(BODY_KEYS).size).toBe(BODY_KEYS.length);
    expect([SALON_ANCHORS_KEY, UID_KEY, SEALED_KEY, READ_SCARS_KEY, RECEPTIONS_KEY, ARTIFACT_MEMORY_KEY, COUNTED_KEY, CORPSE_GUIDE_KEY, EYE_GUIDE_KEY].every((key) => BODY_KEYS.includes(key))).toBe(true);
  });

  it('« ÉTEINDRE CE CORPS » takes every key of the list, and only those — an absent key is nothing to erase', () => {
    const storage = keptStorage();
    for (const key of BODY_KEYS) storage.values.set(key, 'gardé');
    // Not a body's: the shell's two, and the keystore's own key.
    storage.values.set('kenos.install.dismissed.v2', 'écran');
    storage.values.set('kenos.install.entered.v1', 'écran');
    storage.values.set('FlutterSecureStorage', 'la-clé-du-keystore');
    const left = createLedger(storage).eraseAll();
    expect(left).toBe(BODY_KEYS.length);
    expect([...storage.values.keys()]).toEqual(['kenos.install.dismissed.v2', 'kenos.install.entered.v1', 'FlutterSecureStorage']);
    // Nothing left to take: the second extinction counts zero.
    expect(createLedger(storage).eraseAll()).toBe(0);
  });

  it('a body reborn keeps nothing the list names — the stars, the scars, the doors, the memory of artifacts', () => {
    const storage = keptStorage();
    storage.values.set(SEALED_KEY, '[{"id":"une-étoile"}]');
    storage.values.set('kenos.read_scars', '[{"echoId":"une-cicatrice"}]');
    storage.values.set(SALON_ANCHORS_KEY, '{"anchors":[{"id":"une-porte"}]}');
    storage.values.set(ARTIFACT_MEMORY_KEY, '{"kept":["un-poème"]}');
    const ledger = createLedger(storage);
    ledger.recordOnboarded();
    ledger.recordPact();
    ledger.markGuideSeen('eye');
    ledger.eraseAll();
    const reborn = createLedger(storage);
    expect(reborn.hasOnboarded()).toBe(false);
    expect(reborn.hasPact()).toBe(false);
    expect(reborn.hasSeenGuide('eye')).toBe(false);
    expect(reborn.stats).toEqual(emptyStats());
    expect(storage.values.has(SEALED_KEY)).toBe(false);
    expect(storage.values.has('kenos.read_scars')).toBe(false);
    expect(storage.values.has(SALON_ANCHORS_KEY)).toBe(false);
    expect(storage.values.has(ARTIFACT_MEMORY_KEY)).toBe(false);
  });
});
