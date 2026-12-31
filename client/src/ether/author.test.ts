// The author's signals (reception_controller.dart): a signal is counted
// when it lands, never when it is seen — the poll asks again and again.
// Seen live on the local stack (30/12): a signal polled between the read
// and the trace kept « Aucune trace » forever.
import { describe, expect, it, vi } from 'vitest';
import type { ReceptionOptions, SignalWaitingOptions } from '../app/hud';
import { THEMES } from '../sky/tokens';
import { createAuthor, type AuthorAudio, type AuthorHud, type AuthorSky } from './author';
import type { Echo } from './echo';
import type { MirrorSide } from './mirror';
import type { EtherRepository } from './repository';

const star: Echo = {
  id: 'e-1',
  text: null,
  theme: THEMES.TEAL,
  createdAt: 1_798_459_200_000,
  coordX: 0.5,
  coordY: 0.5,
  coordZ: 0.4,
  momentum: 1,
  parentId: null,
  isMine: true,
  excerpt: null,
  origin: '',
  media: null,
};

function rig({ onBurnedFall }: { onBurnedFall?: (echo: Echo) => void } = {}) {
  const signal = vi.fn<AuthorSky['signal']>();
  const unsignal = vi.fn<AuthorSky['unsignal']>();
  const sky: AuthorSky = { addEcho: vi.fn<AuthorSky['addEcho']>(), signal, unsignal };
  const bell = vi.fn<AuthorAudio['bell']>();
  const audio: AuthorAudio = { bell };
  const sheets: ReceptionOptions[] = [];
  const waitings: SignalWaitingOptions[] = [];
  const hud: AuthorHud = {
    mirrorOpen: false,
    openMirror: () => {},
    closeMirror: () => {},
    mirrorValue: () => ({ text: '', theme: THEMES.TEAL.wire }),
    setMirrorBusy: () => {},
    mirrorScramble: async () => {},
    restoreMirrorDraft: () => {},
    machineWhisper: () => {},
    openReception: (options) => void sheets.push(options),
    openSignalWaiting: (options) => void waitings.push(options),
  };
  const mirrorSide: MirrorSide = {
    value: () => ({ excerpt: null, origin: '', media: null }),
    reset: () => {},
    setSealing: () => {},
    escape: () => false,
  };
  const burnReception = vi.fn<EtherRepository['burnReception']>(async () => {});
  const ether: EtherRepository = {
    ensureSession: async () => {},
    fetchStarMapInSector: async () => [],
    consumeEcho: async () => null,
    sendEcho: async () => star,
    reboundEcho: async () => star,
    leaveTrace: async () => false,
    reportEcho: async () => false,
    fetchReceptions: async () => [],
    burnReception,
    fetchDoorPreview: async () => null,
    // LA BRAISE: the author neither forges nor claims — the contract grew.
    forgePassage: async () => 'ab'.repeat(16),
    claimPassage: async () => {},
  };
  const onReception = vi.fn();
  const author = createAuthor({ sky, hud, audio, ether, mirrorSide, onReception, onBurnedFall });
  const ways = { onBurn: () => {}, onLater: () => {}, onCare: () => {} };
  return { author, signal, unsignal, sheets, waitings, bell, burnReception, onReception, ways };
}

const SILENCE = 'Aucune trace. Le silence est aussi une réponse.';

describe('a signal lands once, however many times the poll repeats it', () => {
  it('the second ask is not a second arrival', () => {
    const { author, signal, onReception } = rig();
    const reception = { echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null };
    author.receive(reception);
    author.receive(reception);
    author.receive(reception);
    expect(author.waitingSignals).toBe(1);
    expect(signal).toHaveBeenCalledTimes(1);
    expect(signal).toHaveBeenCalledWith(star.id);
    expect(onReception).toHaveBeenCalledTimes(1);
  });

  it('before the trace, the silence is also an answer', () => {
    const { author, sheets, ways } = rig();
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    expect(author.viewSignal(star, ways)).toBe(true);
    expect(sheets).toHaveLength(1);
    expect(sheets[0]).toMatchObject({ trace: SILENCE, hasTrace: false, drift: '1 H 00 MIN', distance: '7.2 UA' });
  });

  // reception.dart: the distance a thought travelled — kilometres, then
  // astronomical units when it gets huge; never light-years.
  it('measures the distance as the Dart does — kilometres, then astronomical units', () => {
    const { author, sheets, ways } = rig();
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 120, reply: null });
    author.viewSignal(star, ways);
    expect(sheets[0]).toMatchObject({ drift: '2 MIN', distance: '35\u202F975\u202F095 KM' });
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 30 * 86400, reply: null });
    author.burnSignal(star);
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 30 * 86400, reply: null });
    author.viewSignal(star, ways);
    expect(sheets[1]).toMatchObject({ drift: '720 H 00 MIN', distance: '5\u202F194 UA' });
  });
});

