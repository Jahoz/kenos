// The parity of the two ethers for the salons (ADR-005): the same gestures
// behind a door — sowing invited, the key resolving its ring, the ring
// hidden from the map, a wrong key, a second key cut, the door touched
// and locked, the guests closing it, the ether forgetting it — run against
// the demo and against the production repository over a wire that keeps
// the SQL's law as the migrations state it (20260905_constellation_salon,
// 20260917090000_salon_reseed), answer with the same code and the same word.
import { describe, expect, it } from 'vitest';
import { EtherError } from '../ether/wire';
import { createDemoConstellations, type DemoConstellations } from './demo';
import type { ConstellationRepository } from './repository';
import { SupabaseConstellations, type Answer, type ConstellationWire } from './supabase';
import { contributeRefusalMessage, isCorpseRefusal, reseedRefusalMessage, seedRefusalMessage } from './wire';
import type { ConstellationMeta, InvitedRow, SealedLine } from './wire';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const GHOST_TICK_MS = 45_000;
const OPEN_TTL = 7 * DAY;
const HEX_KEY = /^[0-9a-f]{32}$/;

type Clock = { now: number };

// A fingerprint stands for sha256 here: the ether keeps of a key only
// this, and a wrong key is one whose fingerprint differs.
const print = (token: string): string => `fp:${token}`;

// The SQL, read from the migrations, for one sower ('me') under one clock.
function sqlWire(clock: Clock): { wire: ConstellationWire; guests: (id: string, token: string) => void } {
  interface SqlLine {
    readonly by: string;
    readonly sealed: SealedLine;
  }
  interface SqlRing {
    state: 'OPEN' | 'CLOSED';
    readonly target: number;
    readonly createdAt: number;
    readonly seeder: string;
    invitePrint: string | null;
    readonly lines: SqlLine[];
  }
  const rows = new Map<string, SqlRing>();
  let counter = 0;
  let keyCount = 0;
  const ok = <T>(data: T | null): Answer<T> => ({ data, error: null });
  const no = <T>(message: string): Answer<T> => ({ data: null, error: { message } });
  const freshKey = (): string => {
    keyCount += 1;
    return `${String(keyCount).padStart(32, '0')}`;
  };
  // kenos_purge: an open ring the ether forgets after a week (read at
  // every ask, as the ether's table stands).
  const reap = (): void => {
    for (const [id, ring] of rows) if (ring.state === 'OPEN' && clock.now - ring.createdAt > OPEN_TTL) rows.delete(id);
  };
  const write = (ring: SqlRing, by: string, sealed: SealedLine): void => {
    ring.lines.push({ by, sealed });
    if (ring.lines.length >= ring.target) ring.state = 'CLOSED';
  };
  // The door's guard, inside the locked read (contribute_line,
  // peek_previous_line): a missing key and a wrong one raise the same word.
  const keyRefused = (ring: SqlRing, token: string | null | undefined): boolean =>
    ring.invitePrint !== null && ((token ?? '') === '' || print(token ?? '') !== ring.invitePrint);
  const metaOf = (id: string, ring: SqlRing): InvitedRow => ({
    id, seed_x: 0.5, seed_y: 0.5, kind: 'POEM', state: ring.state, line_count: ring.lines.length, target: ring.target,
  });

  const wire: ConstellationWire = {
    async seed({ p_invited }) {
      reap();
      counter += 1;
      const id = `sql-${counter}`;
      const token = p_invited ? freshKey() : null;
      rows.set(id, { state: 'OPEN', target: 4, createdAt: clock.now, seeder: 'me', invitePrint: token === null ? null : print(token), lines: [] });
      return ok([{ id, invite_token: token }]);
    },
    async contribute({ p_constellation_id: id, p_ciphertext, p_key, p_invite_token }) {
      reap();
      if (p_ciphertext.length < 1 || p_ciphertext.length > 2000) return no('KENOS_INVALID_LENGTH');
      const ring = rows.get(id);
      if (ring === undefined) return no('KENOS_NOT_FOUND');
      if (ring.state !== 'OPEN') return no('KENOS_CLOSED');
      if (keyRefused(ring, p_invite_token)) return no('KENOS_INVITE_UNKNOWN');
      if (ring.lines.some((line) => line.by === 'me')) return no('KENOS_ALREADY_CONTRIBUTED');
      const previous = ring.lines[ring.lines.length - 1]?.sealed ?? null;
      write(ring, 'me', { text: p_ciphertext, key: p_key });
      return ok({ count: ring.lines.length, previous });
    },
    async peek({ p_constellation_id: id, p_invite_token }) {
      reap();
      const ring = rows.get(id);
      if (ring === undefined) return no('KENOS_NOT_FOUND');
      if (ring.state !== 'OPEN') return no('KENOS_CLOSED');
      if (keyRefused(ring, p_invite_token)) return no('KENOS_INVITE_UNKNOWN');
      return ok<SealedLine>(ring.lines[ring.lines.length - 1]?.sealed ?? null);
    },
    async visible() {
      reap();
      // fetch_constellations: an OPEN salon does not exist on the map;
      // CLOSED, it joins the sky like any artifact.
      return ok([...rows.entries()].filter(([, row]) => row.invitePrint === null || row.state === 'CLOSED').map(([id, row]) => ({
        id, seed_x: 0.5, seed_y: 0.5, state: row.state, line_count: row.lines.length, target: row.target, created_at: null, kind: 'POEM', curated_by: null,
      })));
    },
    async read({ p_constellation_id: id }) {
      reap();
      const ring = rows.get(id);
      if (ring === undefined) return no('KENOS_NOT_FOUND');
      if (ring.state === 'OPEN') return no('KENOS_STILL_OPEN');
      return ok({ lines: ring.lines.map((line, index) => ({ ...line.sealed, line_number: index + 1 })) });
    },
    async hasContributed({ p_constellation_id: id }) {
      return ok(rows.get(id)?.lines.some((line) => line.by === 'me') ?? false);
    },
    async report() {
      return no('KENOS_INVALID_STATE');
    },
    async invited({ p_token }) {
      reap();
      if (p_token.length < 16 || p_token.length > 128) return no<InvitedRow>('KENOS_INVITE_UNKNOWN');
      const found = [...rows.entries()].find(([, row]) => row.invitePrint === print(p_token));
      if (found === undefined) return no<InvitedRow>('KENOS_INVITE_UNKNOWN');
      return ok(metaOf(found[0], found[1]));
    },
    async reseed({ p_constellation_id: id }) {
      reap();
      const ring = rows.get(id);
      // The door's silence: absent, public and not-yours are the same answer.
      if (ring === undefined || ring.invitePrint === null || ring.seeder !== 'me') return no<string>('KENOS_NOT_FOUND');
      if (ring.state !== 'OPEN') return no('KENOS_CLOSED');
      if (ring.lines.length > 0) return no('KENOS_LINES_EXIST');
      const token = freshKey();
      ring.invitePrint = print(token);
      return ok(token);
    },
  };
  // The guests the link reached: each gives a line behind the door, the
  // key checked inside the write, until the ring closes.
  const guests = (id: string, token: string): void => {
    const ring = rows.get(id);
    if (ring === undefined || keyRefused(ring, token)) throw new Error('the guests cannot enter');
    let n = 0;
    while (ring.state === 'OPEN') {
      n += 1;
      write(ring, `invité-${n}`, { text: `scellé-${n}`, key: 'une-clé' });
    }
  };
  return { wire, guests };
}

