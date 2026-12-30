// LE SALON — the invited guest's threshold (salon_claim_screen.dart, V3.19),
// as a pure machine: a link is a key, `/#/c/<token>` opens onto the claim.
// The rules of the game are the corpse's own — one line per stranger, the
// preceding line only, blind to the whole. What differs is the door: the
// ring lives hidden while it is written, and the key is checked inside the
// contribution itself.
//
// Seven states, each told honestly: resolving · the threshold (a first-time
// guest learns the three rules before the door) · dead key (wrong or expired
// — alike, by design) · the poem already closed (it waits in the ether as a
// public artifact) · these hands already gave · the invitation itself · the
// ether unreachable. The sheet (salons.ts) speaks the words; nothing here
// touches the DOM.

import type { ArtifactMemory } from '../state/artifact-memory';
import type { ConstellationMeta } from './wire';
import type { ConstellationRepository } from './repository';
import { isCorpseRefusal } from './wire';

export type SalonPhase =
  // The ether is asked; the door has not answered yet.
  | 'resolving'
  // A first-time guest reads the rules before the door (the Seuil stands).
  | 'threshold'
  // Wrong or expired — alike, by design: the door says nothing about what
  // is behind it.
  | 'dead'
  // The poem closed elsewhere: it waits in the ether as a public artifact.
  | 'closed'
  // These hands already gave a line to this ring.
  | 'already'
  // The invitation itself: the ring waits for a line, behind its key.
  | 'invited'
  // Anything else is the sky being far.
  | 'unreachable';

export const SALON_PHASES: readonly SalonPhase[] = Object.freeze(['resolving', 'threshold', 'dead', 'closed', 'already', 'invited', 'unreachable']);

export interface SalonClaimView {
  readonly phase: SalonPhase;
  readonly token: string;
  // The ring the key resolved — from `invited` on (and `closed`, `already`).
  readonly meta: ConstellationMeta | null;
}

export interface SalonClaimOptions {
  readonly repository: Pick<ConstellationRepository, 'fetchInvited' | 'hasContributed'>;
  // The device's memory of what these hands wrote; null where there is none.
  readonly memory: Pick<ArtifactMemory, 'contributedTo' | 'markContributed'> | null;
  // The live threshold, read at each resolve (router.dart: never a snapshot).
  readonly onboarded: () => boolean;
  // The anonymous session must exist before the door is knocked.
  readonly awaitSession: () => Promise<void>;
  readonly onChange?: ((view: SalonClaimView) => void) | undefined;
}

export interface SalonClaim {
  readonly view: SalonClaimView;
  // Resolves a key into the door's truth — the seven states' one entrance
  // (initState, RÉESSAYER, the threshold crossed).
  resolve(token: string): Promise<void>;
}

const IDLE: SalonClaimView = Object.freeze({ phase: 'resolving', token: '', meta: null });

export function createSalonClaim({ repository, memory, onboarded, awaitSession, onChange }: SalonClaimOptions): SalonClaim {
  let view: SalonClaimView = IDLE;
  // Each resolve is a visit: an answer that comes back after the door was
  // asked again (RÉESSAYER pressed twice, another link) is not listened to.
  let visit = 0;

  function settle(next: SalonClaimView): void {
    view = next;
    onChange?.(next);
  }

  return {
    get view(): SalonClaimView {
      return view;
    },

    async resolve(token: string): Promise<void> {
      const mine = ++visit;
      const current = (): boolean => mine === visit;
      settle({ phase: 'resolving', token, meta: null });
      try {
        // A first-time guest crosses the threshold first — the rules are
        // read live (the boot snapshot never refreshes), so the return trip
        // through this same route lands past the gate.
        if (!onboarded()) {
          settle({ phase: 'threshold', token, meta: null });
          return;
        }
        // The anonymous session must exist before the door is knocked.
        await awaitSession();
        if (!current()) return;
        const meta = await repository.fetchInvited(token);
        if (!current()) return;
        if (meta.state === 'CLOSED') {
          settle({ phase: 'closed', token, meta });
          return;
        }
        const gave = memory?.contributedTo(meta.id) === true || (await repository.hasContributed(meta.id)) === true;
        if (!current()) return;
        if (gave) {
          memory?.markContributed(meta.id);
          settle({ phase: 'already', token, meta });
          return;
        }
        settle({ phase: 'invited', token, meta });
      } catch (error) {
        if (!current()) return;
        // Wrong and expired look alike — the door says nothing about what
        // is behind it. Everything else is the sky being far.
        settle(isCorpseRefusal(error) && error.code === 'inviteUnknown' ? { phase: 'dead', token, meta: null } : { phase: 'unreachable', token, meta: null });
      }
    },
  };
}

