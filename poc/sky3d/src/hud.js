import { DURATIONS } from './tokens.js';
import { resonanceMessage } from './stats.js';

const RING_RADIUS = 44;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const MACHINE_WHISPER_MS = 2600;
const TERRITORY_WHISPER_MS = 7000;
const SCRAMBLE_GLYPHS = '▪▫◦∙·:⋅—/\\|<>0123456789ABCDEFΔΣΩ';
const SCRAMBLE_FRAME_MS = 40;
// origin_node.dart: nine motes at most, the warmth of the ember.
const MAX_MOTES = 9;
// impact_screen.dart: the four counters, in order, each in its colour.
const IMPACT_CARDS = Object.freeze([
  { field: 'totalEchosSent', label: 'Échos créés', color: '#14b8a6' },
  { field: 'totalReceptionsReceived', label: 'Réceptions reçues', color: '#6366f1' },
  { field: 'totalTracesLeft', label: 'Traces laissées', color: '#22d3ee' },
  { field: 'readCount', label: 'Échos lus', color: '#8b5cf6' },
]);

const clamp01 = (value, min, max) => Math.max(min, Math.min(max, value));
// A hex colour at an alpha — the cards' borders and labels.
function rgba(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

// Every voice of the proof over the canvas — the machine whisper, the
// hold ring, the Seuil, the Mirror, the reveal and its fate, the lecture
// of what never burns, the reception — in the product's own tongues:
// Space Mono for the machine, the serif for the human.
export function createHud(root, options = { wantsReducedMotion: () => false }) {
  const byId = (id) => root.querySelector(`#${id}`);
  const driftLine = byId('drift-line');
  const stanceLine = byId('stance-line');
  const hint = byId('hint');
  const labelsRoot = byId('labels');
  const ring = byId('hold-ring');
  const ringArc = byId('hold-arc');
  const machineWhisper = byId('machine-whisper');
  const territoryWhisper = byId('territory-whisper');
  const seuil = byId('seuil');
  const reveal = byId('reveal');
  const revealMeta = byId('reveal-meta');
  const revealText = byId('reveal-text');
  const revealReading = byId('reveal-reading');
  const revealCount = byId('reveal-count');
  const revealFate = byId('reveal-fate');
  const revealTrace = byId('reveal-trace');
  const traceInput = byId('trace-input');
  const lecture = byId('lecture');
  const reception = byId('reception');
  const mirror = byId('mirror');
  const mirrorText = byId('mirror-text');
  const mirrorCount = byId('mirror-count');
  const mirrorSeal = byId('mirror-seal');
  const mirrorTale = byId('mirror-tale');
  const skymap = byId('skymap');
  const skymapLegend = byId('skymap-legend');
  const soundButton = root.querySelector('[data-gate="sound"]');
  const symphonyBar = byId('symphony');
  const symphonyStatusLine = byId('symphony-status');
  const symphonyBearingLine = byId('symphony-bearing');
  const symphonyDeskLine = byId('symphony-desk');
  const origin = byId('origin');
  const originMotes = origin.querySelector('.motes');
  const originBead = origin.querySelector('.bead');
  const impact = byId('impact');
  const impactMessage = byId('impact-message');
  const impactLedger = byId('impact-ledger');
  const impactConfirm = byId('impact-confirm');
  const aube = byId('aube');
  const aubeLines = byId('aube-lines');
  const aubeSignal = byId('aube-signal');
  const aubePact = byId('aube-pact');
  const aubeEnter = byId('aube-enter');
  const aubeTouch = byId('aube-touch');
  const stanceButtons = [...root.querySelectorAll('[data-stance]')];
  const intentionButtons = [...root.querySelectorAll('#intentions [data-theme]')];
  const labelNodes = [];
  const moteNodes = [];
  const timers = new Map();

  ringArc.style.strokeDasharray = `${RING_LENGTH}`;

  // While the Seuil stands, the sky's furniture waits in the dark; it
  // comes with the crossing (skipSeuil and closeSeuil let it in).
  root.classList.add('is-seuil');

  // The seal's state, between the page and the cadence (SealEcho.canSend):
  // an empty page seals nothing — the door stays shut and dimmed, it
  // never scolds.
  const mirrorState = { sealing: false, cooldownSeconds: 0 };
  function refreshMirrorSeal() {
    const canSend = mirrorText.value.trim().length > 0;
    mirrorSeal.disabled = mirrorState.sealing || mirrorState.cooldownSeconds > 0 || !canSend;
    mirrorSeal.textContent = mirrorState.sealing
      ? 'Scellement…'
      : mirrorState.cooldownSeconds > 0
        ? `Le ciel souffle — ${mirrorState.cooldownSeconds} s`
        : 'Sceller & lancer';
    mirrorSeal.classList.toggle('is-busy', mirrorState.sealing);
  }

  // The counter under the page: how much of the allotted length is written.
  mirrorText.addEventListener('input', () => {
    mirrorCount.textContent = `${mirrorText.value.length} / ${mirrorText.maxLength}`;
    refreshMirrorSeal();
  });

  // The three intentions: one at most — tapping the chosen one again
  // renounces it.
  for (const button of intentionButtons) {
    button.addEventListener('click', () => {
      for (const other of intentionButtons) {
        const chosen = other === button && !other.classList.contains('is-active');
        other.classList.toggle('is-active', chosen);
        other.setAttribute('aria-checked', String(chosen));
      }
    });
  }

  function clearIntentions() {
    for (const button of intentionButtons) {
      button.classList.remove('is-active');
      button.setAttribute('aria-checked', 'false');
    }
  }

  function flash(node, ms) {
    node.classList.add('is-on');
    clearTimeout(timers.get(node));
    timers.set(node, setTimeout(() => node.classList.remove('is-on'), ms));
  }

  function show(node, visible) {
    node.hidden = !visible;
  }

  // ScrambleText — map_screen's security theatre: a frontier travels the
  // text; letters behind it are resolved, a band of machine glyphs rides
  // it, what lies ahead is not there yet. In: the text surfaces. Out: it
  // dissolves.
  // `ms` is the whole travel — the Aube staggers its lines.
  function scramble(node, text, mode, ms = /** @type {number} */ (DURATIONS.scrambleMs)) {
    const frames = Math.max(1, Math.round(ms / SCRAMBLE_FRAME_MS));
    const band = 0.08;
    let frame = 0;
    return new Promise((resolve) => {
      function paint() {
        frame += 1;
        const t = frame / frames;
        const frontier = mode === 'in' ? t : 1 - t;
        let out = '';
        for (let i = 0; i < text.length; i += 1) {
          const letter = text[i];
          if (letter === '\n' || letter === ' ') {
            out += letter;
            continue;
          }
          const position = i / text.length;
          if (position < frontier - band) out += letter;
          else if (position < frontier + band) out += SCRAMBLE_GLYPHS[(frame * 7 + i * 13) % SCRAMBLE_GLYPHS.length];
        }
        node.textContent = out;
        if (frame < frames) {
          setTimeout(paint, SCRAMBLE_FRAME_MS);
        } else {
          node.textContent = mode === 'in' ? text : '';
          resolve();
        }
      }
      if (options.wantsReducedMotion()) {
        node.textContent = mode === 'in' ? text : '';
        resolve();
        return;
      }
      paint();
    });
  }

  return {
    // ── The sky's readout ────────────────────────────────────────────
    setReadout({ drift, territory, zoom, stance }) {
      driftLine.textContent = `DÉRIVE ${drift} · ${territory}`;
      stanceLine.textContent = `ZOOM ×${zoom.toFixed(1)} · ${stance}`;
    },

    setActiveStance(stance) {
      for (const button of stanceButtons) {
        button.classList.toggle('is-active', button.dataset.stance === stance);
      }
    },

    onStance(callback) {
      for (const button of stanceButtons) {
        button.addEventListener('click', () => callback(button.dataset.stance));
      }
    },

    onRecenter(callback) {
      byId('recenter').addEventListener('click', callback);
    },

    onGate(callback) {
      for (const button of root.querySelectorAll('[data-gate]')) {
        button.addEventListener('click', () => callback(button.dataset.gate));
      }
    },

    setGateActive(gate, active) {
      root.querySelector(`[data-gate="${gate}"]`).classList.toggle('is-active', active);
    },

    setSoundMuted(muted) {
      soundButton.textContent = muted ? 'Muet' : 'Son';
      soundButton.setAttribute('aria-pressed', String(muted));
    },

    // The Symphonie: the desk rises, the travel hint steps aside.
    setSymphonyOpen(open) {
      symphonyBar.hidden = !open;
      root.classList.toggle('is-symphony', open);
    },

    // Two lines: how many waves the ear holds, and where the nearest
    // stands. The bearing is empty when the void listens.
    symphonyStatus(count, bearing) {
      if (symphonyStatusLine.textContent !== count) symphonyStatusLine.textContent = count;
      if (symphonyBearingLine.textContent !== bearing) symphonyBearingLine.textContent = bearing;
      symphonyBearingLine.hidden = bearing === '';
    },

    // The desk: the last notes as glyphs — height for pitch, hue for
    // timbre, lit for one's own hand, a bar for the ether's chord. The
    // conversation reads without ears.
    symphonyDesk(entries) {
      symphonyDeskLine.replaceChildren(
        ...entries.map((entry) => {
          const glyph = document.createElement('span');
          if (entry.answer) {
            glyph.className = 'desk-note is-answer';
          } else {
            glyph.className = `desk-note${entry.mine ? ' is-mine' : ''}${entry.rest ? ' is-rest' : ''}`;
            glyph.style.setProperty('--hue', entry.hue);
            glyph.style.transform = `translateY(-${Math.round((entry.note / 19) * 34)}px)`;
          }
          return glyph;
        }),
      );
    },

    labels(sights) {
      sights.forEach((sight, index) => {
        let node = labelNodes[index];
        if (node === undefined) {
          node = document.createElement('span');
          node.className = 'body-label';
          node.textContent = sight.name;
          labelsRoot.appendChild(node);
          labelNodes[index] = node;
        }
        // A name the frame or its furniture would cover is not whispered:
        // the readout on top, the stances and the hint below, the edges —
        // and on a phone the rail of gates (five, from 92 px down).
        const width = window.innerWidth;
        const height = window.innerHeight;
        const underGates = width <= 640 && sight.sx > width - 170 && sight.sy < 300;
        node.classList.toggle(
          'is-off',
          !sight.onScreen ||
            underGates ||
            sight.sy < 64 ||
            sight.sy > height - 92 ||
            sight.sx < 6 ||
            sight.sx + node.offsetWidth > width - 6,
        );
        if (sight.onScreen) {
          node.style.transform = `translate(${sight.sx.toFixed(1)}px, ${sight.sy.toFixed(1)}px)`;
        }
      });
    },

    holdRing(visible, x, y, radiusPx, progress) {
      ring.classList.toggle('is-on', visible);
      if (!visible) return;
      const size = Math.max(48, radiusPx * 2);
      ring.style.width = `${size}px`;
      ring.style.height = `${size}px`;
      ring.style.transform = `translate(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px)`;
      ringArc.style.strokeDashoffset = `${RING_LENGTH * (1 - progress)}`;
    },

    machineWhisper(text) {
      machineWhisper.textContent = text;
      flash(machineWhisper, MACHINE_WHISPER_MS);
    },

    territoryWhisper(title, line) {
      territoryWhisper.querySelector('.title').textContent = title;
      territoryWhisper.querySelector('.line').textContent = line;
      flash(territoryWhisper, TERRITORY_WHISPER_MS);
      root.classList.add('is-whispering');
      clearTimeout(timers.get(labelsRoot));
      timers.set(
        labelsRoot,
        setTimeout(() => root.classList.remove('is-whispering'), TERRITORY_WHISPER_MS),
      );
    },

    dismissHint() {
      hint.classList.add('is-off');
    },

    // ── The Seuil ────────────────────────────────────────────────────
    onEnter(callback) {
      byId('enter').addEventListener('click', callback);
    },

    closeSeuil() {
      seuil.classList.add('is-crossed');
      root.classList.remove('is-seuil');
    },

    // The Seuil shows once (kenos.onboarded): a traveller who crossed it
    // lands on the sky, without a flash of the door.
    skipSeuil() {
      seuil.classList.add('is-instant', 'is-crossed');
      root.classList.remove('is-seuil');
    },

    // ── The origin node ──────────────────────────────────────────────
    // origin_node.dart: the ember's warmth grows with the stardust, nine
    // motes at most ride around it — impact made visible, capped so the
    // sky stays a void, never a trophy shelf.
    renderOrigin(stardust) {
      const shown = Math.min(stardust, MAX_MOTES);
      origin.style.setProperty('--warmth', clamp01(0.35 + 0.05 * stardust, 0.35, 0.85).toFixed(3));
      origin.setAttribute(
        'aria-label',
        `Ton nœud d'origine — ${stardust} poussière${stardust > 1 ? 's' : ''} d'étoile`,
      );
      while (moteNodes.length < shown) {
        const index = moteNodes.length;
        const mote = document.createElement('span');
        mote.className = 'mote';
        mote.style.setProperty('--seed', `${((index * 137.508) % 360).toFixed(1)}deg`);
        mote.style.setProperty('--radius', `${(16 + ((8 * ((index % 3) + 1)) / 3) * 2).toFixed(2)}px`);
        mote.style.setProperty('--period', `${9 + index}s`);
        originMotes.appendChild(mote);
        moteNodes.push(mote);
      }
      moteNodes.forEach((mote, index) => {
        mote.hidden = index >= shown;
      });
    },

    // A trace waits at home: the ember says where.
    setSignalWaiting(count) {
      originBead.hidden = count <= 0;
    },

    onOriginTap(callback) {
      origin.addEventListener('click', callback);
    },

    // ── The impact ───────────────────────────────────────────────────
    // impact_screen.dart: the quiet observation, its four counters, and
    // the one way out of a body.
    toggleImpact(stats) {
      if (this.impactOpen) this.closeImpact();
      else this.openImpact(stats);
    },

    openImpact(stats) {
      this.renderImpact(stats);
      show(impactConfirm, false);
      impact.classList.add('is-open');
      root.classList.add('is-impact');
    },

    closeImpact() {
      impact.classList.remove('is-open');
      root.classList.remove('is-impact');
    },

    get impactOpen() {
      return impact.classList.contains('is-open');
    },

    renderImpact(stats) {
      impactMessage.textContent = resonanceMessage(stats);
      impactLedger.replaceChildren(
        ...IMPACT_CARDS.map((card) => {
          const item = document.createElement('li');
          item.style.borderColor = rgba(card.color, 0.3);
          const label = document.createElement('span');
          label.className = 'impact-label';
          label.style.color = rgba(card.color, 0.6);
          label.textContent = card.label;
          const value = document.createElement('b');
          value.className = 'impact-value';
          value.style.color = card.color;
          value.textContent = String(stats[card.field]);
          item.append(label, value);
          return item;
        }),
      );
    },

    onImpactClose(callback) {
      byId('impact-close').addEventListener('click', callback);
    },

    // The one destructive gesture asks first; ROSE — the law reserves it
    // for destruction, and this is the one place a traveller meets it on
    // their own body.
    onImpactExtinguish(callback) {
      const stay = () => show(impactConfirm, false);
      byId('impact-extinguish').addEventListener('click', () => show(impactConfirm, true));
      byId('impact-stay').addEventListener('click', stay);
      byId('impact-extinguish-yes').addEventListener('click', () => {
        stay();
        callback();
      });
    },

    // ── L'Aube ───────────────────────────────────────────────────────
    // What happened during the absence, told once at the threshold; and,
    // for a traveller who never signed it, the pact — a barrier that
    // only the button crosses. Resolves when the traveller enters.
    showAube({ lines, signal, pactPending }) {
      return new Promise((resolve) => {
        let open = true;
        const close = () => {
          if (!open) return;
          open = false;
          aube.hidden = true;
          aube.onpointerdown = null;
          aubeEnter.onclick = null;
          // The furniture comes back with the traveller.
          root.classList.remove('is-aube');
          resolve();
        };
        aubeLines.replaceChildren();
        aubeSignal.textContent = signal;
        show(aubeSignal, signal !== '');
        show(aubePact, pactPending);
        show(aubeEnter, pactPending);
        show(aubeTouch, !pactPending);
        aubeEnter.onclick = close;
        // News may be dismissed at a touch; the accord may not.
        aube.onpointerdown = pactPending ? null : close;
        // The sky's furniture waits while the Aube speaks.
        root.classList.add('is-aube');
        aube.hidden = false;
        // The lines emerge one after the other, like decryption.
        lines.forEach((line, index) => {
          const node = document.createElement('p');
          node.className = 'aube-line';
          aubeLines.appendChild(node);
          setTimeout(() => scramble(node, line, 'in', 900 + index * 350), 120 + index * 350);
        });
      });
    },

    // ── The Mirror ───────────────────────────────────────────────────
    onMirrorSubmit(callback) {
      mirrorSeal.addEventListener('click', () => callback());
    },

    onMirrorRenounce(callback) {
      byId('mirror-renounce').addEventListener('click', callback);
    },

    mirrorValue(maxChars) {
      const text = mirrorText.value.trim().slice(0, maxChars);
      const selected = root.querySelector('#intentions .is-active');
      return { text, theme: selected === null ? null : selected.dataset.theme };
    },

    setMirrorBusy({ sealing, cooldownSeconds }) {
      if (sealing !== undefined) mirrorState.sealing = sealing;
      if (cooldownSeconds !== undefined) mirrorState.cooldownSeconds = cooldownSeconds;
      refreshMirrorSeal();
    },

    // The Mirror opens blank every time: a page, no intention yet.
    openMirror() {
      mirror.classList.add('is-open');
      mirrorText.value = '';
      mirrorTale.textContent = '';
      clearIntentions();
      mirrorText.dispatchEvent(new Event('input'));
      mirrorText.focus();
    },

    closeMirror() {
      mirror.classList.remove('is-open');
      // The page gives the keys back to the sky.
      if (document.activeElement === mirrorText) mirrorText.blur();
    },

    get mirrorOpen() {
      return mirror.classList.contains('is-open');
    },

    // The sealing theatre: the thought leaves the page at once — only the
    // theatre shows it, dissolving into machine glyphs.
    mirrorScramble(text) {
      mirrorText.value = '';
      mirrorText.dispatchEvent(new Event('input'));
      return scramble(mirrorTale, text, 'out');
    },

    // ── The reveal: reading, then fate, then the trace ───────────────
    openReveal({ meta }) {
      revealMeta.textContent = meta;
      show(revealReading, true);
      show(revealFate, false);
      show(revealTrace, false);
      reveal.classList.remove('is-instant');
      reveal.classList.add('is-open');
    },

    revealText(text, instant) {
      revealText.dataset.instant = instant ? 'yes' : 'no';
      return scramble(revealText, text, 'in');
    },

    setCountdown(seconds) {
      revealCount.textContent = `${seconds}`;
    },

    // The fate moment (V3.91): two hands — RELANCER, REPOSER — the sling
    // (swipe up relaunches, down lets it rest) and the quiet exit.
    showFate({ onDecide }) {
      revealMeta.textContent = 'L’ÉCHO S’EST DISSOUS.';
      revealText.className = 'is-italic';
      revealText.textContent = 'son destin t\'appartient';
      show(revealReading, false);
      show(revealTrace, false);
      show(revealFate, true);
      byId('fate-relaunch').onclick = () => onDecide(true);
      byId('fate-rest').onclick = () => onDecide(false);
      byId('fate-leave').onclick = () => onDecide(null);
      reveal.onpointerdown = (event) => {
        reveal.dataset.swipeFrom = String(event.clientY);
      };
      reveal.onpointerup = (event) => {
        const from = reveal.dataset.swipeFrom;
        delete reveal.dataset.swipeFrom;
        if (from === undefined) return;
        const dy = Number(from) - event.clientY;
        if (Math.abs(dy) > 60) onDecide(dy > 0);
      };
    },

    hideFate() {
      show(revealFate, false);
      delete reveal.dataset.swipeFrom;
      reveal.onpointerdown = null;
      reveal.onpointerup = null;
    },

    showTrace({ onDecide }) {
      revealMeta.textContent = '';
      revealText.className = 'is-italic';
      revealText.textContent = 'As-tu été touché ?';
      show(revealFate, false);
      show(revealTrace, true);
      traceInput.value = '';
      byId('trace-send').onclick = () => onDecide(traceInput.value.trim());
      byId('trace-skip').onclick = () => onDecide(null);
      traceInput.onkeydown = (event) => {
        if (event.key === 'Enter') onDecide(traceInput.value.trim());
      };
    },

    hideTrace() {
      show(revealTrace, false);
      if (document.activeElement === traceInput) traceInput.blur();
    },

    // The verdict of a gesture — the phoenix, a refusal, a trace — stays
    // a moment, then the sheet leaves.
    showVerdict({ text, tone }) {
      revealMeta.textContent = '';
      show(revealReading, false);
      show(revealFate, false);
      show(revealTrace, false);
      revealText.className = tone === 'teal' ? 'is-italic is-teal' : 'is-italic';
      revealText.dataset.instant = 'no';
      return scramble(revealText, text, 'in');
    },

    closeReveal(instant) {
      reveal.classList.toggle('is-instant', instant);
      reveal.classList.remove('is-open');
    },

    // ── What never burns: a vestige, a poem ──────────────────────────
    openLecture({ kind, text, source, note }) {
      byId('lecture-kind').textContent = kind;
      byId('lecture-text').textContent = text;
      byId('lecture-source').textContent = source;
      byId('lecture-note').textContent = note;
      lecture.classList.add('is-open');
    },

    onLectureClose(callback) {
      lecture.addEventListener('click', callback);
    },

    closeLecture() {
      lecture.classList.remove('is-open');
    },

    // ── The signal ───────────────────────────────────────────────────
    // reception_sheet.dart: the title, the tale, the two measures, and
    // two ways out — BRÛLER by the hand, or PLUS TARD (the star keeps
    // pulsing).
    openReception({ drift, distance, trace, onBurn, onLater }) {
      byId('reception-meta').textContent = `DÉRIVÉ PENDANT ${drift} · DISTANCE PARCOURUE ≈ ${distance} A.L.`;
      byId('reception-trace').textContent = trace;
      byId('reception-burn').onclick = onBurn;
      byId('reception-later').onclick = onLater;
      reception.classList.add('is-open');
    },

    closeReception() {
      reception.classList.remove('is-open');
    },

    // ── The CARTE DU CIEL ────────────────────────────────────────────
    setMapVisible(visible) {
      skymap.hidden = !visible;
      skymapLegend.hidden = !visible;
      root.classList.toggle('is-map', visible);
    },

    mapCanvas() {
      return skymap;
    },

    scramble,
  };
}
