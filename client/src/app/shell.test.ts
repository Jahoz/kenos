// The shell's law against the Flutter page's (web/index.html, V3.44–V3.94).
import { describe, expect, it, vi } from 'vitest';
import { INSTALL_QUIET, INSTALL_WORDS, fresherBundle, freshUrl, installStep, installWords, isIos, tellShell } from './shell';

// A traveller this page has already seen enter (kenos.install.entered.v1).
const entered = { ...INSTALL_QUIET, entered: true };

describe('the invitation to install', () => {
  it('the schedule alone speaks nothing — the entry decides whether the bar may speak', () => {
    const due = installStep(INSTALL_QUIET, 'schedule');
    expect(due).toMatchObject({ due: true, waiting: false, shown: false });
    // Nothing is armed: a reveal said into the void changes nothing.
    expect(installStep(due, 'reveal')).toBe(due);
    // The schedule said twice: still the same day.
    expect(installStep(due, 'schedule')).toBe(due);
  });

  it('a traveller this page has already seen enter keeps the schedule — the bar speaks 2.5 s after it', () => {
    const waiting = installStep(entered, 'schedule');
    expect(waiting).toMatchObject({ waiting: true, shown: false });
    expect(installStep(waiting, 'reveal')).toMatchObject({ waiting: false, shown: true });
  });

  it('a first visit: the entry arms the same wait — the bar never lands before any gesture', () => {
    const due = installStep(INSTALL_QUIET, 'schedule');
    expect(due.waiting).toBe(false);
    const waiting = installStep(due, 'entered');
    expect(waiting).toMatchObject({ entered: true, waiting: true, shown: false });
    expect(installStep(waiting, 'reveal').shown).toBe(true);
  });

  it('the accord waiting steps the bar aside and holds it — even once it spoke', () => {
    const shown = installStep(installStep(entered, 'schedule'), 'reveal');
    expect(shown.shown).toBe(true);
    const holding = installStep(shown, 'accord');
    expect(holding).toMatchObject({ accord: true, shown: false, waiting: false });
    // Held: neither the schedule nor a reveal moves it.
    expect(installStep(installStep(holding, 'schedule'), 'reveal')).toMatchObject({ waiting: false, shown: false });
    // A wait disarmed in time: the accord arrives before the 2.5 s are up.
    const steppedAside = installStep(installStep(entered, 'schedule'), 'accord');
    expect(steppedAside).toMatchObject({ waiting: false, shown: false });
    // Said again while it already holds: nothing changes.
    expect(installStep(steppedAside, 'accord')).toBe(steppedAside);
  });

  it("the accord's button crossed — entered: the bar may speak again", () => {
    const holding = installStep(installStep(entered, 'schedule'), 'accord');
    const waiting = installStep(holding, 'entered');
    expect(waiting).toMatchObject({ entered: true, accord: false, waiting: true });
    expect(installStep(waiting, 'reveal').shown).toBe(true);
  });

  it('already in, no accord waiting: the entry said again changes nothing — today’s schedule stands', () => {
    expect(installStep(entered, 'entered')).toBe(entered);
    const due = installStep(entered, 'schedule');
    expect(installStep(due, 'entered')).toBe(due);
  });

  it('closed once, never again — whatever the schedule, the entry or the accord say', () => {
    const closed = installStep(entered, 'dismiss');
    expect(closed).toMatchObject({ dismissed: true, shown: false });
    expect(installStep(installStep(closed, 'schedule'), 'entered')).toMatchObject({ waiting: false, shown: false });
    expect(installStep(installStep(closed, 'accord'), 'entered')).toMatchObject({ waiting: false, shown: false });
    expect(installStep(closed, 'dismiss')).toBe(closed);
    // Closed while the 2.5 s were running: the clock stops too.
    expect(installStep(installStep(entered, 'schedule'), 'dismiss')).toMatchObject({ waiting: false, shown: false });
  });
});

describe('the honest path', () => {
  it('iOS never offers the prompt: Share, then the home screen — the button only understands', () => {
    expect(installWords(true, false)).toEqual({ hint: INSTALL_WORDS.ios, go: 'COMPRIS' });
    expect(installWords(true, true)).toEqual({ hint: INSTALL_WORDS.ios, go: 'COMPRIS' });
  });

  it('a browser that hands its prompt: INSTALLER', () => {
    expect(installWords(false, true)).toEqual({ hint: 'HORS LIGNE, PLEIN ÉCRAN, SANS NAVIGATEUR', go: 'INSTALLER' });
  });

  it('the quota burned: the ⋮ menu always carries the door', () => {
    expect(installWords(false, false)).toEqual({ hint: INSTALL_WORDS.menu, go: 'COMPRIS' });
  });

  it('an iPhone says so; an iPad reports a Mac — until it is touched; a Mac stays a Mac', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'iPhone', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', 'MacIntel', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', 'MacIntel', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 15; SM-S916B)', 'Linux armv81', 5)).toBe(false);
  });
});

describe('the whisper of a fresher ether', () => {
  it('the same bundle served: silence — and silence on any doubt', () => {
    expect(fresherBundle('https://kenos.example/assets/index-AAAA.js', 'https://kenos.example/assets/index-AAAA.js')).toBeNull();
    expect(fresherBundle(null, 'https://kenos.example/assets/index-AAAA.js')).toBeNull();
  });

  it('a fresher bundle served than the one this page runs: its address is told', () => {
    expect(fresherBundle('https://kenos.example/assets/index-BBBB.js', 'https://kenos.example/assets/index-AAAA.js')).toBe(
      'https://kenos.example/assets/index-BBBB.js',
    );
  });

  it('the reload keeps the address bar’s door and busts the cache', () => {
    expect(freshUrl('https://kenos.example/#/c/0123456789abcdef0123456789abcdef', 1234)).toBe(
      'https://kenos.example/?fresh=1234#/c/0123456789abcdef0123456789abcdef',
    );
    expect(freshUrl('https://kenos.example/?fresh=1#/mirror', 9)).toBe('https://kenos.example/?fresh=9#/mirror');
  });

  it('the target is the page’s own parsed address: never another origin, whatever its path', () => {
    expect(freshUrl('https://kenos.example//elsewhere.test/x', 1)).toBe('https://kenos.example//elsewhere.test/x?fresh=1');
    expect(freshUrl('https://kenos.example/kenos/', 1)).toBe('https://kenos.example/kenos/?fresh=1');
  });
});

describe('the page’s word', () => {
  it('the page hears the word the app tells — the two words the Flutter page already knew', () => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal('window', { dispatchEvent });
    try {
      tellShell('kenos-accord-waiting');
      tellShell('kenos-entered');
      expect(dispatchEvent.mock.calls.map(([event]) => event.type)).toEqual(['kenos-accord-waiting', 'kenos-entered']);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
