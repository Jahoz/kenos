// The production constellations over a fake wire: every RPC's arguments
// as the SQL names them, every answer mapped as the Dart's
// SupabaseConstellationRepository does — the lines sealed on the way out,
// opened on this device on the way in.
import { describe, expect, it, vi } from 'vitest';
import { open, seal } from '../ether/seal';
import { EtherError } from '../ether/wire';
import { SupabaseConstellations, type Answer, type ConstellationWire } from './supabase';
import type { ConstellationRow, ReadBundle, SealedLine } from './wire';

const ok = <T>(data: T | null): Answer<T> => ({ data, error: null });
const refused = <T>(message: string): Answer<T> => ({ data: null, error: { message } });

// The ether behind the door: plain functions, answered as PostgREST would.
function aWire() {
  return {
    seed: vi.fn<ConstellationWire['seed']>(),
    contribute: vi.fn<ConstellationWire['contribute']>(),
    peek: vi.fn<ConstellationWire['peek']>(),
    visible: vi.fn<ConstellationWire['visible']>(),
    read: vi.fn<ConstellationWire['read']>(),
    hasContributed: vi.fn<ConstellationWire['hasContributed']>(),
    report: vi.fn<ConstellationWire['report']>(),
    invited: vi.fn<ConstellationWire['invited']>(),
    reseed: vi.fn<ConstellationWire['reseed']>(),
  };
}

const row = (over: Partial<ConstellationRow>): ConstellationRow => ({
  id: 'c0ffee00-0000-4000-8000-000000000001',
  seed_x: 0.25,
  seed_y: 0.75,
  state: 'OPEN',
  line_count: 3,
  target: 6,
  created_at: '2026-12-30T10:00:00.000Z',
  kind: 'POEM',
  curated_by: null,
  ...over,
});

describe('the map', () => {
  it('asks the ether for the whole field, and maps every row to a ring’s truth', async () => {
    const wire = aWire();
    wire.visible.mockResolvedValue(ok([
      row({ id: 'a', kind: 'MELODY', curated_by: 'VICTOR HUGO', state: 'CLOSED', line_count: 4, target: 4 }),
      row({ id: 'b', created_at: null }),
    ]));
    const rings = await new SupabaseConstellations(wire).fetchVisible();
    // dérive 7: the Dart asks for the old square and loses every ring
    // sown past its walls; the field a seed may fall in is wider.
    expect(wire.visible).toHaveBeenCalledWith({ p_min_x: -0.6, p_min_y: -0.6, p_max_x: 1.6, p_max_y: 1.6 });
    expect(rings.map((ring) => [ring.id, ring.kind, ring.curatedBy, ring.state, ring.lineCount, ring.target, ring.createdAt])).toEqual([
      ['a', 'MELODY', 'VICTOR HUGO', 'CLOSED', 4, 4, Date.parse('2026-12-30T10:00:00.000Z')],
      ['b', 'POEM', null, 'OPEN', 3, 6, null],
    ]);
    expect(rings[0]?.seed).toEqual({ x: 0.25, y: 0.75 });
  });

  it('a refused map is the ether’s word; a far ether, unreachable', async () => {
    const wire = aWire();
    wire.visible.mockResolvedValue(refused('KENOS_UNAUTHENTICATED'));
    await expect(new SupabaseConstellations(wire).fetchVisible()).rejects.toMatchObject({ code: 'unauthenticated' });
    wire.visible.mockResolvedValue(refused('TypeError: fetch failed'));
    await expect(new SupabaseConstellations(wire).fetchVisible()).rejects.toMatchObject({ code: 'unreachable' });
    wire.visible.mockResolvedValue(ok<ConstellationRow[]>(null));
    await expect(new SupabaseConstellations(wire).fetchVisible()).rejects.toBeInstanceOf(EtherError);
  });
});

