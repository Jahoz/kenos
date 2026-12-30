import { describe, expect, it } from 'vitest';
import { GuardianError, type GuardianCode } from './errors';
import type { SowResult, VestigeLibraryEntry, VestigeProposal } from './metrics';
import type { GuardianRepository } from './repository';
import { createSower, sowLine, sowWord } from './sower';
import { SOW_WORDS, SOWER_WORDS } from './words';

const P1: VestigeProposal = { id: 'p1', kind: 'haiku', text: 'Un haïku', source: 'kenos', theme: 'astronomie', proposedAt: '2026-12-30 08:12' };
const P2: VestigeProposal = { id: 'p2', kind: 'fact', text: 'Un fait', source: 'astronomie', theme: 'astronomie', proposedAt: '2026-12-30 08:12' };
const V1: VestigeLibraryEntry = { id: 'v1', kind: 'haiku', text: 'Vivant', source: 'kenos', live: true, createdOn: '2026-12-18' };
const V2: VestigeLibraryEntry = { id: 'v2', kind: 'fact', text: 'Retiré', source: 'astronomie', live: false, createdOn: '2026-12-03' };

class FakeRepo implements GuardianRepository {
  signedIn = true;
  signOuts = 0;
  loads = 0;
  proposals: VestigeProposal[] = [P1, P2];
  library: VestigeLibraryEntry[] = [V1, V2];
  decided: { id: string; approve: boolean }[] = [];
  levers: { id: string; live: boolean }[] = [];
  sown: { count: number; theme: string }[] = [];
  sowAnswer: SowResult = { sown: 0, generated: 0, reason: 'unconfigured', detail: 'unconfigured', verified: false };
  fail: GuardianError | null = null;
  decideFail: GuardianError | null = null;
  decideFailFor: string | null = null;
  leverFail: GuardianError | null = null;
  sowFail: GuardianError | null = null;

  get isSignedIn(): boolean {
    return this.signedIn;
  }

  async signIn(): Promise<void> {
    this.signedIn = true;
  }

  async signOut(): Promise<void> {
    this.signOuts += 1;
    this.signedIn = false;
  }

  async fetchMetrics(): Promise<never> {
    throw new Error('the sower never reads the ledger');
  }

  async fetchConstellationReports(): Promise<never> {
    throw new Error('the sower never reads the reports');
  }

  async retractConstellation(): Promise<never> {
    throw new Error('the sower never retracts');
  }

  async fetchVestigeProposals(): Promise<VestigeProposal[]> {
    this.loads += 1;
    if (this.fail !== null) throw this.fail;
    return [...this.proposals];
  }

  async decideVestigeProposal(id: string, approve: boolean): Promise<boolean> {
    this.decided.push({ id, approve });
    if (this.decideFail !== null && (this.decideFailFor === null || this.decideFailFor === id)) {
      // KENOS_NOT_FOUND: the shard is already gone — the ether says so.
      if (this.decideFail.code === 'notFound') this.proposals = this.proposals.filter((proposal) => proposal.id !== id);
      throw this.decideFail;
    }
    this.proposals = this.proposals.filter((proposal) => proposal.id !== id);
    if (approve) this.library.unshift({ ...V1, id, text: `Published ${id}` });
    return true;
  }

  async fetchVestigeLibrary(): Promise<VestigeLibraryEntry[]> {
    if (this.fail !== null) throw this.fail;
    return [...this.library];
  }

  async setVestigeLive(id: string, live: boolean): Promise<void> {
    this.levers.push({ id, live });
    if (this.leverFail !== null) throw this.leverFail;
    this.library = this.library.map((entry) => (entry.id === id ? { ...entry, live } : entry));
  }

  async sowVestiges(count: number, theme: string): Promise<SowResult> {
    this.sown.push({ count, theme });
    if (this.sowFail !== null) throw this.sowFail;
    for (let i = 0; i < this.sowAnswer.sown; i += 1) this.proposals.unshift({ ...P1, id: `new-${this.sown.length}-${i}`, theme });
    return this.sowAnswer;
  }
}

