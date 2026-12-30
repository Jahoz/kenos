import { describe, expect, it, vi } from 'vitest';
import { ETHER_VOICES } from '../ether/wire';
import { emptyStats, mergeStats, type GuideVeil, type UserStats } from '../stats/stats';
import { type SalonAnchor } from './anchor';
import { type BraiseBallot } from './ballot';
import { claimFailure, createClaim, type BraiseMemory, type ClaimPhase } from './claim';
import { parsePassage, type Passage } from './link';
import { openBallot, packBallot } from './pack';

// The vectors braise_test.dart claims with.
const KEY = '0123456789abcdef0123456789abcdef';
const OTHER = 'ffffffffffffffffffffffffffffffff';
const NOW = 1_760_000_000_000;

function anchor(n: number, heldSince = NOW): SalonAnchor {
  return { id: `ring-${n}`, token: `a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d${n}`, seedX: 0.5, seedY: 0.5, kind: n % 2 === 0 ? 'MELODY' : 'POEM', target: 5, heldSince };
}

// A body that remembers: every hand recorded, a real map under it.
function body(options: { onboarded?: boolean; stats?: UserStats } = {}) {
  const state = {
    onboarded: options.onboarded ?? true,
    stats: options.stats ?? emptyStats(),
    veils: new Set<GuideVeil>(),
    doors: new Map<string, SalonAnchor>(),
  };
  const calls: string[] = [];
  const memory: BraiseMemory = {
    get stats(): UserStats {
      return state.stats;
    },
    writeStats(stats: UserStats): void {
      calls.push(`writeStats ${stats.totalEchosSent}`);
      state.stats = stats;
    },
    hasOnboarded: () => state.onboarded,
    recordOnboarded(): void {
      calls.push('recordOnboarded');
      state.onboarded = true;
    },
    hasSeenGuide: (veil) => state.veils.has(veil),
    markGuideSeen(veil: GuideVeil): void {
      calls.push(`markGuideSeen ${veil}`);
      state.veils.add(veil);
    },
  };
  const doors = {
    list: (): readonly SalonAnchor[] => [...state.doors.values()],
    remember(anchorToHold: SalonAnchor): void {
      calls.push(`remember ${anchorToHold.id}`);
      state.doors.set(anchorToHold.id, anchorToHold);
    },
  };
  return { state, calls, memory, doors };
}

// The ether as fakes: the session, the claim — each decided by the test.
function ether() {
  const calls: string[] = [];
  const ensureSession = vi.fn(async (): Promise<void> => {
    calls.push('session');
  });
  const claimPassage = vi.fn(async (key: string): Promise<void> => {
    calls.push(`claim ${key}`);
  });
  return { calls, ether: { ensureSession, claimPassage } };
}

// What the page hears: every phase told, in order.
function stage() {
  const phases: ClaimPhase[] = [];
  return { phases, tell: (phase: ClaimPhase) => void phases.push(phase) };
}

async function sealed(ballot: BraiseBallot, key = KEY): Promise<string> {
  return `${key}.${await packBallot(ballot, key)}`;
}

describe('the ember’s refusals, read as states', () => {
  it('a dead link, an extinguished body, an ether too far — nothing falls through silently', () => {
    expect(claimFailure({ message: 'KENOS_PASSAGE_UNKNOWN', code: 'P0001' })).toBe('dead');
    expect(claimFailure(new Error('Exception: KENOS_BRAISE_PASSED'))).toBe('extinct');
    expect(claimFailure(new TypeError('Failed to fetch'))).toBe('unreachable');
    expect(claimFailure(new Error('KENOS_RATE_LIMIT'))).toBe('unreachable');
    expect(claimFailure(null)).toBe('unreachable');
  });
});

