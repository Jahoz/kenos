import * as THREE from 'three';
import { CARE_MOMENT, HELP_LINES, PII_WARNING, careThemes, carriesIdentity } from './care.js';
import { REPORT_REASONS, REPORT_WORDS } from './report.js';
import { DURATIONS } from './tokens.js';
import { makeRebound } from './ether.js';
import { driftLabel } from './laws.js';

// The reading ritual — the product's own sheet (reveal_sheet.dart), phase
// by phase: the Mindful Hold, the single reading, then — on the ashes —
// the fate (V3.91): RELANCER (the phoenix), REPOSER (the trace offer) or
// REPARTIR SANS RIEN. What never burns — a vestige, a poem — and the
// signal of a reception open through the same hold.
//
// Before a trace drifts in clear, the two guards of the device stand
// (V3.88): the anonymity look, then the care moment — WARN, never block.
// And under the reading, the reader's SIGNALER: contentless, one per
// hand, the guardian's entry into the ether.

// A sealed heart is drawn as a ring ~1.9× its core radius (sky.js).
const OWN_RING_GROW = 1.9;
// The drone's pitch rises from 1.0 to 1.5 over the hold (audio_controller.dart).
const PITCH_RISE = 0.5;
// reveal_sheet.dart: how long a verdict stays before the sheet leaves.
const REBOUNDED_MS = 1700;
const REFUSED_MS = 1400;
const SENT_MS = 1600;
// local_echo_repository.dart: the phoenix is refused once the reading is
// ten minutes old — the lineage has burnt.
const REBOUND_WINDOW_MS = 10 * 60 * 1000;
// V3.86 — the celestial event waits for the curtain: fed once the sheet
// has left (styles.css: the sheet takes 550 ms to go).
const CURTAIN_MS = 550;
// KenosPulse, in milliseconds of vibration.
const PULSE = { arm: 10, reveal: 30, burn: 60, launch: 40 };
// mindful_hold_star.dart: the hold is steady — the measure is the
// distance to the star's CURRENT centre (it orbits while you hold), not
// to where the finger first landed. 42 px, 28 when the star has no box.
const HOLD_DRIFT_PX = 42;
const HOLD_DRIFT_UNBOXED_PX = 28;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// The sound comes from where the light is: the screen's horizontal offset.
function panForScreen(x) {
  return clamp((x / window.innerWidth) * 2 - 1, -1, 1) * 0.7;
}

