import { describe, expect, it } from 'vitest';
import { createGate, type GateState } from './gate';
import { GuardianError } from './errors';
import { isSilent, type AdminMetrics, type ConstellationReportSummary, type SowResult, type VestigeLibraryEntry, type VestigeProposal } from './metrics';
import type { GuardianRepository } from './repository';
import { LEDGER_WORDS, OBSERVATORY_WORDS, PORT_WORDS } from './words';

function point(day: string, silent: boolean) {
  return {
    day,
    launched: silent ? 0 : 10,
    consumed: silent ? 0 : 8,
    rebound: silent ? 0 : 2,
    traces: 3,
    reports: 0,
    corpsesSeeded: 2,
    corpsesClosed: 1,
    lines: 9,
    newUsers: 5,
    activeReaders: 6,
    salonsSeeded: 0,
    corpsesReported: 0,
    corpsesRetracted: 0,
    vestigesPublished: 0,
    braisesPassed: 0,
  };
}

// The Dart's own fake sky (test/observatory_gate_test.dart).
function sky(silent = false): AdminMetrics {
  return {
    series: Array.from({ length: 90 }, (_, i) => point(`2026-10-${String((i % 28) + 1).padStart(2, '0')}`, silent)),
    live: { echoesDrifting: silent ? 0 : 87, usersTotal: 412, constellationsOpen: 14, constellationsClosed: 26, salonsOpen: 0, vestigesLive: 29, vestigeProposalsPending: 0, reportsOpen: 3, constellationReportsOpen: 0, braisesPending: 0 },
    sectors: [
      { x: 3, y: 4, count: 18 },
      { x: 5, y: 2, count: 7 },
    ],
    derived: { medianDriftSeconds: 3842, traceRate: 0.27, reboundRate: 0.14 },
    census: { fresh: 0, week: 0, ancient: 0, mediaKinds: {}, themes: {} },
  };
}

const REPORT: ConstellationReportSummary = { constellationId: 'demo-report-1', reportCount: 3, latestReason: 'INAPPROPRIATE', kind: 'POEM', isCurated: false, seedX: 0.42, seedY: 0.37, moonDaysLeft: 24, latestReportedAt: Date.now() - 3 * 3600 * 1000 };

class FakeRepo implements GuardianRepository {
  signedIn = false;
  signOuts = 0;
  fetches = 0;
  askedDays: number | null = null;
  metrics: AdminMetrics = sky();
  reports: ConstellationReportSummary[] = [];
  // What the next call throws.
  fail: GuardianError | null = null;
  retractFail: GuardianError | null = null;
  signInFail: GuardianError | null = null;
  retracted: string[] = [];

  get isSignedIn(): boolean {
    return this.signedIn;
  }

  async signIn(): Promise<void> {
    if (this.signInFail !== null) throw this.signInFail;
    this.signedIn = true;
  }

  async signOut(): Promise<void> {
    this.signOuts += 1;
    this.signedIn = false;
  }

  async fetchMetrics(days = 30): Promise<AdminMetrics> {
    this.fetches += 1;
    this.askedDays = days;
    if (this.fail !== null) throw this.fail;
    return this.metrics;
  }

  async fetchConstellationReports(): Promise<ConstellationReportSummary[]> {
    if (this.fail !== null) throw this.fail;
    return this.reports;
  }

  async retractConstellation(id: string): Promise<void> {
    this.retracted.push(id);
    if (this.retractFail !== null) throw this.retractFail;
    this.reports = this.reports.filter((report) => report.constellationId !== id);
  }

  async fetchVestigeProposals(): Promise<VestigeProposal[]> {
    return [];
  }

  async decideVestigeProposal(): Promise<boolean> {
    return true;
  }

  async fetchVestigeLibrary(): Promise<VestigeLibraryEntry[]> {
    return [];
  }

  async setVestigeLive(): Promise<void> {}

  async sowVestiges(): Promise<SowResult> {
    return { sown: 0, generated: 0, reason: 'demo', detail: null, verified: false };
  }
}

// Records every state the machine publishes, in order.
function watch(gate: ReturnType<typeof createGate>): GateState[] {
  const seen: GateState[] = [];
  gate.subscribe((state) => seen.push(state));
  return seen;
}

