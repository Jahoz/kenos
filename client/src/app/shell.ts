// The shell's own words (web/index.html, V3.44–V3.94): the branded first
// paint, the invitation to install, the whisper that the ether was
// redeployed under a long-lived tab. The page carries no inline script and
// no inline style — its CSP admits none — so the static parts live in
// index.html and styles.css, and the decisions live here.
//
// The app tells the page two words (lib/core/utils/shell_word_web.dart):
// "the accord waits" — the bar steps aside and holds; "the traveller
// entered" — the bar may speak. They travel as the window events the
// Flutter page already heard, on the keys it already wrote: a traveller
// who silenced the bar under the Flutter shell stays silent here.

import { dress } from './naked';

export type ShellWord = 'kenos-accord-waiting' | 'kenos-entered';

/** The page's word, told to whoever listens — the install bar does. */
export function tellShell(word: ShellWord): void {
  window.dispatchEvent(new CustomEvent(word));
}

// ── The veil ──────────────────────────────────────────────────────────

// web/index.html: 650 ms after the fade begins, the veil leaves the page.
export const SPLASH_GONE_MS = 650;

function mountSplash(root: ParentNode): () => void {
  const splash = root.querySelector<HTMLElement>('#kenos-splash');
  if (splash === null) return (): void => undefined;
  let gone = false;
  const ready = (): void => {
    if (gone) return;
    gone = true;
    splash.classList.add('is-away');
    window.setTimeout(() => splash.remove(), SPLASH_GONE_MS);
    window.removeEventListener('pointerdown', ready);
  };
  // Safety net: if the first frame never comes, the first touch still
  // clears the way (the CSS veil has its own clock, styles.css).
  window.addEventListener('pointerdown', ready);
  return ready;
}

// ── The invitation to install ─────────────────────────────────────────

// Browsers rarely surface the PWA prompt (Chrome shows its banner twice,
// then never fires the event again; iOS Safari never does). V3.65 — the
// bar is AUTONOMOUS. V3.94 — the bar WAITS FOR THE ENTRY: the schedule
// decides WHEN it is due, the entry decides WHETHER it may speak.
export const INSTALL_DISMISSED_KEY = 'kenos.install.dismissed.v2';
export const INSTALL_ENTERED_KEY = 'kenos.install.entered.v1';
// web/index.html: the reveal waits 2.5 s, the manual path is due at 6 s.
export const INSTALL_REVEAL_MS = 2500;
export const INSTALL_FALLBACK_MS = 6000;

export type InstallEvent = 'schedule' | 'entered' | 'accord' | 'dismiss' | 'reveal';

export interface InstallState {
  /** A traveller entered on this device (kenos.install.entered.v1). */
  readonly entered: boolean;
  /** The accord waits on the door: the bar holds. */
  readonly accord: boolean;
  /** Today's schedule said "time to show". */
  readonly due: boolean;
  /** Closed once — never again (kenos.install.dismissed.v2). */
  readonly dismissed: boolean;
  /** The 2.5 s before speaking is running. */
  readonly waiting: boolean;
  readonly shown: boolean;
}

export const INSTALL_QUIET: InstallState = Object.freeze({
  entered: false,
  accord: false,
  due: false,
  dismissed: false,
  waiting: false,
  shown: false,
});

function maySpeak(state: InstallState): boolean {
  return !state.dismissed && state.due && state.entered && !state.accord;
}

function arming(state: InstallState): InstallState {
  return state.waiting || !maySpeak(state) ? state : { ...state, waiting: true };
}

/** The bar's law, pure: an event, the state that follows — the same
 *  state when the word was already the law. */
export function installStep(state: InstallState, event: InstallEvent): InstallState {
  switch (event) {
    case 'schedule':
      return state.due ? state : arming({ ...state, due: true });
    case 'entered':
      // Already in, no accord waiting: nothing changed — today's
      // schedule stands.
      if (state.entered && !state.accord) return state;
      return arming({ ...state, entered: true, accord: false });
    case 'accord':
      // The bar steps aside and holds: a shown bar hides, a running clock stops.
      if (state.accord && !state.waiting && !state.shown) return state;
      return { ...state, accord: true, waiting: false, shown: false };
    case 'dismiss':
      if (state.dismissed && !state.waiting && !state.shown) return state;
      return { ...state, dismissed: true, waiting: false, shown: false };
    case 'reveal': {
      if (!state.waiting) return state;
      return { ...state, waiting: false, shown: !state.dismissed && state.entered && !state.accord };
    }
  }
}

export interface InstallWords {
  readonly hint: string;
  readonly go: string;
}

