import {
  DEMO_TRACES,
  ECHO_MAX_CHARS,
  LAUNCH_CADENCE_MS,
  makeLaunchedEcho,
} from './ether.js';
import { THEMES } from './tokens.js';
import { StableRandom, clamp, driftLabel } from './laws.js';

// The author's side of the loop (create_echo's Mirror, the demo ether's
// receptions): write a thought, choose its intention, seal and launch it
// — then, a while later, the signal that someone read it. The signal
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

export function createAuthor({ sky, hud, audio, skyNowMs, onLaunched, onReception }) {
  let sealing = false;
  let lastLaunchAtMs = -Infinity;
  let shownCooldown = -1;
  const receptions = new Map(); // echo id → { driftSeconds, reply }

  function scheduleReception(echoId) {
    const driftSeconds = DRIFT_MIN_SECONDS + Math.floor(dice.next() * DRIFT_SPAN_SECONDS);
    const reply = dice.next() < TRACE_CHANCE ? DEMO_TRACES[Math.floor(dice.next() * DEMO_TRACES.length)] : null;
    setTimeout(() => {
      receptions.set(echoId, { driftSeconds, reply });
      // The star sealed on this device pulses ember: a signal waits.
      sky.signal(echoId);
      // Counted when it lands, never when it is seen (reception_controller).
      if (onReception !== undefined) onReception();
    }, RECEPTION_MIN_MS + Math.floor(dice.next() * RECEPTION_SPAN_MS));
  }

  return {
    open() {
      if (sealing) return;
      hud.openMirror();
    },

    close() {
      if (sealing) return;
      hud.closeMirror();
    },

    get mirrorOpen() {
      return hud.mirrorOpen;
    },

    // The signals that wait on one's own stars.
    get waitingSignals() {
      return receptions.size;
    },

    // SCELLER & LANCER: the sealing theatre, then the thought leaves.
    async submit() {
      if (sealing) return;
      const { text, theme } = hud.mirrorValue(ECHO_MAX_CHARS);
      // SealEcho.canSend: the empty page never reaches the ether.
      if (text.length === 0) return;
      if (performance.now() - lastLaunchAtMs < LAUNCH_CADENCE_MS) return;
      sealing = true;
      hud.setMirrorBusy({ sealing: true });
      await hud.mirrorScramble(text);
      // mirror_screen.dart: the intention is free — teal when none was chosen.
      const echo = makeLaunchedEcho({ text, theme: THEMES[theme ?? 'TEAL'], nowMs: skyNowMs() });
      sky.addEcho(echo);
      scheduleReception(echo.id);
      audio.bell('send');
      lastLaunchAtMs = performance.now();
      shownCooldown = -1;
      hud.closeMirror();
      sealing = false;
      hud.machineWhisper('SCELLÉE — MÊME TU NE LA RELIRAS PLUS');
      // The launch reached the ether: the ledger counts it.
      if (onLaunched !== undefined) onLaunched();
    },

    // The phoenix: the demo ether seals it as one's own star — and, as
    // in the product's demo, no reception is scheduled for a rebound.
    addRebound(rebound) {
      sky.addEcho(rebound);
      return true;
    },

    // Touching one's pulsing sealed star: the signal shows. Seeing it is
    // not burning it — BRÛLER is, and PLUS TARD leaves the star pulsing
    // (reception_sheet.dart).
    viewSignal(echo, { onBurn, onLater }) {
      const reception = receptions.get(echo.id);
      if (reception === undefined) return false;
      // The speed of the void, poetics: the distance a thought travelled.
      const travelled = ((reception.driftSeconds / 3600) * LIGHT_YEARS_PER_HOUR).toFixed(1);
      hud.openReception({
        drift: driftLabel(reception.driftSeconds),
        distance: travelled,
        trace: reception.reply ?? 'Aucune trace. Le silence est aussi une réponse.',
        onBurn,
        onLater,
      });
      audio.bell('seal');
      return true;
    },

    // By the hand: the signal exists once — burning it lets it go for good.
    burnSignal(echo) {
      receptions.delete(echo.id);
      sky.unsignal(echo.id);
    },

    // The cadence, told: one echo every twenty seconds (launch_echo).
    update() {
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
