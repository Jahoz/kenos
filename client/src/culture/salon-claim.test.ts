// The salon's claim (salon_claim_screen.dart): one key, seven states, each
// told honestly — the threshold, the dead key, the closed poem, the hands
// that already gave, the invitation, the ether being far — and the words,
// at the character.
import { describe, expect, it, vi } from 'vitest';
import { EtherError } from '../ether/wire';
import type { ConstellationMeta } from './wire';
import { CorpseRefusal } from './wire';
import { DOOR_WORDS, SALON_PHASES, SALON_WORDS, createSalonClaim, invitedWords, salonWord, type SalonClaimOptions, type SalonClaimView } from './salon-claim';

const KEY = '0f3a9c7e5b2d4186a9c0e7f1b3d5c7a9';

function ring(over: Partial<ConstellationMeta> = {}): ConstellationMeta {
  return { id: 'anneau', seed: { x: 0.31, y: 0.72 }, state: 'OPEN', lineCount: 2, target: 5, kind: 'POEM', curatedBy: null, createdAt: null, ...over };
}

function memoryOf(contributed: string[] = []): { contributedTo: (id: string) => boolean; markContributed: (id: string) => void; wrote: string[] } {
  const held = [...contributed];
  const wrote: string[] = [];
  return {
    wrote,
    // Idempotent, as the product's memory is (artifact_memory.dart).
    contributedTo: (id) => held.includes(id),
    markContributed: (id) => {
      if (held.includes(id)) return;
      held.push(id);
      wrote.push(id);
    },
  };
}

// A claim with its ether and its threshold under the test's hand.
function harness(over: Partial<SalonClaimOptions> = {}) {
  let onboarded = true;
  const seen: SalonClaimView[] = [];
  const repository = {
    fetchInvited: vi.fn<() => Promise<ConstellationMeta>>().mockResolvedValue(ring()),
    hasContributed: vi.fn<() => Promise<boolean | null>>().mockResolvedValue(false),
  };
  const awaitSession = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const memory = memoryOf();
  const claim = createSalonClaim({
    repository,
    memory,
    onboarded: () => onboarded,
    awaitSession,
    onChange: (view) => seen.push(view),
    ...over,
  });
  return { claim, repository, awaitSession, memory, seen, cross: () => { onboarded = true; } };
}