export const INSTALL_WORDS = Object.freeze({
  ios: 'iPHONE / iPAD : PARTAGER → « SUR L\'ÉCRAN D\'ACCUEIL »',
  offline: 'HORS LIGNE, PLEIN ÉCRAN, SANS NAVIGATEUR',
  menu: 'MENU ⋮ → « INSTALLER L\'APPLICATION »',
  goInstall: 'INSTALLER',
  goUnderstood: 'COMPRIS',
});

/** The honest path for this device: iOS never offers the prompt, Chrome's
 *  ⋮ menu always carries the door when its banner was shrugged at. */
export function installWords(ios: boolean, promptHeld: boolean): InstallWords {
  if (ios) return { hint: INSTALL_WORDS.ios, go: INSTALL_WORDS.goUnderstood };
  if (promptHeld) return { hint: INSTALL_WORDS.offline, go: INSTALL_WORDS.goInstall };
  return { hint: INSTALL_WORDS.menu, go: INSTALL_WORDS.goUnderstood };
}

/** web/index.html: an iPad reports a Mac — until it is touched. */
export function isIos(userAgent: string, platform: string, maxTouchPoints: number): boolean {
  return /iphone|ipad|ipod/i.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1);
}

// The browser's install prompt (the DOM lib does not type it).
interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

function holdsPrompt(event: Event): event is InstallPrompt {
  return 'prompt' in event && typeof event.prompt === 'function';
}

function mountInstall(root: ParentNode, host: ShellHost): void {
  const bar = root.querySelector<HTMLElement>('#kenos-install');
  const hint = root.querySelector<HTMLElement>('#kenos-install-hint');
  const go = root.querySelector<HTMLButtonElement>('#kenos-install-go');
  const no = root.querySelector<HTMLButtonElement>('#kenos-install-no');
  if (bar === null || hint === null || go === null || no === null) return;
  // Dismissed once, or already living on the home screen: never a word.
  if (host.dismissedAlready || host.standalone) return;
  watchShellBar(bar);

  let state: InstallState = { ...INSTALL_QUIET, entered: host.enteredAlready };
  let timer: number | null = null;
  let prompt: InstallPrompt | null = null;

  const say = (words: InstallWords): void => {
    // The Chrome menu's « ⋮ » is dressed (app/naked.ts): the bar speaks in
    // Space Mono, which carries no such sign.
    dress(hint, words.hint);
    go.textContent = words.go;
  };
  const step = (event: InstallEvent): void => {
    const before = state;
    state = installStep(state, event);
    if (state === before) return;
    bar.hidden = !state.shown;
    // The 2.5 s reveal: one clock at a time; a step aside disarms it.
    if (!state.waiting && timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    } else if (state.waiting && !before.waiting && timer === null) {
      timer = window.setTimeout(() => {
        timer = null;
        step('reveal');
      }, INSTALL_REVEAL_MS);
    }
    if (state.entered && !before.entered) host.remember(INSTALL_ENTERED_KEY, '1');
    if (state.dismissed && !before.dismissed) host.remember(INSTALL_DISMISSED_KEY, '1');
  };

  say(installWords(host.ios, false));
  no.addEventListener('click', () => step('dismiss'));
  go.addEventListener('click', () => {
    // Preferred path: the browser hands its prompt; then the bar closes.
    if (!host.ios && prompt !== null) void prompt.prompt();
    step('dismiss');
  });
  window.addEventListener('kenos-accord-waiting', () => step('accord'));
  window.addEventListener('kenos-entered', () => step('entered'));
  window.addEventListener('beforeinstallprompt', (event: Event) => {
    if (!holdsPrompt(event)) return;
    event.preventDefault();
    prompt = event;
    say(installWords(false, true));
  });
  if (host.ios) {
    step('schedule');
    return;
  }
  // The quota is burned on most tablets — the event never fires again.
  // The manual path is offered anyway, on the same schedule.
  window.setTimeout(() => {
    if (prompt === null) say(installWords(false, false));
    step('schedule');
  }, INSTALL_FALLBACK_MS);
}

// ── The whisper of a fresher ether ────────────────────────────────────

// web/index.html: the first check waits 4 s after the load.
export const FRESH_FIRST_CHECK_MS = 4000;

/** The bundle the served document would run: its module script's address,
 *  read structurally — the page is parsed inert (DOMParser runs nothing in
 *  it), and its relative src is resolved against the page's own address.
 *  Null when the document names none (a dev server). */
export function servedBundle(html: string, page: { readonly href: string }): string | null {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const src = doc.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null;
  return src === null ? null : new URL(src, page.href).href;
}

