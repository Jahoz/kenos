// The offline ether against the product's demo repository
// (local_echo_repository.dart): same latency, same atomic read, same
// culling, same one-shot trace, same reception simulation.
import { describe, expect, it, vi } from 'vitest';
import { THEMES } from '../sky/tokens';
import { RECEPTIONS_KEY, createDemoEther, type DemoEther } from './demo-service';
import type { Echo } from './echo';

const START = 1_798_459_200_000;

async function opened(storage: Storage | null = null): Promise<{ ether: DemoEther; tick: (ms: number) => void }> {
  let now = START;
  const ether = await createDemoEther({ latencyMs: 0, nowMs: () => now, simulateReceptions: false, storage });
  return { ether, tick: (ms: number) => void (now += ms) };
}

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (name: string) => map.get(name) ?? null,
    setItem: (name: string, value: string) => void map.set(name, String(value)),
    removeItem: (name: string) => void map.delete(name),
    clear: () => map.clear(),
  };
}

const at = (echo: Echo | undefined): Echo => {
  expect(echo).toBeDefined();
  return echo as Echo;
};

describe('the offline ether', () => {
  it('seeds a sky that carries no text, culled like the backend', async () => {
    const { ether } = await opened();
    expect(ether.sky.echoes).toHaveLength(120);
    expect(ether.sky.echoes.every((echo) => echo.text === null)).toBe(true);
    expect(await ether.fetchStarMapInSector(-0.6, -0.6, 1.6, 1.6)).toHaveLength(120);
    expect(await ether.fetchStarMapInSector(-0.6, -0.6, 1.6, 1.6, 10)).toHaveLength(10);
    // Around the fixed star: thoughts for ÉCLAIRER are born beside Polaris.
    const narrow = await ether.fetchStarMapInSector(-0.4, -0.4, 0.2, 0.2);
    expect(narrow.every((echo) => echo.coordX >= -0.4 && echo.coordX <= 0.2 && echo.coordY >= -0.4 && echo.coordY <= 0.2)).toBe(true);
    expect(narrow.length).toBeGreaterThan(0);
  });

  it('the read is atomic — two hands, one winner — and opens only to the winner', async () => {
    const { ether } = await opened();
    const light = at(ether.sky.echoes[0]);
    const [first, second] = await Promise.all([ether.consumeEcho(light.id), ether.consumeEcho(light.id)]);
    const winners = [first, second].filter((result) => result !== null);
    expect(winners).toHaveLength(1);
    expect(winners[0]?.text).toMatch(/\S/);
    expect(winners[0]?.momentum).toBe(light.momentum);
    expect(await ether.consumeEcho(light.id)).toBeNull();
    expect(await ether.consumeEcho('never-was')).toBeNull();
    // A read echo leaves the map.
    expect((await ether.fetchStarMapInSector(-0.6, -0.6, 1.6, 1.6)).some((echo) => echo.id === light.id)).toBe(false);
  });

  it('the phoenix: by the reader, once, within ten minutes', async () => {
    const { ether, tick } = await opened();
    const source = at(ether.sky.echoes[1]);
    const read = await ether.consumeEcho(source.id);
    expect(read).not.toBeNull();
    const ask = { sourceId: source.id, parentMomentum: read?.momentum ?? 0, text: read?.text ?? '', coordX: 0.5, coordY: 0.5, coordZ: 1 };
    await expect(ether.reboundEcho({ ...ask, sourceId: 'unknown' })).rejects.toMatchObject({ code: 'invalid' });
    await expect(ether.reboundEcho({ ...ask, parentMomentum: ask.parentMomentum + 3 })).rejects.toMatchObject({ code: 'invalid' });

    const rebound = await ether.reboundEcho(ask);
    expect(rebound).toMatchObject({ isMine: true, text: null, momentum: ask.parentMomentum + 1, parentId: source.id, theme: source.theme });
    expect(ether.sky.echoes.at(-1)?.id).toBe(rebound.id);
    // The lineage burned with the decision.
    await expect(ether.reboundEcho(ask)).rejects.toMatchObject({ code: 'invalid' });

    // Past the window, the sky has said goodbye.
    const other = at(ether.sky.echoes[2]);
    const readLater = await ether.consumeEcho(other.id);
    tick(10 * 60 * 1000 + 1);
    await expect(ether.reboundEcho({ ...ask, sourceId: other.id, parentMomentum: readLater?.momentum ?? 0, text: readLater?.text ?? '' })).rejects.toMatchObject({
      code: 'invalid',
    });
  });

  it('the trace: one line, a hundred and forty at most', async () => {
    const { ether } = await opened();
    await expect(ether.leaveTrace('x', '   ')).rejects.toMatchObject({ code: 'invalid' });
    await expect(ether.leaveTrace('x', 'a'.repeat(141))).rejects.toMatchObject({ code: 'invalid' });
    expect(await ether.leaveTrace('x', ' Reçu. Respiré. Merci. ')).toBe(true);
  });

  it('a report: one per hand, and only on an echo one has read', async () => {
    const { ether } = await opened();
    await expect(ether.reportEcho('never-read')).rejects.toMatchObject({ code: 'rateLimit' });
    const light = at(ether.sky.echoes[3]);
    await ether.consumeEcho(light.id);
    expect(await ether.reportEcho(light.id)).toBe(true);
    expect(await ether.reportEcho(light.id)).toBe(false);
  });

  it('a launch never joins the map; a signal lands, is seen, and burns', async () => {
    const storage = memoryStorage();
    const { ether } = await opened(storage);
    const launched = await ether.sendEcho({
      text: 'Je porte un secret si lourd que mon dos en courbe.',
      coordX: 0.5,
      coordY: 0.5,
      coordZ: 1,
      theme: THEMES.INDIGO,
      media: null,
      excerpt: null,
      origin: 'France · Hauts-de-France · Calais',
    });
    expect(launched).toMatchObject({ isMine: true, text: null, theme: THEMES.INDIGO, origin: '', excerpt: null, media: null });
    expect(ether.sky.echoes.some((echo) => echo.id === launched.id)).toBe(false);

    await ether.deliverReception(launched.id, 'Reçu. Respiré. Merci.');
    const waiting = await ether.fetchReceptions();
    expect(waiting).toHaveLength(1);
    expect(waiting[0]).toMatchObject({ echoId: launched.id, reply: 'Reçu. Respiré. Merci.' });

    // Kept on the device: the next page still sees it, until it burns.
    const again = await opened(storage);
    expect(await again.ether.fetchReceptions()).toHaveLength(1);
    expect(storage.getItem(RECEPTIONS_KEY)).toContain(launched.id);

    await ether.burnReception(launched.id);
    expect(await ether.fetchReceptions()).toHaveLength(0);
  });

  it('one attachment at a time', async () => {
    const { ether } = await opened();
    const media = { kind: 'image' as const, dataUrl: 'data:image/jpeg;base64,AQID', bytes: 3, name: 'a.png' };
    const excerpt = { kind: 'song' as const, id: '4cOdK2wGLETKBW3PvgPWqT', startSeconds: 0 };
    await expect(ether.sendEcho({ text: 'x', coordX: 0.5, coordY: 0.5, coordZ: 1, theme: THEMES.TEAL, media, excerpt, origin: '' })).rejects.toMatchObject({
      code: 'invalid',
    });
  });

  it('lends no borrowed voice: a song door keeps its door alone', async () => {
    const { ether } = await opened();
    expect(await ether.fetchDoorPreview()).toBeNull();
  });

  it('the simulation: a signal twelve to thirty seconds after a launch', async () => {
    vi.useFakeTimers();
    try {
      const landed: string[] = [];
      let now = START;
      const ether = await createDemoEther({ latencyMs: 0, nowMs: () => now, onReception: (reception) => void landed.push(reception.echoId) });
      const launched = await ether.sendEcho({ text: 'x', coordX: 0.5, coordY: 0.5, coordZ: 1, theme: THEMES.TEAL, media: null, excerpt: null, origin: '' });
      now += 11_000;
      await vi.advanceTimersByTimeAsync(11_000);
      expect(landed).toHaveLength(0);
      now += 20_000;
      await vi.advanceTimersByTimeAsync(20_000);
      expect(landed).toEqual([launched.id]);
      ether.dispose();
    } finally {
      vi.useRealTimers();
    }
  });
});
