import { ECHO_MAX_CHARS, LAUNCH_CADENCE_MS } from './demo';
import { careMoment, careThemes, carriesIdentity, helpLines, piiWarning } from '../guards/care';
import { THEMES } from '../sky/tokens';
import { clamp, launchCoords } from '../sky/laws';
import { distanceLabel, receptionDriftLabel } from './reception-words';
import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import type { Echo } from './echo';
import type { KenosPulse } from '../app/haptics';
import type { Guards } from '../guards/guards';
import type { MirrorBusyOptions, MirrorDraft, ReceptionOptions, SignalWaitingOptions } from '../app/hud';
import type { MirrorSide } from './mirror';
import type { EtherRepository, Reception } from './repository';
import { launchFailureMessage } from './wire';

// The author's side of the loop (the Mirror — mirror_screen.dart,
// seal_echo.dart; map_controller.dart, sendEcho; reception_controller):
// write a thought, choose its intention, let one thing travel with it —
// an image, a voice, a cultural door — name its origin if you will, seal
// and launch it; then, a while later, the signal that someone read it.
// The signal exists once: BRÛLER is the only way it leaves. The ether is
// whichever the page opened — the production one or the demo — behind
// one contract.

// mirror_screen.dart: the send's bell, then half a second before the
// sheet leaves.
const SEND_LINGER_MS = 500;

// The sky (sky.ts), as the author seeds and signals it.
export interface AuthorSky {
  addEcho(echo: Echo): void;
  signal(id: string): void;
  unsignal(id: string): void;
}

// The sky's bells (audio.ts), as the author rings them.
export interface AuthorAudio {
  bell(sound: 'seal' | 'send' | 'reveal'): void;
}

// The HUD (hud.ts), as the author drives the Mirror and the signal's sheet.
export interface AuthorHud {
  readonly mirrorOpen: boolean;
  openMirror(): void;
  closeMirror(): void;
  mirrorValue(maxChars: number): MirrorDraft;
  setMirrorBusy(options: MirrorBusyOptions): void;
  mirrorScramble(text: string): Promise<void>;
  restoreMirrorDraft(text: string): void;
  machineWhisper(text: string): void;
  openReception(options: ReceptionOptions): void;
  openSignalWaiting(options: SignalWaitingOptions): void;
}

// The author's wiring: the sky, the HUD, the bells, the Mirror's side,
// the guards, the ether — the hand's haptics, and who is told of a launch
// or a reception.
export interface AuthorOptions {
  readonly sky: AuthorSky;
  readonly hud: AuthorHud;
  readonly audio: AuthorAudio;
  readonly ether: EtherRepository;
  readonly mirrorSide: MirrorSide;
  readonly guards?: Guards | undefined;
  readonly onLaunched?: ((echo: Echo) => void) | undefined;
  // A signal this hand did not know: the echo's id travels with it, so
  // the device can remember it across a reload.
  readonly onReception?: ((echoId: string) => void) | undefined;
  // The burned signal falls (mindful_hold_star.dart, _onSealedTap): told
  // when a signal is let go by the hand — never by PLUS TARD — for the
  // page to feed the gouffre where the star stands.
  readonly onBurnedFall?: ((echo: Echo) => void) | undefined;
  // The hand's haptic vocabulary (haptics.ts) — the page carries the
  // device's hand and the rule of calm.
  readonly pulse?: ((name: KenosPulse) => void) | undefined;
  // The interface voice (kenos_voice.dart): the Mirror's guards and its
  // refusals speak English on an English platform — French canonical
  // everywhere else.
  readonly speak?: Speaker | undefined;
}

// The signal's two ways out, beside the author's quiet door.
export interface SignalOptions {
  readonly onBurn: () => void;
  readonly onLater: () => void;
  readonly onCare: () => void;
}

// The author's side, as the page drives it.
export interface Author {
  open(): void;
  close(): void;
  readonly mirrorOpen: boolean;
  readonly waitingSignals: number;
  submit(): Promise<void>;
  // The phoenix is one's own sealed star too: the sky shows it.
  addRebound(rebound: Echo): boolean;
  // A signal landed for one of the author's echoes (the demo's
  // simulation, or the poll of the production ether).
  receive(reception: Reception): void;
  viewSignal(echo: Echo, options: SignalOptions): boolean;
  burnSignal(echo: Echo): void;
  update(): void;
}

