// The reading ritual against the product's own law (mindful_hold_star.dart,
// reveal_sheet.dart, map_controller.dart): the hold charges to the ether,
// only the single winner reads, whoever came second sees the fall; the
// phoenix relaunches from where it was intercepted; the trace waits for
// the ether's word, and a refusal closes without guilt.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VerdictOptions } from './hud';
import type { KenosPulse } from './haptics';
import { COUNTDOWN_ARM_MS, burnSecondsLeft, createRitual, type Ritual, type RitualHud, type RitualPick, type RitualSky } from './ritual';
import type { Guards } from '../guards/guards';
import type { Echo, Vestige } from '../ether/echo';
import type { ConsumedEcho, EtherRepository, Reception, ReboundInput, SendEchoInput } from '../ether/repository';
import { EtherError, ETHER_VOICES } from '../ether/wire';
import type { ReadScar } from '../state/read-scars';
import { TravelRig } from '../sky/rig';
import { DURATIONS, THEMES } from '../sky/tokens';

const START = 1_798_459_200_000;

const echo: Echo = {
  id: 'e-1',
  text: null,
  theme: THEMES.TEAL,
  createdAt: START - 3_600_000,
  coordX: 0.5,
  coordY: 0.5,
  coordZ: 0.4,
  momentum: 2,
  parentId: null,
  isMine: false,
  excerpt: null,
  origin: '',
  media: null,
};

const consumed: ConsumedEcho = { text: 'Une confidence.', media: null, excerpt: null, momentum: 2, origin: 'Lille' };

// The ether, as fakes: every ask recorded, every answer decided by the test.
function fakeEther() {
  const consumeEcho = vi.fn<EtherRepository['consumeEcho']>(async () => consumed);
  const reboundEcho = vi.fn<EtherRepository['reboundEcho']>(async (input: ReboundInput): Promise<Echo> => ({
    ...echo,
    id: 'e-2',
    text: null,
    isMine: true,
    momentum: input.parentMomentum + 1,
  }));
  const leaveTrace = vi.fn<EtherRepository['leaveTrace']>(async () => true);
  const reportEcho = vi.fn<EtherRepository['reportEcho']>(async () => true);
  const sendEcho = vi.fn<EtherRepository['sendEcho']>(async (input: SendEchoInput): Promise<Echo> => ({ ...echo, id: 'e-9', isMine: true, coordX: input.coordX, coordY: input.coordY }));
  const ether: EtherRepository = {
    ensureSession: async () => {},
    fetchStarMapInSector: async () => [],
    consumeEcho,
    sendEcho,
    reboundEcho,
    leaveTrace,
    reportEcho,
    fetchReceptions: async (): Promise<Reception[]> => [],
    burnReception: async () => {},
    fetchDoorPreview: async () => null,
    // LA BRAISE: the ritual neither forges nor claims — the contract grew.
    forgePassage: async () => 'ab'.repeat(16),
    claimPassage: async () => {},
  };
  return { ether, consumeEcho, reboundEcho, leaveTrace, reportEcho };
}

// The sky, as the ritual reads it: one star under the pointer, in reach
// or beyond the field.
function fakeSky(target: Echo, inRange = true) {
  const consumedIds: string[] = [];
  const fed: { rising: boolean }[] = [];
  const pick: RitualPick = { kind: 'echo', index: 0, echo: target, inRange, signalled: target.isMine };
  const sky: RitualSky = {
    // A star at the surface: the box the Dart gives it is 22 + 42 = 64 (starDiameter).
    sights: [{ alive: true, onScreen: true, sx: 400, sy: 300, radiusPx: 11.5, boxPx: 64, world: { x: 0, y: 0.1, z: 0 } }],
    vestigeSights: [],
    bodySights: [],
    ether: { echoes: [target], vestiges: [], artifacts: [] },
    pick: () => pick,
    consume: (id) => void consumedIds.push(id),
    dissolve: () => {},
    feedHole: (_origin, _color, _wallMs, rising = false) => void fed.push({ rising }),
  };
  return { sky, consumedIds, fed };
}