// What the guests do on each ether: the strangers the link reached fill
// the ring behind the door until it closes.
interface Guests {
  // On the SQL, they write at once; on the demo, the choir writes on the
  // ether's clock — one line a tick.
  come(id: string, token: string): Promise<void>;
  // The ether's own clock, when the calendar moves: the demo purges on
  // the tick; the SQL reads its table.
  settle(): Promise<void>;
}

const sqlGuestsOf = (wire: { guests: (id: string, token: string) => void }): Guests => ({
  come: async (id, token) => wire.guests(id, token),
  settle: async () => undefined,
});

async function demoGuests(ether: DemoConstellations, clock: Clock): Promise<Guests> {
  return {
    // The guests first close the ring: three lines are owed after the
    // sower's own, one a tick — the hand's grace is long gone.
    async come(id: string): Promise<void> {
      ether.inviteGuests(id);
      for (let ticks = 0; ticks < 12; ticks += 1) {
        const seen = (await ether.fetchVisible()).find((ring) => ring.id === id);
        if (seen !== undefined && seen.state === 'CLOSED') return;
        clock.now += GHOST_TICK_MS;
        await ether.tick();
      }
      throw new Error('the guests never closed the salon');
    },
    settle: async () => {
      await ether.tick();
    },
  };
}

// The claim's own word for a key (salon_claim_screen.dart, _resolve): a
// dead key is told so, anything else is the sky being far.
function claimVoice(error: unknown): string {
  return isCorpseRefusal(error) && error.code === 'inviteUnknown' ? 'dead' : 'unreachable';
}

