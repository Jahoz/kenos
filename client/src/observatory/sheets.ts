// L'Observatoire's sheets (lib/features/observatory/presentation —
// observatory_screen.dart, guardian_gate_sheet.dart,
// vestige_module_screen.dart): the threshold, the nine panels of the
// ledger, RETRANCHER's rose question, LE SEMEUR D'ÉCLATS. The machines
// (gate.ts, sower.ts) decide; this module draws. French only, by law —
// every word comes from words.ts and goes in by textContent.
//
// The session's life is written where it lives (repository.ts): as long
// as the tab. Leaving by the address bar, by FERMER or by VOIR DANS LE
// CIEL closes nothing — only FERMER LE SEUIL does, and the machine is
// the one that knows.

import type { KenosPulse } from '../app/haptics';
import { parseHash, windowHost } from '../app/router';
import { webShareHost, type ShareHost } from '../app/share';
import { archiveLedger, buildLedgerCsv, ledgerFileName, type ShareApi } from './ledger-csv';
import { createGate, type GateState } from './gate';
import {
  censusKinds,
  censusThemes,
  driftingOf,
  driftLabel,
  LEDGER_MEASURES,
  motifLabel,
  handsLabel,
  moonAgainstMoon,
  rateLabel,
  reportLine,
  shardKindLabel,
  SPECTRUM_DEFAULT_WINDOW,
  SPECTRUM_MEASURES,
  SPECTRUM_WINDOWS,
  windowed,
  windowSum,
  type ConstellationReportSummary,
  type DailyPoint,
  type VestigeLibraryEntry,
  type VestigeProposal,
} from './metrics';
import type { GuardianRepository } from './repository';
import { SPECTRUM_DEFAULT_LAYER, SPECTRUM_HEADROOM, SPECTRUM_HEIGHT, SPECTRUM_LABEL_SPACE, SPECTRUM_LAYERS, spectrumAnchors, spectrumAria, spectrumBars, type SpectrumLayer } from './spectrum';
import { sectorAria, sectorHeat } from './sector-grid';
import { createSower, type SowerState } from './sower';
import { LEDGER_WORDS, OBSERVATORY_WORDS, PORT_WORDS, SOWER_WORDS } from './words';

// The page's fade (styles.css: #observatoire, #eclats — 450ms).
const CURTAIN_MS = 450;
// RETRANCHER's question wears the shared .sheet, whose fade is slower
// (550ms): it is hidden only once its curtain has fully fallen.
const GUARD_CURTAIN_MS = 600;

export interface ObservatorySheetsOptions {
  readonly repository: GuardianRepository;
  /** The hand's haptic vocabulary (haptics.ts) — the sower's levers and the way to the sky. */
  readonly pulse: (name: KenosPulse) => void;
  /** The address bar goes back to the Observatory — from the sower, or for a guardian without a session. */
  readonly toObservatory: () => void;
  /** The address bar goes to the sower (LES ÉCLATS). */
  readonly toEclats: () => void;
  /** The eye lands where an artifact rests (VOIR DANS LE CIEL). */
  readonly toSky: (x: number, y: number) => void;
  /** The address bar leaves for the sky (FERMER, Échap). */
  readonly toSpace: () => void;
  readonly now?: () => number;
  readonly shareHost?: ShareHost;
  /** The system share sheet where the browser has one; null without one. */
  readonly shareApi?: ShareApi | null;
}

export interface ObservatorySheets {
  /** Lands on the Observatory: the threshold, or the ledger of a guardian held. */
  open(): Promise<void>;
  /** Lands on the sower: a guardian without a session is sent back to the gate. */
  openSower(): Promise<void>;
  /** Whether the Observatory or the sower stands. */
  readonly shown: boolean;
  /** Échap: the question first, then the sower, then the Observatory. Whether anything closed. */
  escape(): boolean;
}

const byId = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`The page lacks #${id}.`);
  return found as T;
};

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className !== undefined) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const rgba = (color: number, alpha: number): string => `rgba(${(color >> 16) & 0xff}, ${(color >> 8) & 0xff}, ${color & 0xff}, ${alpha})`;

/** A quiet tab — one of the windows, one of the breaths: the chosen one speaks, the others wait. */
function tab(label: string, pressed: boolean, focusKey: string, onPick: () => void): HTMLButtonElement {
  const button = make('button', 'quiet small obs-tab', label);
  button.type = 'button';
  button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  button.dataset.focusKey = focusKey;
  button.addEventListener('click', onPick);
  return button;
}

/** One line of a label and a value — the grammar of the derived lines. */
function line(label: string, value: string): HTMLElement {
  const row = make('div', 'obs-line');
  row.append(make('span', 'obs-line-label', label), make('span', 'obs-line-value', value));
  return row;
}

