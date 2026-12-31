// The parity of the two ethers for LA BRAISE (ADR-005): the same gestures,
// run against the demo (LocalBraiseRepository's port) and against the
// production path over a wire that keeps the SQL's law as the migrations
// state it (20260919100000_braise_passage.sql, 20260919140000_braise_
// census.sql) — answer with the same code and the same word. And where
// the product's demo diverges BY DESIGN (no clock, no tombstone), the
// divergence is written here, so nobody mistakes it for a drift.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DemoEther } from '../ether/demo-service';
import type { EtherRepository } from '../ether/repository';
import { ETHER_VOICES, etherFailure } from '../ether/wire';
import { claimPassageOn, forgePassageOn, type Answer, type BraiseWire } from './wire';

type Hands = Pick<EtherRepository, 'forgePassage' | 'claimPassage'>;

const MINUTE = 60 * 1000;
const DEAD = 'passageUnknown LA BRAISE S’EST ÉTEINTE.';
const FORGED = 'forge <32 hex>';

// The SQL, read from the migrations, for one clock: who asks (`who`), the
// fingerprints alive, the bodies that transmitted.
function sqlWire() {
  const clock = { now: 1_000_000, who: 'le-vieux-corps' };
  const passages = new Map<string, { old: string; expires: number }>();
  const passed = new Set<string>();
  let drawn = 0;
  const sha = (key: string): string => createHash('sha256').update(key).digest('hex');
  const no = <T>(message: string): Answer<T> => ({ data: null, error: { message } });
  const ok = <T>(data: T): Answer<T> => ({ data, error: null });
  const wire: BraiseWire = {
    // forge_passage: the old body hands its ember over — one live ember
    // a body: forging again kills the previous link.
    async forgePassage() {
      if (passed.has(clock.who)) return no('KENOS_BRAISE_PASSED');
      for (const [hash, passage] of passages) if (passage.old === clock.who) passages.delete(hash);
      drawn += 1;
      const key = `${drawn.toString(16).padStart(8, '0')}0123456789abcdef0123456789abcdef`.slice(0, 32);
      passages.set(sha(key), { old: clock.who, expires: clock.now + 10 * MINUTE });
      return ok(key);
    },
    // claim_passage: missing, wrong, expired, self-addressed and replayed
    // keys all answer alike — and the claim extinguishes the old body.
    async claimPassage({ p_key: key }) {
      if (passed.has(clock.who)) return no('KENOS_BRAISE_PASSED');
      if (key === null || key.length < 16 || key.length > 128) return no('KENOS_PASSAGE_UNKNOWN');
      const passage = passages.get(sha(key));
      if (passage === undefined || passage.expires <= clock.now || passage.old === clock.who) return no('KENOS_PASSAGE_UNKNOWN');
      passed.add(passage.old);
      passages.delete(sha(key));
      return ok(undefined);
    },
  };
  const hands: Hands = { forgePassage: () => forgePassageOn(wire), claimPassage: (key) => claimPassageOn(wire, key) };
  return { wire, clock, passed, hands };
}

// What a gesture answered: its value, or the ether's code and word.
async function attempt(gesture: () => Promise<unknown>): Promise<string> {
  try {
    const value = await gesture();
    if (typeof value === 'string') return /^[0-9a-f]{32}$/.test(value) ? FORGED : `ok ${value}`;
    return value === undefined ? 'ok' : `ok ${JSON.stringify(value)}`;
  } catch (cause) {
    const code = etherFailure(cause).code;
    return `${code} ${ETHER_VOICES[code]}`;
  }
}

// The story both ethers are told: the old body forges twice (the first
// link dies at the second forge), nobody's key knocks, a key too short,
// then the new body claims the live one — and the replay is refused.
async function play(ether: Hands, theNewBody: () => void): Promise<{ trace: string[]; live: string }> {
  const trace: string[] = [];
  const step = async (gesture: () => Promise<unknown>): Promise<void> => {
    trace.push(await attempt(gesture));
  };
  const first = await ether.forgePassage();
  trace.push(FORGED);
  const live = await ether.forgePassage();
  trace.push(FORGED);
  // The first link died at the second forge; then nobody's key; then too short.
  await step(() => ether.claimPassage(first));
  await step(() => ether.claimPassage('ffffffffffffffffffffffffffffffff'));
  await step(() => ether.claimPassage('ab'));
  theNewBody();
  await step(() => ether.claimPassage(live));
  await step(() => ether.claimPassage(live));
  return { trace, live };
}

