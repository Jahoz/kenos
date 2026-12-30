// LA BRAISE — the forge (impact_screen.dart, _forge): the old body's one
// discreet gesture, as a pure play.
//
// One tap: the body's memories are sealed into the passage link and the
// ember is minted on the ether (a fingerprint only, ten minutes). The
// link is shown once, by the forge sheet — the ledger never speaks of it
// again. A body that already transmitted its ember is offered the one
// destructive local gesture: going dark here, honestly (ROSE — the law
// reserves it for destruction).

import type { EtherRepository } from '../ether/repository';
import { EtherError, ETHER_VOICES, etherFailure } from '../ether/wire';
import { travellingAnchors, type BraiseDoors } from './anchor';
import type { BraiseBallot } from './ballot';
import type { BraiseMemory } from './claim';
import { forgeLink, isPassageKey } from './link';
import { packBallot } from './pack';

export type ForgeOutcome =
  // The link exists, for ten minutes.
  | { readonly kind: 'forged'; readonly link: string }
  // This body already transmitted: KENOS_BRAISE_PASSED.
  | { readonly kind: 'passed' }
  // Any other refusal of the ether — with the HUD's word for it.
  | { readonly kind: 'refused'; readonly word: string };

export interface ForgePorts {
  readonly ether: Pick<EtherRepository, 'forgePassage'>;
  readonly memory: BraiseMemory;
  readonly doors: BraiseDoors;
  // Where the link points (linkOrigin): '' when this device knows none.
  readonly origin: string;
  readonly now?: (() => number) | undefined;
  // The sealing (pack.ts) — handed in, so a test may read the ballot.
  readonly pack?: ((ballot: BraiseBallot, key: string) => Promise<string>) | undefined;
}

/** What the body remembers, gathered as the ballot — then the ether's key, then the seal. */
export async function forgeTheEmber(ports: ForgePorts): Promise<ForgeOutcome> {
  try {
    const ballot: BraiseBallot = {
      // The forge lives behind the Seuil's crossing: coded true, as the Dart.
      onboarded: true,
      stats: ports.memory.stats,
      freqGuideSeen: ports.memory.hasSeenGuide('freq'),
      corpseGuideSeen: ports.memory.hasSeenGuide('corpse'),
      eyeGuideSeen: ports.memory.hasSeenGuide('eye'),
      // Alive at this very moment (the seven-day TTL), the oldest first, eight at most.
      anchors: travellingAnchors(ports.doors.list(), ports.now?.() ?? Date.now()),
    };
    // The ether mints the key BEFORE anything is sealed: an ether that
    // refuses leaves no link to show — and so does one whose answer is
    // not an ember (no body could claim such a link).
    const key = await ports.ether.forgePassage();
    if (!isPassageKey(key)) throw new EtherError('unreachable');
    const pack = ports.pack ?? packBallot;
    const link = forgeLink(ports.origin, key, await pack(ballot, key));
    return { kind: 'forged', link };
  } catch (cause) {
    const code = etherFailure(cause).code;
    if (code === 'braisePassed') return { kind: 'passed' };
    return { kind: 'refused', word: ETHER_VOICES[code] };
  }
}

export interface ForgeHands {
  forge(): Promise<ForgeOutcome>;
  /** The link shown once — resolves when the traveller says J’AI TRANSMIS, the only way out. */
  showForge(link: string): Promise<void>;
  /** The ember's own barrier (braise_extinguish_sheet.dart): true only on ÉTEINDRE CE CORPS. */
  offerExtinguish(): Promise<boolean>;
  /** The body goes dark: the ledger, the stars, the session — then the Seuil again. */
  extinguish(): void;
  whisper(word: string): void;
}

/** The gesture's whole play (impact_screen.dart, _forge): what each answer of the ether opens. */
export async function playTheForge(hands: ForgeHands): Promise<void> {
  const outcome = await hands.forge();
  if (outcome.kind === 'forged') {
    // The sheet holds the page the link exists on: it waits for a living one.
    await hands.showForge(outcome.link);
    return;
  }
  if (outcome.kind === 'passed') {
    // A body that already transmitted its ember is offered the one
    // destructive local gesture: going dark here, honestly.
    if (await hands.offerExtinguish()) hands.extinguish();
    return;
  }
  // The sky may simply be far — the ledger says it, honestly.
  hands.whisper(outcome.word);
}
