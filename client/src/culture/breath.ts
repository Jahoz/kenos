// The breath line of a song's phrase — what will be heard, drawn before
// it is given (constellation_sheets.dart, _ComposerPad and _playPhrase;
// note_phrase.dart: THE RHYTHM AS THE STRANGER PLAYED IT). Pure: notes,
// holds and the instant become segments across a band, an instant of the
// listening becomes the note that sounds — the page draws them.

import { HOLD_DEFAULT_MS, HOLD_MAX_MS, HOLD_MIN_MS, PHRASE_MAX_NOTES, type ParsedPhrase } from './corpse';

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

// One touch on the composer's pad: its note, its instant (a clock started
// at the first touch), where it fell.
export interface PadTap {
  readonly note: number;
  readonly atMs: number;
  readonly x: number;
  readonly y: number;
}

// ── The draft ─────────────────────────────────────────────────────────

// The composer's draft as the Dart seals it (note_phrase.dart): each note
// held until the next touch, the last one for its default — and every
// hold bounded as its `holds` are, a flutter to a breath.
export function draftPhrase(taps: readonly PadTap[]): ParsedPhrase | null {
  if (taps.length === 0) return null;
  const notes: number[] = [];
  const holds: number[] = [];
  taps.forEach((tap, index) => {
    notes.push(tap.note);
    const next = taps[index + 1];
    holds.push(clamp(next === undefined ? HOLD_DEFAULT_MS : next.atMs - tap.atMs, HOLD_MIN_MS, HOLD_MAX_MS));
  });
  return { notes, holds };
}

// The draft while the last note still grows: its hold is the time since
// its own touch — what a touch now would make of it — never past the breath.
export function livePhrase(taps: readonly PadTap[], nowMs: number): ParsedPhrase | null {
  const sealed = draftPhrase(taps);
  const last = taps[taps.length - 1];
  if (sealed === null || last === undefined) return null;
  return { notes: sealed.notes, holds: [...sealed.holds.slice(0, -1), clamp(nowMs - last.atMs, HOLD_MIN_MS, HOLD_MAX_MS)] };
}

// The law of the pad (NotePhrase.maxNotes): a phrase holds eight notes at
// most — a ninth touch changes nothing.
export function withTap(taps: readonly PadTap[], tap: PadTap): readonly PadTap[] | null {
  return taps.length >= PHRASE_MAX_NOTES ? null : [...taps, tap];
}

// « Retirer la dernière »: the last note leaves, the others keep their place.
export function withoutLast(taps: readonly PadTap[]): readonly PadTap[] {
  return taps.slice(0, -1);
}

// After a removal the clock starts again from the note that now ends the
// phrase: a touch that replaces the removed one is counted from the
// gesture that let it go, never from the removed note's instant. The
// clock of an empty pad has not started.
export function clockAfterRemoval(taps: readonly PadTap[], nowMs: number): number {
  const last = taps[taps.length - 1];
  return last === undefined ? 0 : nowMs - last.atMs;
}

// ── The breath line ───────────────────────────────────────────────────

// One slot of the band: a note held, or a gap of air (no note) between two
// phrases of a song.
export interface BreathSlot {
  readonly note: number | null;
  readonly holdMs: number;
  // The phrase the slot belongs to — a song's station. Absent for the air.
  readonly group?: number | undefined;
}

// A note drawn on the band.
export interface BreathSegment {
  readonly note: number;
  readonly holdMs: number;
  // Across the band, 0 to 1.
  readonly from: number;
  readonly to: number;
  // From the first note of what is played.
  readonly onsetMs: number;
  // From the first note of its own phrase.
  readonly sinceMs: number;
  // The phrase the note belongs to.
  readonly group: number;
}

export interface BreathLine {
  readonly totalMs: number;
  readonly segments: readonly BreathSegment[];
}

// The notes of a phrase, each held as long as it sounds.
export function phraseSlots(phrase: ParsedPhrase, group = 0): readonly BreathSlot[] {
  return phrase.notes.map((note, index) => ({ note, holdMs: phrase.holds[index] ?? HOLD_DEFAULT_MS, group }));
}

// A whole song: phrase after phrase, a gap of air between two — as it plays.
export function songSlots(phrases: readonly ParsedPhrase[], gapMs: number): readonly BreathSlot[] {
  const slots: BreathSlot[] = [];
  phrases.forEach((phrase, group) => {
    if (group > 0) slots.push({ note: null, holdMs: gapMs });
    slots.push(...phraseSlots(phrase, group));
  });
  return slots;
}

// The band: every slot as wide as its hold, left to right — the whole band
// is the span of what is played.
export function breathOf(slots: readonly BreathSlot[]): BreathLine {
  const totalMs = slots.reduce((sum, slot) => sum + Math.max(0, slot.holdMs), 0);
  const segments: BreathSegment[] = [];
  const across = (ms: number): number => (totalMs <= 0 ? 0 : ms / totalMs);
  const groupStarts = new Map<number, number>();
  let onsetMs = 0;
  for (const slot of slots) {
    const holdMs = Math.max(0, slot.holdMs);
    const group = slot.group ?? 0;
    if (slot.note !== null) {
      const started = groupStarts.get(group) ?? onsetMs;
      groupStarts.set(group, started);
      segments.push({ note: slot.note, holdMs, from: across(onsetMs), to: across(onsetMs + holdMs), onsetMs, sinceMs: onsetMs - started, group });
    }
    onsetMs += holdMs;
  }
  return { totalMs, segments };
}

// The span a phrase is read over on the band (its own clock): from its
// first note to its last onset, a single note's at least a default hold.
export function groupSpanMs(line: BreathLine, group: number): number {
  let last = 0;
  let heard = false;
  for (const segment of line.segments) {
    if (segment.group !== group) continue;
    heard = true;
    last = Math.max(last, segment.sinceMs);
  }
  return heard ? Math.max(last, HOLD_DEFAULT_MS) : 0;
}

// Where the listening stands.
export interface BreathCursor {
  // Across the band, 0 to 1.
  readonly x: number;
  // The note that sounds at this instant; null in the air.
  readonly segment: BreathSegment | null;
  // The phrase that holds the instant — its own note, or the air that
  // follows it; null before the first.
  readonly phrase: number | null;
}

export function cursorAt(line: BreathLine, elapsedMs: number): BreathCursor {
  const x = line.totalMs <= 0 ? 0 : clamp(elapsedMs / line.totalMs, 0, 1);
  let phrase: number | null = null;
  let segment: BreathSegment | null = null;
  for (const candidate of line.segments) {
    if (candidate.onsetMs > elapsedMs) break;
    phrase = candidate.group;
    if (elapsedMs < candidate.onsetMs + candidate.holdMs) segment = candidate;
  }
  return { x, segment, phrase };
}

// The count beside the band — « 4 notes · 1,8 s », French to the comma;
// the maximum said when the phrase is full; nothing before the first note.
export function breathCount(noteCount: number, totalMs: number): string {
  if (noteCount <= 0) return '';
  if (noteCount >= PHRASE_MAX_NOTES) return 'Huit notes — le maximum';
  return `${noteCount} note${noteCount > 1 ? 's' : ''} · ${(totalMs / 1000).toFixed(1).replace('.', ',')} s`;
}