describe('the trace that lands after the signal', () => {
  it('is learnt — without a second arrival', () => {
    const { author, signal, onReception, sheets, ways } = rig();
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: 'Je te l’ai lu deux fois.' });
    expect(author.waitingSignals).toBe(1);
    expect(signal).toHaveBeenCalledTimes(1);
    expect(onReception).toHaveBeenCalledTimes(1);
    expect(author.viewSignal(star, ways)).toBe(true);
    expect(sheets[0]).toMatchObject({ trace: 'Je te l’ai lu deux fois.', hasTrace: true });
  });

  it('follows the ether as it changes, still without a second arrival', () => {
    // The controller's own comparison (a[i].reply != b[i].reply): a changed
    // trace is taken as it comes — in practice the ether writes one, once.
    const { author, onReception, sheets, ways } = rig();
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: 'Une trace.' });
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    author.viewSignal(star, ways);
    expect(onReception).toHaveBeenCalledTimes(1);
    expect(sheets[0]).toMatchObject({ trace: SILENCE, hasTrace: false });
  });
});

describe('BRÛLER', () => {
  it('lets the signal go for good — on the device and on the ether alike', () => {
    const { author, unsignal, burnReception, sheets, waitings, ways } = rig();
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    author.burnSignal(star);
    expect(author.waitingSignals).toBe(0);
    expect(unsignal).toHaveBeenCalledWith(star.id);
    expect(burnReception).toHaveBeenCalledWith(star.id);
    // The star is still one's own sealed star: the tap still opens the
    // sheet — which now says the echo drifts again, no signal to show.
    expect(author.viewSignal(star, ways)).toBe(true);
    expect(sheets).toHaveLength(0);
    expect(waitings).toHaveLength(1);
  });

  it('is a perished star: the ether is not asked twice', async () => {
    const { author, burnReception } = rig();
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    author.burnSignal(star);
    await Promise.resolve();
    expect(burnReception).toHaveBeenCalledTimes(1);
  });

  // mindful_hold_star.dart, _onSealedTap (V3.86): the burned signal's fall
  // is fed once the sheet has returned — never for a signal left pulsing.
  it('lets the burned signal fall into the gouffre — told once, with its echo', () => {
    const onBurnedFall = vi.fn<(echo: Echo) => void>();
    const { author, ways } = rig({ onBurnedFall });
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    author.viewSignal(star, ways);
    // Seen, not burned: nothing falls.
    expect(onBurnedFall).not.toHaveBeenCalled();
    author.burnSignal(star);
    expect(onBurnedFall).toHaveBeenCalledOnce();
    expect(onBurnedFall).toHaveBeenCalledWith(star);
    // A star already let go burns nothing more.
    author.burnSignal(star);
    expect(onBurnedFall).toHaveBeenCalledOnce();
  });
});

// mindful_hold_star.dart, _onSealedTap: a deliberate tap on one's own sealed
// star opens the sheet whatever the ether said — and reception_sheet.dart,
// with no signal: « TON ÉCHO DÉRIVE ENCORE », the door back to the void.
describe('a star that never signalled', () => {
  it('opens the sheet that says the echo still drifts — with the tap\'s bell alone', () => {
    const { author, sheets, waitings, bell, ways } = rig();
    expect(author.viewSignal(star, ways)).toBe(true);
    expect(sheets).toHaveLength(0);
    expect(waitings).toHaveLength(1);
    expect(waitings[0]!.createdAtMs).toBe(star.createdAt);
    // REVENIR AU VIDE is the sheet's own door — it is PLUS TARD's.
    expect(waitings[0]!.onBack).toBe(ways.onLater);
    expect(bell.mock.calls).toEqual([['seal']]);
  });

  it('with a signal, rings the tap\'s bell then the sheet\'s own', () => {
    const { author, sheets, waitings, bell, ways } = rig();
    author.receive({ echoId: star.id, readAt: 1, driftSeconds: 3600, reply: null });
    expect(author.viewSignal(star, ways)).toBe(true);
    expect(waitings).toHaveLength(0);
    expect(sheets).toHaveLength(1);
    expect(bell.mock.calls).toEqual([['seal'], ['reveal']]);
  });
});