function sectionLabel(text: string): HTMLElement {
  return make('h3', 'obs-section', text);
}

function note(text: string): HTMLElement {
  return make('p', 'serif-sub obs-note', text);
}

function dot(color: number): HTMLElement {
  const node = make('span', 'obs-dot');
  node.style.background = rgba(color, 0.85);
  return node;
}

/** The focus key of what holds the focus inside `root` — to give it back after a redraw. */
function focusedKey(root: HTMLElement): string | null {
  const active = document.activeElement;
  if (active === null || !(active instanceof HTMLElement) || !root.contains(active)) return null;
  return active.dataset.focusKey ?? null;
}

function refocus(root: HTMLElement, key: string | null): void {
  if (key === null) return;
  root.querySelector<HTMLElement>(`[data-focus-key="${key}"]`)?.focus({ preventScroll: true });
}

export function createObservatorySheets(options: ObservatorySheetsOptions): ObservatorySheets {
  const { repository, pulse, toObservatory, toEclats, toSky, toSpace } = options;
  const now = options.now ?? Date.now;
  const shareHost = options.shareHost ?? webShareHost();
  const shareApi = options.shareApi === undefined ? (typeof navigator.share === 'function' ? navigator : null) : options.shareApi;

  // ── The stages ────────────────────────────────────────────────────────
  const observatory = byId('observatoire');
  const eclats = byId('eclats');
  const retract = byId('observatoire-retract');
  const title = byId('observatoire-title');
  const eclatsButton = byId<HTMLButtonElement>('observatoire-eclats');
  const refreshButton = byId<HTMLButtonElement>('observatoire-refresh');
  const closeButton = byId<HTMLButtonElement>('observatoire-close');
  const body = byId('observatoire-body');
  const eclatsTitle = byId('eclats-title');
  const eclatsRefresh = byId<HTMLButtonElement>('eclats-refresh');
  const eclatsBack = byId<HTMLButtonElement>('eclats-back');
  const eclatsBody = byId('eclats-body');
  const retractTitle = byId('observatoire-retract-title');
  const retractBody = byId('observatoire-retract-body');
  const retractYes = byId<HTMLButtonElement>('observatoire-retract-yes');
  const retractNo = byId<HTMLButtonElement>('observatoire-retract-no');

  title.textContent = OBSERVATORY_WORDS.title;
  eclatsButton.textContent = OBSERVATORY_WORDS.eclats;
  refreshButton.textContent = OBSERVATORY_WORDS.refresh;
  closeButton.textContent = OBSERVATORY_WORDS.close;
  eclatsTitle.textContent = SOWER_WORDS.title;
  eclatsRefresh.textContent = OBSERVATORY_WORDS.refresh;
  eclatsBack.textContent = OBSERVATORY_WORDS.close;
  retractTitle.textContent = LEDGER_WORDS.retractTitle;
  retractBody.textContent = LEDGER_WORDS.retractBody;
  retractYes.textContent = LEDGER_WORDS.retract;
  retractNo.textContent = LEDGER_WORDS.letLive;

  // ── What stands, and what is inert under it ───────────────────────────
  // While the Observatory stands, the rest of the page is inert: no
  // door, no star stop answers a tab or a touch under it.
  const MINE: ReadonlySet<Element> = new Set([observatory, eclats, retract]);
  let shown: HTMLElement | null = null;
  let inerted: HTMLElement[] = [];

  function inertOthers(on: boolean): void {
    if (on) {
      for (const child of document.body.children) {
        if (child instanceof HTMLElement && !MINE.has(child) && child.tagName !== 'SCRIPT' && !child.inert) {
          child.inert = true;
          inerted.push(child);
        }
      }
      return;
    }
    for (const child of inerted) child.inert = false;
    inerted = [];
  }

  function display(next: HTMLElement | null): void {
    for (const section of [observatory, eclats]) {
      if (section === next || section.hidden) continue;
      section.classList.remove('is-open');
      window.setTimeout(() => {
        if (!section.classList.contains('is-open')) section.hidden = true;
      }, CURTAIN_MS);
    }
    const wasShown = shown !== null;
    shown = next;
    if (next === null) {
      // A question left open lets the poem live.
      settleRetract(false);
      if (wasShown) {
        inertOthers(false);
        document.body.classList.remove('is-observatoire');
      }
      return;
    }
    next.hidden = false;
    requestAnimationFrame(() => next.classList.add('is-open'));
    if (!wasShown) {
      inertOthers(true);
      document.body.classList.add('is-observatoire');
    }
    next.focus({ preventScroll: true });
  }

  function leave(): void {
    display(null);
    toSpace();
  }

  // ── The threshold (guardian_gate_sheet.dart) ──────────────────────────
  // Built once: refused words leave the fields as they were typed. The
  // promise of the sheet is kept on both fields — S14: nothing is
  // stored, so nothing is offered to an autofill.
  const email = make('input', 'observatoire-input');
  email.id = 'observatoire-email';
  email.type = 'email';
  email.autocomplete = 'off';
  email.setAttribute('autocapitalize', 'none');
  email.setAttribute('autocorrect', 'off');
  email.setAttribute('spellcheck', 'false');
  email.setAttribute('inputmode', 'email');
  email.placeholder = OBSERVATORY_WORDS.emailHint;
  email.setAttribute('aria-label', OBSERVATORY_WORDS.emailLabel);
  const password = make('input', 'observatoire-input');
  password.id = 'observatoire-password';
  password.type = 'password';
  password.autocomplete = 'off';
  password.placeholder = OBSERVATORY_WORDS.passwordHint;
  password.setAttribute('aria-label', OBSERVATORY_WORDS.passwordLabel);
  const gateError = make('p', 'observatoire-gate-error');
  gateError.id = 'observatoire-gate-error';
  gateError.setAttribute('role', 'alert');
  const cross = make('button', 'door observatoire-cross', OBSERVATORY_WORDS.cross);
  cross.type = 'button';
  cross.dataset.focusKey = 'cross';

  const field = (input: HTMLElement, labelText: string): HTMLElement => {
    const label = make('label', 'observatoire-field');
    label.append(make('span', 'observatoire-field-label', labelText), input);
    return label;
  };
  const gatePanel = make('div', 'observatoire-gate');
  gatePanel.setAttribute('role', 'group');
  gatePanel.setAttribute('aria-label', OBSERVATORY_WORDS.gateAria);
  gatePanel.append(make('p', 'kicker', OBSERVATORY_WORDS.gateTitle), make('p', 'serif-sub obs-epigraph', OBSERVATORY_WORDS.epigraph), field(email, OBSERVATORY_WORDS.emailLabel), field(password, OBSERVATORY_WORDS.passwordLabel), gateError, cross);

  // The email's return moves to the secret; the secret's crosses.
  email.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    password.focus();
  });
  password.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void crossThreshold();
  });
  cross.addEventListener('click', () => void crossThreshold());

  async function crossThreshold(): Promise<void> {
    await gate.cross(email.value.trim(), password.value);
  }

  function applyGate(state: GateState): void {
    cross.disabled = state.gateBusy;
    cross.textContent = state.gateBusy ? OBSERVATORY_WORDS.busy : OBSERVATORY_WORDS.cross;
    gateError.hidden = state.gateError === null;
    gateError.textContent = state.gateError ?? '';
  }

  // ── The centered panels (the phases) ──────────────────────────────────
  function centered(text: string): HTMLElement {
    return make('div', 'observatoire-centered', text);
  }

  function centeredPanel(text: string, action: string, onAction: () => void, focusKey: string): HTMLElement {
    const panel = make('div', 'observatoire-centered observatoire-panel');
    const button = make('button', 'door ghost', action);
    button.type = 'button';
    button.dataset.focusKey = focusKey;
    button.addEventListener('click', () => void onAction());
    panel.append(make('p', 'observatoire-panel-word', text), button);
    return panel;
  }

  // ── The ledger (observatory_screen.dart, _ledger) ─────────────────────
  // What the eye chose: a window and a breath. The ledger always holds
  // the ether's widest sky; the window only trims what is seen.
  let windowDays: number = SPECTRUM_DEFAULT_WINDOW;
  let layer: SpectrumLayer = SPECTRUM_DEFAULT_LAYER;
  let archiveWord: string | null = null;
  let archiveBusy = false;
  // The spectrum's canvas, redrawn when the page resizes.
  let paint: (() => void) | null = null;

  function drawSpectrum(canvas: HTMLCanvasElement, series: readonly DailyPoint[]): void {
    const width = canvas.parentElement?.clientWidth ?? 0;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(SPECTRUM_HEIGHT * ratio);
    canvas.style.height = `${SPECTRUM_HEIGHT}px`;
    const context = canvas.getContext('2d');
    if (context === null || width <= 0) return;
    context.scale(ratio, ratio);
    const plotHeight = SPECTRUM_HEIGHT - SPECTRUM_LABEL_SPACE - SPECTRUM_HEADROOM;
    // The hairline baseline — no grid, no scale numbers.
    context.fillStyle = 'rgba(244, 244, 246, 0.12)';
    context.fillRect(0, plotHeight, width, 1);
    for (const bar of spectrumBars(series, layer, width, plotHeight)) {
      context.fillStyle = rgba(bar.side === 'first' ? layer.firstColor : layer.secondColor, 0.85);
      context.fillRect(bar.x, bar.y, bar.width, bar.height);
    }
    // Date anchors, inset from the edges — never flush, never clipped.
    const anchors = spectrumAnchors(series);
    if (anchors === null) return;
    context.fillStyle = 'rgba(244, 244, 246, 0.4)';
    context.font = '8px "Space Mono", monospace';
    context.textBaseline = 'top';
    context.textAlign = 'left';
    context.fillText(anchors.first, 4, plotHeight + 5);
    context.textAlign = 'right';
    context.fillText(anchors.last, width - 4, plotHeight + 5);
  }

  function measureCard(measure: (typeof LEDGER_MEASURES)[number], value: number): HTMLElement {
    const card = make('div', 'obs-card');
    card.style.borderColor = rgba(measure.color, 0.3);
    card.setAttribute('aria-label', `${measure.label} : ${value}`);
    const label = make('span', 'obs-card-label', measure.label);
    label.style.color = rgba(measure.color, 0.6);
    const count = make('b', 'obs-card-value', String(value));
    count.style.color = rgba(measure.color, 1);
    card.append(label, count);
    return card;
  }

  function censusLine(color: number, labelText: string, value: number): HTMLElement {
    const row = make('div', 'obs-census');
    row.append(dot(color), make('span', 'obs-line-label', labelText), make('span', 'obs-line-value', String(value)));
    return row;
  }

  function legendItem(color: number, label: string): HTMLElement {
    const item = make('span', 'obs-legend-item');
    item.append(dot(color), make('span', 'obs-line-label', label));
    return item;
  }

  function reportRow(report: ConstellationReportSummary): HTMLElement {
    const row = make('article', 'obs-report');
    const see = make('button', 'quiet is-teal', LEDGER_WORDS.see);
    see.type = 'button';
    see.dataset.focusKey = `see:${report.constellationId}`;
    see.addEventListener('click', () => {
      pulse('themePick');
      // The Observatory is left; the session stays.
      toSky(report.seedX, report.seedY);
    });
    const retractIt = make('button', 'quiet is-rose', LEDGER_WORDS.retract);
    retractIt.type = 'button';
    retractIt.dataset.focusKey = `retract:${report.constellationId}`;
    retractIt.addEventListener('click', () => void askRetract(report));
    const acts = make('div', 'obs-report-acts');
    acts.append(see, retractIt);
    row.append(make('p', 'obs-report-motif', `${motifLabel(report.latestReason)} · ${handsLabel(report.reportCount)}`), make('p', 'obs-report-line', reportLine(report, now())), acts);
    return row;
  }

  function ledgerPanel(state: GateState): HTMLElement {
    const metrics = state.metrics;
    if (metrics === null) return centered(OBSERVATORY_WORDS.loading);
    const panel = make('div', 'observatoire-ledger');
    panel.append(make('p', 'serif-sub obs-epigraph is-teal', OBSERVATORY_WORDS.epigraph));

    // 1 — L'ÉTAT DU CIEL: two cards to a row, ten measures.
    const cards = make('div', 'obs-cards');
    for (const measure of LEDGER_MEASURES) cards.append(measureCard(measure, metrics.live[measure.field]));
    panel.append(sectionLabel(LEDGER_WORDS.state), cards);

    // 2 — LE SPECTRE: the window, the breath, the legend, the bars.
    const series = windowed(metrics.series, windowDays);
    const head = make('div', 'obs-spectrum-head');
    head.append(sectionLabel(LEDGER_WORDS.spectrum(windowDays)));
    for (const days of SPECTRUM_WINDOWS) {
      head.append(
        tab(`${days} J`, days === windowDays, `window:${days}`, () => {
          windowDays = days;
          render();
        }),
      );
    }
    const breaths = make('div', 'obs-tabs');
    for (const candidate of SPECTRUM_LAYERS) {
      breaths.append(
        tab(candidate.label, candidate.id === layer.id, `layer:${candidate.id}`, () => {
          layer = candidate;
          render();
        }),
      );
    }
    const legend = make('div', 'obs-legend');
    legend.append(legendItem(layer.firstColor, layer.firstLabel), legendItem(layer.secondColor, layer.secondLabel));
    const canvas = make('canvas', 'obs-spectrum');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', spectrumAria(series, layer));
    paint = () => drawSpectrum(canvas, series);
    panel.append(head, breaths, legend, canvas);

    // 3 — LES MESURES: the seven counters the bars never drew (S7).
    const measures = make('dl', 'obs-measures');
    for (const measure of SPECTRUM_MEASURES) {
      measures.append(make('dt', 'obs-line-label', measure.label), make('dd', 'obs-line-value', String(windowSum(series, measure.field))));
    }
    panel.append(sectionLabel(PORT_WORDS.measures(windowDays)), note(PORT_WORDS.measuresNote), measures);

    // 4 — LA LUNE CONTRE LA LUNE: silent until the ether has two moons
    // of sky — and something to compare.
    const moon = moonAgainstMoon(metrics.series);
    if (moon !== null) {
      const rows = make('div', 'obs-lines');
      for (const row of moon) rows.append(line(row.label, row.line));
      panel.append(sectionLabel(LEDGER_WORDS.moon), rows, note(LEDGER_WORDS.moonNote));
    }

    // 5 — LA GRILLE DES SECTEURS.
    const heat = sectorHeat(metrics.sectors);
    const grid = make('div', 'obs-grid');
    grid.style.setProperty('--grid-size', String(heat.size));
    grid.setAttribute('role', 'img');
    grid.setAttribute('aria-label', sectorAria(heat));
    for (const alpha of heat.alphas) {
      const cell = make('span', 'obs-cell');
      cell.style.background = `rgba(99, 102, 241, ${alpha})`;
      grid.append(cell);
    }
    panel.append(sectionLabel(LEDGER_WORDS.grid), grid, note(LEDGER_WORDS.gridNote));

    // 6 — L'ÂGE DE LA DÉRIVE: silent when nothing drifts.
    const census = metrics.census;
    if (driftingOf(census) > 0) {
      const bar = make('div', 'obs-age-bar');
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', `Âge de la dérive : ${driftingOf(census)} échos — ${census.fresh} de moins d'un jour, ${census.week} de la semaine, ${census.ancient} de plus de sept jours.`);
      for (const [count, color] of [
        [census.fresh, 0x14b8a6],
        [census.week, 0x6366f1],
        [census.ancient, 0x8b5cf6],
      ] as const) {
        if (count <= 0) continue;
        const part = make('span', 'obs-age-part');
        part.style.flexGrow = String(count);
        part.style.background = rgba(color, 0.8);
        bar.append(part);
      }
      const ages = make('div', 'obs-census');
      ages.append(censusLine(0x14b8a6, "MOINS D'UN JOUR", census.fresh), censusLine(0x6366f1, 'ENTRE UN ET SEPT JOURS', census.week), censusLine(0x8b5cf6, 'PLUS DE SEPT JOURS', census.ancient));
      panel.append(sectionLabel(LEDGER_WORDS.census), bar, ages);
      const kinds = censusKinds(census);
      if (kinds.length > 0) {
        const forms = make('div', 'obs-census');
        for (const kind of kinds) forms.append(censusLine(0x22d3ee, kind.label, kind.count));
        const themes = make('div', 'obs-legend');
        for (const entry of censusThemes(census)) themes.append(legendItem(entry.theme.core, `${entry.theme.wire} · ${entry.count}`));
        panel.append(sectionLabel(LEDGER_WORDS.forms), forms, themes);
      }
    }

    // 7 — LES SIGNALEMENTS: the artifact guard's rows, never a text.
    const reports = make('div', 'obs-reports');
    if (state.retractError !== null) reports.append(make('p', 'obs-retract-error', state.retractError));
    if (state.reports.length === 0 && state.retractError === null) reports.append(note(LEDGER_WORDS.noSignal));
    for (const report of state.reports) {
      const row = reportRow(report);
      row.querySelectorAll('button').forEach((button) => {
        button.disabled = state.retractBusy;
      });
      reports.append(row);
    }
    if (state.reports.length > 0 || state.retractError !== null) reports.append(note(LEDGER_WORDS.reportsNote));
    // S7 — the ether keeps no list of echo reports; the count is all.
    reports.append(note(PORT_WORDS.echoReportsHonest));
    panel.append(sectionLabel(LEDGER_WORDS.reports), reports);

    // 8 — CE QUE LES FORMES DISENT.
    const derived = make('div', 'obs-lines');
    derived.append(line('DÉRIVE MÉDIANE', driftLabel(metrics.derived.medianDriftSeconds)), line('TRACES LAISSÉES', rateLabel(metrics.derived.traceRate)), line('RENAISSANCES', rateLabel(metrics.derived.reboundRate)));
    panel.append(sectionLabel(LEDGER_WORDS.derived), derived);

    // 9 — the way out. The register is built on the device from what the
    // eye already saw — the whole series, never the window; the ether is
    // not asked again.
    const archive = make('button', 'door ghost obs-wide', LEDGER_WORDS.archive);
    archive.type = 'button';
    archive.dataset.focusKey = 'archive';
    archive.disabled = archiveBusy;
    archive.addEventListener('click', () => void archiveTheLedger());
    const archiveLine = make('p', 'obs-archive-word');
    archiveLine.setAttribute('role', 'status');
    archiveLine.hidden = archiveWord === null;
    archiveLine.textContent = archiveWord ?? '';
    const close = make('button', 'door ghost obs-wide', OBSERVATORY_WORDS.closeThreshold);
    close.type = 'button';
    close.dataset.focusKey = 'close-threshold';
    close.addEventListener('click', () => void gate.closeThreshold());
    panel.append(note(LEDGER_WORDS.nothingOfAnyone), archive, archiveLine, close);
    return panel;
  }

  async function archiveTheLedger(): Promise<void> {
    const metrics = gate.state.metrics;
    if (metrics === null || archiveBusy) return;
    archiveBusy = true;
    const outcome = await archiveLedger(buildLedgerCsv(metrics.series), ledgerFileName(now()), shareHost, shareApi);
    archiveBusy = false;
    // The system sheet where the device has one, the clipboard honestly
    // otherwise; a sheet the traveller closed says nothing, a clipboard
    // that refused does not lie.
    archiveWord = outcome === 'shared' ? LEDGER_WORDS.archived : outcome === 'copied' ? LEDGER_WORDS.copied : outcome === 'refused' ? OBSERVATORY_WORDS.skyWithdraws : null;
    render();
  }

  // ── RETRANCHER (observatory_screen.dart, _retract) ───────────────────
  let retracting: ((answer: boolean) => void) | null = null;

  function settleRetract(answer: boolean): void {
    const settle = retracting;
    if (settle === null) return;
    retracting = null;
    document.removeEventListener('pointerdown', outsideRetract, true);
    retract.classList.remove('is-open');
    window.setTimeout(() => {
      if (!retract.classList.contains('is-open')) retract.hidden = true;
    }, GUARD_CURTAIN_MS);
    settle(answer);
  }

  // A touch anywhere outside lets the poem live — caught before it
  // reaches the sky.
  const outsideRetract = (event: PointerEvent): void => {
    if (event.target instanceof Node && retract.contains(event.target)) return;
    event.stopPropagation();
    event.preventDefault();
    settleRetract(false);
  };

  retractYes.addEventListener('click', () => settleRetract(true));
  retractNo.addEventListener('click', () => settleRetract(false));

  function askRetract(report: ConstellationReportSummary): Promise<void> {
    const question = new Promise<boolean>((resolve) => {
      retracting = resolve;
    });
    retract.hidden = false;
    document.addEventListener('pointerdown', outsideRetract, true);
    requestAnimationFrame(() => {
      if (retracting !== null) retract.classList.add('is-open');
    });
    // The way that lets the poem live takes the focus first.
    retractNo.focus({ preventScroll: true });
    return question.then((confirmed) => (confirmed ? gate.retract(report.constellationId) : undefined));
  }

  // ── The sower (vestige_module_screen.dart) ────────────────────────────
  // Built once and updated in place: the theme field keeps what was typed.
  const reread = make('p', 'obs-section');
  const promise = make('p', 'serif-sub obs-note');
  const proposals = make('div', 'obs-shards');
  const publishAll = make('button', 'door ghost obs-wide', SOWER_WORDS.publishAll);
  publishAll.type = 'button';
  publishAll.dataset.focusKey = 'publish-all';
  publishAll.addEventListener('click', () => {
    pulse('themePick');
    void sower.publishAll();
  });
  const pills = make('div', 'obs-pills');
  pills.setAttribute('role', 'radiogroup');
  pills.setAttribute('aria-label', 'Le nombre d’éclats demandés');
  // The Dart's default: six, and no pill for it.
  let count = 6;
  const pillButtons = new Map<number, HTMLButtonElement>();
  for (const n of [4, 8, 12]) {
    const pill = make('button', 'obs-pill', String(n));
    pill.type = 'button';
    pill.setAttribute('role', 'radio');
    pill.setAttribute('aria-checked', 'false');
    pill.dataset.focusKey = `pill:${n}`;
    pill.addEventListener('click', () => {
      count = n;
      renderSower(sower.state);
    });
    pillButtons.set(n, pill);
    pills.append(pill);
  }
  const theme = make('input', 'observatoire-input obs-theme');
  theme.id = 'eclats-theme';
  theme.type = 'text';
  theme.autocomplete = 'off';
  theme.setAttribute('maxlength', '200');
  theme.placeholder = SOWER_WORDS.themeHint;
  theme.setAttribute('aria-label', SOWER_WORDS.themeAria);
  const sow = make('button', 'door obs-wide', SOWER_WORDS.sowButton(count));
  sow.type = 'button';
  sow.dataset.focusKey = 'sow';
  const sowNow = (): void => void sower.sow(count, theme.value);
  sow.addEventListener('click', sowNow);
  theme.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    sowNow();
  });
  const sowWord = make('p', 'obs-sow-word');
  sowWord.setAttribute('role', 'status');
  const libraryLabel = make('p', 'obs-section');
  const library = make('div', 'obs-shards');
  const sowerModule = make('div', 'observatoire-sower');
  sowerModule.append(reread, promise, proposals, publishAll, sectionLabel(SOWER_WORDS.sow), pills, theme, sow, sowWord, libraryLabel, note(SOWER_WORDS.libraryNote), library);
  // The levers of the shelves, rebuilt with them; all wait while one acts.
  let proposalLevers: HTMLButtonElement[] = [];
  let libraryLevers: HTMLButtonElement[] = [];
  let proposalsKey = '';
  let libraryKey = '';

  function shardActions(buttons: readonly HTMLButtonElement[], atEnd = false): HTMLElement {
    const acts = make('div', atEnd ? 'obs-shard-acts is-end' : 'obs-shard-acts');
    acts.append(...buttons);
    return acts;
  }

  // Culture in clear — the ether's text, set through textContent.
  function proposalCard(proposal: VestigeProposal): HTMLElement {
    const card = make('article', 'obs-shard');
    const publish = make('button', 'quiet is-teal', SOWER_WORDS.publish);
    publish.type = 'button';
    publish.dataset.focusKey = `publish:${proposal.id}`;
    publish.addEventListener('click', () => {
      pulse('themePick');
      void sower.decide(proposal.id, true);
    });
    const discard = make('button', 'quiet is-dim', SOWER_WORDS.discard);
    discard.type = 'button';
    discard.dataset.focusKey = `discard:${proposal.id}`;
    discard.addEventListener('click', () => void sower.decide(proposal.id, false));
    proposalLevers.push(publish, discard);
    card.append(make('p', 'obs-shard-kind', `${shardKindLabel(proposal.kind)} · ${proposal.theme}`), make('p', 'obs-shard-text', proposal.text), make('p', 'obs-shard-source', `— ${proposal.source}`), shardActions([publish, discard]));
    return card;
  }

  function libraryRow(entry: VestigeLibraryEntry): HTMLElement {
    const card = make('article', 'obs-shard');
    card.classList.toggle('is-retired', !entry.live);
    const lever = make('button', 'quiet is-teal', entry.live ? SOWER_WORDS.retire : SOWER_WORDS.restore);
    lever.type = 'button';
    lever.dataset.focusKey = `lever:${entry.id}`;
    lever.addEventListener('click', () => {
      pulse('themePick');
      void sower.toggleLive(entry);
    });
    libraryLevers.push(lever);
    // Retire is reversible curation, never destruction: teal carries both levers.
    card.append(make('p', 'obs-shard-kind', `${shardKindLabel(entry.kind)}${entry.live ? '' : SOWER_WORDS.retired}${entry.createdOn.length === 0 ? '' : ` · ${entry.createdOn}`}`), make('p', 'obs-shard-text', entry.text), shardActions([lever], true));
    return card;
  }

  function renderSower(state: SowerState): void {
    const focusKey = focusedKey(eclatsBody);
    if (state.phase !== 'ready') {
      eclatsBody.replaceChildren(centered(state.phase === 'loading' ? OBSERVATORY_WORDS.loading : SOWER_WORDS.skyWithdraws));
      proposalsKey = '';
      libraryKey = '';
      return;
    }
    // A shelf is rebuilt only when its content changed.
    const nextProposals = state.proposals.map((proposal) => proposal.id).join(',');
    if (nextProposals !== proposalsKey) {
      proposalsKey = nextProposals;
      proposalLevers = [];
      proposals.replaceChildren();
      if (state.proposals.length === 0) proposals.append(note(SOWER_WORDS.noProposals));
      for (const proposal of state.proposals) proposals.append(proposalCard(proposal));
    }
    const nextLibrary = state.library.map((entry) => `${entry.id}:${entry.live}`).join(',');
    if (nextLibrary !== libraryKey) {
      libraryKey = nextLibrary;
      libraryLevers = [];
      library.replaceChildren();
      if (state.library.length === 0) library.append(note(SOWER_WORDS.libraryEmpty));
      for (const entry of state.library) library.append(libraryRow(entry));
    }
    reread.textContent = SOWER_WORDS.reread(state.proposals.length);
    promise.textContent = state.verified ? SOWER_WORDS.verified : SOWER_WORDS.unverified;
    publishAll.hidden = state.proposals.length === 0;
    for (const [n, pill] of pillButtons) pill.setAttribute('aria-checked', n === count ? 'true' : 'false');
    sow.textContent = state.busy ? OBSERVATORY_WORDS.busy : SOWER_WORDS.sowButton(count);
    sowWord.hidden = state.word === null;
    sowWord.textContent = state.word ?? '';
    libraryLabel.textContent = SOWER_WORDS.library(state.library.length);
    for (const button of [publishAll, sow, eclatsRefresh, ...pillButtons.values(), ...proposalLevers, ...libraryLevers]) button.disabled = state.busy;
    if (!eclatsBody.contains(sowerModule)) eclatsBody.replaceChildren(sowerModule);
    refocus(eclatsBody, focusKey);
  }

  // ── The machines ──────────────────────────────────────────────────────
  const gate = createGate(repository);
  const sower = createSower(repository, {
    // The rank or the session went while the sower stood: the gate
    // says why, and the page sends the guardian to it.
    onWithdrawn: (code) => {
      void gate.withdraw(code);
      toObservatory();
    },
  });

  function render(): void {
    const state = gate.state;
    applyGate(state);
    const actions = state.phase === 'data' || state.phase === 'silent';
    eclatsButton.hidden = !actions;
    refreshButton.hidden = !actions;
    // A re-read or a closed threshold forgets the archive's word.
    if (state.phase === 'busy' || state.phase === 'threshold') archiveWord = null;
    paint = null;
    const focusKey = focusedKey(body);
    switch (state.phase) {
      case 'threshold':
        body.replaceChildren(gatePanel);
        break;
      case 'busy':
        body.replaceChildren(centered(OBSERVATORY_WORDS.loading));
        break;
      case 'error':
        // FRANCHIR À NOUVEAU: the ledger again while a session is held,
        // the threshold otherwise (observatory_screen.dart).
        body.replaceChildren(centeredPanel(OBSERVATORY_WORDS.skyWithdraws, OBSERVATORY_WORDS.crossAgain, () => (repository.isSignedIn ? gate.load() : gate.closeThreshold()), 'cross-again'));
        break;
      case 'silent':
        body.replaceChildren(centeredPanel(OBSERVATORY_WORDS.silent, OBSERVATORY_WORDS.search, () => gate.load(), 'search'));
        break;
      case 'data':
        body.replaceChildren(ledgerPanel(state));
        break;
    }
    // The canvas draws once it has a width: the frame after it stands.
    requestAnimationFrame(() => paint?.());
    refocus(body, focusKey);
  }

  gate.subscribe(render);
  sower.subscribe(renderSower);
  render();

  // ── The header's doors ────────────────────────────────────────────────
  refreshButton.addEventListener('click', () => void gate.load());
  closeButton.addEventListener('click', leave);
  eclatsButton.addEventListener('click', toEclats);
  eclatsRefresh.addEventListener('click', () => void sower.load());
  eclatsBack.addEventListener('click', toObservatory);
  window.addEventListener('resize', () => paint?.());

  // The keyboard stays in the Observatory while it stands: the sky's
  // own shortcuts (the arrows, V, R) wait behind it.
  for (const section of [observatory, eclats, retract]) {
    section.addEventListener('keydown', (event) => event.stopPropagation());
  }

  // The address bar: a hash that is no longer ours closes what it
  // opened (a back, a forward, a pasted link). A door that closes by
  // its own hand (FERMER, Échap) leaves the address bar itself.
  windowHost().listen(() => {
    const kind = parseHash(window.location.hash).kind;
    if (kind !== 'observatoire' && kind !== 'eclats') display(null);
  });

  // Échap, heard before anything else: the question first, then the
  // sower, then the Observatory.
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || shown === null) return;
      event.stopPropagation();
      event.preventDefault();
      escape();
    },
    true,
  );

  function escape(): boolean {
    if (shown === null) return false;
    if (retracting !== null) {
      settleRetract(false);
      return true;
    }
    if (shown === eclats) {
      toObservatory();
      return true;
    }
    leave();
    return true;
  }

  return {
    async open(): Promise<void> {
      display(observatory);
      await gate.enter();
    },

    async openSower(): Promise<void> {
      // A guardian without a session is sent to the gate (the Dart left
      // them on a withdrawn sky).
      if (!repository.isSignedIn) {
        toObservatory();
        return;
      }
      display(eclats);
      await sower.enter();
    },

    get shown(): boolean {
      return shown !== null;
    },

    escape,
  };
}
