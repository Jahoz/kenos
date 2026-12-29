import {
  DEMO_TRACES,
  ECHO_MAX_CHARS,
  LAUNCH_CADENCE_MS,
  makeLaunchedEcho,
} from './demo';
import { CARE_MOMENT, HELP_LINES, PII_WARNING, careThemes, carriesIdentity } from '../guards/care';
import { THEMES } from '../sky/tokens';
import { StableRandom, clamp, driftLabel } from '../sky/laws';
import type { Echo } from './echo';
import type { Guards } from '../guards/guards';
import type { Hud } from '../app/hud';
import type { MirrorSide } from './mirror';

// The author's side of the loop (the Mirror — mirror_screen.dart,
// seal_echo.dart — and the demo ether's receptions): write a thought,
// choose its intention, let one thing travel with it — an image, a
// voice, a cultural door — name its origin if you will, seal and launch
// it; then, a while later, the signal that someone read it. The signal
// exists once: BRÛLER is the only way it leaves.

// local_echo_repository.dart: _scheduleReception — 12 to 30 s in demo,
// a trace about two times in three.
const RECEPTION_MIN_MS = 12000;
const RECEPTION_SPAN_MS = 18000;
const TRACE_CHANCE = 0.65;
const DRIFT_MIN_SECONDS = 7200;
const DRIFT_SPAN_SECONDS = 252000;
// The speed of the void, poetics: the distance a thought travelled.
const LIGHT_YEARS_PER_HOUR = 0.37;
// Scenery only: the demo's dice are the same on every reload.
const dice = new StableRandom(7);

// The sky (sky.ts), as the author seeds and signals it.
export interface AuthorSky {
  addEcho(echo: Echo): void;
  signal(id: string): void;
  unsignal(id: string): void;
}

// The sky's bells (audio.ts), as the author rings them.
export interface AuthorAudio {
  bell(sound: 'seal' | 'send'): void;
}

// The author's wiring: the sky, the HUD, the bells, the Mirror's side,
// the guards — and who is told of a launch or a reception.
export interface AuthorOptions {
  readonly sky: AuthorSky;
  readonly hud: Hud;
  readonly audio: AuthorAudio;
  readonly skyNowMs: () => number;
  readonly mirrorSide: MirrorSide;
  readonly guards?: Guards | undefined;
  readonly onLaunched?: ((echo: Echo) => void) | undefined;
  readonly onReception?: (() => void) | undefined;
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
  addRebound(rebound: Echo): boolean;
  viewSignal(echo: Echo, options: SignalOptions): boolean;
  burnSignal(echo: Echo): void;
  update(): void;
}

export function createAuthor({ sky, hud, audio, skyNowMs, mirrorSide, guards, onLaunched, onReception }: AuthorOptions): Author {
  let sealing = false;
  let lastLaunchAtMs = -Infinity;
  let shownCooldown = -1;
  // Once per draft (seal_echo.dart): the identity question is not asked
  // twice; the care moment comes back at the next attempt when the
  // author took the thought back.
  let identityAcknowledged = false;
  let careAcknowledged = false;
  const receptions = new Map<string, { driftSeconds: number; reply: string | null }>(); // echo id → { driftSeconds, reply }

  function scheduleReception(echoId: string): void {
    const driftSeconds = DRIFT_MIN_SECONDS + Math.floor(dice.next() * DRIFT_SPAN_SECONDS);
    const reply = dice.next() < TRACE_CHANCE ? DEMO_TRACES[Math.floor(dice.next() * DEMO_TRACES.length)]! : null;
    setTimeout(() => {
      receptions.set(echoId, { driftSeconds, reply });
      // The star sealed on this device pulses ember: a signal waits.
      sky.signal(echoId);
      // Counted when it lands, never when it is seen (reception_controller).
      if (onReception !== undefined) onReception();
    }, RECEPTION_MIN_MS + Math.floor(dice.next() * RECEPTION_SPAN_MS));
  }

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
        const goOn = await guards!.confirm({
          title: PII_WARNING.title,
          body: PII_WARNING.mirrorBody,
          confirmLabel: 'Laisser quand même',
          takeBackLabel: 'Reprendre ma pensée',
        });
        if (!goOn) return;
        identityAcknowledged = true;
      }
      if (careThemes(text).length > 0 && !careAcknowledged) {
        const goOn = await guards!.confirm({
          title: CARE_MOMENT.title,
          body: CARE_MOMENT.authorBody,
          lines: HELP_LINES,
          confirmLabel: 'Sceller quand même',
          takeBackLabel: 'Reprendre ma pensée',
        });
        if (!goOn) return;
        careAcknowledged = true;
      }

      sealing = true;
      hud.setMirrorBusy({ sealing: true });
      mirrorSide.setSealing(true);
      // The seal's own bell rings during the theatre, without delaying it.
      audio.bell('seal');
      await hud.mirrorScramble(text);
      // mirror_screen.dart: the intention is free — teal when none was chosen.
      const echo = makeLaunchedEcho({
        text,
        theme: THEMES[theme],
        nowMs: skyNowMs(),
        excerpt: attachments.excerpt,
        origin: attachments.origin,
        media: attachments.media,
      });
      sky.addEcho(echo);
      scheduleReception(echo.id);
      audio.bell('send');
      lastLaunchAtMs = performance.now();
      shownCooldown = -1;
      hud.closeMirror();
      sealing = false;
      hud.machineWhisper('SCELLÉE — MÊME TU NE LA RELIRAS PLUS');
      // The launch reached the ether: the ledger counts it, the device
      // remembers its star.
      if (onLaunched !== undefined) onLaunched(echo);
    },

    // The phoenix: the demo ether seals it as one's own star — and, as
    // in the product's demo, no reception is scheduled for a rebound.
    addRebound(rebound: Echo): boolean {
      sky.addEcho(rebound);
      return true;
    },

    // Touching one's pulsing sealed star: the signal shows. Seeing it is
    // not burning it — BRÛLER is, and PLUS TARD leaves the star pulsing
    // (reception_sheet.dart).
    viewSignal(echo: Echo, { onBurn, onLater, onCare }: SignalOptions): boolean {
      const reception = receptions.get(echo.id);
      if (reception === undefined) return false;
      // The speed of the void, poetics: the distance a thought travelled.
      const travelled = ((reception.driftSeconds / 3600) * LIGHT_YEARS_PER_HOUR).toFixed(1);
      hud.openReception({
        drift: driftLabel(reception.driftSeconds),
        distance: travelled,
        trace: reception.reply ?? 'Aucune trace. Le silence est aussi une réponse.',
        hasTrace: reception.reply !== null,
        onBurn,
        onLater,
        onCare,
      });
      audio.bell('seal');
      return true;
    },

    // By the hand: the signal exists once — burning it lets it go for good.
    burnSignal(echo: Echo): void {
      receptions.delete(echo.id);
      sky.unsignal(echo.id);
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
