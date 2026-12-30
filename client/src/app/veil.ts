// The veils of the first journey — the Seuil, the Aube, the rings' guide,
// the Symphonie's — stand over the whole page. While one stands, the page
// behind it is inert: the keyboard and the screen reader stay on the veil,
// and its door takes the focus. The shell's bars stand above every veil and
// keep their hand; the portrait veil is a veil itself. When the last veil
// lifts, the page breathes again.

// The veils, in the order a traveller meets them.
const VEILS = ['seuil', 'aube', 'guide', 'symphony-guide'] as const;
// What never goes inert behind a veil.
const ABOVE = new Set(['kenos-splash', 'kenos-install', 'kenos-fresh', 'portrait-veil']);

// The Seuil does not hide: it is crossed (a class), and may stand again.
// The others come and go with `hidden`.
const stands = (veil: HTMLElement): boolean => !veil.hidden && !veil.classList.contains('is-crossed');

export function watchVeils(): void {
  const veils = VEILS.map((id) => document.getElementById(id)).filter((node): node is HTMLElement => node instanceof HTMLElement);
  if (veils.length === 0) return;

  const sync = (): void => {
    const veil = veils.find(stands) ?? null;
    for (const node of Array.from(document.body.children)) {
      if (!(node instanceof HTMLElement) || node.tagName === 'SCRIPT') continue;
      if (veils.includes(node) || ABOVE.has(node.id)) continue;
      node.inert = veil !== null;
    }
    // The veil's own door: the first button it shows.
    veil?.querySelector<HTMLElement>('button:not([hidden])')?.focus({ preventScroll: true });
  };

  for (const veil of veils) {
    new MutationObserver(sync).observe(veil, { attributes: true, attributeFilter: ['hidden', 'class'] });
  }
  sync();
}
