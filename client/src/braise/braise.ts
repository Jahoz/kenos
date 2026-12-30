// LA BRAISE — the page's hand over the ember: what the pure domain
// answers is told to the stages (sheets.ts) and to the page's own doors
// (the Seuil, the way to the void, the extinction). Pure itself: every
// door is a port, so a test walks the whole landing with fakes.
//
// The Seuil embedded in the claim (braise_claim_screen.dart returns
// OnboardingScreen when nothing vouches for the rules) is the page's own
// door here: a fresh device keeps it when the link is naked or its seal
// will not open, and the claim resumes when ENTRER opens the door back
// on the passage; a sealed ballot that vouches lifts it at once — the
// rules were crossed on another body — and the arrival enters at its
// first gesture, as a returning traveller does.

import type { EtherRepository } from '../ether/repository';
import type { BraiseDoors } from './anchor';
import type { BraiseBallot } from './ballot';
import { createClaim, type BraiseMemory, type Claim, type ClaimPhase } from './claim';
import { forgeTheEmber, playTheForge } from './forge';
import { parsePassage } from './link';
import { openBallot } from './pack';
import type { BraiseSheets } from './sheets';

export interface BraisePage {
  readonly ether: Pick<EtherRepository, 'ensureSession' | 'claimPassage' | 'forgePassage'>;
  readonly memory: BraiseMemory;
  readonly doors: BraiseDoors;
  readonly sheets: BraiseSheets;
  // Where links point (linkOrigin): '' when this device knows none.
  origin(): string;
  /** Whether this device crossed the Seuil already — read live, never snapshotted. */
  crossed(): boolean;
  // The Seuil's door, the page's: shown again when a fresh device must hear the rules; lifted when the ballot vouches.
  showThreshold(): void;
  liftThreshold(): void;
  // A fresh device the ballot vouched for: it enters at its first gesture, as a returning traveller does.
  enterAtFirstGesture(): void;
  // RETOURNER AU VIDE, ENTRER DANS LE VIDE, LE VIDE, Échap.
  toTheVoid(): void;
  // The body goes dark (the Impact's own routine: the keys, the stars, the session, the Seuil again).
  extinguish(): void;
  // The HUD's word for an ether that refused the forge.
  whisper(word: string): void;
  readonly now?: (() => number) | undefined;
}

export interface Braise {
  /** The passage's landing (router.dart: /pass/:payload). */
  land(payload: string): Promise<void>;
  /** The state the claim's stage is in — `threshold` while the Seuil's own door stands. */
  readonly phase: ClaimPhase;
  /** The Impact's discreet line (impact_screen.dart, _forge). */
  forge(): Promise<void>;
  /** The Impact's own door to the extinction: the ember's barrier. */
  offerExtinguish(): Promise<boolean>;
}

/** Whether the link itself vouches that the rules were crossed elsewhere — a sealed ballot that says so, and that opens. */
export async function vouchesRules(payload: string, open: (packed: string, key: string) => Promise<BraiseBallot | null>): Promise<boolean> {
  const parsed = parsePassage(payload);
  if (parsed === null || parsed.ballot === null) return false;
  return (await open(parsed.ballot, parsed.key))?.onboarded ?? false;
}

export function createBraise(page: BraisePage, open: (packed: string, key: string) => Promise<BraiseBallot | null> = openBallot): Braise {
  let payload = '';
  // The ballot of the landing, opened once — the vouch and the claim read the same unpacking.
  let unpacked: { packed: string; opened: Promise<BraiseBallot | null> } | null = null;
  const openOnce = (packed: string, key: string): Promise<BraiseBallot | null> => {
    if (unpacked?.packed !== packed) unpacked = { packed, opened: open(packed, key) };
    return unpacked.opened;
  };

  const claim: Claim = createClaim({ ether: page.ether, memory: page.memory, doors: page.doors, open: openOnce }, (phase) => {
    if (phase === 'threshold') page.sheets.hideClaim();
    else page.sheets.showClaim(phase, { toTheVoid: () => page.toTheVoid(), retry: () => void land(payload) });
  });

  async function land(next: string): Promise<void> {
    payload = next;
    unpacked = null;
    const crossed = page.crossed();
    if (!crossed) {
      // A dead link is mourned at once, as the Dart mourned it: no rules stand before a mourning.
      // And the rules come first — unless the sealed ballot vouches for them (router.dart: the passage carries its own threshold).
      if (parsePassage(next) === null || (await vouchesRules(next, openOnce))) page.liftThreshold();
      else page.showThreshold();
    }
    await claim.resolve(next);
    // A body that never crossed here was vouched for: it is home now, and its first gesture enters — as a returning traveller's does.
    if (claim.phase === 'arrived' && !crossed) page.enterAtFirstGesture();
  }

  return {
    land,
    get phase(): ClaimPhase {
      return claim.phase;
    },
    forge: () =>
      playTheForge({
        forge: () => forgeTheEmber({ ether: page.ether, memory: page.memory, doors: page.doors, origin: page.origin(), now: page.now }),
        showForge: (link) => page.sheets.showForge(link),
        offerExtinguish: () => page.sheets.offerExtinguish(),
        extinguish: () => page.extinguish(),
        whisper: (word) => page.whisper(word),
      }),
    offerExtinguish: () => page.sheets.offerExtinguish(),
  };
}