// The HUD, as a stage: what it was told, and the two questions it asks.
function fakeHud() {
  const whispers: string[] = [];
  const verdicts: VerdictOptions[] = [];
  const voyages: { origin: string; drift: string; launch: string }[] = [];
  const revealed: { text: string; attachments: unknown }[] = [];
  let fate: ((verdict: boolean | null) => void) | null = null;
  let trace: ((text: string | null) => void) | null = null;
  const setCountdown = vi.fn<RitualHud['setCountdown']>();
  const holdRing = vi.fn<RitualHud['holdRing']>();
  const closeReveal = vi.fn<RitualHud['closeReveal']>();
  const hud: RitualHud = {
    openLecture: () => {},
    openReveal: ({ voyage }) => void voyages.push(voyage),
    revealText: (text) => void revealed.push({ text, attachments: null }),
    revealAttachments: (echo) => void revealed.push({ text: '', attachments: echo }),
    showFate: ({ onDecide }) => void (fate = onDecide),
    showTrace: ({ onDecide }) => void (trace = onDecide),
    showVerdict: (spec) => void verdicts.push(spec),
    machineWhisper: (text) => void whispers.push(text),
    holdRing,
    setCountdown,
    hideFate: () => {},
    hideTrace: () => {},
    closeReveal,
    closeLecture: () => {},
    closePlaque: () => {},
    closeReception: () => {},
  };
  return {
    hud,
    whispers,
    verdicts,
    voyages,
    revealed,
    closeReveal,
    setCountdown,
    holdRing,
    decideFate: (verdict: boolean | null): void => fate?.(verdict),
    decideTrace: (text: string | null): void => trace?.(text),
  };
}

const guards: Guards = { open: false, takeBack: vi.fn(), confirm: vi.fn(), choose: vi.fn() };

function rigged(target: Echo, ether: EtherRepository, reduced = false, inRange = true) {
  const sky = fakeSky(target, inRange);
  const stage = fakeHud();
  const onForget = vi.fn<(id: string) => void>();
  const onScar = vi.fn<(scar: ReadScar) => void>();
  const onRebound = vi.fn<(echo: Echo) => boolean>(() => true);
  const onRead = vi.fn<() => void>();
  const onTrace = vi.fn<() => void>();
  const onReport = vi.fn<() => void>();
  const onViewSignal = vi.fn(() => true);
  const pulse = vi.fn<(name: KenosPulse) => void>();
  const rig = new TravelRig();
  rig.x = 0.2;
  rig.y = 0.5;
  const ritual = createRitual({
    sky: sky.sky,
    hud: stage.hud,
    audio: { bell: vi.fn(), setDronePitch: vi.fn() },
    ether,
    rig,
    wantsReducedMotion: () => reduced,
    skyNowMs: () => START,
    onRebound,
    onViewSignal,
    onForget,
    onScar,
    onRead,
    onTrace,
    onReport,
    guards,
    pulse,
  });
  return { ritual, ...sky, stage, onForget, onScar, onRebound, onRead, onTrace, onReport, onViewSignal, pulse };
}

// The ether's answer lands a few microtasks later.
async function settled(): Promise<void> {
  for (let turn = 0; turn < 6; turn += 1) await Promise.resolve();
}

// The finger lands on the star, and holds it to the end.
async function held(ritual: Ritual): Promise<void> {
  expect(ritual.holdStart(400, 300)).toBe(true);
  expect(ritual.phase).toBe('holding');
  ritual.update(DURATIONS.mindfulHoldMs);
  await settled();
}

// The reading window closes: the fate is asked. The sheet's clock is the
// test's: opened at 0, armed at 700, burned at 10 700 (reveal_sheet.dart).
function burned(ritual: Ritual): void {
  expect(ritual.phase).toBe('reading');
  ritual.update(DURATIONS.burnWindowMs + COUNTDOWN_ARM_MS + 1);
  expect(ritual.phase).toBe('fate');
}

// The seconds the sheet was handed so far, to the tenth as the HUD writes them.
const tenths = (stage: ReturnType<typeof fakeHud>): number[] => stage.setCountdown.mock.calls.map(([seconds]) => Number(seconds.toFixed(1)));

const beats = (pulse: { mock: { calls: unknown[][] } }): number => pulse.mock.calls.filter(([name]) => name === 'holdBeat').length;