describe('the demo and the production ether, for the ember', () => {
  it('answer the same gestures with the same code and the same word', async () => {
    // Production: the SQL's law; the new body is another session.
    const sql = sqlWire();
    const production = await play(sql.hands, () => {
      sql.clock.who = 'le-nouveau-corps';
    });
    // Demo: the ember lives in the page's memory (LocalBraiseRepository) —
    // the claim is the same page's.
    const demo = await DemoEther.open({ latencyMs: 0, simulateReceptions: false });
    const offline = await play(demo, () => undefined);

    expect(production.live).toMatch(/^[0-9a-f]{32}$/);
    expect(offline.live).toMatch(/^[0-9a-f]{32}$/);
    expect(offline.trace).toEqual([FORGED, FORGED, DEAD, DEAD, DEAD, 'ok', DEAD]);
    expect(production.trace).toEqual(offline.trace);
    // The claim consumed both: nothing is left to claim on either ether.
    expect(await attempt(() => sql.hands.claimPassage(production.live))).toBe(DEAD);
    expect(await attempt(() => demo.claimPassage(offline.live))).toBe(DEAD);
  });

  it('the demo keeps no clock and no tombstone — LocalBraiseRepository’s own law, not a drift', async () => {
    const sql = sqlWire();
    const demo = await DemoEther.open({ latencyMs: 0, simulateReceptions: false });
    // Ten minutes pass for both: the ether's ember is ash, the demo's still burns.
    const etherEmber = await sql.hands.forgePassage();
    const demoEmber = await demo.forgePassage();
    sql.clock.now += 11 * MINUTE;
    expect(await attempt(() => sql.hands.claimPassage(etherEmber))).toBe(DEAD);
    expect(await attempt(() => demo.claimPassage(demoEmber))).toBe('ok');
    // A body that transmitted: the ether refuses it a new ember; the demo
    // has no kenos_passed — it forges on (and remaps nothing: there is
    // nothing to remap in a page's memory).
    const heir = await sql.hands.forgePassage();
    sql.clock.who = 'le-nouveau-corps';
    await sql.hands.claimPassage(heir);
    sql.clock.who = 'le-vieux-corps';
    expect(await attempt(() => sql.hands.forgePassage())).toBe(`braisePassed ${ETHER_VOICES.braisePassed}`);
    expect(await attempt(() => demo.forgePassage())).toBe(FORGED);
  });

  it('a session the ether does not know is said so — never a dead link', async () => {
    const wire: BraiseWire = {
      forgePassage: async () => ({ data: null, error: { message: 'KENOS_UNAUTHENTICATED' } }),
      claimPassage: async () => ({ data: null, error: { message: 'KENOS_UNAUTHENTICATED' } }),
    };
    expect(await attempt(() => forgePassageOn(wire))).toBe(`unauthenticated ${ETHER_VOICES.unauthenticated}`);
    expect(await attempt(() => claimPassageOn(wire, 'ab'.repeat(16)))).toBe(`unauthenticated ${ETHER_VOICES.unauthenticated}`);
  });

  it('an answer that is not an ember is not a link any body could claim', async () => {
    const odd: BraiseWire = { forgePassage: async () => ({ data: 'pas-une-cle', error: null }), claimPassage: async () => ({ data: undefined, error: null }) };
    expect(await attempt(() => forgePassageOn(odd))).toBe(`unreachable ${ETHER_VOICES.unreachable}`);
    const none: BraiseWire = { forgePassage: async () => ({ data: null, error: null }), claimPassage: async () => ({ data: undefined, error: null }) };
    expect(await attempt(() => forgePassageOn(none))).toBe(`unreachable ${ETHER_VOICES.unreachable}`);
  });
});