function harness(repo: FakeRepo): { sower: ReturnType<typeof createSower>; withdrawn: GuardianCode[] } {
  const withdrawn: GuardianCode[] = [];
  const sower = createSower(repo, { onWithdrawn: (code) => withdrawn.push(code) });
  return { sower, withdrawn };
}

async function entered(): Promise<{ repo: FakeRepo; sower: ReturnType<typeof createSower>; withdrawn: GuardianCode[] }> {
  const repo = new FakeRepo();
  const { sower, withdrawn } = harness(repo);
  await sower.enter();
  expect(sower.state.phase).toBe('ready');
  return { repo, sower, withdrawn };
}

describe('the sower’s shelves', () => {
  it('reads both shelves or none', async () => {
    const { sower } = await entered();
    expect(sower.state.proposals.map((proposal) => proposal.id)).toEqual(['p1', 'p2']);
    expect(sower.state.library.map((entry) => entry.id)).toEqual(['v1', 'v2']);
    const repo = new FakeRepo();
    repo.fail = new GuardianError('unreachable');
    const other = harness(repo).sower;
    await other.enter();
    expect(other.state).toMatchObject({ phase: 'error', proposals: [], library: [] });
  });

  it('lets the page send a guardian without a session to the gate — it signs nothing itself', async () => {
    const repo = new FakeRepo();
    repo.signedIn = false;
    const { sower, withdrawn } = harness(repo);
    await sower.enter();
    expect(sower.state.phase).toBe('loading');
    expect(repo.loads).toBe(0);
    expect(repo.signOuts).toBe(0);
    expect(withdrawn).toEqual([]);
  });

  it('keeps shelves already read: a return is not RAFRAÎCHIR', async () => {
    const { repo, sower } = await entered();
    await sower.enter();
    expect(repo.loads).toBe(1);
    await sower.load();
    expect(repo.loads).toBe(2);
  });

  it('forgets its shelves when the session changes under it', async () => {
    const { sower } = await entered();
    sower.reset();
    expect(sower.state).toEqual({ phase: 'loading', proposals: [], library: [], busy: false, word: null, verified: false });
  });
});

describe('PUBLIER DANS LE CIEL / ÉCARTER', () => {
  it('publishes or discards — always explicit — then re-reads the shelves', async () => {
    const { repo, sower } = await entered();
    await sower.decide('p1', true);
    expect(repo.decided).toEqual([{ id: 'p1', approve: true }]);
    expect(sower.state.proposals.map((proposal) => proposal.id)).toEqual(['p2']);
    expect(sower.state.library[0]?.id).toBe('p1');
    expect(sower.state.busy).toBe(false);
    await sower.decide('p2', false);
    expect(repo.decided[1]).toEqual({ id: 'p2', approve: false });
    expect(sower.state.proposals).toEqual([]);
    expect(sower.state.library.map((entry) => entry.id)).toEqual(['p1', 'v1', 'v2']);
  });

  it('keeps a shard another hand decided waiting, and says so', async () => {
    const { repo, sower } = await entered();
    repo.decideFail = new GuardianError('notFound');
    await sower.decide('p1', true);
    expect(sower.state.word).toBe(SOWER_WORDS.eclatFailed);
    expect(sower.state.word).toBe("LE CIEL SE DÉROBE — L'ÉCLAT ATTEND ENCORE.");
    expect(sower.state.proposals).toHaveLength(2);
    expect(sower.state.busy).toBe(false);
  });

  it('closes the door on a withdrawn rank — a sign-out and a word, never a silence', async () => {
    const { repo, sower, withdrawn } = await entered();
    repo.decideFail = new GuardianError('forbidden');
    await sower.decide('p1', true);
    expect(repo.signOuts).toBe(1);
    expect(sower.state.phase).toBe('error');
    expect(withdrawn).toEqual(['forbidden']);
  });
});

