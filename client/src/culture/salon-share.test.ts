// The salon's share panel (salon_share_sheet.dart): the one moment the
// key exists on a screen — a barrier nothing closes but « J'AI PARTAGÉ »,
// the system sheet where the device has one and the honest clipboard
// otherwise, and the words, at the character.
import { describe, expect, it, vi, type Mock } from 'vitest';
import type { ShareHost } from '../app/share';
import type { ConstellationMeta } from './wire';
import { SALON_SHARE_WORDS, createSalonShare, salonInviteLink, salonShareBody, type SalonShareView } from './salon-share';

const KEY = '0f3a9c7e5b2d4186a9c0e7f1b3d5c7a9';

function ring(over: Partial<ConstellationMeta> = {}): ConstellationMeta {
  return { id: 'anneau', seed: { x: 0.31, y: 0.72 }, state: 'OPEN', lineCount: 0, target: 5, kind: 'POEM', curatedBy: null, createdAt: null, ...over };
}

type Sheet = NonNullable<ShareHost['share']>;

// A device's share hands: with a system sheet (a phone, a tablet), or
// the clipboard alone (a desktop).
function aDevice(sheet: boolean): { host: ShareHost; sheet: Mock<Sheet> | null; copy: Mock<() => Promise<void>> } {
  const copy = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  if (!sheet) return { host: { copy }, sheet: null, copy };
  const share = vi.fn<Sheet>().mockResolvedValue(undefined);
  return { host: { share, copy }, sheet: share, copy };
}

const ORIGIN = 'https://kenos.example';

describe('the link of a salon', () => {
  it('points where the device stands: the current origin speaks, a device that knows none gives the bare route', () => {
    expect(salonInviteLink(ORIGIN, KEY)).toBe(`${ORIGIN}/#/c/${KEY}`);
    expect(salonInviteLink('', KEY)).toBe(`/#/c/${KEY}`);
  });

  it('says what each bearer will give — a line, or a phrase of notes — and where the ring goes', () => {
    expect(salonShareBody(ring({ target: 5 }))).toBe('Ce lien est la seule clé de l’anneau.\nChaque porteur posera une ligne — jusqu’à 5.\nRefermé, le poème rejoindra l’éther :\nlisible par tous.');
    expect(salonShareBody(ring({ kind: 'MELODY', target: 7 }))).toBe('Ce lien est la seule clé de l’anneau.\nChaque porteur posera une phrase — jusqu’à 7.\nRefermé, la chanson rejoindra l’éther :\nlisible par tous.');
  });
});