describe('the claim of a salon', () => {
  it('resolves: the door has not answered yet', async () => {
    const { claim, repository } = harness();
    const gate: { answer: ((meta: ConstellationMeta) => void) | null } = { answer: null };
    repository.fetchInvited.mockImplementationOnce(() => new Promise<ConstellationMeta>((resolve) => {
      gate.answer = resolve;
    }));
    const asked = claim.resolve(KEY);
    expect(claim.view).toEqual({ phase: 'resolving', token: KEY, meta: null });
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(repository.fetchInvited).toHaveBeenCalledWith(KEY);
    // The ether answers: the invitation stands.
    gate.answer?.(ring());
    await asked;
    expect(claim.view.phase).toBe('invited');
  });

  it('a first-time guest meets the threshold first — the rules before the door', async () => {
    let onboarded = false;
    const { claim, repository, seen } = harness({ onboarded: () => onboarded });
    await claim.resolve(KEY);
    expect(claim.view).toEqual({ phase: 'threshold', token: KEY, meta: null });
    // Nothing is asked of the ether before the rules are read.
    expect(repository.fetchInvited).not.toHaveBeenCalled();
    expect(seen.map((view) => view.phase)).toEqual(['resolving', 'threshold']);
    // The threshold is read live: crossed, the same link lands past the gate.
    onboarded = true;
    await claim.resolve(KEY);
    expect(claim.view.phase).toBe('invited');
    expect(repository.fetchInvited).toHaveBeenCalledTimes(1);
  });

  it('knocks only once the anonymous session stands', async () => {
    const { claim, repository, awaitSession } = harness();
    let stands = false;
    awaitSession.mockImplementation(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 5));
      stands = true;
    });
    repository.fetchInvited.mockImplementation(async () => {
      if (!stands) throw new Error('the door was knocked before the session stood');
      return ring();
    });
    await claim.resolve(KEY);
    expect(awaitSession).toHaveBeenCalledTimes(1);
    expect(claim.view.phase).toBe('invited');
  });

  it('a session the ether refuses is the sky being far — never a dead key', async () => {
    const { claim, repository, awaitSession } = harness();
    awaitSession.mockRejectedValue(new EtherError('unreachable'));
    await claim.resolve(KEY);
    expect(claim.view).toEqual({ phase: 'unreachable', token: KEY, meta: null });
    expect(repository.fetchInvited).not.toHaveBeenCalled();
  });

  it('an invitation: the ring waits behind its key, told as it stands', async () => {
    const { claim, repository, memory } = harness();
    const meta = ring({ kind: 'MELODY', lineCount: 0, target: 6 });
    repository.fetchInvited.mockResolvedValue(meta);
    await claim.resolve(KEY);
    expect(claim.view).toEqual({ phase: 'invited', token: KEY, meta });
    // Nothing of these hands was written.
    expect(memory.wrote).toEqual([]);
  });

  it('a dead key — wrong or expired, alike, and nothing is said of what is behind', async () => {
    const { claim, repository } = harness();
    repository.fetchInvited.mockRejectedValue(new CorpseRefusal('inviteUnknown'));
    await claim.resolve('ffffffffffffffffffffffffffffffff');
    expect(claim.view).toEqual({ phase: 'dead', token: 'ffffffffffffffffffffffffffffffff', meta: null });
  });

  it('a ring closed elsewhere waits in the ether as a public artifact', async () => {
    const { claim, repository } = harness();
    repository.fetchInvited.mockResolvedValue(ring({ state: 'CLOSED', lineCount: 5 }));
    await claim.resolve(KEY);
    expect(claim.view).toEqual({ phase: 'closed', token: KEY, meta: ring({ state: 'CLOSED', lineCount: 5 }) });
    // A closed ring is not asked whose hands wrote in it.
    expect(repository.hasContributed).not.toHaveBeenCalled();
  });

  it('hands that already gave are told so — by the device, or by the ether itself', async () => {
    const device = memoryOf(['anneau']);
    const byDevice = harness({ memory: device });
    await byDevice.claim.resolve(KEY);
    expect(byDevice.claim.view.phase).toBe('already');
    expect(byDevice.repository.hasContributed).not.toHaveBeenCalled();
    expect(device.wrote).toEqual([]);

    const byEther = harness();
    byEther.repository.hasContributed.mockResolvedValue(true);
    await byEther.claim.resolve(KEY);
    expect(byEther.claim.view.phase).toBe('already');
    // The local memory learns what the ether said: the offer never returns.
    expect(byEther.memory.wrote).toEqual(['anneau']);
  });

  it('an ether that cannot be asked is the sky being far — never a dead key', async () => {
    for (const far of [new EtherError('unreachable'), new CorpseRefusal('unauthenticated'), new TypeError('fetch failed'), new CorpseRefusal(null)]) {
      const { claim, repository } = harness();
      repository.fetchInvited.mockRejectedValue(far);
      await claim.resolve(KEY);
      expect(claim.view).toEqual({ phase: 'unreachable', token: KEY, meta: null });
    }
  });

  it('RÉESSAYER asks the ether again', async () => {
    const { claim, repository } = harness();
    repository.fetchInvited.mockRejectedValueOnce(new EtherError('unreachable'));
    await claim.resolve(KEY);
    expect(claim.view.phase).toBe('unreachable');
    await claim.resolve(KEY);
    expect(claim.view.phase).toBe('invited');
    expect(repository.fetchInvited).toHaveBeenCalledTimes(2);
  });

  it('an answer that comes back after the door was asked again is not listened to', async () => {
    const { claim, repository } = harness();
    const gate: { answer: ((meta: ConstellationMeta) => void) | null } = { answer: null };
    repository.fetchInvited.mockImplementationOnce(() => new Promise<ConstellationMeta>((resolve) => {
      gate.answer = resolve;
    }));
    const slow = claim.resolve(KEY);
    // The first ask has reached the ether and waits there.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(repository.fetchInvited).toHaveBeenCalledTimes(1);
    repository.fetchInvited.mockResolvedValueOnce(ring({ id: 'autre', state: 'CLOSED' }));
    await claim.resolve('11111111111111111111111111111111');
    expect(claim.view.phase).toBe('closed');
    gate.answer?.(ring({ id: 'trop-tard' }));
    await slow;
    expect(claim.view.phase).toBe('closed');
    expect(claim.view.meta?.id).toBe('autre');
  });

  it('has seven states, no more', () => {
    expect([...SALON_PHASES]).toEqual(['resolving', 'threshold', 'dead', 'closed', 'already', 'invited', 'unreachable']);
  });
});