describe('the threshold of the Observatory', () => {
  it('refuses the words the ether refuses: the threshold stays, and says so in its own word', async () => {
    const repo = new FakeRepo();
    repo.signInFail = new GuardianError('invalidCredentials');
    const gate = createGate(repo);
    await gate.enter();
    await gate.cross('intrus@kenos.local', 'mauvais mot');
    expect(gate.state).toMatchObject({ phase: 'threshold', gateBusy: false, gateError: 'LE SEUIL REFUSE CES MOTS.' });
    expect(repo.isSignedIn).toBe(false);
  });

  it('says the threshold is unreachable — not that the words were refused', async () => {
    const repo = new FakeRepo();
    repo.signInFail = new GuardianError('unreachable');
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    expect(gate.state.gateError).toBe(OBSERVATORY_WORDS.unreachable);
    expect(gate.state.phase).toBe('threshold');
  });

  it('crosses on true words, then reads the ledger', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.enter();
    expect(repo.fetches).toBe(0);
    await gate.cross('gardien@kenos.local', 'le long secret');
    expect(repo.isSignedIn).toBe(true);
    expect(gate.state).toMatchObject({ phase: 'data', gateBusy: false, gateError: null });
    expect(gate.state.metrics?.live.usersTotal).toBe(412);
    expect(repo.fetches).toBe(1);
  });

  it('asks the ether for its widest sky — ninety days — and both answers or none', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    expect(repo.askedDays).toBe(90);
    expect(gate.state.metrics?.series).toHaveLength(90);
    expect(gate.state.reports).toEqual([]);
  });

  it('does not cross twice at once', async () => {
    const repo = new FakeRepo();
    const hold: { release: () => void } = { release: () => {} };
    repo.signIn = () =>
      new Promise<void>((resolve) => {
        hold.release = () => {
          repo.signedIn = true;
          resolve();
        };
      });
    const gate = createGate(repo);
    const seen = watch(gate);
    const first = gate.cross('g', 'x');
    await gate.cross('g', 'x');
    expect(seen.filter((state) => state.gateBusy)).toHaveLength(1);
    hold.release();
    await first;
    expect(gate.state.phase).toBe('data');
  });

  it('keeps a guardian who returns: a session held never re-signs, and a ledger read is not asked for again', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    expect(repo.fetches).toBe(1);
    await gate.enter();
    await gate.enter();
    expect(repo.fetches).toBe(1);
    expect(gate.state.phase).toBe('data');
    expect(repo.isSignedIn).toBe(true);
  });
});

describe('the ledger', () => {
  it('RAFRAÎCHIR asks the ether again — never live, never on its own', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    expect(repo.fetches).toBe(1);
    await gate.load();
    expect(repo.fetches).toBe(2);
    expect(gate.state.phase).toBe('data');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(repo.fetches).toBe(2);
  });

  it('says a silent ether gently — and RECHERCHER asks again', async () => {
    const repo = new FakeRepo();
    repo.metrics = sky(true);
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    expect(gate.state.phase).toBe('silent');
    repo.metrics = sky();
    await gate.load();
    expect(gate.state.phase).toBe('data');
  });

  it('says the sky withdrew when the ether cannot be read — FRANCHIR À NOUVEAU reads again while a session is held', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    repo.fail = new GuardianError('unreachable');
    await gate.load();
    expect(gate.state.phase).toBe('error');
    expect(repo.isSignedIn).toBe(true);
    repo.fail = null;
    await gate.load();
    expect(gate.state.phase).toBe('data');
  });

  it('closes the threshold on FERMER LE SEUIL — the only gesture of the screen that does', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    await gate.closeThreshold();
    expect(repo.signOuts).toBe(1);
    expect(repo.isSignedIn).toBe(false);
    expect(gate.state).toEqual({ phase: 'threshold', gateBusy: false, gateError: null, metrics: null, reports: [], retractBusy: false, retractError: null });
    // Back at the threshold, the next landing opens the gate, not a load.
    await gate.enter();
    expect(repo.fetches).toBe(1);
    expect(gate.state.phase).toBe('threshold');
  });

  it('keeps the session while the tab lives — leaving is not a gesture the machine knows', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    // The page leaves by the address bar or by VOIR DANS LE CIEL: it
    // simply calls enter() again later. Nothing here signs out.
    await gate.enter();
    expect(repo.signOuts).toBe(0);
    expect(repo.isSignedIn).toBe(true);
    expect(repo.fetches).toBe(1);
  });
});

describe('the withdrawn rank', () => {
  it('closes a revoked guardian’s sky: sign-out, back to the threshold, and the word', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    repo.fail = new GuardianError('forbidden');
    await gate.load();
    expect(repo.signOuts).toBe(1);
    expect(repo.isSignedIn).toBe(false);
    expect(gate.state).toMatchObject({ phase: 'threshold', gateError: PORT_WORDS.revoked, metrics: null });
    expect(gate.state.gateError).toBe("LE SEUIL N'Y VOIT PAS DE GARDIEN.");
  });

  it('sends a lost session back to the door, in the Dart’s own two words', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    repo.fail = new GuardianError('unauthenticated');
    await gate.load();
    expect(repo.isSignedIn).toBe(false);
    expect(gate.state).toMatchObject({ phase: 'threshold', gateError: 'LE CIEL SE DÉROBE — FRANCHIR À NOUVEAU.' });
    // A plain « the sky withdrew » never signs out: the guardian stays.
    repo.fail = null;
    await gate.cross('gardien@kenos.local', 'le long secret');
    repo.fail = new GuardianError('unreachable');
    await gate.load();
    expect(repo.isSignedIn).toBe(true);
    expect(gate.state.phase).toBe('error');
  });

  it('closes the door from the sower too — the same session, the same word', async () => {
    const repo = new FakeRepo();
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    await gate.withdraw('forbidden');
    expect(repo.signOuts).toBe(1);
    expect(gate.state).toMatchObject({ phase: 'threshold', gateError: PORT_WORDS.revoked });
  });
});

