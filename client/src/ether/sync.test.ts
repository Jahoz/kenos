// The sky's sync against the product's law (map_controller.dart).
import { describe, expect, it, vi } from 'vitest';
import type { Echo } from './echo';
import { THEMES } from '../sky/tokens';
import { QUIET_BEAT_MS, SYNC_TTL_MS, createMapSync, mergeSky, slackRect, type FetchRect, type SectorFetch } from './sync';

function light(id: string, x: number, y: number, isMine = false, momentum = 0): Echo {
  return {
    id,
    text: null,
    theme: THEMES.TEAL,
    createdAt: 0,
    coordX: x,
    coordY: y,
    coordZ: 0.5,
    momentum,
    parentId: null,
    isMine,
    excerpt: null,
    origin: '',
    media: null,
  };
}

describe('the geometry of an ask', () => {
  it('the visible rect, padded by the slack, clamped to the sky', () => {
    const near = (rect: FetchRect, expected: readonly number[]): void => {
      expect([rect.loX, rect.loY, rect.hiX, rect.hiY].every((value, i) => Math.abs(value - (expected[i] ?? Number.NaN)) < 1e-12)).toBe(true);
    };
    near(slackRect({ minX: 0.4, minY: 0.4, maxX: 0.6, maxY: 0.6 }), [-0.55, -0.55, 1.55, 1.55]);
    near(slackRect({ minX: 0.2, minY: 0.2, maxX: 0.3, maxY: 0.3 }), [-0.6, -0.6, 1.25, 1.25]);
    near(slackRect({ minX: 1.5, minY: 1.5, maxX: 1.6, maxY: 1.6 }), [0.55, 0.55, 1.6, 1.6]);
  });
});

describe('the merge', () => {
  const rect = { loX: 0, loY: 0, hiX: 1, hiY: 1 };

  it('keeps what left the rect, drops what the ether no longer returns, lands the ether’s truth', () => {
    const current = [light('out', 1.4, 1.4), light('gone', 0.5, 0.5), light('carried', 0.2, 0.2, false, 0)];
    const fresh = [light('carried', 0.2, 0.2, false, 2), light('new', 0.7, 0.7)];
    const sky = mergeSky(current, fresh, rect);
    expect(sky.map((echo) => echo.id)).toEqual(['out', 'carried', 'new']);
    expect(sky.find((echo) => echo.id === 'carried')?.momentum).toBe(2);
  });

  it('never drops one’s own sealed stars (dérive 3)', () => {
    const current = [light('mine', 0.5, 0.5, true)];
    expect(mergeSky(current, [], rect).map((echo) => echo.id)).toEqual(['mine']);
  });
});

