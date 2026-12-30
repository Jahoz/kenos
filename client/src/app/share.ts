// The share door (salon_share_sheet.dart, braise_forge_sheet.dart,
// celestial_plaque.dart): the system sheet where the device has one, the
// clipboard otherwise — the link is on screen either way, and a
// clipboard that refuses never lies about it.

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'refused';

export interface ShareHost {
  // Absent where the device has no system sheet.
  share?(data: { readonly title: string; readonly url: string }): Promise<void>;
  copy(text: string): Promise<void>;
}

export async function shareOrCopy(host: ShareHost, link: string, title: string): Promise<ShareOutcome> {
  if (host.share !== undefined) {
    try {
      await host.share({ title, url: link });
      return 'shared';
    } catch (error) {
      // The traveller closed the system sheet: nothing to copy.
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
      // Anything else (a refused permission, a desktop without a target):
      // the clipboard carries the link, honestly.
    }
  }
  try {
    await host.copy(link);
    return 'copied';
  } catch {
    return 'refused';
  }
}

export function webShareHost(): ShareHost {
  const copy = (text: string): Promise<void> => navigator.clipboard.writeText(text);
  // The system sheet belongs to a hand — a phone, a tablet. On a desktop
  // the clipboard is the honest share: a sheet that never comes would
  // leave the traveller without a word (measured: a headless Chrome where
  // navigator.share exists and never settles).
  const handed = typeof navigator.share === 'function' && (navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);
  return handed ? { share: (data) => navigator.share(data), copy } : { copy };
}