describe('the hold charges, then asks the ether', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
    vi.setSystemTime(START);
    vi.stubGlobal('window', { setTimeout: (handler: () => void, ms: number) => setTimeout(handler, ms), innerWidth: 1280 });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('a heartbeat every 600 ms; at the end the ether is asked, and the single winner reads', async () => {
    const { ether, consumeEcho } = fakeEther();
    const { ritual, stage, consumedIds, onRead, onForget, pulse } = rigged(echo, ether);
    expect(ritual.holdStart(400, 300)).toBe(true);
    expect(pulse).toHaveBeenCalledWith('holdStart');
    ritual.update(600);
    expect(beats(pulse)).toBe(1);
    // The charge ring (ring_painters.dart): on the star's own box two
    // pixels in — 64 → 30, never the core × 1.9 — in the echo's halo.
    expect(stage.holdRing).toHaveBeenLastCalledWith(true, 400, 300, 30, 0.2, THEMES.TEAL.halo);
    ritual.update(650);
    expect(beats(pulse)).toBe(1);
    ritual.update(1200);
    expect(beats(pulse)).toBe(2);
    ritual.update(DURATIONS.mindfulHoldMs);
    await settled();

    expect(consumeEcho).toHaveBeenCalledOnce();
    expect(consumeEcho).toHaveBeenCalledWith('e-1');
    expect(ritual.phase).toBe('reading');
    expect(pulse).toHaveBeenCalledWith('holdComplete');
    expect(pulse).toHaveBeenCalledWith('reveal');
    expect(onRead).toHaveBeenCalledOnce();
    expect(consumedIds).toEqual(['e-1']);
    // The sheet still speaks: the echo leaves the sky only once it has returned.
    expect(onForget).not.toHaveBeenCalled();
    // The echo as its reader now holds it — the shore the ether gave.
    expect(stage.revealed[1]?.attachments).toMatchObject({ text: 'Une confidence.', momentum: 2, origin: 'Lille' });
    // The voyage in three lines of its own (reveal_sheet.dart, V3.26) —
    // the intention is never named there.
    expect(stage.voyages[0]?.drift).toMatch(/^DÉRIVÉ PENDANT /);
    expect(stage.voyages[0]?.launch).toBe('LANCÉ À 0.30 A.L. DE TON ŒIL');
    expect(stage.voyages[0]?.origin).toBe('PARTI DE LILLE');
    expect(Object.values(stage.voyages[0]!).join(' ')).not.toMatch(/APAISER|CONFIER|ÉCLAIRER/);
  });

  it('whoever came second sees the star fall, and hears it', async () => {
    const { ether, consumeEcho } = fakeEther();
    consumeEcho.mockResolvedValue(null);
    const { ritual, consumedIds, fed, stage, onRead, onForget, onScar, pulse } = rigged(echo, ether);
    await held(ritual);

    expect(ritual.phase).toBe('idle');
    expect(onRead).not.toHaveBeenCalled();
    // Nothing was read here: no scar is left behind.
    expect(onScar).not.toHaveBeenCalled();
    expect(consumedIds).toEqual(['e-1']);
    expect(onForget).toHaveBeenCalledWith('e-1');
    expect(fed).toEqual([{ rising: false }]);
    expect(pulse).toHaveBeenCalledWith('intercepted');
    expect(stage.whispers).toEqual(["CET ÉCHO S'EST DISSOUS AILLEURS."]);
  });

  // read_scar_controller.dart, record — called when a consumption
  // succeeded: "the scar is pinned at the star's last orbital position".
  it('the reading leaves its scar where the star stood when the ether said yes — contentless, once', async () => {
    const { ether } = fakeEther();
    const { ritual, onScar, onForget } = rigged(echo, ether);
    await held(ritual);

    expect(ritual.phase).toBe('reading');
    expect(onScar).toHaveBeenCalledOnce();
    const scar = onScar.mock.calls[0]?.[0];
    expect(Object.keys(scar ?? {})).toEqual(['echoId', 'worldX', 'worldY', 'readAt']);
    expect(scar?.echoId).toBe('e-1');
    expect(scar?.readAt).toBe(START);
    expect(scar?.worldX).toBeGreaterThanOrEqual(0);
    expect(scar?.worldX).toBeLessThanOrEqual(1);
    expect(scar?.worldY).toBeGreaterThanOrEqual(0);
    expect(scar?.worldY).toBeLessThanOrEqual(1);
    // The window closes on its ashes: the mark was pinned at the reading, not here.
    burned(ritual);
    expect(onScar).toHaveBeenCalledOnce();
    expect(onForget).not.toHaveBeenCalled();
  });

  // map_screen.dart, _onFieldHover: the desktop's hover asks the tap's own
  // hit tests — the wanderers first, then the anchors.
  it('the world under a hovering pointer is found by the tap’s own hit tests — wanderers first, at the reach of the tap', () => {
    const { ether } = fakeEther();
    const stage = fakeHud();
    const planet = { name: 'LA LUNE', family: 'planet', onScreen: true, sx: 400, sy: 300, reach: 40, disc: 18, x: 0.3, y: 0.3 } as const;
    const wanderer = { name: 'PLUTON', family: 'wanderer', onScreen: true, sx: 404, sy: 304, reach: 30, disc: 6, x: 0.9, y: 0.1 } as const;
    const sky: RitualSky = {
      sights: [],
      vestigeSights: [],
      bodySights: [planet, wanderer],
      ether: { echoes: [], vestiges: [], artifacts: [] },
      pick: () => null,
      consume: () => {},
      dissolve: () => {},
      feedHole: () => {},
    };
    const ritual = createRitual({
      sky,
      hud: stage.hud,
      audio: { bell: vi.fn(), setDronePitch: vi.fn() },
      ether,
      rig: new TravelRig(),
      wantsReducedMotion: () => false,
      skyNowMs: () => START,
      onRebound: () => true,
      onViewSignal: () => true,
      onForget: () => {},
      guards,
      pulse: vi.fn<(name: KenosPulse) => void>(),
    });
    // The wanderer is asked first, though the planet's zone holds the point too.
    expect(ritual.hoverBody(404, 304)).toBe(wanderer);
    // At the reach of the tap itself: thirty-nine pixels out, the planet still answers.
    expect(ritual.hoverBody(439, 300)).toBe(planet);
    expect(ritual.hoverBody(441, 300)).toBeNull();
    expect(ritual.hoverBody(10, 10)).toBeNull();
    // Hovering opens nothing: the plaque is the tap's.
    expect(ritual.phase).toBe('idle');
  });

  it('a refused ask leaves the star where it drifted — the hand will come back', async () => {
    const { ether, consumeEcho } = fakeEther();
    consumeEcho.mockRejectedValue(new EtherError('rateLimit'));
    const { ritual, consumedIds, fed, stage, onForget } = rigged(echo, ether);
    await held(ritual);

    expect(ritual.phase).toBe('idle');
    expect(consumedIds).toEqual([]);
    expect(fed).toEqual([]);
    expect(onForget).not.toHaveBeenCalled();
    expect(stage.whispers).toEqual([ETHER_VOICES.rateLimit]);
    // Under « reduce animations » the fall is never played.
    expect(ritual.holdStart(400, 300)).toBe(true);
  });

  // mindful_hold_star.dart: one's own sealed star holds nothing
  // (_onPointerDown) — the gesture stays a travel toward it; only a
  // deliberate tap (_onSealedTap) consults the signal, once.
  it('one never relives one’s own thought — the hold never arms on it', async () => {
    const { ether, consumeEcho } = fakeEther();
    const { ritual, onViewSignal } = rigged({ ...echo, isMine: true }, ether);
    expect(ritual.holdStart(400, 300)).toBe(false);
    expect(ritual.phase).toBe('idle');
    ritual.update(DURATIONS.mindfulHoldMs);
    await settled();
    expect(consumeEcho).not.toHaveBeenCalled();
    expect(onViewSignal).not.toHaveBeenCalled();
  });

  it('a deliberate tap on one’s own sealed star opens the signal — once', () => {
    const { ether, consumeEcho } = fakeEther();
    const { ritual, onViewSignal, pulse } = rigged({ ...echo, isMine: true }, ether);
    ritual.tap(400, 300);
    expect(onViewSignal).toHaveBeenCalledOnce();
    expect(ritual.phase).toBe('reception');
    expect(pulse).toHaveBeenCalledWith('holdStart');
    expect(consumeEcho).not.toHaveBeenCalled();
    // While the sheet speaks, the sky does not listen.
    ritual.tap(400, 300);
    expect(onViewSignal).toHaveBeenCalledOnce();
  });

  it('the field does not matter: a sealed star beyond it answers the tap the same', () => {
    const { ether } = fakeEther();
    const { ritual, onViewSignal, stage } = rigged({ ...echo, isMine: true }, ether, false, false);
    expect(ritual.holdStart(400, 300)).toBe(false);
    ritual.tap(400, 300);
    expect(onViewSignal).toHaveBeenCalledOnce();
    expect(ritual.phase).toBe('reception');
    // The far whisper is for the readable ether, never for one's own stars.
    expect(stage.whispers).toEqual([]);
  });

  // Seen on a phone (30/12): the sealed star drifting in front of its own
  // world's disc — the tap opened the world's plaque. The star's gesture
  // is opaque (mindful_hold_star.dart): it wins over the disc behind it.
  it('a sealed star in front of a world’s disc answers the tap before the disc', () => {
    const { ether } = fakeEther();
    const stage = fakeHud();
    const planet = { name: 'LA LUNE', family: 'planet', onScreen: true, sx: 400, sy: 300, reach: 40, disc: 18, x: 0.3, y: 0.3 } as const;
    const sky: RitualSky = { ...fakeSky({ ...echo, isMine: true }).sky, bodySights: [planet] };
    const onViewSignal = vi.fn(() => true);
    const onPlaque = vi.fn();
    const ritual = createRitual({
      sky,
      hud: stage.hud,
      audio: { bell: vi.fn(), setDronePitch: vi.fn() },
      ether,
      rig: new TravelRig(),
      wantsReducedMotion: () => false,
      skyNowMs: () => START,
      onRebound: () => true,
      onViewSignal,
      onPlaque,
      onForget: () => {},
      guards,
      pulse: vi.fn<(name: KenosPulse) => void>(),
    });
    ritual.tap(400, 300);
    expect(onViewSignal).toHaveBeenCalledOnce();
    expect(onPlaque).not.toHaveBeenCalled();
    expect(ritual.phase).toBe('reception');
  });
});