// ── The words (salon_claim_screen.dart) ────────────────────────────────
// The salons were never translated (the « jamais traduit » law): French in
// both voices, at the character — the serif for the sentence, the machine
// for the whisper.

export interface SalonWord {
  readonly title: string;
  readonly body: string;
  readonly action: string;
}

export const SALON_WORDS: Readonly<{
  name: string;
  void: string;
  dead: SalonWord;
  closed: SalonWord;
  already: SalonWord;
  unreachable: SalonWord;
  invitedPoemTitle: string;
  invitedSongTitle: string;
  invitedPoemBody: string;
  invitedSongBody: string;
  poseLine: string;
  posePhrase: string;
  foot: string;
}> = Object.freeze({
  name: 'LE SALON',
  void: 'LE VIDE',
  dead: {
    title: 'Le salon s’est tu',
    body: 'Cet anneau s’est dissous dans l’éther,\nou la clé n’ouvre plus rien.\nDemande un nouveau lien à qui t’invite.',
    action: 'RETOURNER AU VIDE',
  },
  closed: {
    title: 'Le poème s’est refermé',
    body: 'Il vit désormais dans l’éther,\nun artefact lisible par tous —\ntoi inclus, pour toujours.',
    action: 'LIRE LE POÈME',
  },
  already: {
    title: 'Ta ligne est déjà dans ce corps',
    body: 'Un salon ne se relit jamais\nen train de se faire.\nReviens le lire refermé, dans l’éther.',
    action: 'RETOURNER AU VIDE',
  },
  unreachable: {
    title: 'L’éther est injoignable',
    body: 'La porte n’a pas répondu.\nLe vide, parfois, est loin de tout.',
    action: 'RÉESSAYER',
  },
  invitedPoemTitle: 'Un poème à l’aveugle\nt’attend en salon',
  invitedSongTitle: 'Une chanson à l’aveugle\nt’attend en salon',
  invitedPoemBody: 'Quelqu’un t’a choisi. Chaque invité offre\nune ligne, en voyant seulement\ncelle qui la précède — personne\nne voit le tout. Refermé, le poème\nrejoindra l’éther : lisible par tous.',
  invitedSongBody: 'Quelqu’un t’a choisi. Chaque invité offre\nune phrase de notes, en voyant seulement\ncelle qui la précède — personne\nne voit le tout. Refermé, la chanson\nrejoindra l’éther : lisible par tous.',
  poseLine: 'POSER MA LIGNE',
  posePhrase: 'POSER MA PHRASE',
  foot: 'TU NE VERRAS JAMAIS LE TOUT QUE TU AIDES À FAIRE',
});

/** What the invitation says of a ring: the title, the body, the progress line, the door — a poem or a song (salon_invited). */
export function invitedWords(meta: ConstellationMeta): Readonly<{ title: string; body: string; progress: string; action: string; foot: string }> {
  const song = meta.kind === 'MELODY';
  const unit = song ? 'PHRASES' : 'LIGNES';
  return Object.freeze({
    title: song ? SALON_WORDS.invitedSongTitle : SALON_WORDS.invitedPoemTitle,
    body: song ? SALON_WORDS.invitedSongBody : SALON_WORDS.invitedPoemBody,
    progress: `${meta.lineCount} / ${meta.target} ${unit} — ${song ? 'LA CHANSON' : 'LE POÈME'} ATTEND`,
    action: song ? SALON_WORDS.posePhrase : SALON_WORDS.poseLine,
    foot: SALON_WORDS.foot,
  });
}

/** The word of a state told in one breath — dead, closed, already, unreachable; null elsewhere. */
export function salonWord(phase: SalonPhase): SalonWord | null {
  switch (phase) {
    case 'dead':
      return SALON_WORDS.dead;
    case 'closed':
      return SALON_WORDS.closed;
    case 'already':
      return SALON_WORDS.already;
    case 'unreachable':
      return SALON_WORDS.unreachable;
    default:
      return null;
  }
}

// What the sky says of a held door (map_screen.dart, _onSalonDoorTap and
// _refreshSalonDoor) — machine whispers, French only.
export const DOOR_WORDS: Readonly<{ reaped: string; unreachable: string; already: string }> = Object.freeze({
  reaped: 'LE SALON S\'EST TU.',
  unreachable: 'L\'ÉTHER EST INJOIGNABLE.',
  already: 'TA LIGNE EST DÉJÀ DANS CE CORPS.',
});