describe('the words of the claim', () => {
  it('are the Dart’s own, at the character', () => {
    expect(SALON_WORDS.name).toBe('LE SALON');
    expect(SALON_WORDS.void).toBe('LE VIDE');
    expect(SALON_WORDS.dead).toEqual({
      title: 'Le salon s’est tu',
      body: 'Cet anneau s’est dissous dans l’éther,\nou la clé n’ouvre plus rien.\nDemande un nouveau lien à qui t’invite.',
      action: 'RETOURNER AU VIDE',
    });
    expect(SALON_WORDS.closed).toEqual({
      title: 'Le poème s’est refermé',
      body: 'Il vit désormais dans l’éther,\nun artefact lisible par tous —\ntoi inclus, pour toujours.',
      action: 'LIRE LE POÈME',
    });
    expect(SALON_WORDS.already).toEqual({
      title: 'Ta ligne est déjà dans ce corps',
      body: 'Un salon ne se relit jamais\nen train de se faire.\nReviens le lire refermé, dans l’éther.',
      action: 'RETOURNER AU VIDE',
    });
    expect(SALON_WORDS.unreachable).toEqual({
      title: 'L’éther est injoignable',
      body: 'La porte n’a pas répondu.\nLe vide, parfois, est loin de tout.',
      action: 'RÉESSAYER',
    });
    expect(SALON_WORDS.foot).toBe('TU NE VERRAS JAMAIS LE TOUT QUE TU AIDES À FAIRE');
  });

  it('a poem waits in lines, a song in phrases', () => {
    expect(invitedWords(ring({ lineCount: 2, target: 5 }))).toEqual({
      title: 'Un poème à l’aveugle\nt’attend en salon',
      body: 'Quelqu’un t’a choisi. Chaque invité offre\nune ligne, en voyant seulement\ncelle qui la précède — personne\nne voit le tout. Refermé, le poème\nrejoindra l’éther : lisible par tous.',
      progress: '2 / 5 LIGNES — LE POÈME ATTEND',
      action: 'POSER MA LIGNE',
      foot: SALON_WORDS.foot,
    });
    expect(invitedWords(ring({ kind: 'MELODY', lineCount: 3, target: 7 }))).toEqual({
      title: 'Une chanson à l’aveugle\nt’attend en salon',
      body: 'Quelqu’un t’a choisi. Chaque invité offre\nune phrase de notes, en voyant seulement\ncelle qui la précède — personne\nne voit le tout. Refermé, la chanson\nrejoindra l’éther : lisible par tous.',
      progress: '3 / 7 PHRASES — LA CHANSON ATTEND',
      action: 'POSER MA PHRASE',
      foot: SALON_WORDS.foot,
    });
  });

  it('one breath per state told in a word — and none for the rest', () => {
    expect(salonWord('dead')).toBe(SALON_WORDS.dead);
    expect(salonWord('closed')).toBe(SALON_WORDS.closed);
    expect(salonWord('already')).toBe(SALON_WORDS.already);
    expect(salonWord('unreachable')).toBe(SALON_WORDS.unreachable);
    expect(salonWord('resolving')).toBeNull();
    expect(salonWord('threshold')).toBeNull();
    expect(salonWord('invited')).toBeNull();
  });

  it('the sky’s whispers of a held door (map_screen.dart)', () => {
    expect(DOOR_WORDS).toEqual({
      reaped: 'LE SALON S\'EST TU.',
      unreachable: 'L\'ÉTHER EST INJOIGNABLE.',
      already: 'TA LIGNE EST DÉJÀ DANS CE CORPS.',
    });
  });
});