describe('a seed', () => {
  it('is sent in the ether’s grammar, clamped to the field, and comes back open with the server’s id', async () => {
    const wire = aWire();
    wire.seed.mockResolvedValue(ok([{ id: 'nouveau', invite_token: null }]));
    const seeded = await new SupabaseConstellations(wire).seed({ x: 1.7, y: 0.5, kind: 'MELODY' });
    expect(wire.seed).toHaveBeenCalledWith({ p_seed_x: 1.6, p_seed_y: 0.5, p_kind: 'MELODY', p_invited: false });
    expect(seeded).toEqual({
      inviteToken: null,
      meta: { id: 'nouveau', seed: { x: 1.7, y: 0.5 }, state: 'OPEN', lineCount: 0, target: 5, kind: 'MELODY', curatedBy: null, createdAt: expect.any(Number) },
    });
  });

  it('born behind a door carries its key once, to the seeder — and its truth comes back through the door', async () => {
    const wire = aWire();
    wire.seed.mockResolvedValue(ok([{ id: 'salon', invite_token: '0123456789abcdef0123456789abcdef' }]));
    // An open salon never shows in the sky: the server's target (4–7) is read by the key itself.
    wire.invited.mockResolvedValue(ok({ id: 'salon', seed_x: 0.5, seed_y: 0.5, kind: 'POEM', state: 'OPEN', line_count: 0, target: 6 }));
    const seeded = await new SupabaseConstellations(wire).seed({ x: 0.5, y: 0.5, invited: true });
    expect(wire.seed).toHaveBeenCalledWith({ p_seed_x: 0.5, p_seed_y: 0.5, p_kind: 'POEM', p_invited: true });
    expect(wire.invited).toHaveBeenCalledWith({ p_token: '0123456789abcdef0123456789abcdef' });
    expect(seeded.inviteToken).toBe('0123456789abcdef0123456789abcdef');
    expect(seeded.meta).toMatchObject({ id: 'salon', state: 'OPEN', target: 6, lineCount: 0 });
  });

  it('the two guards cross untouched, with their word', async () => {
    const wire = aWire();
    wire.seed.mockResolvedValue(refused('KENOS_RATE_LIMIT'));
    await expect(new SupabaseConstellations(wire).seed({ x: 0.5, y: 0.5 })).rejects.toMatchObject({ code: 'rateLimit', message: 'KENOS_RATE_LIMIT' });
    wire.seed.mockResolvedValue(refused('KENOS_SEED_CAP'));
    await expect(new SupabaseConstellations(wire).seed({ x: 0.5, y: 0.5 })).rejects.toMatchObject({ code: 'seedCap' });
  });
});

describe('a line', () => {
  it('leaves sealed — the ether never sees it — and the tail it answers opens on this device', async () => {
    const wire = aWire();
    const previous = await seal('la ligne qui précède');
    const bundle = { count: 2, previous: { text: previous.payloadB64, key: previous.keyB64 } };
    wire.contribute.mockResolvedValue(ok(bundle));
    const result = await new SupabaseConstellations(wire).contribute({ id: 'anneau', text: 'ma ligne, à l’aveugle' });
    const args = wire.contribute.mock.calls[0]?.[0];
    expect(args?.p_constellation_id).toBe('anneau');
    expect(args?.p_ciphertext).not.toContain('aveugle');
    // What the ether received opens with the key it received.
    expect(await open(args!.p_key, args!.p_ciphertext)).toBe('ma ligne, à l’aveugle');
    expect(result).toEqual({ count: 2, previous: { number: 1, text: 'la ligne qui précède' } });
  });

  it('behind a door presents its key; opening the poem answers no tail', async () => {
    const wire = aWire();
    wire.contribute.mockResolvedValue(ok({ count: 1, previous: null }));
    const ether = new SupabaseConstellations(wire);
    expect(await ether.contribute({ id: 'salon', text: 'une ligne', inviteToken: 'laclef' })).toEqual({ count: 1, previous: null });
    expect(wire.contribute).toHaveBeenCalledWith(expect.objectContaining({ p_invite_token: 'laclef' }));
    await ether.contribute({ id: 'vide', text: 'une ligne' });
    expect(wire.contribute.mock.calls[1]?.[0]).not.toHaveProperty('p_invite_token');
  });

  it('a legacy clear line passes through; a line that will not open reads as silence', async () => {
    const wire = aWire();
    wire.peek.mockResolvedValue(ok({ text: 'en clair', key: null }));
    expect(await new SupabaseConstellations(wire).peekPrevious('ancien')).toEqual({ number: 0, text: 'en clair' });
    wire.peek.mockResolvedValue(ok({ text: 'scellé', key: 'pas-une-clé' }));
    expect(await new SupabaseConstellations(wire).peekPrevious('scellé')).toBeNull();
  });

  it('the peek is the door’s truth: not started is null, a refusal keeps its code, a far ether says so', async () => {
    const wire = aWire();
    wire.peek.mockResolvedValue(ok<SealedLine>(null));
    expect(await new SupabaseConstellations(wire).peekPrevious('vierge')).toBeNull();
    wire.peek.mockResolvedValue(refused('KENOS_CLOSED'));
    await expect(new SupabaseConstellations(wire).peekPrevious('refermé')).rejects.toMatchObject({ code: 'closed' });
    wire.peek.mockResolvedValue(refused('KENOS_INVITE_UNKNOWN'));
    await expect(new SupabaseConstellations(wire).peekPrevious('salon', 'fausse')).rejects.toMatchObject({ code: 'inviteUnknown' });
    expect(wire.peek).toHaveBeenCalledWith({ p_constellation_id: 'salon', p_invite_token: 'fausse' });
    wire.peek.mockResolvedValue(refused('ECONNREFUSED'));
    await expect(new SupabaseConstellations(wire).peekPrevious('loin')).rejects.toMatchObject({ code: 'unreachable' });
  });

  it('the refusals of a second line cross with their word', async () => {
    const wire = aWire();
    wire.contribute.mockResolvedValue(refused('KENOS_ALREADY_CONTRIBUTED'));
    await expect(new SupabaseConstellations(wire).contribute({ id: 'anneau', text: 'encore' })).rejects.toMatchObject({ code: 'alreadyContributed' });
    wire.contribute.mockResolvedValue(refused('KENOS_NOT_FOUND'));
    await expect(new SupabaseConstellations(wire).contribute({ id: 'anneau', text: 'encore' })).rejects.toMatchObject({ code: 'notFound' });
  });
});

