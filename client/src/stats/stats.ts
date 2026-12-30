// The traveller's ledger — user_stats_store.dart and the stat hands of
// local_echo_store.dart, ported: what has resonated, counted on the
// device and nowhere else. Nine fields, the product's own names, under
// the product's own key — and a tenth, seenConstellations: the Aube only
// tells what was not seen (PORT_WEB_V4 §10, S2). Impact, never a score:
// nothing here names anyone, nothing here leaves the device.
// `storage` is a Storage (window.localStorage) or anything with
// getItem / setItem / removeItem — nothing here needs the window.

// The body's keys live in one list (keys.ts): what is erased together
// is named together.
import { BODY_KEYS, CORPSE_GUIDE_KEY, COUNTED_KEY, EYE_GUIDE_KEY, FREQ_GUIDE_KEY, ONBOARDED_KEY, PACT_KEY, STATS_KEY } from './keys';

export { ONBOARDED_KEY, PACT_KEY, STATS_KEY } from './keys';
// app_meta.dart: kAubePactVersion.
export const PACT_VERSION = 'pact-1';
// A signal lives thirty days on the ether; two hundred ids is a long
// memory for one hand.
const COUNTED_MAX = 200;

// The three one-time veils the Braise carries (local_echo_store.dart):
// the Symphonie's, the rings', and the wheel whisper's (desktop eye).
export type GuideVeil = 'freq' | 'corpse' | 'eye';
const VEIL_KEYS: Readonly<Record<GuideVeil, string>> = Object.freeze({ freq: FREQ_GUIDE_KEY, corpse: CORPSE_GUIDE_KEY, eye: EYE_GUIDE_KEY });

// Anything with the three hands of a key-value store (window.localStorage
// does) — nothing here needs the window.
export interface LedgerStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

// The nine counts and the two dates the product remembers — and five
// more the port keeps (PORT_WEB_V4, S4): the phoenix, the report, the
// wave. The Impact keeps its four figures; the Braise carries the rest.
export interface UserStats {
  totalEchosSent: number;
  totalReceptionsReceived: number;
  totalTracesLeft: number;
  lastEchoSentAt: string | null;
  readCount: number;
  stardust: number;
  seenReceptions: number;
  constellationsTouched: number;
  seenConstellations: number;
  lastVisitAt: string | null;
  // « Échos créés » leaves the phoenix out, as the product kept it; the
  // ledger does not.
  reboundCount: number;
  reportsFiled: number;
  // The Symphonie: waves played, waves of one's own a stranger joined,
  // accords the ether held.
  wavesPlayed: number;
  wavesJoined: number;
  answersHeld: number;
}

const DATE_FIELDS: readonly (keyof UserStats)[] = Object.freeze(['lastEchoSentAt', 'lastVisitAt']);

function isDateField(key: keyof UserStats): key is 'lastEchoSentAt' | 'lastVisitAt' {
  return DATE_FIELDS.includes(key);
}

export function emptyStats(): UserStats {
  return {
    totalEchosSent: 0,
    totalReceptionsReceived: 0,
    totalTracesLeft: 0,
    lastEchoSentAt: null,
    readCount: 0,
    // L'Aube: one mote per echo read, one per reception received.
    stardust: 0,
    // What the last visit already saw: the difference is the absence.
    seenReceptions: 0,
    constellationsTouched: 0,
    seenConstellations: 0,
    lastVisitAt: null,
    reboundCount: 0,
    reportsFiled: 0,
    wavesPlayed: 0,
    wavesJoined: 0,
    answersHeld: 0,
  };
}

// UserStats.fromJson: a missing field is zero. A corrupt page starts
// over rather than lying — and nothing negative, nothing fractional.
export function statsFromJson(json: unknown): UserStats {
  const stats = emptyStats();
  if (json === null || typeof json !== 'object') return stats;
  const source = json as Record<string, unknown>;
  for (const key of Object.keys(stats) as (keyof UserStats)[]) {
    const value = source[key];
    if (isDateField(key)) {
      if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) stats[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      stats[key] = Math.max(0, Math.floor(value));
    }
  }
  return stats;
}

