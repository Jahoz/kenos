import { describe, expect, it } from 'vitest';
import { authFailure, guardianFailure, GuardianError } from './errors';
import type { AdminMetrics } from './metrics';
import { SupabaseGuardianRepository, type GuardianDoor } from './repository';

// The ether's answers as the local stack gives them: plain objects
// carrying `code` and `message`, not Error instances.
const FORBIDDEN_MESSAGE = { code: 'P0001', message: 'KENOS_FORBIDDEN', details: null, hint: null, name: 'PostgrestError' };
const ANON_CANNOT_RESOLVE = { code: '42501', message: 'permission denied for function admin_fetch_metrics', details: null, hint: null, name: 'PostgrestError' };
const NOT_FOUND = { code: 'P0001', message: 'KENOS_NOT_FOUND', details: null, hint: null, name: 'PostgrestError' };

type Scripted = { data?: unknown; error?: unknown };

function fakeDoor(script: Record<string, Scripted> = {}): { door: GuardianDoor; calls: { call: string; args: unknown }[] } {
  const calls: { call: string; args: unknown }[] = [];
  const answer = async (call: string, args: unknown): Promise<{ data: unknown; error: unknown }> => {
    calls.push({ call, args });
    const scripted = script[call];
    return { data: scripted?.data ?? null, error: scripted?.error ?? null };
  };
  const door: GuardianDoor = {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      signInWithPassword: (credentials) => answer('signIn', credentials),
      signOut: () => answer('signOut', null),
    },
    fetchMetrics: (days) => answer('fetchMetrics', days),
    listConstellationReports: () => answer('reports', null),
    retractConstellation: (id) => answer('retract', id),
    listVestigeProposals: () => answer('proposals', null),
    decideVestigeProposal: (id, approve) => answer('decide', { id, approve }),
    fetchVestiges: () => answer('vestiges', null),
    setVestigeLive: (id, live) => answer('setLive', { id, live }),
    sowVestiges: (count, theme) => answer('sow', { count, theme }),
  };
  return { door, calls };
}

const SKY: AdminMetrics = { series: [], live: { echoesDrifting: 2, usersTotal: 55, constellationsOpen: 0, constellationsClosed: 3, salonsOpen: 0, vestigesLive: 32, vestigeProposalsPending: 0, reportsOpen: 0, constellationReportsOpen: 3, braisesPending: 0 }, sectors: [], derived: { medianDriftSeconds: null, traceRate: null, reboundRate: null }, census: { fresh: 0, week: 0, ancient: 0, mediaKinds: {}, themes: {} } };

async function signedIn(script: Record<string, Scripted> = {}): Promise<{ repo: SupabaseGuardianRepository; calls: { call: string; args: unknown }[] }> {
  const { door, calls } = fakeDoor({ signIn: { data: { session: { access_token: 'jwt' } } }, ...script });
  const repo = new SupabaseGuardianRepository(door);
  await repo.signIn('gardien@kenos.local', 'le long secret');
  expect(repo.isSignedIn).toBe(true);
  return { repo, calls };
}