describe('TOUT PUBLIER', () => {
  it('publishes one call per shard, one after the other, then re-reads', async () => {
    const { repo, sower } = await entered();
    await sower.publishAll();
    expect(repo.decided).toEqual([
      { id: 'p1', approve: true },
      { id: 'p2', approve: true },
    ]);
    expect(sower.state.proposals).toEqual([]);
    expect(sower.state.library.map((entry) => entry.id)).toEqual(['p2', 'p1', 'v1', 'v2']);
    // Nothing to publish: no call at all.
    await sower.publishAll();
    expect(repo.decided).toHaveLength(2);
  });

  it('steps over a shard another hand decided meanwhile — the others still publish', async () => {
    const { repo, sower } = await entered();
    repo.decideFail = new GuardianError('notFound');
    repo.decideFailFor = 'p2';
    await sower.publishAll();
    expect(repo.decided.map((call) => call.id)).toEqual(['p1', 'p2']);
    expect(sower.state.proposals).toEqual([]);
    expect(sower.state.word).toBeNull();
  });

  it('handles the interdict as _decide does — the Dart swallowed it', async () => {
    const { repo, sower, withdrawn } = await entered();
    repo.decideFail = new GuardianError('forbidden');
    repo.decideFailFor = 'p2';
    await sower.publishAll();
    expect(repo.signOuts).toBe(1);
    expect(withdrawn).toEqual(['forbidden']);
    expect(sower.state.phase).toBe('error');
  });

  it('says the sky withdrew on any other failure, and stops there', async () => {
    const { repo, sower, withdrawn } = await entered();
    repo.decideFail = new GuardianError('unreachable');
    repo.decideFailFor = 'p2';
    await sower.publishAll();
    expect(withdrawn).toEqual([]);
    expect(sower.state.word).toBe(SOWER_WORDS.skyWithdraws);
    expect(repo.signOuts).toBe(0);
    // The loop stopped at p2: p1 was published on the ether, and the
    // shelf is not re-read — the screen keeps what it had.
    expect(repo.proposals.map((proposal) => proposal.id)).toEqual(['p2']);
    expect(sower.state.proposals.map((proposal) => proposal.id)).toEqual(['p1', 'p2']);
  });
});

describe('RETIRER DU CIEL / REMETTRE AU CIEL', () => {
  it('sends the lever the opposite of what stands', async () => {
    const { repo, sower } = await entered();
    const live = sower.state.library[0];
    const retired = sower.state.library[1];
    if (live === undefined || retired === undefined) throw new Error('no shelf');
    await sower.toggleLive(live);
    await sower.toggleLive(retired);
    expect(repo.levers).toEqual([
      { id: 'v1', live: false },
      { id: 'v2', live: true },
    ]);
    expect(sower.state.library.map((entry) => entry.live)).toEqual([false, true]);
  });

  it('says the sky withdrew when the shard left under the hand', async () => {
    const { repo, sower } = await entered();
    repo.leverFail = new GuardianError('notFound');
    await sower.toggleLive(V1);
    expect(sower.state.word).toBe('LE CIEL SE DÉROBE.');
    expect(sower.state.phase).toBe('ready');
  });
});

