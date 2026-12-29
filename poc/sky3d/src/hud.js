import { CARE_MOMENT, careThemes } from './care.js';
import { EXCERPT_LABELS, doorUrl } from './excerpt.js';
import { MEDIA_WORDS, playDataUrl, stopPlayback } from './media.js';
import { PLAQUE_LINES } from './plaque.js';
import { DURATIONS, THEMES } from './tokens.js';
import { resonanceMessage } from './stats.js';

const RING_RADIUS = 44;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const MACHINE_WHISPER_MS = 2600;
const TERRITORY_WHISPER_MS = 7000;
// reveal_sheet.dart: the attachments stay SIGNAL BROUILLÉ for 3 500 ms.
const CLARITY_MS = 3500;
// The veiled image's field of dots: a fixed grain (seed 7919).
const VEIL_SEED = 7919;
const VEIL_STEP_PX = 14;
const VEIL_JITTER_PX = 5;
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
  const hudBox = byId('hud');
  const headlineLine = byId('headline');
  const silenceLine = byId('silence');
  const fold = byId('fold');
  const pebble = byId('pebble');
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
  const revealExtra = byId('reveal-extra');
  const revealCare = byId('reveal-care');
  const revealReport = byId('reveal-report');
  const traceInput = byId('trace-input');
  const lecture = byId('lecture');
  const plaque = byId('plaque');
  const plaqueKind = byId('plaque-kind');
  const plaqueName = byId('plaque-name');
  const plaquePoem = byId('plaque-poem');
  const plaqueOrbit = byId('plaque-orbit');
  const plaqueIntention = byId('plaque-intention');
  const plaqueOrbitText = byId('plaque-orbit-text');
  const plaqueIdle = byId('plaque-idle');
  const plaqueTravel = byId('plaque-travel');
  const reception = byId('reception');
  const receptionCare = byId('reception-care');
  const mirror = byId('mirror');
  const mirrorText = byId('mirror-text');
  const mirrorCount = byId('mirror-count');
  const mirrorSeal = byId('mirror-seal');
  const mirrorTale = byId('mirror-tale');
  const intentionHint = byId('intention-hint');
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
  const mirrorState = { sealing: false, cooldownSeconds: 0, attached: false };
  function refreshMirrorSeal() {
    // SealEcho.canSend: a page with nothing to seal, and nothing travelling
    // with it, keeps the door shut.
    const canSend = mirrorState.attached || mirrorText.value.trim().length > 0;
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

  // The three intentions: a radio group (mirror_screen.dart) — one is
  // always chosen, teal first; each label wears its own tint.
  function chooseIntention(wire) {
    for (const other of intentionButtons) {
      const chosen = other.dataset.theme === wire;
      other.classList.toggle('is-active', chosen);
      other.setAttribute('aria-checked', String(chosen));
      if (chosen) intentionHint.textContent = THEMES[wire].hint;
    }
  }
  for (const button of intentionButtons) {
    button.addEventListener('click', () => chooseIntention(button.dataset.theme));
  }

  function flash(node, ms) {
    node.classList.add('is-on');
    clearTimeout(timers.get(node));
    timers.set(node, setTimeout(() => node.classList.remove('is-on'), ms));
  }

  function show(node, visible) {
    node.hidden = !visible;
  }

  // The care line beside the reading (reveal_sheet.dart): shown when the
  // words carry a theme (care_guard.dart), never quoting them.
  let careOpener = null;
  // The reader's SIGNALER: the ritual knows which echo is being read.
  let reportOpener = null;
  let veilFrame = 0;
  function showCare(echo) {
    const carries = careThemes(echo.text).length > 0;
    show(revealCare, carries);
    revealCare.onclick = carries ? () => careOpener(echo) : null;
  }

  function clearRevealExtra() {
    cancelAnimationFrame(veilFrame);
    clearTimeout(timers.get(revealExtra));
    stopPlayback();
    revealExtra.replaceChildren();
    revealExtra.classList.remove('is-clear', 'is-instant', 'is-fate');
    delete revealExtra.dataset.echo;
    show(revealExtra, false);
    show(revealCare, false);
    revealCare.onclick = null;
  }

  // The veil's field of dots (reveal_sheet.dart): a fixed grain — step
  // 14 px, jitter ±5, radii 1.2 to 3.4, black — positions seeded once.
  function paintVeilDots(canvas, veil) {
    const width = veil.clientWidth;
    const height = veil.clientHeight;
    if (width === 0 || height === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const context = canvas.getContext('2d');
    if (context === null) return;
    let seed = VEIL_SEED;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    context.scale(ratio, ratio);
    context.fillStyle = 'rgba(0, 0, 0, 0.85)';
    for (let y = 0; y < height + VEIL_STEP_PX; y += VEIL_STEP_PX) {
      for (let x = 0; x < width + VEIL_STEP_PX; x += VEIL_STEP_PX) {
        const px = x + (next() - 0.5) * 2 * VEIL_JITTER_PX;
        const py = y + (next() - 0.5) * 2 * VEIL_JITTER_PX;
        context.beginPath();
        context.arc(px, py, 1.2 + next() * 2.2, 0, Math.PI * 2);
        context.fill();
      }
    }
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
    // ── The HUD's two lines (map_screen.dart) ───────────────────────
    // The headline: the one state that matters — teal when a signal
    // waits, cyan the rest of the time.
    setHeadline(text, signal) {
      if (headlineLine.textContent !== text) headlineLine.textContent = text;
      headlineLine.classList.toggle('is-signal', signal);
    },

    // The quiet second line: the segments the law answers, joined by
    // breath marks. The counts are wrapped so a narrow phone folds them
    // away (V3.44); only what changed is redrawn.
    setSilent(segments) {
      const line = segments.map((segment) => segment.text).join('·');
      if (silenceLine.dataset.line === line) return;
      silenceLine.dataset.line = line;
      silenceLine.replaceChildren();
      segments.forEach((segment, index) => {
        const piece = document.createElement('span');
        if (segment.count) piece.className = 'wide-only';
        piece.textContent = `${index === 0 ? '' : ' · '}${segment.text}`;
        silenceLine.appendChild(piece);
      });
    },

    // The fold (V3.70): under the survey zoom the two doors of writing
    // kneel into the pebble; `folded` says which side stands.
    setFolded(folded) {
      fold.classList.toggle('is-folded', folded);
    },

    // A sheet, a desk or a map takes the foot of the sky: the doors of
    // writing step back.
    setFoldAway(away) {
      fold.classList.toggle('is-away', away);
    },

    // The pebble's tap pins the doors open.
    onPebble(callback) {
      pebble.addEventListener('click', callback);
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

    // The sound's door says its state (map_screen.dart, _SoundToggle).
    setSoundMuted(muted) {
      soundButton.textContent = muted ? 'Son ─ off' : 'Son ─ on';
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
      const hudBottom = hudBox.getBoundingClientRect().bottom;
      sights.forEach((sight, index) => {
        let node = labelNodes[index];
        if (node === undefined) {
          node = document.createElement('span');
          node.className = 'body-label';
          node.textContent = sight.name;
          labelsRoot.appendChild(node);
          labelNodes[index] = node;
        }
        // A name the HUD would cover is not whispered: the top lines and
        // their doors, the hint below, the edges.
        const height = window.innerHeight;
        node.classList.toggle(
          'is-off',
          !sight.onScreen ||
            sight.sy < hudBottom + 8 ||
            sight.sy > height - 92 ||
            sight.sx < 6 ||
            sight.sx + node.offsetWidth > window.innerWidth - 6,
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
      return { text, theme: selected === null ? 'TEAL' : selected.dataset.theme };
    },

    setMirrorBusy({ sealing, cooldownSeconds }) {
      if (sealing !== undefined) mirrorState.sealing = sealing;
      if (cooldownSeconds !== undefined) mirrorState.cooldownSeconds = cooldownSeconds;
      refreshMirrorSeal();
    },

    // Something travels with the thought — or nothing does any more.
    setMirrorAttached(attached) {
      mirrorState.attached = attached;
      refreshMirrorSeal();
    },

    // The Mirror's own word (the product's HUD): a refusal, a verdict —
    // said, then gone.
    mirrorWord(text) {
      mirrorTale.textContent = text;
      clearTimeout(timers.get(mirrorTale));
      if (text !== '') {
        timers.set(
          mirrorTale,
          setTimeout(() => {
            mirrorTale.textContent = '';
          }, MACHINE_WHISPER_MS),
        );
      }
    },

    // The Mirror opens blank every time: a page, teal by default.
    openMirror() {
      mirror.classList.add('is-open');
      root.classList.add('is-mirror');
      mirrorText.value = '';
      mirrorTale.textContent = '';
      chooseIntention('TEAL');
      mirrorState.attached = false;
      mirrorText.dispatchEvent(new Event('input'));
      mirrorText.focus();
    },

    closeMirror() {
      mirror.classList.remove('is-open');
      root.classList.remove('is-mirror');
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
      clearRevealExtra();
      revealMeta.textContent = meta;
      // A fresh reading: the page forgets the last fate's italics.
      revealText.className = '';
      show(revealReading, true);
      show(revealFate, false);
      show(revealTrace, false);
      // The reading carries no decision furniture — the text, the
      // countdown, the quiet doors: the care, and SIGNALER (V3.91).
      show(revealReport, true);
      revealReport.onclick = () => reportOpener();
      reveal.classList.remove('is-instant');
      reveal.classList.add('is-open');
    },

    revealText(text, instant) {
      revealText.dataset.instant = instant ? 'yes' : 'no';
      return scramble(revealText, text, 'in');
    },

    // What travelled with the thought (reveal_sheet.dart): the veiled
    // image, the voice fragment, the cultural door — SIGNAL BROUILLÉ
    // for 3 500 ms, then clear. The care line stands beside the reading
    // when the words carry a theme: it never quotes, it only listens.
    revealAttachments(echo, { instant }) {
      clearRevealExtra();
      const hasMedia = echo.media !== null;
      const hasDoor = echo.excerpt !== null;
      show(revealExtra, hasMedia || hasDoor);
      if (!hasMedia && !hasDoor) {
        showCare(echo);
        return;
      }
      revealExtra.dataset.echo = echo.id;

      if (hasMedia && echo.media.kind === 'image') {
        const piece = document.createElement('div');
        piece.className = 'reveal-piece is-image';
        const veil = document.createElement('div');
        veil.className = 'veil';
        const image = document.createElement('img');
        image.alt = '';
        image.src = echo.media.dataUrl;
        const blur = document.createElement('span');
        blur.className = 'veil-blur';
        const dots = document.createElement('canvas');
        dots.className = 'veil-dots';
        veil.append(image, blur, dots);
        piece.appendChild(veil);
        revealExtra.appendChild(piece);
        // The field of dots, drawn once the veil has its size.
        requestAnimationFrame(() => paintVeilDots(dots, veil));
      } else if (hasMedia) {
        const piece = document.createElement('div');
        piece.className = 'reveal-piece is-audio';
        piece.innerHTML = '<p class="piece-scrambled">SIGNAL BROUILLÉ…</p>';
        const body = document.createElement('div');
        body.className = 'piece-body';
        const play = document.createElement('button');
        play.type = 'button';
        play.className = 'piece-play';
        play.setAttribute('aria-label', 'Écouter le fragment');
        play.textContent = '▷';
        play.onclick = () => {
          const playing = play.classList.toggle('is-on');
          play.textContent = playing ? '□' : '▷';
          if (!playing) {
            stopPlayback();
            return;
          }
          playDataUrl(
            echo.media.dataUrl,
            () => {
              play.classList.remove('is-on');
              play.textContent = '▷';
            },
            () => {
              play.classList.remove('is-on');
              play.textContent = '▷';
              const word = document.createElement('p');
              word.className = 'piece-word';
              word.textContent = MEDIA_WORDS.fragmentDissolved;
              piece.appendChild(word);
            },
          );
        };
        body.appendChild(play);
        piece.appendChild(body);
        revealExtra.appendChild(piece);
      }

      if (hasDoor) {
        const piece = document.createElement('div');
        piece.className = 'reveal-piece is-door';
        piece.innerHTML = '<p class="piece-scrambled">SIGNAL BROUILLÉ…</p>';
        const body = document.createElement('div');
        body.className = 'piece-body';
        const label = document.createElement('p');
        label.className = 'piece-label';
        label.textContent = EXCERPT_LABELS[echo.excerpt.kind];
        const tale = document.createElement('p');
        tale.className = 'piece-tale';
        tale.textContent = 'La porte s\u2019ouvre hors du vide — elle ne reviendra pas.';
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'attach-act';
        open.textContent = 'Ouvrir la porte';
        open.onclick = () => {
          // Outside the void, in the traveller's own browser or app.
          const tab = window.open(doorUrl(echo.excerpt), '_blank', 'noopener,noreferrer');
          if (tab === null) {
            const word = document.createElement('p');
            word.className = 'piece-word';
            word.textContent = 'LA PORTE EST FERMÉE.';
            piece.appendChild(word);
          }
        };
        body.append(label, tale, open);
        piece.appendChild(body);
        revealExtra.appendChild(piece);
      }

      // The clarity: 3 500 ms from the opening of the sheet — the veil
      // thins as it goes, the door and the fragment come at its end.
      const veil = revealExtra.querySelector('.veil');
      if (instant || options.wantsReducedMotion()) {
        revealExtra.classList.add('is-instant', 'is-clear');
      } else {
        const startedAt = performance.now();
        const unveil = (wallMs) => {
          const veilLeft = Math.max(0, 1 - (wallMs - startedAt) / CLARITY_MS);
          if (veil !== null) veil.style.setProperty('--veil', veilLeft.toFixed(3));
          if (veilLeft > 0) veilFrame = requestAnimationFrame(unveil);
        };
        veilFrame = requestAnimationFrame(unveil);
        timers.set(
          revealExtra,
          setTimeout(() => {
            if (revealExtra.dataset.echo === echo.id) revealExtra.classList.add('is-clear');
          }, CLARITY_MS),
        );
      }
      showCare(echo);
    },

    // The door comes back on the ashes (reveal_sheet.dart: it shows at
    // the reading and at the trace, never at the fate).
    onRevealCare(callback) {
      careOpener = callback;
    },

    onRevealReport(callback) {
      reportOpener = callback;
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
      // On the ashes, only the door stays (reveal_sheet.dart).
      revealExtra.classList.add('is-fate');
      stopPlayback();
      show(revealCare, false);
      show(revealReport, false);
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
      revealExtra.classList.remove('is-fate');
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
      show(revealExtra, false);
      show(revealCare, false);
      show(revealReport, false);
      stopPlayback();
      revealText.className = tone === 'teal' ? 'is-italic is-teal' : 'is-italic';
      revealText.dataset.instant = 'no';
      return scramble(revealText, text, 'in');
    },

    closeReveal(instant) {
      clearRevealExtra();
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

    // ── The plaque of a world (celestial_plaque.dart) ────────────────
    // Nature, name, two lines — and, for an anchor, what orbits it and
    // the way there; for a wanderer, that nothing orbits it yet. The
    // place's shareable link is not ported: the POC reads none.
    openPlaque({ title, kind, poem, anchor, onTravel }) {
      plaqueKind.textContent = kind;
      plaqueName.textContent = title;
      plaquePoem.textContent = poem;
      const hasAnchor = anchor !== null;
      plaqueOrbit.hidden = !hasAnchor;
      plaqueIdle.hidden = hasAnchor;
      if (hasAnchor) {
        plaqueIntention.textContent = `INTENTION — ${anchor.intention}`;
        plaqueIntention.style.color = anchor.color;
        plaqueOrbitText.textContent = anchor.orbitText;
      }
      plaqueTravel.textContent = hasAnchor ? PLAQUE_LINES.travel : PLAQUE_LINES.back;
      plaqueTravel.onclick = onTravel;
      plaque.classList.add('is-open');
    },

    closePlaque() {
      plaque.classList.remove('is-open');
    },

    // ── The signal ───────────────────────────────────────────────────
    // reception_sheet.dart: the title, the tale, the two measures, and
    // two ways out — BRÛLER by the hand, or PLUS TARD (the star keeps
    // pulsing). V3.88 — the author's quiet door: a stranger's line can
    // land on a wound; it stands only when the words carried weight,
    // never in the face of the trace.
    openReception({ drift, distance, trace, hasTrace, onBurn, onLater, onCare }) {
      byId('reception-meta').textContent = `DÉRIVÉ PENDANT ${drift} · DISTANCE PARCOURUE ≈ ${distance} A.L.`;
      byId('reception-trace').textContent = trace;
      byId('reception-burn').onclick = onBurn;
      byId('reception-later').onclick = onLater;
      const carries = hasTrace && careThemes(trace).length > 0;
      show(receptionCare, carries);
      receptionCare.onclick = carries ? onCare : null;
      reception.classList.add('is-open');
    },

    closeReception() {
      reception.classList.remove('is-open');
      show(receptionCare, false);
      receptionCare.onclick = null;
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