export function createAuthor({ sky, hud, audio, ether, mirrorSide, guards, onLaunched, onReception, onBurnedFall, pulse, speak = FRENCH_SPEAKER }: AuthorOptions): Author {
  let sealing = false;
  let lastLaunchAtMs = -Infinity;
  let shownCooldown = -1;
  // Once per draft (seal_echo.dart): the identity question is not asked
  // twice; the care moment comes back at the next attempt when the
  // author took the thought back.
  let identityAcknowledged = false;
  let careAcknowledged = false;
  const receptions = new Map<string, { driftSeconds: number; reply: string | null }>(); // echo id → { driftSeconds, reply }

  return {
    open(): void {
      if (sealing) return;
      hud.openMirror();
      mirrorSide.reset();
      identityAcknowledged = false;
      careAcknowledged = false;
    },

    close(): void {
      if (sealing) return;
      // A question left open is taken back.
      if (guards !== undefined && guards.open) guards.takeBack();
      hud.closeMirror();
    },

    get mirrorOpen(): boolean {
      return hud.mirrorOpen;
    },

    // The signals that wait on one's own stars.
    get waitingSignals(): number {
      return receptions.size;
    },

    // SCELLER & LANCER (mirror_screen.dart, _sealAndLaunch): the guards
    // read the text alone — the author's identity first, then the care;
    // they warn, never block. Then the sealing theatre (the page empties
    // at once, what travelled with it vanishes), then the ether.
    async submit(): Promise<void> {
      if (sealing) return;
      if (performance.now() - lastLaunchAtMs < LAUNCH_CADENCE_MS) return;
      const { text, theme } = hud.mirrorValue(ECHO_MAX_CHARS);
      const attachments = mirrorSide.value();
      // SealEcho.canSend: nothing to seal never reaches the ether.
      if (text.length === 0 && attachments.media === null && attachments.excerpt === null) return;

      if (carriesIdentity(text) && !identityAcknowledged) {
        const pii = piiWarning(speak);
        const goOn = await guards!.confirm({
          title: pii.title,
          body: pii.mirrorBody,
          confirmLabel: pii.confirm,
          takeBackLabel: speak.pick('Reprendre ma pensée', 'TAKE MY THOUGHT BACK'),
        });
        if (!goOn) return;
        identityAcknowledged = true;
      }
      if (careThemes(text).length > 0 && !careAcknowledged) {
        const care = careMoment(speak);
        const goOn = await guards!.confirm({
          title: care.title,
          body: care.authorBody,
          lines: helpLines(speak),
          confirmLabel: speak.pick('Sceller quand même', 'SEAL ANYWAY'),
          takeBackLabel: speak.pick('Reprendre ma pensée', 'TAKE MY THOUGHT BACK'),
        });
        if (!goOn) return;
        careAcknowledged = true;
      }

      sealing = true;
      hud.setMirrorBusy({ sealing: true });
      mirrorSide.setSealing(true);
      // The seal's own bell rings during the theatre, without delaying it.
      audio.bell('seal');
      pulse?.('seal');
      await hud.mirrorScramble(text);
      // map_controller.dart, sendEcho — V3.28: the thought is born where
      // it will drift, its intent body's neighbourhood, against the
      // camera. mirror_screen.dart: the intention is free — teal when
      // none was chosen. The ether's clock, never the sky's: a slowed
      // sky must not date a thought.
      const intention = THEMES[theme];
      const born = launchCoords(intention.planetIndex, Date.now(), Math.random);
      try {
        const echo = await ether.sendEcho({
          text,
          coordX: born.x,
          coordY: born.y,
          coordZ: 1,
          theme: intention,
          media: attachments.media,
          excerpt: attachments.excerpt,
          origin: attachments.origin,
        });
        // The launch reached the ether: the sky shows one's own star at
        // once — the map never returns it — the ledger counts it, the
        // device remembers it.
        sky.addEcho(echo);
        audio.bell('send');
        pulse?.('launch');
        lastLaunchAtMs = performance.now();
        shownCooldown = -1;
        await new Promise((resolve) => window.setTimeout(resolve, SEND_LINGER_MS));
        hud.closeMirror();
        sealing = false;
        hud.machineWhisper('SCELLÉE — MÊME TU NE LA RELIRAS PLUS');
        if (onLaunched !== undefined) onLaunched(echo);
      } catch (error) {
        // The ether refused (mirror_screen.dart): the sheet stays, the
        // thought is given back, and the HUD says why.
        sealing = false;
        mirrorSide.setSealing(false);
        shownCooldown = -1;
        hud.setMirrorBusy({ sealing: false, cooldownSeconds: 0 });
        hud.restoreMirrorDraft(text);
        hud.machineWhisper(launchFailureMessage(error, speak));
      }
    },

    // The phoenix: the demo ether seals it as one's own star — and, as
    // in the product's demo, no reception is scheduled for a rebound.
    addRebound(rebound: Echo): boolean {
      sky.addEcho(rebound);
      return true;
    },

    // A signal landed: the star sealed on this device pulses ember.
    // Counted when it lands, never when it is seen (reception_controller).
    // The poll of the ether asks again and again: a signal already kept
    // is not a new one — but a changed trace is learnt (the reader traced
    // once the first poll had passed), without a second arrival.
    receive(reception: Reception): void {
      const known = receptions.get(reception.echoId);
      if (known !== undefined) {
        if (known.reply !== reception.reply) {
          receptions.set(reception.echoId, { driftSeconds: reception.driftSeconds, reply: reception.reply });
        }
        return;
      }
      receptions.set(reception.echoId, { driftSeconds: reception.driftSeconds, reply: reception.reply });
      sky.signal(reception.echoId);
      if (onReception !== undefined) onReception(reception.echoId);
    },

    // Touching one's pulsing sealed star: the signal shows. Seeing it is
    // not burning it — BRÛLER is, and PLUS TARD leaves the star pulsing
    // (reception_sheet.dart). Before anyone read the echo, the same sheet
    // says it still drifts: the tap's bell rings either way
    // (mindful_hold_star.dart, _onSealedTap), the sheet's own bell only
    // when a signal came back (reception_sheet.dart, initState).
    viewSignal(echo: Echo, { onBurn, onLater, onCare }: SignalOptions): boolean {
      audio.bell('seal');
      const reception = receptions.get(echo.id);
      if (reception === undefined) {
        hud.openSignalWaiting({ createdAtMs: echo.createdAt, onBack: onLater });
        return true;
      }
      // The signal's two measures (reception.dart): the drift in hours and
      // minutes, and the distance the thought travelled at the speed of
      // the void — kilometres, then astronomical units when it gets huge.
      hud.openReception({
        drift: receptionDriftLabel(reception.driftSeconds),
        distance: distanceLabel(reception.driftSeconds),
        trace: reception.reply ?? 'Aucune trace. Le silence est aussi une réponse.',
        hasTrace: reception.reply !== null,
        onBurn,
        onLater,
        onCare,
      });
      audio.bell('reveal');
      return true;
    },

    // By the hand: the signal exists once — burning it lets it go for
    // good, on the device and on the ether alike.
    burnSignal(echo: Echo): void {
      // A star that waits no longer has nothing left to let fall.
      const waiting = receptions.delete(echo.id);
      sky.unsignal(echo.id);
      // BRÛLER: the mourning strike (reception_sheet.dart).
      pulse?.('burn');
      void ether.burnReception(echo.id).catch(() => {
        // The ether will hear of it at the next poll; the page has let go.
      });
      // V3.86 — the burned signal's fall is fed HERE, once the sheet's
      // future resolves (mindful_hold_star.dart, _onSealedTap): what
      // died here FALLS. The page owns the curtain and the gouffre.
      if (waiting && onBurnedFall !== undefined) onBurnedFall(echo);
    },

    // The cadence, told: one echo every twenty seconds (launch_echo).
    update(): void {
      if (!hud.mirrorOpen || sealing) return;
      const remaining = Math.ceil((LAUNCH_CADENCE_MS - (performance.now() - lastLaunchAtMs)) / 1000);
      const cooldown = clamp(remaining, 0, LAUNCH_CADENCE_MS / 1000);
      if (cooldown !== shownCooldown) {
        shownCooldown = cooldown;
        hud.setMirrorBusy({ sealing: false, cooldownSeconds: cooldown });
      }
    },
  };
}