describe('SEMER — DEMANDER UNE MOISSON', () => {
  it('says the exact word when no key is sown — the engine’s detail under it — and re-reads nothing', async () => {
    const { repo, sower } = await entered();
    await sower.sow(6, '');
    expect(repo.sown).toEqual([{ count: 6, theme: 'astronomie, étymologies, micro-histoires' }]);
    expect(sower.state.word).toBe("LA CLÉ N'EST PAS SÉMÉE — AJOUTE VESTIGE_AI_KEY AUX SECRETS.\nunconfigured");
    expect(repo.loads).toBe(1);
    expect(sower.state.busy).toBe(false);
  });

  it('trims the theme it hands the engine', async () => {
    const { repo, sower } = await entered();
    await sower.sow(12, '  étymologies grecques  ');
    expect(repo.sown[0]).toEqual({ count: 12, theme: 'étymologies grecques' });
  });

  it('gives each of the engine’s reasons its word', () => {
    const result = (reason: SowResult['reason'], sown = 0): SowResult => ({ sown, generated: 0, reason, detail: null, verified: false });
    expect(sowWord(result(null, 4))).toBe('4 ÉCLATS ATTENDENT TA LECTURE.');
    expect(sowWord(result('forbidden'))).toBe("LE SEUIL N'Y VOIT PAS DE GARDIEN.");
    expect(sowWord(result('empty'))).toBe("LE SEMEUR N'A RIEN TROUVÉ — CHANGE LE THÈME.");
    expect(sowWord(result('demo'))).toBe('DÉMO : UN ÉCLAT EN CONSERVE ATTEND TA LECTURE.');
    expect(sowWord(result('ai'))).toBe("LE SEMEUR A TRÉBUCHÉ — L'IA N'A PAS RÉPONDU.");
    expect(sowWord(result('rpc'))).toBe("L'ÉTHER A REFUSÉ LES PROPOSITIONS.");
    expect(sowWord(result('something-new'))).toBe('LE CIEL A REFUSÉ LA MOISSON.');
    expect(sowLine({ ...result('ai'), detail: ' ai 500: upstream ' })).toBe("LE SEMEUR A TRÉBUCHÉ — L'IA N'A PAS RÉPONDU.\nai 500: upstream");
    expect(sowLine({ ...result('ai'), detail: '   ' })).toBe("LE SEMEUR A TRÉBUCHÉ — L'IA N'A PAS RÉPONDU.");
    expect(SOW_WORDS.passing).toBe('LE SEMEUR PASSE…');
  });

  it('re-reads only when something landed', async () => {
    const { repo, sower } = await entered();
    repo.sowAnswer = { sown: 2, generated: 5, reason: null, detail: null, verified: true };
    await sower.sow(8, 'l’océan');
    expect(sower.state.word).toBe('2 ÉCLATS ATTENDENT TA LECTURE.');
    expect(repo.loads).toBe(2);
    expect(sower.state.proposals).toHaveLength(4);
    // The two older shards are still listed: the promise does not cover them.
    expect(sower.state.verified).toBe(false);
  });

  it('speaks the « verified twice » promise only for shards a verified harvest brought', async () => {
    const { repo, sower } = await entered();
    // Shelves sown before the page opened: nothing vouches for them.
    expect(sower.state.verified).toBe(false);
    // A harvest that vouches for nothing (the demo's canned shard).
    repo.sowAnswer = { sown: 1, generated: 1, reason: 'demo', detail: null, verified: false };
    await sower.sow(6, 'thème');
    expect(sower.state.verified).toBe(false);
    // The old shards are decided; the ones a verified harvest brought
    // remain — alone, the promise is true.
    for (const proposal of [...sower.state.proposals]) {
      if (proposal.id !== 'new-1-0') await sower.decide(proposal.id, false);
    }
    expect(sower.state.verified).toBe(false);
    repo.sowAnswer = { sown: 1, generated: 3, reason: null, detail: null, verified: true };
    await sower.sow(4, 'thème');
    expect(sower.state.proposals.map((proposal) => proposal.id)).toEqual(['new-2-0', 'new-1-0']);
    expect(sower.state.verified).toBe(false);
    await sower.decide('new-1-0', false);
    expect(sower.state.verified).toBe(true);
    // The promise holds while the verified shard is re-read, and falls
    // with an empty shelf.
    await sower.load();
    expect(sower.state.verified).toBe(true);
    await sower.decide('new-2-0', true);
    expect(sower.state.proposals).toEqual([]);
    expect(sower.state.verified).toBe(false);
  });

  it('says the sky withdrew on a dead road to the Edge, and closes the door on its own refusal', async () => {
    const { repo, sower, withdrawn } = await entered();
    repo.sowFail = new GuardianError('unreachable');
    await sower.sow(6, 'thème');
    expect(sower.state.word).toBe('LE CIEL SE DÉROBE.');
    expect(withdrawn).toEqual([]);
    expect(sower.state.phase).toBe('ready');
    const other = await entered();
    other.repo.sowFail = new GuardianError('forbidden');
    await other.sower.sow(6, 'thème');
    expect(other.repo.signOuts).toBe(1);
    expect(other.withdrawn).toEqual(['forbidden']);
  });
});
