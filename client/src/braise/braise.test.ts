import { describe, expect, it, vi } from 'vitest';
import { ETHER_VOICES } from '../ether/wire';
import { emptyStats, type UserStats } from '../stats/stats';
import { createBraise, type BraisePage } from './braise';
import type { BraiseMemory } from './claim';
import { packBallot } from './pack';
import type { BraiseSheets } from './sheets';

const KEY = '0123456789abcdef0123456789abcdef';

// The page as fakes: every door recorded, the Seuil's state kept.
function page(options: { crossed?: boolean } = {}) {
  const state = { crossed: options.crossed ?? false, seuil: options.crossed ?? false ? 'lifted' : 'standing' };
  const calls: string[] = [];
  const memory: BraiseMemory = {
    stats: emptyStats() as UserStats,
    writeStats: () => undefined,
    hasOnboarded: () => state.crossed,
    recordOnboarded: () => {
      state.crossed = true;
    },
    hasSeenGuide: () => false,
    markGuideSeen: () => undefined,
  };
  const sheets: BraiseSheets = {
    showClaim: (phase) => {
      calls.push(`stage ${phase}`);
    },
    hideClaim: () => {
      calls.push('stage hidden');
    },
    get claimOpen() {
      return false;
    },
    showForge: async (link) => {
      calls.push(`forge sheet ${link}`);
    },
    offerExtinguish: async () => {
      calls.push('barrier');
      return false;
    },
    get barrier() {
      return false;
    },
  };
  const braisePage: BraisePage = {
    ether: {
      ensureSession: async () => {
        calls.push('session');
      },
      claimPassage: async () => {
        calls.push('claim');
      },
      forgePassage: async () => KEY,
    },
    memory,
    doors: { list: () => [], remember: () => undefined },
    sheets,
    origin: () => 'https://kenos.example',
    crossed: () => state.crossed,
    showThreshold: () => {
      state.seuil = 'standing';
      calls.push('seuil stands');
    },
    liftThreshold: () => {
      state.seuil = 'lifted';
      calls.push('seuil lifted');
    },
    enterAtFirstGesture: () => {
      calls.push('enters at first gesture');
    },
    toTheVoid: () => {
      calls.push('to the void');
    },
    extinguish: () => {
      calls.push('extinguish');
    },
    whisper: (word) => {
      calls.push(`whisper ${word}`);
    },
  };
  return { state, calls, braisePage, sheets };
}

async function vouched(key = KEY): Promise<string> {
  return `${key}.${await packBallot({ onboarded: true, stats: emptyStats(), freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [] }, key)}`;
}

async function unbowed(key = KEY): Promise<string> {
  return `${key}.${await packBallot({ onboarded: false, stats: emptyStats(), freqGuideSeen: false, corpseGuideSeen: false, eyeGuideSeen: false, anchors: [] }, key)}`;
}

describe('the page’s hand over the ember (the landing)', () => {
  it('a device that crossed the Seuil already touches nothing of it — the claim lands on the stage', async () => {
    const p = page({ crossed: true });
    await createBraise(p.braisePage).land(KEY);
    expect(p.calls).toEqual(['stage resolving', 'session', 'claim', 'stage arrived']);
    expect(p.state.seuil).toBe('lifted');
  });

  it('a sealed ballot that vouches the rules lifts the Seuil at once — and the arrival enters at its first gesture', async () => {
    const p = page();
    const open = vi.fn(async (packed: string, key: string) => (await import('./pack')).openBallot(packed, key));
    await createBraise(p.braisePage, open).land(await vouched());
    expect(p.calls).toEqual(['seuil lifted', 'stage resolving', 'session', 'claim', 'stage arrived', 'enters at first gesture']);
    // The vouch and the claim read ONE unpacking.
    expect(open).toHaveBeenCalledTimes(1);
    expect(p.state.crossed).toBe(true);
  });

  it('a naked link on a fresh device keeps the Seuil and hides the stage; ENTRER opens back on the passage and the claim resumes', async () => {
    const p = page();
    const braise = createBraise(p.braisePage);
    await braise.land(KEY);
    expect(p.calls).toEqual(['seuil stands', 'stage resolving', 'stage hidden']);
    expect(p.state.seuil).toBe('standing');
    expect(p.state.crossed).toBe(false);
    // ENTRER: crossed on this device, the same link lands again.
    p.state.crossed = true;
    p.calls.length = 0;
    await braise.land(KEY);
    expect(p.calls).toEqual(['stage resolving', 'session', 'claim', 'stage arrived']);
    // The crossing itself entered: no first gesture is waited for.
  });

  it('a ballot that does not vouch, or one that will not open, keeps the rules first', async () => {
    const p = page();
    await createBraise(p.braisePage).land(await unbowed());
    expect(p.calls).toEqual(['seuil stands', 'stage resolving', 'stage hidden']);
    // Sealed under another ember than the one the link names: the seal stays shut.
    const q = page();
    await createBraise(q.braisePage).land(`ffffffffffffffffffffffffffffffff.${(await vouched()).slice(KEY.length + 1)}`);
    expect(q.calls).toEqual(['seuil stands', 'stage resolving', 'stage hidden']);
  });

  it('a dead link never meets the threshold — it is mourned at once, as the Dart mourned it', async () => {
    const p = page();
    await createBraise(p.braisePage).land('pas-un-passage');
    expect(p.calls).toEqual(['seuil lifted', 'stage resolving', 'stage dead']);
  });

  it('RÉESSAYER lands again — the page’s way back to the void is the claim’s', async () => {
    const p = page({ crossed: true });
    let far = true;
    p.braisePage.ether.claimPassage = async () => {
      if (far) throw new TypeError('Failed to fetch');
      p.calls.push('claim');
    };
    const braise = createBraise(p.braisePage);
    await braise.land(KEY);
    expect(p.calls).toEqual(['stage resolving', 'session', 'stage unreachable']);
    far = false;
    p.calls.length = 0;
    await braise.land(KEY);
    expect(p.calls).toEqual(['stage resolving', 'session', 'claim', 'stage arrived']);
  });
});

describe('the page’s hand over the ember (the forge)', () => {
  it('the Impact’s line: the link shown once, then the sheet closes', async () => {
    const p = page({ crossed: true });
    await createBraise(p.braisePage).forge();
    expect(p.calls.filter((call) => call.startsWith('forge sheet'))).toHaveLength(1);
    expect(p.calls.at(0)?.startsWith('forge sheet https://kenos.example/#/pass/')).toBe(true);
  });

  it('on KENOS_BRAISE_PASSED the barrier opens, and the body goes dark only on its word', async () => {
    const stay = page({ crossed: true });
    stay.braisePage.ether.forgePassage = async () => {
      throw new Error('KENOS_BRAISE_PASSED');
    };
    await createBraise(stay.braisePage).forge();
    expect(stay.calls).toEqual(['barrier']);

    const yes = page({ crossed: true });
    yes.braisePage.ether.forgePassage = async () => {
      throw new Error('KENOS_BRAISE_PASSED');
    };
    yes.sheets.offerExtinguish = async () => {
      yes.calls.push('barrier');
      return true;
    };
    await createBraise(yes.braisePage).forge();
    expect(yes.calls).toEqual(['barrier', 'extinguish']);
  });

  it('a far ether is whispered — nothing else moves', async () => {
    const p = page({ crossed: true });
    p.braisePage.ether.forgePassage = async () => {
      throw new TypeError('Failed to fetch');
    };
    await createBraise(p.braisePage).forge();
    expect(p.calls).toEqual([`whisper ${ETHER_VOICES.unreachable}`]);
  });
});
