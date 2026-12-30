// The portrait guard (lib/core/widgets/portrait_guard.dart): portrait is
// KENOS's posture — the ether is a held breath, not a widescreen. Wide
// viewports are WELCOMED, tablet and desktop alike; only a held phone
// lying flat (a short landscape window) meets the quiet veil asking it to
// stand back up. The web cannot lock a browser orientation: the veil
// stands in for the lock.

// app_layout.dart: phoneLandscapeMaxHeight.
export const PHONE_LANDSCAPE_MAX_HEIGHT = 480;

/** A held phone lying flat: landscape, and shorter than a phone held
 *  upright is tall. Pure. */
export function lyingFlat(width: number, height: number): boolean {
  return width > height && height < PHONE_LANDSCAPE_MAX_HEIGHT;
}

export interface PortraitVeil {
  /** Whether the veil stands. */
  standing(): boolean;
}

/** The veil over the page: whole while the phone lies flat, gone when it
 *  stands back up — at every resize, from the first one. */
export function mountPortraitVeil(root: ParentNode): PortraitVeil {
  const veil = root.querySelector<HTMLElement>('#portrait-veil');
  let standing = false;
  const apply = (): void => {
    const next = lyingFlat(window.innerWidth, window.innerHeight);
    if (next === standing) return;
    standing = next;
    if (veil !== null) veil.hidden = !standing;
    document.body.classList.toggle('is-lying-flat', standing);
  };
  apply();
  window.addEventListener('resize', apply);
  return { standing: () => standing };
}
