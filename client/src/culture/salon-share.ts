// LE SALON — the link shown once (salon_share_sheet.dart, V3.19), as a
// pure barrier.
//
// The sower receives the ring's only key at the drop. This panel is the
// ONE moment it exists on a screen: after « J'AI PARTAGÉ » it is never
// shown again — the void does not keep it, exactly like a reception. The
// key is precious: no accidental dismissal — only the honest « J'AI
// PARTAGÉ » closes this door. Échap does not, a touch outside does not.
//
// Sharing is the system sheet where the device has one, the honest
// clipboard otherwise (app/share.ts — the measured rule: a desktop's
// navigator.share exists and never settles). The salons were never
// translated: French, at the character, in both voices.

import { shareOrCopy, type ShareHost } from '../app/share';
import type { ConstellationMeta } from './wire';

/** Where invite links point (salonLinkOrigin → appLinkOrigin): the current origin speaks on the web; a device that knows none gives the bare route. */
export function salonInviteLink(origin: string, token: string): string {
  return origin === '' ? `/#/c/${token}` : `${origin}/#/c/${token}`;
}

export const SALON_SHARE_WORDS: Readonly<{
  name: string;
  title: string;
  linkless: string;
  shownOnce: string;
  share: string;
  copy: string;
  shared: string;
  copied: string;
  shareTitle: string;
}> = Object.freeze({
  name: 'LE SALON',
  title: 'L’anneau attend ses invités',
  linkless: 'CET APPAREIL NE CONNAÎT PAS L’ORIGINE DU LIEN —\nLA CLÉ EST LÀ, COPIABLE, MAIS LE LIEN COMPLET\nVIT SUR LE WEB.',
  shownOnce: 'CE LIEN NE SERA PLUS MONTRE ICI.\nDONNE-LE À QUI TU CHOISIS — OU GARDE-LE.',
  share: 'PARTAGER LE LIEN',
  copy: 'COPIER',
  shared: 'J’AI PARTAGÉ',
  copied: 'LIEN COPIÉ.',
  shareTitle: 'On t’invite en salon — KENOS',
});

/** What the panel says of the ring: each bearer gives a line — or a phrase of notes — until the target. */
export function salonShareBody(meta: ConstellationMeta): string {
  const song = meta.kind === 'MELODY';
  return `Ce lien est la seule clé de l’anneau.\nChaque porteur posera ${song ? 'une phrase' : 'une ligne'} — jusqu’à ${meta.target}.\nRefermé, ${song ? 'la chanson' : 'le poème'} rejoindra l’éther :\nlisible par tous.`;
}

export type SalonShareStep =
  // The panel stands, no hand moved yet.
  | 'standing'
  // The system sheet is being asked for.
  | 'sharing'
  // The system sheet carried the link.
  | 'shared'
  // The traveller closed the system sheet: nothing to copy, no word.
  | 'cancelled'
  // The clipboard carried the link.
  | 'copied'
  // The clipboard refused: silence — the link is still on screen, selectable.
  | 'refused';

export interface SalonShareView {
  readonly token: string;
  readonly meta: ConstellationMeta;
  readonly link: string;
  // The device knows no origin: the key is there, copyable, but the full link lives on the web.
  readonly linkless: boolean;
  readonly step: SalonShareStep;
}

export interface SalonShareOptions {
  readonly host: ShareHost;
  readonly origin: () => string;
  readonly onChange?: ((view: SalonShareView | null) => void) | undefined;
}

export interface SalonShare {
  readonly open: boolean;
  readonly view: SalonShareView | null;
  // The panel opens and stays: resolves when the traveller said « J'AI
  // PARTAGÉ » — the only way out. A second opening replaces the first
  // (a key just cut takes the place of the one that died).
  show(meta: ConstellationMeta, token: string): Promise<void>;
  // « PARTAGER LE LIEN »: the system sheet where the device has one, the
  // clipboard otherwise.
  share(): Promise<void>;
  // « COPIER ».
  copy(): Promise<void>;
  // « J'AI PARTAGÉ » — the door closes; the link is never shown again.
  acknowledge(): void;
  // Échap: nothing.
  escape(): false;
  // A touch outside: nothing.
  dismiss(): false;
}

export function createSalonShare({ host, origin, onChange }: SalonShareOptions): SalonShare {
  let view: SalonShareView | null = null;
  let letGo: (() => void) | null = null;
  // A hand that moves twice does not ask the ether's sheet twice.
  let busy = false;

  function settle(next: SalonShareView | null): void {
    view = next;
    onChange?.(next);
  }

  return {
    get open(): boolean {
      return view !== null;
    },
    get view(): SalonShareView | null {
      return view;
    },

    show(meta: ConstellationMeta, token: string): Promise<void> {
      // A panel already standing is let go of by its own word — it never
      // stacked under a second one.
      letGo?.();
      const link = salonInviteLink(origin(), token);
      settle({ token, meta, link, linkless: !link.startsWith('http'), step: 'standing' });
      return new Promise<void>((resolve) => {
        letGo = resolve;
      });
    },

    async share(): Promise<void> {
      const standing = view;
      if (standing === null || busy) return;
      busy = true;
      settle({ ...standing, step: 'sharing' });
      let outcome: Awaited<ReturnType<typeof shareOrCopy>>;
      try {
        outcome = await shareOrCopy(host, standing.link, SALON_SHARE_WORDS.shareTitle);
      } catch {
        // No system sheet and a clipboard that threw: silence, the link
        // is still on screen (salon_share_sheet.dart, _copy).
        outcome = 'refused';
      } finally {
        busy = false;
      }
      // The panel moved on while the system sheet stood.
      if (view === null || view.token !== standing.token) return;
      settle({ ...standing, step: outcome });
    },

    async copy(): Promise<void> {
      const standing = view;
      if (standing === null || busy) return;
      busy = true;
      let outcome: SalonShareStep = 'copied';
      try {
        await host.copy(standing.link);
      } catch {
        // The clipboard refused: silence — the link is still on screen,
        // selectable.
        outcome = 'refused';
      } finally {
        busy = false;
      }
      if (view === null || view.token !== standing.token) return;
      settle({ ...standing, step: outcome });
    },

    acknowledge(): void {
      if (view === null) return;
      settle(null);
      const resolve = letGo;
      letGo = null;
      resolve?.();
    },

    escape(): false {
      return false;
    },

    dismiss(): false {
      return false;
    },
  };
}