describe('the fate, on the ashes', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
    vi.setSystemTime(START);
    vi.stubGlobal('window', { setTimeout: (handler: () => void, ms: number) => setTimeout(handler, ms), innerWidth: 1280 });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  // reveal_sheet.dart, initState: "Let the decryption breathe before
  // arming the countdown" — 700 ms after the sheet opens; then the window
  // burns for its whole ten seconds.
  it('the countdown arms 700 ms after the sheet opened — the whole window shows until then', async () => {
    const { ether } = fakeEther();
    const { ritual, stage } = rigged(echo, ether);
    await held(ritual);
    ritual.update(100);
    ritual.update(699);
    ritual.update(700);
    expect(tenths(stage)).toEqual([10, 10, 10]);
    // One second after the arming: a tenth a frame, as the Dart writes it.
    ritual.update(1700);
    expect(tenths(stage).at(-1)).toBe(9);
    ritual.update(1700 + 4321);
    expect(tenths(stage).at(-1)).toBe(4.7);
    // Ten seconds after the sheet opened, the window still holds its breath.
    ritual.update(DURATIONS.burnWindowMs);
    expect(ritual.phase).toBe('reading');
    expect(tenths(stage).at(-1)).toBeCloseTo(0.7, 5);
    ritual.update(DURATIONS.burnWindowMs + COUNTDOWN_ARM_MS - 1);
    expect(ritual.phase).toBe('reading');
    ritual.update(DURATIONS.burnWindowMs + COUNTDOWN_ARM_MS);
    expect(ritual.phase).toBe('fate');
    expect(tenths(stage).at(-1)).toBe(0);
  });

  it('a window held open gives its time back to the burn and to its arming alike', async () => {
    const { ether } = fakeEther();
    const { ritual, stage } = rigged(echo, ether);
    await held(ritual);
    ritual.update(1700);
    expect(tenths(stage).at(-1)).toBe(9);
    // The lines listened for two seconds.
    ritual.extendReading(2000);
    ritual.update(3700);
    expect(tenths(stage).at(-1)).toBe(9);
    expect(ritual.phase).toBe('reading');
  });

  // mindful_hold_star.dart: a back press returns the dialog while it reads
  // — no celestial event plays, and the echo is forgotten all the same.
  // Seen 30/12: Échap stood for nothing for the whole window.
  it('Échap during the reading closes the sheet, forgets the echo, and no fall plays', async () => {
    const { ether } = fakeEther();
    const { ritual, stage, fed, onForget } = rigged(echo, ether);
    await held(ritual);
    ritual.update(1700);
    expect(ritual.phase).toBe('reading');
    ritual.leave();
    expect(stage.closeReveal).toHaveBeenCalledOnce();
    expect(onForget).toHaveBeenCalledOnce();
    expect(onForget).toHaveBeenCalledWith(echo.id);
    expect(fed).toEqual([]);
    expect(ritual.phase).toBe('idle');
    // The window's end never comes for a sheet already gone.
    ritual.update(DURATIONS.burnWindowMs + COUNTDOWN_ARM_MS + 1);
    expect(ritual.phase).toBe('idle');
    expect(fed).toEqual([]);
  });

  it('the seconds left are a pure law: before the arming, the whole window', () => {
    expect(burnSecondsLeft(10_700, 700, 0)).toBe(10);
    expect(burnSecondsLeft(10_700, 700, 699)).toBe(10);
    expect(burnSecondsLeft(10_700, 700, 700)).toBe(10);
    expect(burnSecondsLeft(10_700, 700, 5700)).toBe(5);
    expect(burnSecondsLeft(10_700, 700, 10_700)).toBe(0);
    expect(burnSecondsLeft(10_700, 700, 99_999)).toBe(0);
  });

  it('the ledger hears the report the ether recorded', async () => {
    const { ether, reportEcho } = fakeEther();
    const { ritual, onReport } = rigged(echo, ether);
    await held(ritual);
    vi.mocked(guards.choose).mockResolvedValueOnce('INAPPROPRIATE');
    await ritual.report();
    await settled();
    expect(reportEcho).toHaveBeenCalledOnce();
    expect(onReport).toHaveBeenCalledOnce();
  });

  it('a report the ether already heard of is not a report counted', async () => {
    const { ether, reportEcho } = fakeEther();
    reportEcho.mockResolvedValue(false);
    const { ritual, onReport } = rigged(echo, ether);
    await held(ritual);
    vi.mocked(guards.choose).mockResolvedValueOnce('SPAM');
    await ritual.report();
    await settled();
    expect(reportEcho).toHaveBeenCalledOnce();
    expect(onReport).not.toHaveBeenCalled();
  });

  it('the phoenix relaunches from where it was intercepted, and keeps its parent’s hue', async () => {
    const { ether, reboundEcho } = fakeEther();
    const { ritual, stage, onRebound } = rigged(echo, ether);
    await held(ritual);
    burned(ritual);
    stage.decideFate(true);
    await settled();

    expect(reboundEcho).toHaveBeenCalledOnce();
    expect(reboundEcho).toHaveBeenCalledWith({ sourceId: 'e-1', parentMomentum: 2, text: 'Une confidence.', coordX: 0.5, coordY: 0.5, coordZ: 0.4 });
    expect(onRebound).toHaveBeenCalledWith(expect.objectContaining({ id: 'e-2', momentum: 3, theme: THEMES.TEAL, isMine: true }));
    expect(ritual.phase).toBe('rebounded');
    expect(stage.verdicts.at(-1)?.text).toBe('relancée vers l’éther pour un autre inconnu');
  });

  it('never lower than the comet’s floor', async () => {
    const { ether, reboundEcho } = fakeEther();
    const { ritual, stage } = rigged({ ...echo, coordZ: 0.1 }, ether);
    await held(ritual);
    burned(ritual);
    stage.decideFate(true);
    await settled();
    expect(reboundEcho).toHaveBeenCalledWith(expect.objectContaining({ coordZ: 0.3 }));
  });

  it('an ether that refuses the phoenix: told, never loud', async () => {
    const { ether, reboundEcho } = fakeEther();
    reboundEcho.mockRejectedValue(new EtherError('reboundDenied'));
    const { ritual, stage, onRebound, onForget } = rigged(echo, ether);
    await held(ritual);
    burned(ritual);
    stage.decideFate(true);
    await settled();

    expect(ritual.phase).toBe('refused');
    expect(onRebound).not.toHaveBeenCalled();
    expect(stage.verdicts.at(-1)).toMatchObject({ text: 'l’éther a refusé le rebond — repose un instant', tone: 'neutral' });
    // The verdict said, the sheet leaves — the fall rides out, the echo is forgotten.
    vi.advanceTimersByTime(1400);
    expect(stage.closeReveal).toHaveBeenCalledOnce();
    expect(onForget).toHaveBeenCalledWith('e-1');
  });

  it('the trace waits for the ether’s word', async () => {
    const { ether, leaveTrace } = fakeEther();
    const { ritual, stage, onTrace, onForget, fed } = rigged(echo, ether);
    await held(ritual);
    burned(ritual);
    stage.decideFate(false);
    expect(ritual.phase).toBe('trace');
    stage.decideTrace(' Reçu. Respiré. Merci. ');
    await settled();

    expect(leaveTrace).toHaveBeenCalledOnce();
    expect(leaveTrace).toHaveBeenCalledWith('e-1', ' Reçu. Respiré. Merci. ');
    expect(onTrace).toHaveBeenCalledOnce();
    expect(ritual.phase).toBe('sent');
    expect(stage.verdicts.at(-1)?.text).toBe('trace larguée dans le vide');

    vi.advanceTimersByTime(1600 + 550);
    expect(onForget).toHaveBeenCalledWith('e-1');
    expect(ritual.phase).toBe('idle');
    // The burn's fall, riding out with the sheet.
    expect(fed).toEqual([{ rising: false }]);
  });

  it('a trace the ether refuses closes without a word', async () => {
    const { ether, leaveTrace } = fakeEther();
    leaveTrace.mockRejectedValue(new EtherError('unreachable'));
    const { ritual, stage, onTrace, onForget } = rigged(echo, ether);
    await held(ritual);
    burned(ritual);
    stage.decideFate(false);
    stage.decideTrace('Merci.');
    await settled();

    expect(ritual.phase).toBe('idle');
    expect(onTrace).not.toHaveBeenCalled();
    expect(stage.verdicts).toEqual([]);
    expect(stage.whispers).toEqual([]);
    expect(stage.closeReveal).toHaveBeenCalledOnce();
    expect(onForget).toHaveBeenCalledWith('e-1');
  });
});