describe('RETRANCHER', () => {
  it('sends the artifact to the void, then reads the whole ledger again', async () => {
    const repo = new FakeRepo();
    repo.reports = [REPORT];
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    const seen = watch(gate);
    await gate.retract('demo-report-1');
    expect(repo.retracted).toEqual(['demo-report-1']);
    expect(repo.fetches).toBe(2);
    expect(gate.state.reports).toEqual([]);
    expect(gate.state.retractBusy).toBe(false);
    expect(gate.state.retractError).toBeNull();
    expect(seen.some((state) => state.retractBusy)).toBe(true);
    expect(seen.some((state) => state.phase === 'busy')).toBe(true);
  });

  it('lets the poem live: no confirmed retraction, no call', async () => {
    const repo = new FakeRepo();
    repo.reports = [REPORT];
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    expect(repo.retracted).toEqual([]);
    expect(gate.state.reports).toEqual([REPORT]);
  });

  it('says its own word when the artifact is gone — the ledger still stands', async () => {
    const repo = new FakeRepo();
    repo.reports = [REPORT];
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    repo.retractFail = new GuardianError('notFound');
    await gate.retract('demo-report-1');
    expect(gate.state).toMatchObject({ phase: 'data', retractError: LEDGER_WORDS.retractFailed, retractBusy: false });
    expect(gate.state.reports).toEqual([REPORT]);
    expect(repo.fetches).toBe(1);
    expect(gate.state.retractError).toBe('LE CIEL SE DÉROBE — RETRANCHER À NOUVEAU.');
    // The next attempt clears the word first.
    repo.retractFail = null;
    await gate.retract('demo-report-1');
    expect(gate.state.retractError).toBeNull();
    expect(gate.state.reports).toEqual([]);
  });

  it('closes the threshold when the rank went between the eye and the hand', async () => {
    const repo = new FakeRepo();
    repo.reports = [REPORT];
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    repo.retractFail = new GuardianError('forbidden');
    await gate.retract('demo-report-1');
    expect(repo.signOuts).toBe(1);
    expect(gate.state).toMatchObject({ phase: 'threshold', gateError: PORT_WORDS.revoked, retractBusy: false });
  });

  it('does not retract twice at once', async () => {
    const repo = new FakeRepo();
    repo.reports = [REPORT];
    const hold: { release: () => void } = { release: () => {} };
    repo.retractConstellation = () =>
      new Promise<void>((resolve) => {
        hold.release = () => resolve();
      });
    const gate = createGate(repo);
    await gate.cross('gardien@kenos.local', 'le long secret');
    const seen = watch(gate);
    const first = gate.retract('demo-report-1');
    await gate.retract('demo-report-1');
    expect(seen.filter((state) => state.retractBusy)).toHaveLength(1);
    hold.release();
    await first;
  });

  it('never calls a silent sky silent when an artifact is reported', () => {
    const quiet = sky(true);
    expect(isSilent(quiet)).toBe(true);
    const flagged: AdminMetrics = { ...quiet, live: { ...quiet.live, constellationReportsOpen: 1 } };
    expect(isSilent(flagged)).toBe(false);
  });
});

describe('the Dart’s own words', () => {
  it('are kept to the character', () => {
    expect(OBSERVATORY_WORDS.refused).toBe('LE SEUIL REFUSE CES MOTS.');
    expect(OBSERVATORY_WORDS.unreachable).toBe('LE SEUIL EST INTROUVABLE — LE CIEL SE DÉROBE.');
    expect(OBSERVATORY_WORDS.closeThreshold).toBe('FERMER LE SEUIL');
    expect(LEDGER_WORDS.letLive).toBe('LE LAISSER VIVRE');
    expect(LEDGER_WORDS.retractTitle).toBe('RENVOYER CE POÈME AU VIDE ?');
    expect(LEDGER_WORDS.retractBody).toBe("Il quittera l'éther, ses lignes et ses signaux avec lui. Aucun compteur ne décide — ton œil seul a lu.");
    expect(LEDGER_WORDS.retractFailed).toBe('LE CIEL SE DÉROBE — RETRANCHER À NOUVEAU.');
    expect(PORT_WORDS.echoReportsHonest).toBe("L'éther ne garde aucune liste des signalements d'écho — seulement leur nombre.");
  });
});
