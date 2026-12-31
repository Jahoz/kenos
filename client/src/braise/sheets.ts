// LA BRAISE — the sheets (braise_claim_screen.dart, braise_forge_sheet.dart,
// braise_extinguish_sheet.dart): the DOM the pure domain speaks through.
//
// Three stages over the sky, French only: the claim's landing (the six
// states, the Seuil's own threshold excepted — that door is the page's),
// the link shown once, the extinguishing. The two last are BARRIERS
// (showGeneralDialog, barrierDismissible: false): the one outside does
// nothing, Échap does nothing, and only their own words close them —
// J’AI TRANSMIS alone for the forge, ÉTEINDRE CE CORPS or RESTER ENCORE
// for the extinguishing. No haptic, no sound: the Dart has none here.
//
// Every word comes from words.ts (the Dart's, at the character), set
// through textContent — nothing here is ever HTML.

import { shareOrCopy, type ShareHost } from '../app/share';
import type { ClaimPhase } from './claim';
import { paintQr, qrFits } from './qr';
import { CLAIM_WORDS, EXTINGUISH_WORDS, FORGE_WORDS, type ClaimWord } from './words';

// The word COPIED stays as long as a machine whisper does.
const COPIED_MS = 2600;

export interface ClaimActions {
  // RETOURNER AU VIDE, ENTRER DANS LE VIDE, LE VIDE — and Échap.
  toTheVoid(): void;
  // RÉESSAYER: the Dart's _resolve, again.
  retry(): void;
}

export interface BraiseSheets {
  /** The claim's landing, in a state. `threshold` keeps the stage hidden: the Seuil's door is the page's. */
  showClaim(phase: ClaimPhase, actions: ClaimActions): void;
  hideClaim(): void;
  readonly claimOpen: boolean;
  /** The link shown once — resolves when J’AI TRANSMIS is said. */
  showForge(link: string): Promise<void>;
  /** The extinguishing: true on ÉTEINDRE CE CORPS, false on RESTER ENCORE. */
  offerExtinguish(): Promise<boolean>;
  /** A barrier stands: Échap is swallowed here, nothing behind it answers. */
  readonly barrier: boolean;
}

export interface SheetPorts {
  // The system sheet where the device has one, the clipboard otherwise (app/share.ts).
  readonly share: ShareHost;
  // The device's pixel ratio — the pastille's backing store grows, its size does not.
  readonly pixelRatio?: (() => number) | undefined;
}