// ── Vestiges: the shard opened by a tap ────────────────────────────────
// showVestigeSheet (widgets/vestige.dart, map_screen.dart): each shard
// answers a tap — its own GestureDetector. The panel marks the read and
// carries the reliquaire's door. The page draws it; the ritual only
// stands in its lecture phase and closes it by its own hand.
describe('a shard of culture opened by a tap', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
    vi.setSystemTime(START);
    vi.stubGlobal('window', { setTimeout: (handler: () => void, ms: number) => setTimeout(handler, ms), innerWidth: 1280 });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const shard: Vestige = { id: 'v001', kind: 'CITATION', text: 'Tu es fait pour te vider.', source: 'après Rilke', x: 0.7857, y: 0.7329, at: { x: 0.7857, y: 0.7329 } };

  function riggedShard(pagePanel: boolean) {
    const { ether } = fakeEther();
    const pick: RitualPick = { kind: 'vestige', index: 0, inRange: true };
    const sky: RitualSky = {
      sights: [],
      vestigeSights: [{ onScreen: true, sx: 400, sy: 300 }],
      bodySights: [],
      ether: { echoes: [], vestiges: [shard], artifacts: [] },
      pick: () => pick,
      consume: () => {},
      dissolve: () => {},
      feedHole: () => {},
    };
    const openLecture = vi.fn<RitualHud['openLecture']>();
    const closeLecture = vi.fn<RitualHud['closeLecture']>();
    const hud: RitualHud = { ...fakeHud().hud, openLecture, closeLecture };
    const onVestigeRead = vi.fn<(id: string) => void>();
    const panel = { opened: 0, closed: 0 };
    const ritual = createRitual({
      sky,
      hud,
      audio: { bell: vi.fn(), setDronePitch: vi.fn() },
      ether,
      rig: new TravelRig(),
      wantsReducedMotion: () => false,
      skyNowMs: () => START,
      onRebound: () => true,
      onViewSignal: () => true,
      onForget: () => {},
      onVestigeRead,
      openVestige: (vestige) => {
        expect(vestige).toBe(shard);
        if (!pagePanel) return null;
        panel.opened += 1;
        return () => {
          panel.closed += 1;
        };
      },
      guards,
      pulse: vi.fn<(name: KenosPulse) => void>(),
    });
    return { ritual, openLecture, closeLecture, onVestigeRead, panel };
  }

  // Seen 30/12: the press on a shard armed the mindful hold, the release
  // emptied it — and no tap ever reached the shard. Three seconds were
  // the only door, where the product asks one touch.
  it('a press on a shard arms nothing — its release in place is the tap', () => {
    const { ritual, panel } = riggedShard(true);
    expect(ritual.holdStart(400, 300)).toBe(false);
    expect(ritual.phase).toBe('idle');
    expect(panel).toEqual({ opened: 0, closed: 0 });
    ritual.tap(400, 300);
    expect(ritual.phase).toBe('lecture');
    expect(panel).toEqual({ opened: 1, closed: 0 });
  });

  it('the page’s panel opens with the shard, and only its own hand closes it', () => {
    const { ritual, openLecture, closeLecture, onVestigeRead, panel } = riggedShard(true);
    ritual.tap(400, 300);
    expect(ritual.phase).toBe('lecture');
    expect(panel).toEqual({ opened: 1, closed: 0 });
    // The HUD's sheet stays out of it — the page's panel marks the read.
    expect(openLecture).not.toHaveBeenCalled();
    expect(closeLecture).not.toHaveBeenCalled();
    expect(onVestigeRead).not.toHaveBeenCalled();
    // The sheet's click, or Échap: the ritual closes what it opened.
    ritual.closeLecture();
    expect(ritual.phase).toBe('idle');
    expect(panel).toEqual({ opened: 1, closed: 1 });
    expect(closeLecture).not.toHaveBeenCalled();
    // Closed once, closed for good: a second call touches nothing.
    ritual.closeLecture();
    expect(panel).toEqual({ opened: 1, closed: 1 });
  });

  it('without the page’s panel, the HUD’s sheet speaks and the shard is marked read', () => {
    const { ritual, openLecture, closeLecture, onVestigeRead } = riggedShard(false);
    ritual.tap(400, 300);
    expect(ritual.phase).toBe('lecture');
    expect(onVestigeRead).toHaveBeenCalledOnce();
    expect(onVestigeRead).toHaveBeenCalledWith('v001');
    expect(openLecture).toHaveBeenCalledOnce();
    expect(openLecture).toHaveBeenCalledWith({ kind: 'VESTIGE — CITATION', text: 'Tu es fait pour te vider.', source: 'après Rilke', note: 'CECI NE BRÛLE PAS — IL REVIENDRA' });
    ritual.closeLecture();
    expect(ritual.phase).toBe('idle');
    expect(closeLecture).toHaveBeenCalledOnce();
  });

  // A shard is public culture, not a confidence: the product opens it
  // with a tap (map_screen.dart). The hold stays as a second door.
  it('a tap opens the shard through the page’s panel', () => {
    const { ritual, panel, openLecture } = riggedShard(true);
    ritual.tap(400, 300);
    expect(ritual.phase).toBe('lecture');
    expect(panel).toEqual({ opened: 1, closed: 0 });
    expect(openLecture).not.toHaveBeenCalled();
  });

  it('a tap without the page’s panel hands the shard to the HUD’s sheet, marked read', () => {
    const { ritual, openLecture, onVestigeRead } = riggedShard(false);
    ritual.tap(400, 300);
    expect(ritual.phase).toBe('lecture');
    expect(openLecture).toHaveBeenCalledOnce();
    expect(onVestigeRead).toHaveBeenCalledWith('v001');
  });
});
