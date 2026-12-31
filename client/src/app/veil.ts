// The veils of the first journey — the Seuil, the Aube, the first sky's
// tutorial, the rings' guide, the Symphonie's — stand over the whole page. While one stands, the page
// behind it is inert: the keyboard and the screen reader stay on the veil,
// and its door takes the focus. The shell's bars stand above every veil and
// keep their hand; the portrait veil is a veil itself. When the last veil
// lifts, the page breathes again — but the touch that lifted it ends on
// the veil: its click is taken here, and never falls on what stood under.

// The veils, in the order a traveller meets them.
const VEILS = ['seuil', 'aube', 'tutorial', 'guide', 'symphony-guide'] as const;
// What never goes inert behind a veil.
const ABOVE = new Set(['kenos-splash', 'kenos-install', 'kenos-fresh', 'portrait-veil']);
// How long the lifted veil still takes its own click: a press held three
// seconds is still one press; and once the finger lifts, the click the
// browser makes of it lands inside this breath.
const LIFT_GUARD_MS = 3000;
const RELEASE_GUARD_MS = 150;

// The Seuil does not hide: it is crossed (a class), and may stand again.
// The others come and go with `hidden`.
const stands = (veil: HTMLElement): boolean => !veil.hidden && !veil.classList.contains('is-crossed');

export function watchVeils(): void {
  const veils = VEILS.map((id) => document.getElementById(id)).filter((node): node is HTMLElement => node instanceof HTMLElement);
  if (veils.length === 0) return;

  // The pointers on the page: a veil lifted while one is pressed was
  // lifted by its press (the rings' guide answers a press at once), and
  // the release will click whatever stands under the veil — seen 31/12 at
  // 412 px: the pebble under the door, and the doors of writing opened
  // alone. That click is swallowed once; nothing under the veil sees it.
  let pressed = 0;
  let guard: number | null = null;
  const take = (event: Event): void => {
    event.stopPropagation();
    event.preventDefault();
    endGuard();
  };
  const endGuard = (): void => {
    if (guard === null) return;
    window.clearTimeout(guard);
    guard = null;
    window.removeEventListener('click', take, true);
  };
  window.addEventListener('pointerdown', () => { pressed += 1; }, true);
  const releasePointer = (): void => {
    pressed = Math.max(0, pressed - 1);
    if (guard === null) return;
    window.clearTimeout(guard);
    guard = window.setTimeout(endGuard, RELEASE_GUARD_MS);
  };
  window.addEventListener('pointerup', releasePointer, true);
  window.addEventListener('pointercancel', releasePointer, true);

  let underVeil = false;
  const sync = (): void => {
    const veil = veils.find(stands) ?? null;
    for (const node of Array.from(document.body.children)) {
      if (!(node instanceof HTMLElement) || node.tagName === 'SCRIPT') continue;
      if (veils.includes(node) || ABOVE.has(node.id)) continue;
      node.inert = veil !== null;
    }
    if (underVeil && veil === null && pressed > 0) {
      endGuard();
      window.addEventListener('click', take, true);
      guard = window.setTimeout(endGuard, LIFT_GUARD_MS);
    }
    underVeil = veil !== null;
    // The veil's own door: the first button it shows.
    veil?.querySelector<HTMLElement>('button:not([hidden])')?.focus({ preventScroll: true });
  };

  for (const veil of veils) {
    new MutationObserver(sync).observe(veil, { attributes: true, attributeFilter: ['hidden', 'class'] });
  }
  sync();
}
