import { describe, expect, it, vi } from 'vitest';
import { ETHER_VOICES } from '../ether/wire';
import { emptyStats, type GuideVeil, type UserStats } from '../stats/stats';
import { ANCHOR_TTL_MS, type BraiseDoors, type SalonAnchor } from './anchor';
import { type BraiseMemory } from './claim';
import { forgeTheEmber, playTheForge } from './forge';
import { forgeLink } from './link';
import { openBallot } from './pack';

const KEY = 'ab'.repeat(16);
const NOW = 1_760_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

function door(n: number, heldSince: number): SalonAnchor {
  return { id: `ring-${n}`, token: `a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d${n}`, seedX: 0.5, seedY: 0.4 + n * 0.01, kind: 'POEM', target: 5, heldSince };
}

// A body that remembers, and a record of what was sealed.
function body(stats: Partial<UserStats> = {}, veils: GuideVeil[] = [], held: SalonAnchor[] = []) {
  const calls: string[] = [];
  let sealed: { ballot: unknown; key: string } | null = null;
  const memory: BraiseMemory = {
    stats: { ...emptyStats(), ...stats },
    writeStats: () => undefined,
    hasOnboarded: () => true,
    recordOnboarded: () => undefined,
    hasSeenGuide: (veil) => veils.includes(veil),
    markGuideSeen: () => undefined,
  };
  const doors: BraiseDoors = {
    list: () => held,
    remember: () => undefined,
  };
  const forgePassage = vi.fn(async (): Promise<string> => {
    calls.push('forge');
    return KEY;
  });
  const pack = vi.fn(async (ballot: unknown, key: string): Promise<string> => {
    calls.push('pack');
    sealed = { ballot, key };
    return 'cGacked';
  });
  return { calls, memory, doors, forgePassage, pack, sealed: () => sealed };
}

describe('the forge (impact_screen.dart, _forge)', () => {
  it('the ether mints the key BEFORE anything is sealed — an ether that refuses leaves no link to show', async () => {
    const b = body();
    const outcome = await forgeTheEmber({ ether: { forgePassage: b.forgePassage }, memory: b.memory, doors: b.doors, origin: 'https://kenos.example', now: () => NOW, pack: b.pack });
    expect(b.calls).toEqual(['forge', 'pack']);
    expect(outcome).toEqual({ kind: 'forged', link: `https://kenos.example/#/pass/${KEY}.cGacked` });
    expect(b.sealed()?.key).toBe(KEY);
  });

  it('the ballot carries what the body remembers — onboarded true, the ledger, the three veils', async () => {
    const stats: UserStats = { ...emptyStats(), totalEchosSent: 4, readCount: 2, reboundCount: 1, wavesPlayed: 3 };
    const b = body(stats, ['freq', 'eye'], [door(1, NOW - DAY)]);
    await forgeTheEmber({ ether: { forgePassage: b.forgePassage }, memory: b.memory, doors: b.doors, origin: '', now: () => NOW, pack: b.pack });
    expect(b.sealed()?.ballot).toEqual({ onboarded: true, stats, freqGuideSeen: true, corpseGuideSeen: false, eyeGuideSeen: true, anchors: [door(1, NOW - DAY)] });
  });

  it('the doors that travel are alive at this very moment, the oldest first, eight at most', async () => {
    const held = [door(9, NOW - 1000), door(1, NOW - 6 * DAY), door(2, NOW - 5 * DAY), door(3, NOW - 4 * DAY), door(4, NOW - 3 * DAY), door(5, NOW - 2 * DAY), door(6, NOW - DAY), door(7, NOW - 3600_000), door(8, NOW - ANCHOR_TTL_MS + 1), door(10, NOW - ANCHOR_TTL_MS), door(11, NOW - 8 * DAY)];
    const b = body({}, [], held);
    await forgeTheEmber({ ether: { forgePassage: b.forgePassage }, memory: b.memory, doors: b.doors, origin: '', now: () => NOW, pack: b.pack });
    const anchors = (b.sealed()?.ballot as { anchors: SalonAnchor[] }).anchors;
    // ring-8 is the elder by a millisecond short of seven days and comes first; ring-1..7 follow; ring-9 — the newest — is ninth and stays; ring-10 died on the line.
    expect(anchors.map((anchor) => anchor.id)).toEqual(['ring-8', 'ring-1', 'ring-2', 'ring-3', 'ring-4', 'ring-5', 'ring-6', 'ring-7']);
  });

  it('a door older than seven days stays home', async () => {
    const b = body({}, [], [door(1, NOW - 7 * DAY), door(2, NOW - (7 * DAY - 1))]);
    await forgeTheEmber({ ether: { forgePassage: b.forgePassage }, memory: b.memory, doors: b.doors, origin: '', now: () => NOW, pack: b.pack });
    expect((b.sealed()?.ballot as { anchors: SalonAnchor[] }).anchors.map((anchor) => anchor.id)).toEqual(['ring-2']);
  });

  it('the link points where the device does — whole with an origin, relative without one', async () => {
    const b = body();
    const withOrigin = await forgeTheEmber({ ether: { forgePassage: b.forgePassage }, memory: b.memory, doors: b.doors, origin: 'https://kenos.example', pack: b.pack });
    const without = await forgeTheEmber({ ether: { forgePassage: b.forgePassage }, memory: b.memory, doors: b.doors, origin: '', pack: b.pack });
    expect(withOrigin).toEqual({ kind: 'forged', link: forgeLink('https://kenos.example', KEY, 'cGacked') });
    expect(without).toEqual({ kind: 'forged', link: `/#/pass/${KEY}.cGacked` });
  });

  it('the real seal: the forged link is a passage the claim reads, and its ballot opens under the key', async () => {
    const b = body({ totalEchosSent: 2 }, ['corpse']);
    const outcome = await forgeTheEmber({ ether: { forgePassage: b.forgePassage }, memory: b.memory, doors: b.doors, origin: 'https://kenos.example', now: () => NOW });
    if (outcome.kind !== 'forged') throw new Error('The ether minted no ember.');
    const payload = outcome.link.split('/pass/')[1] ?? '';
    const dot = payload.indexOf('.');
    const key = payload.slice(0, dot);
    const back = await openBallot(payload.slice(dot + 1), key);
    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(back).toMatchObject({ onboarded: true, corpseGuideSeen: true });
    expect(back?.stats.totalEchosSent).toBe(2);
    expect(b.pack).not.toHaveBeenCalled();
  });

  it('a body that already transmitted is answered passed — the ether’s KENOS_BRAISE_PASSED', async () => {
    const b = body();
    const outcome = await forgeTheEmber({ ether: { forgePassage: async () => { throw { message: 'KENOS_BRAISE_PASSED', code: 'P0001' }; } }, memory: b.memory, doors: b.doors, origin: '', pack: b.pack });
    expect(outcome).toEqual({ kind: 'passed' });
    expect(b.pack).not.toHaveBeenCalled();
  });

  it('any other refusal carries the HUD’s word — nothing is sealed', async () => {
    const b = body();
    const far = await forgeTheEmber({ ether: { forgePassage: async () => { throw new TypeError('Failed to fetch'); } }, memory: b.memory, doors: b.doors, origin: '', pack: b.pack });
    expect(far).toEqual({ kind: 'refused', word: ETHER_VOICES.unreachable });
    const quick = await forgeTheEmber({ ether: { forgePassage: async () => { throw new Error('KENOS_RATE_LIMIT'); } }, memory: b.memory, doors: b.doors, origin: '', pack: b.pack });
    expect(quick).toEqual({ kind: 'refused', word: 'TROP RAPIDE. RESPIRE, PUIS RECOMMENCE.' });
    // An answer that is not an ember is not a link any body could claim.
    const odd = await forgeTheEmber({ ether: { forgePassage: async () => 'pas-une-clé' }, memory: b.memory, doors: b.doors, origin: '', pack: b.pack });
    expect(odd).toEqual({ kind: 'refused', word: ETHER_VOICES.unreachable });
    expect(b.pack).not.toHaveBeenCalled();
  });
});