// ── LA BRAISE: the same being, two bodies (braise_ballot.dart,
// mergedStats) ───────────────────────────────────────────────────────
// Counters add up, watermarks take the latest. `seenReceptions` is a
// watermark too: what the Aube may still speak of is the difference,
// and the server's own reply_seen flags travelled with the rows. S12
// (PORT_WEB_V4 §10.3): kept on purpose, written here, tested — the
// signals since the visit may over-count once after a claim.
// The port's six fields travel the same law: the seen-watermark at the
// max, the rest at the sum. The Dart ignores unknown keys; so does this.
export function mergeStats(here: UserStats, travelled: UserStats): UserStats {
  const latest = (a: string | null, b: string | null): string | null => {
    if (a === null) return b;
    if (b === null) return a;
    return Date.parse(a) > Date.parse(b) ? a : b;
  };
  return {
    totalEchosSent: here.totalEchosSent + travelled.totalEchosSent,
    totalReceptionsReceived: here.totalReceptionsReceived + travelled.totalReceptionsReceived,
    totalTracesLeft: here.totalTracesLeft + travelled.totalTracesLeft,
    lastEchoSentAt: latest(here.lastEchoSentAt, travelled.lastEchoSentAt),
    readCount: here.readCount + travelled.readCount,
    stardust: here.stardust + travelled.stardust,
    seenReceptions: here.seenReceptions > travelled.seenReceptions ? here.seenReceptions : travelled.seenReceptions,
    constellationsTouched: here.constellationsTouched + travelled.constellationsTouched,
    lastVisitAt: latest(here.lastVisitAt, travelled.lastVisitAt),
    seenConstellations: here.seenConstellations > travelled.seenConstellations ? here.seenConstellations : travelled.seenConstellations,
    reboundCount: here.reboundCount + travelled.reboundCount,
    reportsFiled: here.reportsFiled + travelled.reportsFiled,
    wavesPlayed: here.wavesPlayed + travelled.wavesPlayed,
    wavesJoined: here.wavesJoined + travelled.wavesJoined,
    answersHeld: here.answersHeld + travelled.answersHeld,
  };
}

// impact_screen.dart: the quiet observation, never a score.
export function resonanceMessage(stats: UserStats): string {
  if (stats.totalEchosSent === 0) return 'Le vide peut accueillir un premier écho.';
  if (stats.totalReceptionsReceived > 0) return 'Un écho a trouvé une présence, puis le silence.';
  if (stats.totalTracesLeft > 0) return 'Une trace a rejoint quelqu\'un, sans attente.';
  if (stats.readCount > 0) return 'Tu as reçu une confidence et l\'as laissée partir.';
  return 'Tes échos dérivent encore dans l\'éther.';
}

export function receptionsSinceLastVisit(stats: UserStats): number {
  return Math.max(0, stats.totalReceptionsReceived - stats.seenReceptions);
}

export function constellationsSinceLastVisit(stats: UserStats): number {
  return Math.max(0, stats.constellationsTouched - stats.seenConstellations);
}

// The sas speaks only of what was not seen: receptions since the visit,
// lines given since the visit, a first send never told (S2). The
// product's "stardust >= 3" and "a line, ever" opened it at every
// launch — against its own promise of silence.
export function hasAwakeningToTell(stats: UserStats): boolean {
  return (
    receptionsSinceLastVisit(stats) > 0 ||
    constellationsSinceLastVisit(stats) > 0 ||
    (stats.lastVisitAt === null && stats.totalEchosSent > 0)
  );
}

// The sas's lines, in order. S3: the client cannot know how many of
// its echoes still drift (the map never returns one's own) — so the
// line promises no number.
export function awakeningLines(stats: UserStats): string[] {
  const waiting = receptionsSinceLastVisit(stats);
  if (waiting === 1) {
    return ['Pendant ton absence, un de tes échos a touché un inconnu.', 'Le silence a porté tes mots plus loin que tu ne sais.'];
  }
  if (waiting > 1) {
    return [`Pendant ton absence, ${waiting} de tes échos ont touché un inconnu.`, 'Le silence a porté tes mots plus loin que tu ne sais.'];
  }
  if (constellationsSinceLastVisit(stats) > 0) {
    return ['Ta main porte des poèmes d\'étrangers.', 'Refermés, ils t\'attendront — l\'orbite ember les garde.'];
  }
  if (stats.totalEchosSent > 0) {
    return ['Tes échos dérivent encore, quelque part, intacts.', 'Respire. Rien ne presse.'];
  }
  return ['L\'éther est calme. Commence doucement.'];
}