// What a gesture answered: its value, or the ether's code and word.
type Outcome<T = unknown> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly code: string | null; readonly word: string };

async function attempt<T>(voice: (error: unknown) => string, gesture: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await gesture() };
  } catch (error) {
    const code = error instanceof Error && 'code' in error && typeof error.code === 'string' ? error.code : null;
    return { ok: false, code, word: voice(error) };
  }
}

const metaWord = (meta: ConstellationMeta): string => `${meta.state} ${meta.lineCount}/${meta.target} ${meta.kind}`;

// One sower's gestures behind a door, on whichever ether — every outcome
// recorded as a line of words.
async function play(ether: ConstellationRepository, guests: Guests, clock: Clock): Promise<string[]> {
  const trace: string[] = [];
  const step = async <T>(voice: (error: unknown) => string, gesture: () => Promise<T>, said: (value: T) => string = (value) => JSON.stringify(value)): Promise<T | null> => {
    const outcome = await attempt(voice, gesture);
    trace.push(outcome.ok ? `ok ${said(outcome.value)}` : `${outcome.code} ${outcome.word}`);
    return outcome.ok ? outcome.value : null;
  };
  const line = (id: string, text: string, token: string | undefined) => ether.contribute({ id, text, inviteToken: token });

  // The drop, behind a door: a key, once.
  const sown = await step(seedRefusalMessage, () => ether.seed({ x: 0.5, y: 0.5, invited: true }),
    (seeded) => `salon=${seeded.inviteToken !== null} hex=${seeded.inviteToken !== null && HEX_KEY.test(seeded.inviteToken)} ${metaWord(seeded.meta)}`);
  if (sown === null || sown.inviteToken === null) throw new Error('the invited seed was refused');
  const id = sown.meta.id;
  const key = sown.inviteToken;
  await step(claimVoice, () => ether.fetchInvited(key), metaWord);
  await step(seedRefusalMessage, () => ether.fetchVisible(), (rings) => `on the map: ${rings.length}`);
  // A wrong key, a missing key: the door says nothing about what is behind.
  await step(claimVoice, () => ether.fetchInvited('ffffffffffffffffffffffffffffffff'));
  await step(contributeRefusalMessage, () => line(id, 'sans la clé', undefined));
  await step(contributeRefusalMessage, () => ether.peekPrevious(id));
  await step(contributeRefusalMessage, () => ether.peekPrevious(id, 'ffffffffffffffffffffffffffffffff'));
  await step(contributeRefusalMessage, () => ether.peekPrevious(id, key), (tail) => `tail=${JSON.stringify(tail)}`);
  // The second key: cut while nobody wrote; the first dies with the cut.
  const fresh = await step(reseedRefusalMessage, () => ether.reseedKey(id), (token) => `hex=${HEX_KEY.test(token)}`);
  if (fresh === null) throw new Error('the second key was refused');
  await step(claimVoice, () => ether.fetchInvited(key));
  await step(claimVoice, () => ether.fetchInvited(fresh), metaWord);
  await step(reseedRefusalMessage, () => ether.reseedKey('anneau-inconnu'));
  // The door is touched: one line, behind the living key.
  await step(contributeRefusalMessage, () => line(id, 'la première ligne', fresh), (given) => `count=${given.count} previous=${JSON.stringify(given.previous)}`);
  await step(reseedRefusalMessage, () => ether.reseedKey(id));
  await step(seedRefusalMessage, () => ether.fetchVisible(), (rings) => `on the map: ${rings.length}`);
  await step(contributeRefusalMessage, () => ether.peekPrevious(id, fresh), (tail) => `tail=${JSON.stringify(tail)}`);
  await step(contributeRefusalMessage, () => line(id, 'la seconde', fresh));
  // The guests come; the ring closes; it joins the sky as an artifact.
  await guests.come(id, fresh);
  await step(claimVoice, () => ether.fetchInvited(fresh), metaWord);
  await step(seedRefusalMessage, () => ether.fetchVisible(), (rings) => `on the map: ${rings.map((ring) => `${ring.state} ${ring.lineCount}/${ring.target}`).join(', ')}`);
  await step(contributeRefusalMessage, () => line(id, 'trop tard', fresh));
  await step(contributeRefusalMessage, () => ether.read(id), (lines) => `read=${lines === null ? 'null' : `${lines.length} lines, first «${lines[0]?.text ?? ''}»`}`);
  await step(reseedRefusalMessage, () => ether.reseedKey(id));
  // The ether forgets an open salon at seven days: the link dies with the ring.
  clock.now += 2 * MINUTE + 1;
  const second = await step(seedRefusalMessage, () => ether.seed({ x: 0.6, y: 0.5, invited: true }), (seeded) => `hex=${seeded.inviteToken !== null && HEX_KEY.test(seeded.inviteToken)}`);
  if (second === null || second.inviteToken === null) throw new Error('the second invited seed was refused');
  await step(claimVoice, () => ether.fetchInvited(second.inviteToken as string), metaWord);
  clock.now += OPEN_TTL + 1;
  await guests.settle();
  await step(claimVoice, () => ether.fetchInvited(second.inviteToken as string));
  return trace;
}

