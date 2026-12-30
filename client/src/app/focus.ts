// The keyboard's hand (mindful_hold_star.dart): every star the eye can
// reach is a stop of the Tab key — a quiet proxy the size of its light
// — and ESPACE holds the one that has the focus, by the finger's own
// path: the charge, the beats, the drone. The sealed stars of one's own
// hand are never a stop (mhs.dart: `canRequestFocus: !isMine`). The
// product leaves the order of the stops to Flutter's traversal, which
// follows the screen; here the page reads top to bottom, left to right.
// Nothing of a star is named: a stop says only that an echo waits.

import type { Echo } from '../ether/echo';

// map_screen.dart: the live stars drawn at once — the rest wait
// off-screen.
const LIVE_STARS = 24;
// A reading line is forty pixels high: stars on it read left to right.
const LINE_PX = 40;
// The smallest stop a finger of the keyboard can find.
const MIN_STOP_PX = 22;

// Where a star sits on the screen — the sight the sky keeps per echo.
export interface StarSight {
  readonly alive: boolean;
  readonly onScreen: boolean;
  readonly sx: number;
  readonly sy: number;
  readonly radiusPx: number;
  // The box the star shares with its charge ring (parallax_math.dart,
  // starDiameter: 22 + 42 z): the stop is measured on it.
  readonly boxPx: number;
}

// The slice of the live sky the stops read — sky.ts owns the real thing.
export interface StarKeysSky {
  readonly sights: readonly StarSight[];
  readonly ether: { readonly echoes: readonly Echo[] };
}

// The ritual's keyboard hand-off — ritual.ts owns the real thing.
export interface StarKeysRitual {
  keyHoldStart(index: number): void;
  keyHoldEnd(): void;
}

export interface StarKeysInput {
  readonly host: HTMLElement;
  readonly sky: StarKeysSky;
  readonly ritual: StarKeysRitual;
}

// The Tab stops: create, refresh, and let go when the sky changes.
export interface StarKeys {
  update(active: boolean): void;
}

// A live stop kept for one sight, with its distance to the eye.
interface StarCandidate {
  index: number;
  sight: StarSight;
  d: number;
}

export function createStarKeys({ host, sky, ritual }: StarKeysInput): StarKeys {
  const proxies = new Map<number, HTMLButtonElement>(); // sight index → button
  let orderKey = '';

  function make(index: number): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'star-key';
    button.tabIndex = 0;
    button.dataset.index = String(index);
    button.setAttribute('aria-label', 'Un écho à lire — espace pour le tenir');
    // The hardware's repeat is filtered: one press, one hold.
    button.addEventListener('keydown', (event) => {
      if (event.code !== 'Space' || event.repeat) return;
      event.preventDefault();
      ritual.keyHoldStart(index);
    });
    button.addEventListener('keyup', (event) => {
      if (event.code !== 'Space') return;
      event.preventDefault();
      ritual.keyHoldEnd();
    });
    // A focus that leaves a held star lets it go.
    button.addEventListener('blur', () => ritual.keyHoldEnd());
    return button;
  }

  // The live stops: the nearest twenty-four of the stars on screen,
  // none of one's own hand.
  function live(): StarCandidate[] {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const out: StarCandidate[] = [];
    sky.sights.forEach((sight, index) => {
      const echo = sky.ether.echoes[index];
      if (echo === undefined || !sight.alive || !sight.onScreen || echo.isMine) return;
      if (sight.sx < 0 || sight.sy < 0 || sight.sx > width || sight.sy > height) return;
      out.push({ index, sight, d: Math.hypot(sight.sx - width / 2, sight.sy - height / 2) });
    });
    out.sort((a, b) => a.d - b.d);
    const kept = out.slice(0, LIVE_STARS);
    kept.sort((a, b) => Math.round(a.sight.sy / LINE_PX) - Math.round(b.sight.sy / LINE_PX) || a.sight.sx - b.sight.sx);
    return kept;
  }

  function update(active: boolean): void {
    host.hidden = !active;
    if (!active) return;
    const kept = live();
    const wanted = new Set(kept.map((item) => item.index));
    for (const [index, button] of proxies) {
      if (wanted.has(index)) continue;
      button.remove();
      proxies.delete(index);
    }
    for (const item of kept) {
      let button = proxies.get(item.index);
      if (button === undefined) {
        button = make(item.index);
        proxies.set(item.index, button);
        host.appendChild(button);
      }
      // The stop is the star's box (mindful_hold_star.dart: the focus ring
      // is Positioned.fill of the SizedBox starDiameter wide) — the charge
      // ring's own measure, two pixels out.
      const size = Math.max(MIN_STOP_PX, item.sight.boxPx);
      button.style.width = `${size.toFixed(1)}px`;
      button.style.height = `${size.toFixed(1)}px`;
      button.style.transform = `translate(${(item.sight.sx - size / 2).toFixed(1)}px, ${(item.sight.sy - size / 2).toFixed(1)}px)`;
    }
    // The order follows the screen — but a stop that holds the focus
    // is never moved under it.
    const key = kept.map((item) => item.index).join(',');
    if (key !== orderKey && !host.contains(document.activeElement)) {
      orderKey = key;
      for (const item of kept) host.appendChild(proxies.get(item.index)!);
    }
  }

  return { update };
}