// awakening_sas.dart: where the waiting signals are.
export function signalsLine(waiting: number): string {
  if (waiting <= 0) return '';
  return waiting === 1 ? 'UN SIGNAL ATTEND — TOUCHE TON ÉTOILE QUI PULSE' : `${waiting} SIGNAUX ATTENDENT — TOUCHE TES ÉTOILES QUI PULSENT`;
}

// The ledger the page reads and the sheets subscribe to.
export interface Ledger {
  readonly stats: UserStats;
  /** Every change tells the ones who draw it — called at once with what is known. */
  subscribe(listener: (stats: UserStats) => void): void;
  /** A successful launch (map_controller.dart → recordEchoSent). */
  recordEchoSent(now?: Date): UserStats;
  /** A reception landed: counted when it arrives, never when it is seen. */
  recordReceptionReceived(): UserStats;
  /** True when this device never received this signal — and remembers it (a signal left for later is not received twice at the next load). */
  countReception(echoId: string): boolean;
  /** The trace reached someone (the demo ether says yes). */
  recordTraceLeft(): UserStats;
  /** The interception: an echo read, a mote of stardust. */
  recordEchoRead(): UserStats;
  recordConstellationTouched(): UserStats;
  /** A phoenix rose from a read echo (S4: the server counts it, the ledger did not). */
  recordRebound(): UserStats;
  /** A report the ether recorded. */
  recordReportFiled(): UserStats;
  /** The Symphonie: a wave of one's own let go, one's own wave joined, an accord held. */
  recordWave(event: 'played' | 'joined' | 'answer'): UserStats;
  /** The visit is recorded only when the sas has spoken. */
  recordVisit(now?: Date): UserStats;
  hasOnboarded(): boolean;
  recordOnboarded(): void;
  /** The pact is remembered per version; a re-born body signs again. */
  hasPact(): boolean;
  recordPact(): void;
  /** The Symphonie's veil (frequencies_screen.dart): shown once per body. */
  hasSeenSymphonyGuide(): boolean;
  markSymphonyGuideSeen(): void;
  // ── LA BRAISE ───────────────────────────────────────────────────────
  /** One of the three one-time veils the ember carries (local_echo_store.dart): read here, marked seen here — the forge seals them, the transplant replants them. */
  hasSeenGuide(veil: GuideVeil): boolean;
  markGuideSeen(veil: GuideVeil): void;
  /** The transplant only (local_echo_store.dart: writeStats): the ledger written whole — the merged memories of a passed identity. Everything else keeps the incremental record* path. */
  writeStats(stats: UserStats): UserStats;
  /** « ÉTEINDRE CE CORPS »: returns how many keys left, for the one who asked. */
  eraseAll(): number;
}

// The fields a single gesture adds one to.
type CountedField = 'totalTracesLeft' | 'constellationsTouched' | 'reboundCount' | 'reportsFiled' | 'wavesPlayed' | 'wavesJoined' | 'answersHeld';