describe('what the ether said', () => {
  it('reads KENOS_FORBIDDEN and errcode 42501 as a withdrawn rank — whichever way the ether says it', () => {
    expect(guardianFailure(FORBIDDEN_MESSAGE).code).toBe('forbidden');
    expect(guardianFailure(ANON_CANNOT_RESOLVE).code).toBe('forbidden');
    // A thrown Error carries the same message.
    expect(guardianFailure(new Error('KENOS_FORBIDDEN')).code).toBe('forbidden');
  });

  it('reads KENOS_NOT_FOUND as introuvable, KENOS_UNAUTHENTICATED as a session gone, anything else as a road', () => {
    expect(guardianFailure(NOT_FOUND).code).toBe('notFound');
    expect(guardianFailure({ code: 'P0001', message: 'KENOS_UNAUTHENTICATED' }).code).toBe('unauthenticated');
    expect(guardianFailure(new TypeError('fetch failed')).code).toBe('unreachable');
    expect(guardianFailure({ message: 'relation does not exist' }).code).toBe('unreachable');
    expect(guardianFailure('a string').code).toBe('unreachable');
    // The repository's own failures are kept as they are.
    const kept = new GuardianError('noSession');
    expect(guardianFailure(kept)).toBe(kept);
  });

  it('reads the threshold by its answer, never by a status alone: refused words are not a dead road', () => {
    expect(authFailure({ name: 'AuthApiError', status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' }).code).toBe('invalidCredentials');
    expect(authFailure({ name: 'AuthApiError', status: 422, code: 'email_not_confirmed', message: 'Email not confirmed' }).code).toBe('invalidCredentials');
    expect(authFailure({ name: 'AuthApiError', status: 429, code: 'over_request_rate_limit', message: 'Too many requests' }).code).toBe('invalidCredentials');
    expect(authFailure({ name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' }).code).toBe('unreachable');
    expect(authFailure({ status: 0 }).code).toBe('unreachable');
    expect(authFailure(new TypeError('NetworkError when attempting to fetch resource.')).code).toBe('unreachable');
  });
});

describe('the guardian’s repository over a door', () => {
  it('never reaches the door without a session', async () => {
    const { door, calls } = fakeDoor();
    const repo = new SupabaseGuardianRepository(door);
    const refused = async (call: () => Promise<unknown>): Promise<void> => {
      await expect(call()).rejects.toMatchObject({ code: 'noSession' });
    };
    await refused(() => repo.fetchMetrics());
    await refused(() => repo.fetchConstellationReports());
    await refused(() => repo.retractConstellation('x'));
    await refused(() => repo.fetchVestigeProposals());
    await refused(() => repo.decideVestigeProposal('x', true));
    await refused(() => repo.fetchVestigeLibrary());
    await refused(() => repo.setVestigeLive('x', true));
    await refused(() => repo.sowVestiges(6, 'thème'));
    expect(calls).toEqual([]);
    expect(repo.isSignedIn).toBe(false);
  });

  it('crosses the threshold on the Dart’s own words — the email as trimmed, the password as typed', async () => {
    const { door, calls } = fakeDoor({ signIn: { data: { session: { access_token: 'jwt' }, user: { id: 'u' } } } });
    const repo = new SupabaseGuardianRepository(door);
    await repo.signIn('gardien@kenos.local', 'le long secret');
    expect(calls).toEqual([{ call: 'signIn', args: { email: 'gardien@kenos.local', password: 'le long secret' } }]);
    expect(repo.isSignedIn).toBe(true);
  });

  it('refuses the words the ether refuses, and stays outside', async () => {
    const { door } = fakeDoor({ signIn: { error: { name: 'AuthApiError', status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' } } });
    const repo = new SupabaseGuardianRepository(door);
    await expect(repo.signIn('intrus@kenos.local', 'mauvais mot')).rejects.toMatchObject({ code: 'invalidCredentials' });
    expect(repo.isSignedIn).toBe(false);
  });

  it('says the threshold is unreachable when the road never answered — and when it answered no session at all', async () => {
    const dead = fakeDoor({ signIn: { error: { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' } } });
    await expect(new SupabaseGuardianRepository(dead.door).signIn('g', 'x')).rejects.toMatchObject({ code: 'unreachable' });
    const empty = fakeDoor({ signIn: { data: null } });
    await expect(new SupabaseGuardianRepository(empty.door).signIn('g', 'x')).rejects.toMatchObject({ code: 'invalidCredentials' });
  });

  it('holds the session in memory — and closes it even when the ether cannot hear the sign-out', async () => {
    const { door } = fakeDoor({ signIn: { data: { session: { access_token: 'jwt' } } }, signOut: { error: { message: 'network' } } });
    const repo = new SupabaseGuardianRepository(door);
    await repo.signIn('g', 'x');
    await repo.signOut();
    expect(repo.isSignedIn).toBe(false);
    const broken = fakeDoor({ signIn: { data: { session: { access_token: 'jwt' } } } });
    const other = new SupabaseGuardianRepository(broken.door);
    await other.signIn('g', 'x');
    broken.door.auth.signOut = () => Promise.reject(new Error('socket hang up'));
    await other.signOut();
    expect(other.isSignedIn).toBe(false);
  });

  it('asks the ether for its widest sky, and re-reads the answer before the ledger sees it', async () => {
    const { repo, calls } = await signedIn({
      fetchMetrics: { data: { series: [{ day: '2026-12-30', echoes_launched: 12 }], live: { echoes_drifting: 2 }, sectors: [[3, 4, 18]], derived: { median_drift_seconds: 3842 }, census: { echo_ages: { fresh: 2 } } } },
    });
    const metrics = await repo.fetchMetrics(90);
    expect(calls.at(-1)).toEqual({ call: 'fetchMetrics', args: 90 });
    expect(metrics.live.echoesDrifting).toBe(2);
    expect(metrics.series[0]?.launched).toBe(12);
    expect(metrics.sectors).toEqual([{ x: 3, y: 4, count: 18 }]);
    expect(metrics.derived.medianDriftSeconds).toBe(3842);
    expect(metrics.census.fresh).toBe(2);
    // An answer that is not an object is an empty sky, never a throw.
    const odd = await signedIn({ fetchMetrics: { data: 'nope' } });
    expect((await odd.repo.fetchMetrics()).series).toEqual([]);
  });

  it('reads the reports as shapes, the shards as clear culture', async () => {
    const { repo } = await signedIn({
      reports: { data: [{ constellation_id: 'c1', report_count: 3, latest_reason: 'SPAM', kind: 'POEM', is_curated: false, seed_x: 0.3, seed_y: 0.6, moon_days_left: 20 }] },
      proposals: { data: [{ id: 'p1', kind: 'haiku', text: 'Un haïku', source: 'kenos', theme: 'astronomie', proposed_at: '2026-12-30 08:12' }] },
      vestiges: { data: [{ id: 'v1', kind: 'fact', text: 'Un fait', source: 'astronomie', live: false, created_on: '2026-12-03' }] },
    });
    expect((await repo.fetchConstellationReports())[0]?.constellationId).toBe('c1');
    expect((await repo.fetchVestigeProposals())[0]?.text).toBe('Un haïku');
    expect((await repo.fetchVestigeLibrary())[0]?.live).toBe(false);
  });

  it('RETRANCHER sends the id and only the id; a withdrawn rank or a missing artifact comes back as its code', async () => {
    const refused = await signedIn({ retract: { error: FORBIDDEN_MESSAGE } });
    await expect(refused.repo.retractConstellation('c1')).rejects.toMatchObject({ code: 'forbidden' });
    expect(refused.calls.at(-1)).toEqual({ call: 'retract', args: 'c1' });
    const gone = await signedIn({ retract: { error: NOT_FOUND } });
    await expect(gone.repo.retractConstellation('c1')).rejects.toMatchObject({ code: 'notFound' });
    const anon = await signedIn({ retract: { error: ANON_CANNOT_RESOLVE } });
    await expect(anon.repo.retractConstellation('c1')).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('p_approve is always an explicit boolean — publish true, discard false', async () => {
    const { repo, calls } = await signedIn({ decide: { data: true } });
    expect(await repo.decideVestigeProposal('p1', true)).toBe(true);
    expect(await repo.decideVestigeProposal('p2', false)).toBe(true);
    expect(calls.filter((call) => call.call === 'decide')).toEqual([
      { call: 'decide', args: { id: 'p1', approve: true } },
      { call: 'decide', args: { id: 'p2', approve: false } },
    ]);
    // The ether's false is read as false.
    const odd = await signedIn({ decide: { data: null } });
    expect(await odd.repo.decideVestigeProposal('p3', true)).toBe(false);
  });

  it('reads the library in the French canon, and sends the lever the opposite of what stands', async () => {
    const { repo, calls } = await signedIn({ setLive: {} });
    await repo.fetchVestigeLibrary();
    await repo.setVestigeLive('v1', false);
    await repo.setVestigeLive('v1', true);
    expect(calls.at(-3)).toEqual({ call: 'vestiges', args: null });
    expect(calls.slice(-2)).toEqual([
      { call: 'setLive', args: { id: 'v1', live: false } },
      { call: 'setLive', args: { id: 'v1', live: true } },
    ]);
    const gone = await signedIn({ setLive: { error: NOT_FOUND } });
    await expect(gone.repo.setVestigeLive('nope', true)).rejects.toMatchObject({ code: 'notFound' });
  });

  it('says each of the engine’s reasons — with its detail riding along — and never throws them', async () => {
    const words = [
      { sown: 0, reason: 'unconfigured', detail: 'unconfigured' },
      { sown: 0, reason: 'forbidden' },
      { sown: 0, generated: 0, reason: 'empty' },
      { sown: 0, reason: 'ai', detail: 'ai 500: upstream' },
      { sown: 0, generated: 4, reason: 'rpc' },
      { sown: 3, generated: 5, verified: 3 },
    ];
    for (const answer of words) {
      const { repo, calls } = await signedIn({ sow: { data: answer } });
      expect(await repo.sowVestiges(8, 'l’océan de nuit')).toEqual({
        sown: answer.sown,
        generated: answer.generated ?? 0,
        reason: answer.reason ?? null,
        detail: answer.detail ?? null,
        verified: answer.verified === 3,
      });
      expect(calls.at(-1)).toEqual({ call: 'sow', args: { count: 8, theme: 'l’océan de nuit' } });
    }
  });

  it('throws on a dead road to the Edge and on its own closed door — anything else is the ether’s refusal', async () => {
    const dead = await signedIn({ sow: { error: { name: 'FunctionsFetchError', message: 'Failed to fetch' } } });
    await expect(dead.repo.sowVestiges(6, 't')).rejects.toMatchObject({ code: 'unreachable' });
    const noSession = await signedIn({ sow: { error: { name: 'FunctionsHttpError', context: { status: 401 } } } });
    await expect(noSession.repo.sowVestiges(6, 't')).rejects.toMatchObject({ code: 'unauthenticated' });
    const forbidden = await signedIn({ sow: { error: { name: 'FunctionsHttpError', context: { status: 403 } } } });
    await expect(forbidden.repo.sowVestiges(6, 't')).rejects.toMatchObject({ code: 'forbidden' });
    const crashed = await signedIn({ sow: { error: { name: 'FunctionsHttpError', context: { status: 500 } } } });
    expect(await crashed.repo.sowVestiges(6, 't')).toEqual({ sown: 0, generated: 0, reason: 'rpc', detail: null, verified: false });
    const relay = await signedIn({ sow: { error: { name: 'FunctionsRelayError' } } });
    expect((await relay.repo.sowVestiges(6, 't')).reason).toBe('rpc');
  });

  it('carries the whole sky through the door, re-read from the wire', async () => {
    const { repo } = await signedIn({
      fetchMetrics: {
        data: {
          series: [{ day: '2026-12-30', echoes_launched: 3, echoes_consumed: 2, echoes_rebound: 1, traces_left: 1, reports_filed: 0, corpses_seeded: 1, corpses_closed: 1, lines_contributed: 4, new_users: 2, active_readers: 3, salons_seeded: 1, corpses_reported: 3, corpses_retracted: 0, vestiges_published: 1, braises_passed: 0 }],
          live: { echoes_drifting: 2, users_total: 55, constellations_open: 0, constellations_closed: 3, salons_open: 0, vestiges_live: 32, vestige_proposals_pending: 0, reports_open: 0, constellation_reports_open: 3, braises_pending: 0 },
          sectors: [[3, 4, 18]],
          derived: { median_drift_seconds: 3842, trace_rate_30d: 0.267, rebound_rate_30d: 0.14 },
          census: { echo_ages: { fresh: 2, week: 0, ancient: 0 }, media_kinds: { TEXT: 2 }, themes: { TEAL: 1, INDIGO: 1 } },
        },
      },
    });
    expect(await repo.fetchMetrics()).toEqual({
      series: [{ day: '2026-12-30', launched: 3, consumed: 2, rebound: 1, traces: 1, reports: 0, corpsesSeeded: 1, corpsesClosed: 1, lines: 4, newUsers: 2, activeReaders: 3, salonsSeeded: 1, corpsesReported: 3, corpsesRetracted: 0, vestigesPublished: 1, braisesPassed: 0 }],
      live: SKY.live,
      sectors: [
        { x: 3, y: 4, count: 18 },
      ],
      derived: { medianDriftSeconds: 3842, traceRate: 0.267, reboundRate: 0.14 },
      census: { fresh: 2, week: 0, ancient: 0, mediaKinds: { TEXT: 2 }, themes: { TEAL: 1, INDIGO: 1 } },
    });
  });
});
