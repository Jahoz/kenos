// The Spectre (lib/features/observatory/presentation/widgets/
// spectrum_bars.dart): the chosen window of the sky, as paired bars.
// Teal rises when a thought is sown; indigo when one is read and burns.
// Machine voice: Space Mono labels, a hairline baseline, no grid, no
// scale numbers — the shape tells the story. The geometry is decided
// here, in the pure; the canvas only draws it.

import { PALETTE } from '../sky/tokens';
import type { DailyPoint } from './metrics';

export type SpectrumLayerId = 'echoes' | 'breaths' | 'corpses' | 'travelers';

/**
 * The four breaths of the Spectre: which pair of daily counters the
 * bars carry. The layer's name rides the selector; its colors ride the
 * legend. Data colors only — ROSE stays reserved for destruction.
 */
export interface SpectrumLayer {
  readonly id: SpectrumLayerId;
  readonly label: string;
  readonly firstLabel: string;
  readonly firstColor: number;
  readonly secondLabel: string;
  readonly secondColor: number;
  /** The left bar of a day — what the first color counts. */
  readonly first: (day: DailyPoint) => number;
  /** The right bar of a day — what the second color counts. */
  readonly second: (day: DailyPoint) => number;
}

const ECHOES: SpectrumLayer = Object.freeze({
  id: 'echoes',
  label: 'ÉCHOS',
  firstLabel: 'semés',
  firstColor: PALETTE.teal,
  secondLabel: 'lus',
  secondColor: PALETTE.indigo,
  first: (day: DailyPoint): number => day.launched,
  second: (day: DailyPoint): number => day.consumed,
});

const BREATHS: SpectrumLayer = Object.freeze({
  id: 'breaths',
  label: 'SOUFFLES',
  firstLabel: 'renaissances',
  firstColor: PALETTE.cyan,
  secondLabel: 'traces',
  secondColor: PALETTE.ember,
  first: (day: DailyPoint): number => day.rebound,
  second: (day: DailyPoint): number => day.traces,
});

const CORPSES: SpectrumLayer = Object.freeze({
  id: 'corpses',
  label: 'CADAVRES',
  firstLabel: 'semés',
  firstColor: PALETTE.purple,
  secondLabel: 'fermés',
  secondColor: PALETTE.indigo,
  first: (day: DailyPoint): number => day.corpsesSeeded,
  second: (day: DailyPoint): number => day.corpsesClosed,
});

const TRAVELERS: SpectrumLayer = Object.freeze({
  id: 'travelers',
  label: 'VOYAGEURS',
  firstLabel: 'naissances',
  firstColor: PALETTE.ember,
  secondLabel: 'lecteurs',
  secondColor: PALETTE.teal,
  first: (day: DailyPoint): number => day.newUsers,
  second: (day: DailyPoint): number => day.activeReaders,
});

export const SPECTRUM_LAYERS: readonly SpectrumLayer[] = Object.freeze([ECHOES, BREATHS, CORPSES, TRAVELERS]);
// The default breath: the echoes' sowing and reading.
export const SPECTRUM_DEFAULT_LAYER: SpectrumLayer = ECHOES;

export function spectrumLayerOf(id: string): SpectrumLayer {
  for (const layer of SPECTRUM_LAYERS) if (layer.id === id) return layer;
  return SPECTRUM_DEFAULT_LAYER;
}

// spectrum_bars.dart: the painter's measures.
export const SPECTRUM_HEIGHT = 130;
/** The label row under the baseline. */
export const SPECTRUM_LABEL_SPACE = 14;
/** A breath of headroom so tall bars never kiss the section above. */
export const SPECTRUM_HEADROOM = 6;
/** Two bars per day, each a quarter of their slot — at least one pixel. */
const BAR_SHARE = 0.26;
const BAR_GAP_PX = 1;

/** The window's tallest bar — never below one, so an empty window does not divide by zero. */
export function spectrumScale(series: readonly DailyPoint[], layer: SpectrumLayer): number {
  let max = 1;
  for (const day of series) max = Math.max(max, layer.first(day), layer.second(day));
  return max;
}

export interface SpectrumRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** The left bar of the day, or the right one. */
  readonly side: 'first' | 'second';
}

/** The bars of the window in a plot `width` × `plotHeight`: a zero is not drawn. */
export function spectrumBars(series: readonly DailyPoint[], layer: SpectrumLayer, width: number, plotHeight: number): SpectrumRect[] {
  const n = series.length;
  if (n === 0 || width <= 0 || plotHeight <= 0) return [];
  const max = spectrumScale(series, layer);
  const slot = width / n;
  const barWidth = Math.max(1, slot * BAR_SHARE);
  const out: SpectrumRect[] = [];
  series.forEach((day, index) => {
    const cx = slot * (index + 0.5);
    const first = layer.first(day);
    const second = layer.second(day);
    if (first > 0) {
      const barHeight = (first / max) * plotHeight;
      out.push({ x: cx - barWidth - BAR_GAP_PX, y: plotHeight - barHeight, width: barWidth, height: barHeight, side: 'first' });
    }
    if (second > 0) {
      const barHeight = (second / max) * plotHeight;
      out.push({ x: cx + BAR_GAP_PX, y: plotHeight - barHeight, width: barWidth, height: barHeight, side: 'second' });
    }
  });
  return out;
}

// Date anchors, inset from the edges — never flush, never clipped.
function shortDay(iso: string): string {
  return iso.length === 10 ? iso.substring(5) : iso;
}

/** `MM-DD` at both ends of the window; nothing over an empty sky. */
export function spectrumAnchors(series: readonly DailyPoint[]): { readonly first: string; readonly last: string } | null {
  const head = series[0];
  const tail = series[series.length - 1];
  if (head === undefined || tail === undefined) return null;
  return { first: shortDay(head.day), last: shortDay(tail.day) };
}

/** The painter's one line for the screen reader (SpectrumBars, Semantics): `Spectre échos sur 30 jours : jusqu'à 12 semés et 9 lus par jour.` */
export function spectrumAria(series: readonly DailyPoint[], layer: SpectrumLayer): string {
  let first = 0;
  let second = 0;
  for (const day of series) {
    first = Math.max(first, layer.first(day));
    second = Math.max(second, layer.second(day));
  }
  return `Spectre ${layer.label.toLowerCase()} sur ${series.length} jours : jusqu'à ${first} ${layer.firstLabel} et ${second} ${layer.secondLabel} par jour.`;
}