describe('a reading', () => {
  it('opens the artifact line by line, in the ether’s order', async () => {
    const wire = aWire();
    const sealed = await Promise.all(['un', 'deux'].map((text) => seal(text)));
    const lines: SealedLine[] = sealed.map((line) => ({ text: line.payloadB64, key: line.keyB64, line_number: 0 }));
    wire.read.mockResolvedValue(ok({ lines: [{ ...lines[1]!, line_number: 2 }, { ...lines[0]!, line_number: 1 }] }));
    const ether = new SupabaseConstellations(wire);
    expect(await ether.read('fermé')).toEqual([{ number: 2, text: 'deux' }, { number: 1, text: 'un' }]);
    expect(wire.read).toHaveBeenCalledWith({ p_constellation_id: 'fermé' });
  });

  it('a line that will not open reads as silence — never an error', async () => {
    const wire = aWire();
    wire.read.mockResolvedValue(ok({ lines: [{ text: 'scellé', key: 'pas-une-clé', line_number: 1 }] }));
    expect(await new SupabaseConstellations(wire).read('fermé')).toEqual([{ number: 1, text: '' }]);
  });

  it('unfinished, gone, or the day spent: no reading, never an error — only the sky far throws', async () => {
    const wire = aWire();
    const ether = new SupabaseConstellations(wire);
    for (const token of ['KENOS_STILL_OPEN', 'KENOS_NOT_FOUND', 'KENOS_DAILY_QUOTA']) {
      wire.read.mockResolvedValue(refused(token));
      expect(await ether.read('anneau')).toBeNull();
    }
    wire.read.mockResolvedValue(ok<ReadBundle>(null));
    expect(await ether.read('anneau')).toBeNull();
    wire.read.mockResolvedValue(refused('socket hang up'));
    await expect(ether.read('anneau')).rejects.toMatchObject({ code: 'unreachable' });
  });
});

describe('a tap', () => {
  it('asks the ether whether these hands gave — and never blocks on its silence', async () => {
    const wire = aWire();
    const ether = new SupabaseConstellations(wire);
    wire.hasContributed.mockResolvedValue(ok(true));
    expect(await ether.hasContributed('anneau')).toBe(true);
    wire.hasContributed.mockResolvedValue(ok(false));
    expect(await ether.hasContributed('anneau')).toBe(false);
    wire.hasContributed.mockResolvedValue(refused('KENOS_UNAUTHENTICATED'));
    expect(await ether.hasContributed('anneau')).toBeNull();
    wire.hasContributed.mockRejectedValue(new TypeError('fetch failed'));
    expect(await ether.hasContributed('anneau')).toBeNull();
    expect(wire.hasContributed).toHaveBeenCalledWith({ p_constellation_id: 'anneau' });
  });
});

describe('a report', () => {
  it('is a reason code, never a text — and the ether says whether it was recorded', async () => {
    const wire = aWire();
    const ether = new SupabaseConstellations(wire);
    wire.report.mockResolvedValue(ok(true));
    expect(await ether.report('fermé', 'SPAM')).toBe(true);
    expect(wire.report).toHaveBeenCalledWith({ p_constellation_id: 'fermé', p_reason_code: 'SPAM' });
    wire.report.mockResolvedValue(ok(false));
    expect(await ether.report('fermé', 'SPAM')).toBe(false);
    wire.report.mockResolvedValue(refused('KENOS_INVALID_STATE'));
    await expect(ether.report('ouvert', 'SPAM')).rejects.toMatchObject({ code: 'invalidState' });
    wire.report.mockResolvedValue(refused('KENOS_RATE_LIMIT'));
    await expect(ether.report('fermé', 'SPAM')).rejects.toMatchObject({ code: 'rateLimit' });
    wire.report.mockResolvedValue(ok<boolean>(null));
    await expect(ether.report('fermé', 'SPAM')).rejects.toBeInstanceOf(EtherError);
  });
});