describe('the words of the share panel', () => {
  it('are the Dart’s own, at the character', () => {
    expect(SALON_SHARE_WORDS).toEqual({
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
  });
});

describe('the share panel', () => {
  it('opens with the link on screen and stays: nothing resolves until « J’AI PARTAGÉ »', async () => {
    const device = aDevice(false);
    const seen: Array<SalonShareView | null> = [];
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN, onChange: (view) => seen.push(view) });
    let closed = false;
    const standing = panel.show(ring({ target: 6 }), KEY).then(() => {
      closed = true;
    });
    expect(panel.open).toBe(true);
    expect(panel.view).toEqual({ token: KEY, meta: ring({ target: 6 }), link: `${ORIGIN}/#/c/${KEY}`, linkless: false, step: 'standing' });
    await Promise.resolve();
    expect(closed).toBe(false);
    panel.acknowledge();
    await standing;
    expect(closed).toBe(true);
    expect(panel.open).toBe(false);
    expect(panel.view).toBeNull();
    expect(seen.map((view) => view?.step ?? null)).toEqual(['standing', null]);
  });

  it('is a barrier: Échap does not close it, nor a touch outside — nor a second touch, nor a third', async () => {
    const panel = createSalonShare({ host: aDevice(false).host, origin: () => '' });
    const standing = panel.show(ring(), KEY);
    for (let i = 0; i < 3; i += 1) {
      expect(panel.escape()).toBe(false);
      expect(panel.dismiss()).toBe(false);
      expect(panel.open).toBe(true);
    }
    expect(panel.view?.link).toBe(`/#/c/${KEY}`);
    // A device that knows no origin says the truth instead of sharing a broken link.
    expect(panel.view?.linkless).toBe(true);
    panel.acknowledge();
    await standing;
    expect(panel.escape()).toBe(false);
  });

  it('« COPIER »: the clipboard carries the link, and the void whispers « LIEN COPIÉ. »', async () => {
    const device = aDevice(false);
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN });
    const standing = panel.show(ring(), KEY);
    await panel.copy();
    expect(device.copy).toHaveBeenCalledWith(`${ORIGIN}/#/c/${KEY}`);
    expect(panel.view?.step).toBe('copied');
    expect(panel.open).toBe(true);
    panel.acknowledge();
    await standing;
  });

  it('a clipboard that refuses never lies about it: silence, and the link still on screen', async () => {
    const device = aDevice(false);
    device.copy.mockRejectedValue(new Error('NotAllowedError'));
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN });
    const standing = panel.show(ring(), KEY);
    await panel.copy();
    expect(panel.view).toMatchObject({ step: 'refused', link: `${ORIGIN}/#/c/${KEY}` });
    expect(panel.open).toBe(true);
    panel.acknowledge();
    await standing;
  });

  it('« PARTAGER LE LIEN » is the system sheet where the device has one', async () => {
    const device = aDevice(true);
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN });
    const standing = panel.show(ring(), KEY);
    const asking = panel.share();
    expect(panel.view?.step).toBe('sharing');
    await asking;
    expect(device.sheet).toHaveBeenCalledWith({ title: 'On t’invite en salon — KENOS', url: `${ORIGIN}/#/c/${KEY}` });
    expect(device.copy).not.toHaveBeenCalled();
    expect(panel.view?.step).toBe('shared');
    panel.acknowledge();
    await standing;
  });

  it('is the honest clipboard where the device has none — the desktop’s share', async () => {
    const device = aDevice(false);
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN });
    const standing = panel.show(ring(), KEY);
    await panel.share();
    expect(device.copy).toHaveBeenCalledWith(`${ORIGIN}/#/c/${KEY}`);
    expect(panel.view?.step).toBe('copied');
    panel.acknowledge();
    await standing;
  });

  it('a traveller who closes the system sheet copied nothing, and is told nothing', async () => {
    const device = aDevice(true);
    device.sheet?.mockRejectedValue(new DOMException('cancelled', 'AbortError'));
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN });
    const standing = panel.show(ring(), KEY);
    await panel.share();
    expect(device.copy).not.toHaveBeenCalled();
    expect(panel.view?.step).toBe('cancelled');
    expect(panel.open).toBe(true);
    panel.acknowledge();
    await standing;
  });

  it('a hand that moves twice does not ask the system sheet twice', async () => {
    const device = aDevice(true);
    const gate: { sheetGone: (() => void) | null } = { sheetGone: null };
    device.sheet?.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          gate.sheetGone = resolve;
        }),
    );
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN });
    const standing = panel.show(ring(), KEY);
    const first = panel.share();
    await panel.share();
    await panel.copy();
    expect(device.sheet).toHaveBeenCalledTimes(1);
    expect(device.copy).not.toHaveBeenCalled();
    gate.sheetGone?.();
    await first;
    expect(panel.view?.step).toBe('shared');
    panel.acknowledge();
    await standing;
  });

  it('a key just cut takes the place of the one that died — the first panel is let go by its own word', async () => {
    const panel = createSalonShare({ host: aDevice(false).host, origin: () => ORIGIN });
    const first = panel.show(ring(), KEY);
    const FRESH = '11111111111111111111111111111111';
    const second = panel.show(ring(), FRESH);
    await first;
    expect(panel.view).toMatchObject({ token: FRESH, step: 'standing' });
    panel.acknowledge();
    await second;
    expect(panel.open).toBe(false);
  });

  it('an answer that comes back after the panel closed is not listened to', async () => {
    const device = aDevice(true);
    const gate: { sheetGone: (() => void) | null } = { sheetGone: null };
    device.sheet?.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          gate.sheetGone = resolve;
        }),
    );
    const seen: Array<SalonShareView | null> = [];
    const panel = createSalonShare({ host: device.host, origin: () => ORIGIN, onChange: (view) => seen.push(view) });
    const standing = panel.show(ring(), KEY);
    const asking = panel.share();
    panel.acknowledge();
    await standing;
    gate.sheetGone?.();
    await asking;
    expect(panel.view).toBeNull();
    expect(seen.map((view) => view?.step ?? null)).toEqual(['standing', 'sharing', null]);
  });
});