/** A fresher bundle is served than the one this page runs: its address.
 *  Null on any doubt — the whisper is never a false alarm. The Flutter
 *  shell heard it from its service worker; this page has none (V4 is
 *  served whole each time), so it asks the host what it serves now. */
export function fresherBundle(served: string | null, runningUrl: string): string | null {
  if (served === null || served === runningUrl) return null;
  return served;
}

/** The reload keeps the address bar's door (the hash route) and busts the
 *  cached page — the same origin as the page, by construction: the target
 *  is the page's own parsed address, its search replaced, never a string
 *  spelled back from its parts. */
export function freshUrl(href: string, now: number): string {
  const target = new URL(href);
  target.search = `?fresh=${now}`;
  return target.href;
}

function mountFresh(root: ParentNode, host: ShellHost): void {
  const bar = root.querySelector<HTMLElement>('#kenos-fresh');
  const go = root.querySelector<HTMLButtonElement>('#kenos-fresh-go');
  const no = root.querySelector<HTMLButtonElement>('#kenos-fresh-no');
  if (bar === null || go === null || no === null) return;
  watchShellBar(bar);
  // Said once per page: reloaded, or closed.
  let settled = false;
  const check = (): void => {
    if (settled) return;
    host
      .fetchServedHtml()
      .then((html) => {
        if (settled || html === null) return;
        if (fresherBundle(servedBundle(html, window.location), host.runningBundle) !== null) bar.hidden = false;
      })
      .catch(() => undefined);
  };
  go.addEventListener('click', () => {
    settled = true;
    host.reload(freshUrl(window.location.href, Date.now()));
  });
  no.addEventListener('click', () => {
    settled = true;
    bar.hidden = true;
  });
  window.setTimeout(check, FRESH_FIRST_CHECK_MS);
  // Coming back to the sky: the ether may have been redeployed meanwhile.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}

// ── The bars' height ─────────────────────────────────────────────────

// A bar takes the foot of the sky. Whatever stands there — the
// Symphonie's desk, a sheet — reads the tallest bar shown from one custom
// property the shell keeps true (styles.css: `--kenos-bar-h`, 0px when
// none stands), instead of guessing a number or measuring each frame.
const BAR_HEIGHT_PROPERTY = '--kenos-bar-h';
const shellBars: HTMLElement[] = [];

function syncShellBarHeight(): void {
  let tallest = 0;
  for (const bar of shellBars) {
    if (!bar.hidden) tallest = Math.max(tallest, bar.offsetHeight);
  }
  document.documentElement.style.setProperty(BAR_HEIGHT_PROPERTY, `${tallest}px`);
}

/** The bar's height is declared to the page whenever it shows, hides or resizes. */
function watchShellBar(bar: HTMLElement): void {
  shellBars.push(bar);
  new ResizeObserver(syncShellBarHeight).observe(bar);
}

// ── The mount ─────────────────────────────────────────────────────────

export interface ShellHost {
  /** Already living on the home screen: no bar speaks of installing. */
  readonly standalone: boolean;
  readonly ios: boolean;
  /** The keys the Flutter page wrote, on the same origin, read as they stand. */
  readonly dismissedAlready: boolean;
  readonly enteredAlready: boolean;
  /** The bundle this page runs (import.meta.url). */
  readonly runningBundle: string;
  /** A key remembered in plain sight — none of them is a secret. */
  remember(key: string, value: string): void;
  /** The document the host serves now, or null when it cannot be known. */
  fetchServedHtml(): Promise<string | null>;
  reload(url: string): void;
}

export interface Shell {
  /** The sky drew its first frame: the branded veil leaves. */
  ready(): void;
}

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    // A storage refused (private mode): today is this device's first day.
    return false;
  }
}

/** The page itself as the shell's host. */
export function webShellHost(): ShellHost {
  return {
    standalone: window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true),
    ios: isIos(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
    dismissedAlready: readFlag(INSTALL_DISMISSED_KEY),
    enteredAlready: readFlag(INSTALL_ENTERED_KEY),
    runningBundle: import.meta.url,
    remember(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Not remembered: the bar will ask again, another day.
      }
    },
    // The document's own directory, as a literal: the same origin as the
    // page by construction — no address is ever built from what the bar
    // reads — and asked whole (no-store), so a redeploy is seen at once.
    async fetchServedHtml() {
      const response = await window.fetch('./', { cache: 'no-store' });
      return response.ok ? await response.text() : null;
    },
    reload(url) {
      window.location.assign(url);
    },
  };
}

export function mountShell(root: ParentNode, host: ShellHost): Shell {
  const ready = mountSplash(root);
  mountInstall(root, host);
  mountFresh(root, host);
  return { ready };
}