describe('the claim’s landing (braise_claim_screen.dart)', () => {
  it('a payload out of shape is told dead — never the sky, and the ether is never asked', async () => {
    const b = body();
    const e = ether();
    const s = stage();
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    await claim.resolve('not-hex-at-all');
    expect(s.phases).toEqual(['resolving', 'dead']);
    expect(e.calls).toEqual([]);
  });

  it('a fresh device meets the threshold first — a naked link does not vouch for the rules', async () => {
    const b = body({ onboarded: false });
    const e = ether();
    const s = stage();
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    await claim.resolve(KEY);
    expect(s.phases).toEqual(['resolving', 'threshold']);
    expect(e.calls).toEqual([]);
    // ENTRER: the Seuil is crossed on this device, and the door opens back
    // on the passage — the same payload, resolved again.
    b.state.onboarded = true;
    await claim.resolve(KEY);
    expect(s.phases).toEqual(['resolving', 'threshold', 'resolving', 'arrived']);
    expect(e.calls).toEqual(['session', `claim ${KEY}`]);
  });

  it('the sealed ballot that vouches the rules spares a fresh device the Seuil', async () => {
    const b = body({ onboarded: false });
    const e = ether();
    const s = stage();
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    await claim.resolve(await sealed({ onboarded: true, stats: emptyStats(), freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [] }));
    expect(s.phases).toEqual(['resolving', 'arrived']);
    expect(b.state.onboarded).toBe(true);
  });

  it('a ballot that cannot be opened still claims — the claim never depended on the souvenirs', async () => {
    const b = body({ onboarded: false });
    const e = ether();
    const s = stage();
    // A ballot saying the rules were crossed, under a seal the device cannot open.
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: async () => null }, s.tell);
    await claim.resolve(`${KEY}.${(await packBallot({ onboarded: true, stats: emptyStats(), freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [] }, OTHER))}`);
    // The device is fresh and nothing vouches: the rules first.
    expect(s.phases).toEqual(['resolving', 'threshold']);
  });

  it('the arrival replants the memories: the ledger merged, the three veils, the crossing, the doors upserted by id', async () => {
    const travelled: UserStats = { ...emptyStats(), totalEchosSent: 3, totalTracesLeft: 1, stardust: 6, constellationsTouched: 2, reboundCount: 2, reportsFiled: 1, wavesPlayed: 4, wavesJoined: 1, answersHeld: 3 };
    const here: UserStats = { ...emptyStats(), totalEchosSent: 2, totalReceptionsReceived: 1, stardust: 1, seenReceptions: 5 };
    const b = body({ onboarded: true, stats: here });
    // This device already holds ring-9 — an older memory of the same door.
    b.state.doors.set('ring-9', { ...anchor(9, NOW - 1000) });
    const e = ether();
    const s = stage();
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    await claim.resolve(
      await sealed({
        onboarded: true,
        stats: travelled,
        freqGuideSeen: true,
        corpseGuideSeen: false,
        eyeGuideSeen: true,
        anchors: [anchor(9), anchor(3)],
      }),
    );
    expect(s.phases).toEqual(['resolving', 'arrived']);
    expect(b.state.stats).toEqual(mergeStats(here, travelled));
    expect(b.state.stats).toMatchObject({ totalEchosSent: 5, seenReceptions: 5, constellationsTouched: 2, reboundCount: 2, reportsFiled: 1, wavesPlayed: 4 });
    expect([...b.state.veils]).toEqual(['freq', 'eye']);
    expect(b.state.onboarded).toBe(true);
    expect([...b.state.doors.keys()]).toEqual(['ring-9', 'ring-3']);
    expect(b.state.doors.get('ring-9')?.heldSince).toBe(NOW);
    expect(b.calls).toEqual(['writeStats 5', 'markGuideSeen freq', 'markGuideSeen eye', 'recordOnboarded', 'remember ring-9', 'remember ring-3']);
  });

  it('a naked link moves the identity without the souvenirs', async () => {
    const b = body();
    const e = ether();
    const s = stage();
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    await claim.resolve(KEY);
    expect(s.phases).toEqual(['resolving', 'arrived']);
    expect(b.calls).toEqual([]);
    expect(e.calls).toEqual(['session', `claim ${KEY}`]);
  });

  it('a dead ember — KENOS_PASSAGE_UNKNOWN — is mourned like an expired passage', async () => {
    const b = body();
    const e = ether();
    e.ether.claimPassage.mockRejectedValueOnce({ message: 'KENOS_PASSAGE_UNKNOWN', code: 'P0001' });
    const s = stage();
    await createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell).resolve(OTHER);
    expect(s.phases).toEqual(['resolving', 'dead']);
    expect(b.calls).toEqual([]);
  });

  it('a body that already gave its own ember receives no other — KENOS_BRAISE_PASSED', async () => {
    const b = body();
    const e = ether();
    e.ether.claimPassage.mockRejectedValueOnce(new Error('Exception: KENOS_BRAISE_PASSED'));
    const s = stage();
    await createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell).resolve(KEY);
    expect(s.phases).toEqual(['resolving', 'extinct']);
  });

  it('an ether too far is said so — and RÉESSAYER runs the resolution again', async () => {
    const b = body();
    const e = ether();
    e.ether.claimPassage.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const s = stage();
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    await claim.resolve(KEY);
    expect(s.phases).toEqual(['resolving', 'unreachable']);
    expect(claim.phase).toBe('unreachable');
    await claim.resolve(KEY);
    expect(s.phases).toEqual(['resolving', 'unreachable', 'resolving', 'arrived']);
  });

  it('a session that fails to open leads to unreachable — the Dart stayed resolving for ever', async () => {
    const b = body();
    const e = ether();
    e.ether.ensureSession.mockRejectedValueOnce(new Error('AuthRetryableFetchError'));
    const s = stage();
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    await claim.resolve(KEY);
    expect(s.phases).toEqual(['resolving', 'unreachable']);
    expect(claim.phase).toBe('unreachable');
    expect(e.ether.claimPassage).not.toHaveBeenCalled();
    expect(b.calls).toEqual([]);
  });

  it('a souvenir that fails never breaks a successful claim', async () => {
    const b = body();
    const e = ether();
    const s = stage();
    const doors = { list: b.doors.list, remember: (): never => { throw new Error('the keychain refused'); } };
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors, open: openBallot }, s.tell);
    await claim.resolve(await sealed({ onboarded: true, stats: { ...emptyStats(), totalEchosSent: 4 }, freqGuideSeen: true, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [anchor(1), anchor(2)] }));
    expect(s.phases).toEqual(['resolving', 'arrived']);
    // What landed before the failure stays landed.
    expect(b.state.stats.totalEchosSent).toBe(4);
    expect([...b.state.veils]).toEqual(['freq']);
  });

  it('runs in the Dart’s order: the shape, the ballot, the threshold, the session, the claim, the greffe, the arrival', async () => {
    const b = body();
    const e = ether();
    const s = stage();
    const opened: string[] = [];
    const open = async (packed: string, key: string): Promise<BraiseBallot | null> => {
      opened.push(`open ${key}`);
      return openBallot(packed, key);
    };
    await createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open }, s.tell).resolve(
      await sealed({ onboarded: true, stats: { ...emptyStats(), totalEchosSent: 1 }, freqGuideSeen: false, corpseGuideSeen: true, eyeGuideSeen: false, anchors: [anchor(5)] }),
    );
    expect(opened).toEqual([`open ${KEY}`]);
    expect(e.calls).toEqual(['session', `claim ${KEY}`]);
    expect(b.calls).toEqual(['writeStats 1', 'markGuideSeen corpse', 'recordOnboarded', 'remember ring-5']);
    expect(s.phases.at(-1)).toBe('arrived');
  });

  it('a resolution started later outranks the one in flight', async () => {
    const b = body();
    const e = ether();
    const s = stage();
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    e.ether.ensureSession.mockImplementationOnce(() => held);
    const claim = createClaim({ ether: e.ether, memory: b.memory, doors: b.doors, open: openBallot }, s.tell);
    const first = claim.resolve(KEY);
    await Promise.resolve();
    // The traveller walks away and the link lands again: the first answer is no longer told.
    await claim.resolve('pas-un-passage');
    expect(s.phases).toEqual(['resolving', 'resolving', 'dead']);
    release();
    await first;
    expect(s.phases).toEqual(['resolving', 'resolving', 'dead']);
    expect(claim.phase).toBe('dead');
  });
});

describe('the link the claim reads', () => {
  it('the route’s payload is the Dart’s: a key, and a ballot behind the dot', () => {
    const parsed: Passage | null = parsePassage(`${KEY}.AQID`);
    expect(parsed?.key).toBe(KEY);
    expect(parsed?.ballot).toBe('AQID');
    expect(ETHER_VOICES.passageUnknown).toBe('LA BRAISE S’EST ÉTEINTE.');
  });
});