describe('the demo and the production ether, behind a door', () => {
  it('answer the same gestures with the same code and the same word', async () => {
    const demoClock: Clock = { now: 1_000_000 };
    const demo = await createDemoConstellations({ now: () => demoClock.now, random: () => 0, demoSeeds: false });
    const sqlClock: Clock = { now: 1_000_000 };

    const demoTrace = await play(demo, await demoGuests(demo, demoClock), demoClock);
    const sql = sqlWire(sqlClock);
    const sqlTrace = await play(new SupabaseConstellations(sql.wire), sqlGuestsOf(sql), sqlClock);

    expect(sqlTrace).toEqual(demoTrace);
    expect(demoTrace).toEqual([
      'ok salon=true hex=true OPEN 0/4 POEM',
      'ok OPEN 0/4 POEM',
      'ok on the map: 0',
      'inviteUnknown dead',
      "inviteUnknown LE SALON N'A PAS RECONNU TA CLÉ.",
      "inviteUnknown LE SALON N'A PAS RECONNU TA CLÉ.",
      "inviteUnknown LE SALON N'A PAS RECONNU TA CLÉ.",
      'ok tail=null',
      'ok hex=true',
      'inviteUnknown dead',
      'ok OPEN 0/4 POEM',
      'notFound AUCUNE PORTE À RESEMER.',
      'ok count=1 previous=null',
      'linesExist LA PORTE A DÉJÀ ÉTÉ TOUCHÉE.',
      'ok on the map: 0',
      'ok tail={"number":0,"text":"la première ligne"}',
      'alreadyContributed TA PHRASE EST DÉJÀ DANS CE CORPS.',
      'ok CLOSED 4/4 POEM',
      'ok on the map: CLOSED 4/4',
      "closed LE POÈME S'EST REFERMÉ AILLEURS.",
      'ok read=4 lines, first «la première ligne»',
      "closed LE POÈME S'EST REFERMÉ.",
      'ok hex=true',
      'ok OPEN 0/4 POEM',
      'inviteUnknown dead',
    ]);
  });

  it('on the demo, the guests come only once the link left the device', async () => {
    const clock: Clock = { now: 1_000_000 };
    const ether = await createDemoConstellations({ now: () => clock.now, random: () => 0, demoSeeds: false });
    const { meta, inviteToken } = await ether.seed({ x: 0.5, y: 0.5, invited: true });
    // Three breaths of the choir pass: nobody knocks at an unshared door.
    for (let i = 0; i < 3; i += 1) {
      clock.now += GHOST_TICK_MS;
      await ether.tick();
    }
    expect((await ether.fetchInvited(inviteToken ?? '')).lineCount).toBe(0);
    ether.inviteGuests(meta.id);
    for (let i = 0; i < 4; i += 1) {
      clock.now += GHOST_TICK_MS;
      await ether.tick();
    }
    expect((await ether.fetchInvited(inviteToken ?? '')).state).toBe('CLOSED');
  });

  it('a far ether is the sky being far — never a dead key', async () => {
    const wire = sqlWire({ now: 1_000_000 }).wire;
    const far: ConstellationWire = { ...wire, invited: async () => ({ data: null, error: { message: 'TypeError: fetch failed' } }) };
    await expect(new SupabaseConstellations(far).fetchInvited('0f3a9c7e5b2d4186a9c0e7f1b3d5c7a9')).rejects.toBeInstanceOf(EtherError);
    // A door that answers nothing of a ring is not a ring either.
    const empty: ConstellationWire = { ...wire, invited: async () => ({ data: null, error: null }) };
    await expect(new SupabaseConstellations(empty).fetchInvited('0f3a9c7e5b2d4186a9c0e7f1b3d5c7a9')).rejects.toBeInstanceOf(EtherError);
  });
});