describe('the gesture’s play', () => {
  function hands() {
    const calls: string[] = [];
    return {
      calls,
      showForge: vi.fn(async (link: string) => {
        calls.push(`sheet ${link}`);
      }),
      offerExtinguish: vi.fn(async () => {
        calls.push('barrier');
        return false;
      }),
      extinguish: vi.fn(() => {
        calls.push('extinguish');
      }),
      whisper: vi.fn((word: string) => {
        calls.push(`whisper ${word}`);
      }),
    };
  }

  it('a forged link opens the sheet once, and the gesture waits for J’AI TRANSMIS', async () => {
    const h = hands();
    let closed!: () => void;
    const held = new Promise<void>((resolve) => {
      closed = resolve;
    });
    h.showForge.mockImplementationOnce(() => held);
    let done = false;
    const play = playTheForge({ forge: async () => ({ kind: 'forged', link: '/#/pass/x.y' }), ...h }).then(() => {
      done = true;
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(h.showForge).toHaveBeenCalledWith('/#/pass/x.y');
    expect(done).toBe(false);
    closed();
    await play;
    expect(done).toBe(true);
  });

  it('on passed the barrier opens — and the body goes dark only on its word', async () => {
    const stay = hands();
    await playTheForge({ forge: async () => ({ kind: 'passed' }), ...stay });
    expect(stay.calls).toEqual(['barrier']);
    expect(stay.extinguish).not.toHaveBeenCalled();
    expect(stay.showForge).not.toHaveBeenCalled();
    expect(stay.whisper).not.toHaveBeenCalled();

    const yes = hands();
    yes.offerExtinguish.mockImplementationOnce(async () => {
      yes.calls.push('barrier');
      return true;
    });
    await playTheForge({ forge: async () => ({ kind: 'passed' }), ...yes });
    expect(yes.calls).toEqual(['barrier', 'extinguish']);
  });

  it('any other refusal is whispered — the ledger says it, honestly', async () => {
    const h = hands();
    await playTheForge({ forge: async () => ({ kind: 'refused', word: ETHER_VOICES.unreachable }), ...h });
    expect(h.whisper).toHaveBeenCalledWith("L'ÉTHER EST INJOIGNABLE.");
    expect(h.offerExtinguish).not.toHaveBeenCalled();
    expect(h.extinguish).not.toHaveBeenCalled();
    expect(h.showForge).not.toHaveBeenCalled();
  });
});