export function createRitual({
  sky,
  hud,
  audio,
  rig,
  wantsReducedMotion,
  skyNowMs,
  onRebound,
  onViewSignal,
  onRead,
  onTrace,
  onConstellation,
  onReport,
  // A vestige opened is a vestige read: the inventory stops counting it.
  onVestigeRead,
  // A tap on a world opens its plaque.
  onPlaque,
  // A fall rode out with the verdict: the gouffre is fed.
  onFall,
  guards,
  vibrate,
}) {
  // idle | holding | reading | fate | trace | sent | rebounded | refused
  // | lecture | reception
  let phase = 'idle';
  let hold = null; // { target, startMs, frozenAt }
  let reading = null; // { echo, world, skyX, skyY, endMs, readAtMs, color, pan }
  // The event the closing sheet carries out: the burn's fall, or the
  // phoenix's streak when the rebound took.
  let pendingFall = null; // 'rest' | 'phoenix'
  let verdictTimer = 0;
  let curtainTimer = 0;
  let slinging = false;
  let farWhispered = false;
  // The trace's guards ask once per writing (reveal_sheet.dart:
  // _piiAcknowledged, _careAcknowledged); a report is in the air or not.
  let traceIdentityOk = false;
  let traceCareOk = false;
  let traceSending = false;
  let reporting = false;

  const touchScale = () => 0.9;

  // Where a held light stands on the screen, this frame.
  function sightOf(target) {
    if (target.kind === 'echo') return sky.sights[target.index];
    return target.kind === 'artifact' ? target.station : sky.vestigeSights[target.index];
  }

  // The charge armed: the hold's clock, the star's orbit frozen, the
  // hand's haptic — the finger and the keyboard share this path.
  function armHold(target, x, y) {
    hold = { target, startMs: performance.now(), frozenAt: skyNowMs(), x, y };
    phase = 'holding';
    vibrate(PULSE.arm);
  }

  // Only what the eye reaches arms the hold — and never a ring of the
  // Exquisite Corpse: a tap opens it (map_screen.dart).
  function holdStart(x, y) {
    if (phase !== 'idle') return false;
    const target = sky.pick(x, y, touchScale());
    if (target === null || !target.inRange || target.kind === 'constellation') return false;
    armHold(target, x, y);
    return true;
  }

  // The finger strays: past the reach of the star's current centre, the
  // hold lets go — it never chases the hand.
  function holdMove(x, y) {
    if (phase !== 'holding') return;
    const sight = sightOf(hold.target);
    const boxed = sight !== undefined && sight !== null && sight.sx !== undefined;
    const reach = boxed ? HOLD_DRIFT_PX : HOLD_DRIFT_UNBOXED_PX;
    const centreX = boxed ? sight.sx : hold.x;
    const centreY = boxed ? sight.sy : hold.y;
    if (Math.hypot(x - centreX, y - centreY) > reach) holdEnd();
  }

  function openLecture(target) {
    if (target.kind === 'vestige') {
      const vestige = sky.ether.vestiges[target.index];
      if (onVestigeRead !== undefined) onVestigeRead(vestige.id);
      hud.openLecture({
        kind: `VESTIGE — ${vestige.kind}`,
        text: vestige.text,
        source: vestige.source,
        note: 'CECI NE BRÛLE PAS — IL REVIENDRA',
      });
    } else {
      const poem = sky.ether.artifacts[target.index];
      const lines = poem.lines.map((line, index) => `${index + 1}. ${line}`).join('\n');
      hud.openLecture({
        kind: 'ARTEFACT — UN POÈME REFERMÉ',
        text: `${poem.title}\n\n${lines}\n\n— ${poem.poet} —`,
        source: poem.note,
        note: 'IL RESTE, REFERMÉ — RE-LISIBLE',
      });
    }
    phase = 'lecture';
  }

  function completeHold(target) {
    if (target.kind !== 'echo') {
      openLecture(target);
      return;
    }
    const { echo } = target;
    if (echo.isMine) {
      // One never relives one's own thought — only its signal, once.
      if (target.signalled && onViewSignal(echo)) phase = 'reception';
      return;
    }
    const sight = sky.sights[target.index];
    const ageSeconds = Math.max(0, (skyNowMs() - echo.createdAt) / 1000);
    const launchDistance = Math.hypot(echo.coordX - rig.x, echo.coordY - rig.y);
    sky.consume(echo.id);
    // The interception: one echo read (map_controller → recordEchoRead).
    if (onRead !== undefined) onRead();
    reading = {
      echo,
      world: { ...sight.world },
      skyX: sight.world.x + 0.5,
      skyY: sight.world.z + 0.5,
      endMs: performance.now() + DURATIONS.burnWindowMs,
      readAtMs: 0,
      color: new THREE.Color(echo.theme.halo),
      pan: panForScreen(sight.sx),
    };
    // V3.26 — the drift as the ether counts it, where it was launched, and
    // where it set out from when its author chose to say (origin_whisper).
    const meta = `${echo.theme.intention} · DÉRIVÉ PENDANT ${driftLabel(ageSeconds)}`;
    const voyage = launchDistance > 0.01 ? ` · LANCÉ À ${launchDistance.toFixed(2)} A.L. DE TON ŒIL` : '';
    const origin = echo.origin ? ` · PARTI DE ${echo.origin.toUpperCase()}` : '';
    hud.openReveal({ meta: `${meta}${voyage}${origin}` });
    hud.revealText(echo.text, wantsReducedMotion());
    // What travelled with it — image, voice, door — stays SIGNAL BROUILLÉ
    // for 3 500 ms (reveal_sheet.dart).
    hud.revealAttachments(echo, { instant: wantsReducedMotion() });
    audio.bell('reveal', reading.pan);
    vibrate(PULSE.reveal);
    phase = 'reading';
  }

  function endReading(wallMs) {
    // The reading window closes on the ashes: the fate is decided there.
    reading.readAtMs = performance.now();
    sky.scar(reading.world);
    if (!wantsReducedMotion()) sky.dissolve(reading.world, reading.color, wallMs);
    // Low bell + mourning strike: the sound and feel of the burn.
    audio.bell('burn', reading.pan);
    vibrate(PULSE.burn);
    // V3.12b — accretion: the burned thought falls into the black hole.
    pendingFall = 'rest';
    hud.showFate({ onDecide: decideFate });
    phase = 'fate';
  }

  // The Sling-Shot (phoenix): re-seal the just-read echo and give it
  // velocity. One rebound, once: the lineage burns with the decision.
  function rebound() {
    if (slinging) return;
    slinging = true;
    audio.bell('send', reading.pan);
    vibrate(PULSE.launch);
    const inWindow = performance.now() - reading.readAtMs < REBOUND_WINDOW_MS;
    const ok = inWindow && onRebound(makeRebound(reading.echo, skyNowMs())) !== false;
    if (ok) pendingFall = 'phoenix';
    phase = ok ? 'rebounded' : 'refused';
    showVerdict(
      ok ? 'relancée vers l’éther pour un autre inconnu' : 'l’éther a refusé le rebond — repose un instant',
      ok ? 'teal' : 'neutral',
      ok ? REBOUNDED_MS : REFUSED_MS,
    );
  }

  // REPOSER: the burn already rang its bell — resting is the silence
  // that follows, and the trace offer.
  function rest() {
    traceIdentityOk = false;
    traceCareOk = false;
    traceSending = false;
    hud.showTrace({ onDecide: decideTrace });
    phase = 'trace';
  }

  // The trace's guards (reveal_sheet.dart, _sendTrace): the trace is the
  // only clear line the ether ever sees, and the device holds it one
  // moment before it drifts — the anonymity look, then the care moment.
  // Each asks once; a line taken back stays in its field.
  async function decideTrace(text) {
    if (text === null) {
      closeReveal();
      return;
    }
    if (phase !== 'trace' || traceSending) return;
    traceSending = true;
    if (!traceIdentityOk && carriesIdentity(text)) {
      const goOn = await guards.confirm({
        title: PII_WARNING.title,
        body: PII_WARNING.traceBody,
        confirmLabel: PII_WARNING.confirm,
        takeBackLabel: 'Reprendre ma ligne',
      });
      if (!goOn || phase !== 'trace') {
        traceSending = false;
        return;
      }
      traceIdentityOk = true;
    }
    const themes = traceCareOk ? [] : careThemes(text);
    if (themes.length > 0) {
      const goOn = await guards.confirm({
        title: CARE_MOMENT.title,
        body: CARE_MOMENT.authorBody,
        lines: HELP_LINES,
        confirmLabel: 'Laisser la trace',
        takeBackLabel: 'Reprendre ma ligne',
      });
      if (!goOn || phase !== 'trace') {
        traceSending = false;
        return;
      }
      traceCareOk = true;
    }
    traceSending = false;
    leaveTrace(text);
  }

  // SIGNALER (reveal_sheet.dart, _reportEcho): the reader's quiet civic
  // gesture — contentless, one per hand. The guardian reads the echo,
  // never a name; four fixed reasons. Returns whether it was recorded.
  async function report() {
    if (phase !== 'reading' || reporting || reading === null) return;
    reporting = true;
    const openedAt = performance.now();
    const reason = await guards.choose({
      title: REPORT_WORDS.echoTitle,
      body: REPORT_WORDS.echoBody,
      choices: REPORT_REASONS,
      cancelLabel: REPORT_WORDS.cancel,
    });
    reporting = false;
    // The question holds the window open, as the care moment does.
    if (phase === 'reading') extendReading(performance.now() - openedAt);
    if (typeof reason !== 'string' || phase !== 'reading') return;
    const recorded = onReport === undefined ? true : onReport(reading.echo, reason) !== false;
    hud.machineWhisper(recorded ? REPORT_WORDS.echoFiled : REPORT_WORDS.echoAlready);
  }

  // true: relaunch · false: rest · null: REPARTIR SANS RIEN.
  function decideFate(verdict) {
    if (verdict === true) rebound();
    else if (verdict === false) rest();
    else closeReveal();
  }

  function leaveTrace(text) {
    if (text === null) {
      closeReveal();
      return;
    }
    if (phase !== 'trace') return;
    // In demo mode, traces left on the ether vanish into the void —
    // and still reached someone.
    audio.bell('send');
    vibrate(PULSE.launch);
    if (onTrace !== undefined) onTrace();
    phase = 'sent';
    showVerdict('trace larguée dans le vide', 'neutral', SENT_MS);
  }

  function showVerdict(text, tone, holdMs) {
    hud.showVerdict({ text, tone });
    clearTimeout(verdictTimer);
    verdictTimer = setTimeout(closeReveal, holdMs);
  }

  // A tap on a world opens its plaque (map_screen.dart, _onVoidTap):
  // the wanderers are asked first, then the three anchors — the first
  // one that holds the point. On the disc itself (`discOnly`), or
  // within the tap's reach around it.
  function bodyAt(x, y, discOnly) {
    const scale = touchScale();
    for (const family of ['wanderer', 'planet']) {
      for (const sight of sky.bodySights) {
        if (sight.family !== family || !sight.onScreen) continue;
        const reach = (discOnly ? sight.disc : sight.reach) * scale;
        if (reach > 0 && Math.hypot(x - sight.sx, y - sight.sy) <= reach) return sight;
      }
    }
    return null;
  }

  // Each tap opens it; nothing is remembered.
  function openPlaque(sight) {
    if (sight === null || onPlaque === undefined) return;
    phase = 'plaque';
    vibrate(20);
    onPlaque(sight);
  }

  function closeReveal() {
    clearTimeout(verdictTimer);
    slinging = false;
    hud.hideFate();
    hud.hideTrace();
    hud.closeReveal(wantsReducedMotion());
    // The curtain lifts: the celestial event rides out with the verdict.
    // A fall feeds the gouffre: told in main.js, where the eye's camera
    // knows whether the hole is out of frame.
    if (pendingFall !== null && !wantsReducedMotion()) {
      if (pendingFall === 'rest' && onFall !== undefined) onFall();
      const rising = pendingFall === 'phoenix';
      const event = { origin: { x: reading.skyX, y: reading.skyY }, color: reading.color, rising };
      clearTimeout(curtainTimer);
      curtainTimer = setTimeout(() => sky.feedHole(event.origin, event.color, performance.now(), event.rising), CURTAIN_MS);
    }
    pendingFall = null;
    reading = null;
    phase = 'idle';
    audio.setDronePitch(1);
  }

  // A care moment, or the report's question, beside the reading holds
  // the window open: the time it stood is given back, the ten seconds
  // wait while the lines listen.
  function extendReading(ms) {
    if (phase === 'reading') reading.endMs += ms;
  }

  function holdEnd() {
    if (phase !== 'holding') return;
    hold = null;
    phase = 'idle';
    hud.holdRing(false);
    audio.setDronePitch(1);
  }

  function update(wallMs) {
    if (phase === 'holding') {
      const progress = clamp((wallMs - hold.startMs) / DURATIONS.mindfulHoldMs, 0, 1);
      audio.setDronePitch(1 + PITCH_RISE * progress);
      if (progress >= 1) {
        const { target } = hold;
        hold = null;
        hud.holdRing(false);
        audio.setDronePitch(1);
        // The completed hold sets the phase it opens, if it opens one.
        phase = 'idle';
        completeHold(target);
        return;
      }
      const sight = sightOf(hold.target);
      const ringRadius = sight.radiusPx !== undefined ? Math.max(26, sight.radiusPx * OWN_RING_GROW) : 26;
      hud.holdRing(true, sight.sx, sight.sy, ringRadius, progress);
      return;
    }
    if (phase === 'reading') {
      // A question standing beside the reading — the lines that listen,
      // the report — holds the window: it never ends under the dialog.
      if (guards !== undefined && guards.open) return;
      const remaining = reading.endMs - wallMs;
      hud.setCountdown(Math.max(0, Math.ceil(remaining / 1000)));
      if (remaining <= 0) endReading(wallMs);
    }
  }

  return {
    get phase() {
      return phase;
    },

    get heldId() {
      return phase === 'holding' && hold.target.kind === 'echo' ? hold.target.echo.id : null;
    },

    get frozenAt() {
      return phase === 'holding' ? hold.frozenAt : null;
    },

    holdStart,

    holdEnd,

    holdCancel: holdEnd,

    holdMove,

    // A care moment beside the reading holds the window open: the ten
    // seconds wait while the lines listen.
    extendReading,

    // The reader's SIGNALER — under the reading, muted by design.
    report,

    // A tap on a light beyond the field says so, once. A tap on a ring
    // of the Exquisite Corpse opens it — open, it takes a line; closed,
    // it is read.
    tap(x, y) {
      if (phase !== 'idle') return;
      // A world's disc wins over whatever drifts behind it.
      const world = bodyAt(x, y, true);
      if (world !== null) {
        openPlaque(world);
        return;
      }
      const target = sky.pick(x, y, touchScale());
      if (target === null) {
        openPlaque(bodyAt(x, y, false));
        return;
      }
      if (target.kind === 'constellation') {
        if (onConstellation !== undefined) onConstellation(target.ring);
        return;
      }
      if (target.kind === 'echo' && !target.inRange && !farWhispered) {
        farWhispered = true;
        hud.machineWhisper('TROP LOIN. RAPPROCHE-TOI.');
      }
    },

    // ESPACE on the focused star (mindful_hold_star.dart, _onFocusKey):
    // the finger's own path. Beyond the field, said once, then the
    // hand waits; one's own stars are never a stop.
    keyHoldStart(index) {
      if (phase !== 'idle') return;
      const sight = sky.sights[index];
      const echo = sky.ether.echoes[index];
      if (sight === undefined || echo === undefined || !sight.alive || !sight.onScreen || echo.isMine) return;
      const target = sky.pick(sight.sx, sight.sy, touchScale());
      if (target === null || target.index !== index || !target.inRange) {
        if (!farWhispered) {
          farWhispered = true;
          hud.machineWhisper('TROP LOIN. RAPPROCHE-TOI.');
        }
        return;
      }
      armHold(target, sight.sx, sight.sy);
    },

    // ESPACE released: the star is let go — an unfinished charge empties.
    keyHoldEnd() {
      holdEnd();
    },

    closeLecture() {
      if (phase !== 'lecture') return;
      hud.closeLecture();
      phase = 'idle';
    },

    // The plaque of a world goes — by its own door, or Échap.
    closePlaque() {
      if (phase !== 'plaque') return;
      hud.closePlaque();
      phase = 'idle';
    },

    // The reception sheet goes, carrying its verdict: burnt, or later.
    closeReception() {
      hud.closeReception();
      if (phase === 'reception') phase = 'idle';
    },

    // Échap or the system's back: the sheet goes, carrying its event.
    leave() {
      if (phase === 'fate' || phase === 'trace') closeReveal();
    },

    update,
  };
}