export function createBraiseSheets(root: HTMLElement, ports: SheetPorts): BraiseSheets {
  const byId = <T extends Element>(id: string): T => {
    const found = root.querySelector<T>(`#${id}`);
    if (found === null) throw new Error(`The page lacks #${id}.`);
    return found;
  };

  // ── The claim's landing ──
  const claim = byId<HTMLElement>('braise-claim');
  const resolving = byId<HTMLElement>('braise-claim-resolving');
  const wordBox = byId<HTMLElement>('braise-claim-word');
  const wordTitle = byId<HTMLElement>('braise-claim-title');
  const wordBody = byId<HTMLElement>('braise-claim-body');
  const wordAction = byId<HTMLButtonElement>('braise-claim-action');
  const arrived = byId<HTMLElement>('braise-claim-arrived');
  const voidButton = byId<HTMLButtonElement>('braise-claim-void');
  const enterButton = byId<HTMLButtonElement>('braise-claim-enter');
  // ── The forge ──
  const forge = byId<HTMLElement>('braise-forge');
  const qrBox = byId<HTMLElement>('braise-qr');
  const qrCanvas = byId<HTMLCanvasElement>('braise-qr-canvas');
  const linkLine = byId<HTMLElement>('braise-link');
  const warnLine = byId<HTMLElement>('braise-warn');
  const copiedLine = byId<HTMLElement>('braise-copied');
  const shareButton = byId<HTMLButtonElement>('braise-share');
  const copyButton = byId<HTMLButtonElement>('braise-copy');
  const sentButton = byId<HTMLButtonElement>('braise-sent');
  // ── The extinguishing ──
  const extinguish = byId<HTMLElement>('braise-extinguish');
  const yesButton = byId<HTMLButtonElement>('braise-extinguish-yes');
  const stayButton = byId<HTMLButtonElement>('braise-extinguish-stay');

  const show = (node: HTMLElement, visible: boolean): void => {
    node.hidden = !visible;
  };
  const say = (node: HTMLElement, text: string): void => {
    node.textContent = text;
  };

  // The Dart's words, once — the stage's furniture never changes.
  say(byId<HTMLElement>('braise-claim-name'), CLAIM_WORDS.name);
  say(voidButton, CLAIM_WORDS.void);
  say(byId<HTMLElement>('braise-arrived-title'), CLAIM_WORDS.arrived.title);
  say(byId<HTMLElement>('braise-arrived-body'), CLAIM_WORDS.arrived.body);
  say(enterButton, CLAIM_WORDS.arrived.action);
  say(byId<HTMLElement>('braise-forge-name'), FORGE_WORDS.name);
  say(byId<HTMLElement>('braise-forge-title'), FORGE_WORDS.title);
  say(byId<HTMLElement>('braise-forge-body'), FORGE_WORDS.body);
  say(shareButton, FORGE_WORDS.share);
  say(copyButton, FORGE_WORDS.copy);
  say(sentButton, FORGE_WORDS.sent);
  say(byId<HTMLElement>('braise-extinguish-name'), EXTINGUISH_WORDS.name);
  say(byId<HTMLElement>('braise-extinguish-title'), EXTINGUISH_WORDS.title);
  say(byId<HTMLElement>('braise-extinguish-body'), EXTINGUISH_WORDS.body);
  say(yesButton, EXTINGUISH_WORDS.extinguish);
  say(stayButton, EXTINGUISH_WORDS.stay);

  let claimUp = false;
  let barriers = 0;
  let actions: ClaimActions | null = null;
  let claimPhase: ClaimPhase = 'resolving';
  // The sky's furniture waits while a stage of the ember stands.
  const dress = (): void => {
    root.classList.toggle('is-braise', claimUp || barriers > 0);
  };

  function renderClaim(phase: ClaimPhase): void {
    claimPhase = phase;
    show(resolving, phase === 'resolving');
    const word: ClaimWord | null =
      phase === 'dead' ? CLAIM_WORDS.dead : phase === 'extinct' ? CLAIM_WORDS.extinct : phase === 'unreachable' ? CLAIM_WORDS.unreachable : null;
    show(wordBox, word !== null);
    show(arrived, phase === 'arrived');
    if (word === null) return;
    say(wordTitle, word.title);
    say(wordBody, word.body);
    say(wordAction, word.action);
  }

  // The claim's three ways out, wired once — their meaning follows the
  // state the stage is in.
  voidButton.addEventListener('click', () => actions?.toTheVoid());
  enterButton.addEventListener('click', () => actions?.toTheVoid());
  wordAction.addEventListener('click', () => {
    // RÉESSAYER on an ether too far; RETOURNER AU VIDE on a dead ember or an extinguished body.
    if (claimPhase === 'unreachable') actions?.retry();
    else actions?.toTheVoid();
  });

  // While a barrier stands, Échap is nothing — said here, before the
  // page's own ear hears it. Over the claim, Échap is the way to the void.
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return;
      if (barriers > 0) {
        event.stopImmediatePropagation();
        event.preventDefault();
        return;
      }
      if (claimUp) {
        event.stopImmediatePropagation();
        actions?.toTheVoid();
      }
    },
    { capture: true },
  );

  let copiedTimer = 0;
  const copied = (): void => {
    say(copiedLine, FORGE_WORDS.copied);
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => say(copiedLine, ''), COPIED_MS);
  };

  return {
    showClaim(phase: ClaimPhase, next: ClaimActions): void {
      actions = next;
      if (phase === 'threshold') {
        this.hideClaim();
        return;
      }
      renderClaim(phase);
      claim.hidden = false;
      claimUp = true;
      dress();
    },

    hideClaim(): void {
      claim.hidden = true;
      claimUp = false;
      dress();
    },

    get claimOpen(): boolean {
      return claimUp;
    },

    showForge(link: string): Promise<void> {
      return new Promise<void>((resolve) => {
        let open = true;
        const done = (): void => {
          if (!open) return;
          open = false;
          window.clearTimeout(copiedTimer);
          forge.hidden = true;
          sentButton.onclick = null;
          shareButton.onclick = null;
          copyButton.onclick = null;
          barriers -= 1;
          dress();
          resolve();
        };
        // The ONE moment the link exists on a screen.
        say(linkLine, link);
        // Without a known origin the panel says the truth instead of sharing a broken link.
        say(warnLine, link.startsWith('http') ? FORGE_WORDS.warning : FORGE_WORDS.warningLinkless);
        say(copiedLine, '');
        const fits = qrFits(link);
        show(qrBox, fits);
        show(qrCanvas, false);
        if (fits) {
          // The ember's own light: the encoder's chunk is asked for here,
          // and by nothing before it.
          void paintQr(qrCanvas, link, ports.pixelRatio?.() ?? 1).then(
            () => {
              if (open) show(qrCanvas, true);
            },
            () => {
              // The chip would not burn: the text link stays the honest road.
              if (open) show(qrBox, false);
            },
          );
        }
        shareButton.onclick = () => {
          // The system sheet where the device has one; the clipboard
          // otherwise — and the word says when the clipboard carried it.
          void shareOrCopy(ports.share, link, FORGE_WORDS.shareTitle).then((outcome) => {
            if (open && outcome === 'copied') copied();
          });
        };
        copyButton.onclick = () => {
          // A clipboard that refuses never lies about it: silence — the
          // link is still on screen, selectable.
          void ports.share.copy(link).then(
            () => {
              if (open) copied();
            },
            () => undefined,
          );
        };
        sentButton.onclick = done;
        barriers += 1;
        dress();
        forge.hidden = false;
        forge.focus();
      });
    },

    offerExtinguish(): Promise<boolean> {
      return new Promise<boolean>((resolve) => {
        let open = true;
        const close = (yes: boolean): void => {
          if (!open) return;
          open = false;
          extinguish.hidden = true;
          yesButton.onclick = null;
          stayButton.onclick = null;
          barriers -= 1;
          dress();
          resolve(yes);
        };
        yesButton.onclick = () => close(true);
        stayButton.onclick = () => close(false);
        barriers += 1;
        dress();
        extinguish.hidden = false;
        extinguish.focus();
      });
    },

    get barrier(): boolean {
      return barriers > 0;
    },
  };
}