export function createLedger(storage: LedgerStorage): Ledger {
  let stats: UserStats | null = null;
  const listeners: ((stats: UserStats) => void)[] = [];

  // A full or forbidden storage never stops the page: the count goes on
  // in memory, and is simply not kept.
  function read(key: string): string | null {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  function write(key: string, value: string): void {
    try {
      storage.setItem(key, value);
    } catch {
      // Not kept — the page keeps counting.
    }
  }

  function remove(key: string): void {
    try {
      storage.removeItem(key);
    } catch {
      // Nothing to remove.
    }
  }

  function load(): UserStats {
    try {
      return statsFromJson(JSON.parse(read(STATS_KEY) ?? 'null'));
    } catch {
      return emptyStats();
    }
  }

  function current(): UserStats {
    if (stats === null) stats = load();
    return stats;
  }

  function change(patch: Partial<UserStats>): UserStats {
    stats = { ...current(), ...patch };
    write(STATS_KEY, JSON.stringify(stats));
    for (const listener of listeners) listener(stats);
    return stats;
  }

  function count(field: CountedField, amount = 1): UserStats {
    const patch: Partial<UserStats> = {};
    patch[field] = current()[field] + amount;
    return change(patch);
  }

  function readList(key: string): string[] {
    try {
      const parsed: unknown = JSON.parse(read(key) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }

  return {
    get stats(): UserStats {
      return current();
    },

    // Every change tells the ones who draw it — the origin node, the
    // Impact. The callback is called at once with what is known.
    subscribe(listener: (stats: UserStats) => void): void {
      listeners.push(listener);
      listener(current());
    },

    // A successful launch (map_controller.dart → recordEchoSent).
    recordEchoSent(now = new Date()): UserStats {
      return change({ totalEchosSent: current().totalEchosSent + 1, lastEchoSentAt: now.toISOString() });
    },

    // A reception landed: counted when it arrives, never when it is
    // seen — and a mote of stardust with it.
    recordReceptionReceived(): UserStats {
      return change({
        totalReceptionsReceived: current().totalReceptionsReceived + 1,
        stardust: current().stardust + 1,
      });
    },

    // The signals this device received, by their echo's id: the ether
    // returns every unburned one at each load, and a signal left for
    // later must pulse again — not count again.
    countReception(echoId: string): boolean {
      const counted = readList(COUNTED_KEY);
      if (counted.includes(echoId)) return false;
      write(COUNTED_KEY, JSON.stringify([...counted, echoId].slice(-COUNTED_MAX)));
      return true;
    },

    // The trace reached someone (the demo ether says yes).
    recordTraceLeft(): UserStats {
      return count('totalTracesLeft');
    },

    // The interception: an echo read, a mote of stardust.
    recordEchoRead(): UserStats {
      return change({ readCount: current().readCount + 1, stardust: current().stardust + 1 });
    },

    recordConstellationTouched(): UserStats {
      return count('constellationsTouched');
    },

    // A phoenix rose, a report reached the ether, a wave was played:
    // counted once each, on the device and nowhere else.
    recordRebound(): UserStats {
      return count('reboundCount');
    },

    recordReportFiled(): UserStats {
      return count('reportsFiled');
    },

    recordWave(event: 'played' | 'joined' | 'answer'): UserStats {
      return count(event === 'played' ? 'wavesPlayed' : event === 'joined' ? 'wavesJoined' : 'answersHeld');
    },

    // The visit is recorded only when the sas has spoken: what was
    // unseen becomes seen (awakening_sas.dart).
    recordVisit(now = new Date()): UserStats {
      const known = current();
      return change({
        seenReceptions: known.totalReceptionsReceived,
        seenConstellations: known.constellationsTouched,
        lastVisitAt: now.toISOString(),
      });
    },

    hasOnboarded(): boolean {
      return read(ONBOARDED_KEY) === '1';
    },

    recordOnboarded(): void {
      write(ONBOARDED_KEY, '1');
    },

    // The pact is remembered per version; a re-born body signs again.
    hasPact(): boolean {
      return read(PACT_KEY) === PACT_VERSION;
    },

    recordPact(): void {
      write(PACT_KEY, PACT_VERSION);
    },

    // The Symphonie's veil: once per body, as the product kept it.
    hasSeenSymphonyGuide(): boolean {
      return read(FREQ_GUIDE_KEY) === '1';
    },

    markSymphonyGuideSeen(): void {
      write(FREQ_GUIDE_KEY, '1');
    },

    // ── LA BRAISE ─────────────────────────────────────────────────────
    // The three one-time veils (local_echo_store.dart): seen is a '1'
    // under the product's own key — the rings' sheet reads the same one.
    hasSeenGuide(veil: GuideVeil): boolean {
      return read(VEIL_KEYS[veil]) === '1';
    },

    markGuideSeen(veil: GuideVeil): void {
      write(VEIL_KEYS[veil], '1');
    },

    // The transplant's wholesale write: the merged ledger replaces the
    // page's, and the ones who draw it are told.
    writeStats(whole: UserStats): UserStats {
      stats = { ...whole };
      write(STATS_KEY, JSON.stringify(stats));
      for (const listener of listeners) listener(stats);
      return stats;
    },

    // « ÉTEINDRE CE CORPS »: everything this device kept goes — the one
    // list of keys.ts, the product's eleven and the port's two: the
    // ledger, the pact, the crossing of the Seuil, the demo's id and
    // signals, the sealed stars, the scars, the three veils, the salon
    // anchors, the memory of artifacts. An absent key is nothing to
    // erase. Returns how many keys left, for the one who asked.
    eraseAll(): number {
      const kept = BODY_KEYS.filter((key) => read(key) !== null);
      for (const key of BODY_KEYS) remove(key);
      stats = emptyStats();
      for (const listener of listeners) listener(stats);
      return kept.length;
    },
  };
}