describe('the sync', () => {
  const full = { minX: 0.3, minY: 0.3, maxX: 0.7, maxY: 0.7 };

  it('asks once for a seen rect, again when the answer is stale', async () => {
    const echoes: Echo[] = [];
    const fetch = vi.fn<SectorFetch>(async () => [light('a', 0.5, 0.5)]);
    let now = 1_000_000;
    const sync = createMapSync({ echoes, fetch, clock: () => now });
    await sync.refreshViewport(full);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]?.[0]).toEqual(slackRect(full));
    expect(echoes.map((echo) => echo.id)).toEqual(['a']);
    // A narrower rect inside the one already seen: nothing new.
    await sync.refreshViewport({ minX: 0.4, minY: 0.4, maxX: 0.6, maxY: 0.6 });
    expect(fetch).toHaveBeenCalledTimes(1);
    // Still fresh: the same rect again asks nothing.
    now += SYNC_TTL_MS - 1;
    await sync.refreshViewport(full);
    expect(fetch).toHaveBeenCalledTimes(1);
    // Stale: the ether is asked again.
    now += 2;
    await sync.refreshViewport(full);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('an invalidated sync asks the ether again for a rect it just saw — an arrival remapped the sky', async () => {
    const echoes: Echo[] = [];
    let answer: Echo[] = [light('a', 0.5, 0.5)];
    const fetch = vi.fn<SectorFetch>(async () => answer);
    const sync = createMapSync({ echoes, fetch });
    await sync.refreshViewport(full);
    // The ether no longer returns the star — it became the traveller's own
    // (claim_passage remapped it): a seen rect asks nothing, the sky lies.
    answer = [];
    await sync.refreshViewport(full);
    expect(echoes.map((echo) => echo.id)).toEqual(['a']);
    sync.invalidate();
    await sync.refreshViewport(full);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(echoes).toEqual([]);
  });

  it('holds the answer while the hand travels, lands it at the quiet beat', async () => {
    const echoes: Echo[] = [light('old', 0.5, 0.5)];
    let quiet = false;
    const sync = createMapSync({ echoes, fetch: async () => [light('new', 0.6, 0.6)], isQuiet: () => quiet });
    await sync.refreshViewport(full);
    expect(echoes.map((echo) => echo.id)).toEqual(['old']);
    quiet = true;
    sync.applyPendingSky();
    expect(echoes.map((echo) => echo.id)).toEqual(['new']);
  });

  it('a live write cancels the hold: a stale sky never resurrects', async () => {
    const echoes: Echo[] = [light('old', 0.5, 0.5), light('read', 0.8, 0.8)];
    const sync = createMapSync({ echoes, fetch: async () => [light('new', 0.6, 0.6)], isQuiet: () => false });
    await sync.refreshViewport(full);
    sync.forget('read');
    expect(echoes.map((echo) => echo.id)).toEqual(['old']);
    sync.applyPendingSky();
    expect(echoes.map((echo) => echo.id)).toEqual(['old']);
    sync.cancel();
  });

  it('a held answer lands by itself once the hand is still — a sky that stopped moving needs no pulse', async () => {
    vi.useFakeTimers();
    try {
      const echoes: Echo[] = [];
      let quiet = false;
      const sync = createMapSync({ echoes, fetch: async () => [light('a', 0.5, 0.5)], isQuiet: () => quiet });
      await sync.refreshViewport(full);
      expect(echoes).toEqual([]);
      quiet = true;
      await vi.advanceTimersByTimeAsync(QUIET_BEAT_MS);
      expect(echoes.map((echo) => echo.id)).toEqual(['a']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a hand still moving at the beat keeps the sky waiting, then lands it — the ether asked once', async () => {
    vi.useFakeTimers();
    try {
      const echoes: Echo[] = [];
      let quiet = false;
      const fetch = vi.fn<SectorFetch>(async () => [light('a', 0.5, 0.5)]);
      const sync = createMapSync({ echoes, fetch, isQuiet: () => quiet });
      await sync.refreshViewport(full);
      await vi.advanceTimersByTimeAsync(QUIET_BEAT_MS);
      expect(echoes).toEqual([]);
      quiet = true;
      await vi.advanceTimersByTimeAsync(QUIET_BEAT_MS);
      expect(echoes.map((echo) => echo.id)).toEqual(['a']);
      expect(fetch).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('an unreachable ether leaves the sky standing', async () => {
    const echoes: Echo[] = [light('old', 0.5, 0.5)];
    const sync = createMapSync({ echoes, fetch: async () => { throw new Error('down'); } });
    await sync.refreshViewport(full);
    expect(echoes.map((echo) => echo.id)).toEqual(['old']);
  });

  it('a refused ask leaves no mark — the next beat asks again, not in five minutes', async () => {
    const echoes: Echo[] = [];
    let refuses = true;
    const fetch = vi.fn<SectorFetch>(async () => {
      if (refuses) throw new Error('401 — the session is still being born');
      return [light('a', 0.5, 0.5)];
    });
    let now = 1_000_000;
    const sync = createMapSync({ echoes, fetch, clock: () => now });
    await sync.refreshViewport(full);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(echoes).toEqual([]);
    // A second later — far inside the TTL — the ether answers.
    now += 1000;
    refuses = false;
    await sync.refreshViewport(full);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(echoes.map((echo) => echo.id)).toEqual(['a']);
  });

  it('the quiet beat waits 350 ms, then lands and asks', async () => {
    vi.useFakeTimers();
    try {
      const echoes: Echo[] = [];
      const fetch = vi.fn(async () => [light('a', 0.5, 0.5)]);
      const sync = createMapSync({ echoes, fetch });
      sync.schedule(full);
      sync.schedule(full);
      await vi.advanceTimersByTimeAsync(QUIET_BEAT_MS - 1);
      expect(fetch).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect(fetch).toHaveBeenCalledTimes(1);
      sync.cancel();
      sync.schedule(full);
      sync.cancel();
      await vi.advanceTimersByTimeAsync(QUIET_BEAT_MS + 1);
      expect(fetch).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
