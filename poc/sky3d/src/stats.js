// The traveller's ledger — user_stats_store.dart and the stat hands of
// local_echo_store.dart, ported: what has resonated, counted on the
// device and nowhere else. Nine fields, the product's own names, under
// the product's own key — and a tenth, seenConstellations: the Aube only
// tells what was not seen (PORT_WEB_V4 §10, S2). Impact, never a score:
// nothing here names anyone, nothing here leaves the device.
// `storage` is a Storage (window.localStorage) or anything with
// getItem / setItem / removeItem — nothing here needs the window.

export const STATS_KEY = 'kenos.user_stats';
export const PACT_KEY = 'kenos.aube_pact';
export const ONBOARDED_KEY = 'kenos.onboarded';
// app_meta.dart: kAubePactVersion.
export const PACT_VERSION = 'pact-1';
// artifact_memory.dart and local_echo_store.dart: what the Exquisite
// Corpse keeps on the device — erased with the body.
const ARTIFACT_MEMORY_KEY = 'kenos.artifact_memory';
const CORPSE_GUIDE_KEY = 'kenos.corpse_guide';
// local_echo_store.dart: the traveller's own stars, erased with the body.
const SEALED_KEY = 'kenos.sealed_echoes';

const DATE_FIELDS = Object.freeze(['lastEchoSentAt', 'lastVisitAt']);

export function emptyStats() {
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
  };
}

// UserStats.fromJson: a missing field is zero. A corrupt page starts
// over rather than lying — and nothing negative, nothing fractional.
export function statsFromJson(json) {
  const stats = emptyStats();
  if (json === null || typeof json !== 'object') return stats;
  for (const key of Object.keys(stats)) {
    const value = json[key];
    if (DATE_FIELDS.includes(key)) {
      if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) stats[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      stats[key] = Math.max(0, Math.floor(value));
    }
  }
  return stats;
}

// impact_screen.dart: the quiet observation, never a score.
export function resonanceMessage(stats) {
  if (stats.totalEchosSent === 0) return 'Le vide peut accueillir un premier écho.';
  if (stats.totalReceptionsReceived > 0) return 'Un écho a trouvé une présence, puis le silence.';
  if (stats.totalTracesLeft > 0) return 'Une trace a rejoint quelqu\'un, sans attente.';
  if (stats.readCount > 0) return 'Tu as reçu une confidence et l\'as laissée partir.';
  return 'Tes échos dérivent encore dans l\'éther.';
}

export function receptionsSinceLastVisit(stats) {
  return Math.max(0, stats.totalReceptionsReceived - stats.seenReceptions);
}

export function constellationsSinceLastVisit(stats) {
  return Math.max(0, stats.constellationsTouched - stats.seenConstellations);
}

// The sas speaks only of what was not seen: receptions since the visit,
// lines given since the visit, a first send never told (S2). The
// product's "stardust >= 3" and "a line, ever" opened it at every
// launch — against its own promise of silence.
export function hasAwakeningToTell(stats) {
  return (
    receptionsSinceLastVisit(stats) > 0 ||
    constellationsSinceLastVisit(stats) > 0 ||
    (stats.lastVisitAt === null && stats.totalEchosSent > 0)
  );
}

// The sas's lines, in order. S3: the client cannot know how many of
// its echoes still drift (the map never returns one's own) — so the
// line promises no number.
export function awakeningLines(stats) {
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
export function signalsLine(waiting) {
  if (waiting <= 0) return '';
  return waiting === 1 ? 'UN SIGNAL ATTEND — TOUCHE TON ÉTOILE QUI PULSE' : `${waiting} SIGNAUX ATTENDENT — TOUCHE TES ÉTOILES QUI PULSENT`;
}

export function createLedger(storage) {
  let stats = null;
  const listeners = [];

  // A full or forbidden storage never stops the page: the count goes on
  // in memory, and is simply not kept.
  function read(key) {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      storage.setItem(key, value);
    } catch {
      // Not kept — the page keeps counting.
    }
  }

  function remove(key) {
    try {
      storage.removeItem(key);
    } catch {
      // Nothing to remove.
    }
  }

  function load() {
    try {
      stats = statsFromJson(JSON.parse(read(STATS_KEY) ?? 'null'));
    } catch {
      stats = emptyStats();
    }
  }

  function current() {
    if (stats === null) load();
    return stats;
  }

  function change(patch) {
    stats = { ...current(), ...patch };
    write(STATS_KEY, JSON.stringify(stats));
    for (const listener of listeners) listener(stats);
    return stats;
  }

  function count(field, amount = 1) {
    return change({ [field]: current()[field] + amount });
  }

  return {
    get stats() {
      return current();
    },

    // Every change tells the ones who draw it — the origin node, the
    // Impact. The callback is called at once with what is known.
    subscribe(listener) {
      listeners.push(listener);
      listener(current());
    },

    // A successful launch (map_controller.dart → recordEchoSent).
    recordEchoSent(now = new Date()) {
      return change({ totalEchosSent: current().totalEchosSent + 1, lastEchoSentAt: now.toISOString() });
    },

    // A reception landed: counted when it arrives, never when it is
    // seen — and a mote of stardust with it.
    recordReceptionReceived() {
      return change({
        totalReceptionsReceived: current().totalReceptionsReceived + 1,
        stardust: current().stardust + 1,
      });
    },

    // The trace reached someone (the demo ether says yes).
    recordTraceLeft() {
      return count('totalTracesLeft');
    },

    // The interception: an echo read, a mote of stardust.
    recordEchoRead() {
      return change({ readCount: current().readCount + 1, stardust: current().stardust + 1 });
    },

    recordConstellationTouched() {
      return count('constellationsTouched');
    },

    // The visit is recorded only when the sas has spoken: what was
    // unseen becomes seen (awakening_sas.dart).
    recordVisit(now = new Date()) {
      const known = current();
      return change({
        seenReceptions: known.totalReceptionsReceived,
        seenConstellations: known.constellationsTouched,
        lastVisitAt: now.toISOString(),
      });
    },

    hasOnboarded() {
      return read(ONBOARDED_KEY) === '1';
    },

    recordOnboarded() {
      write(ONBOARDED_KEY, '1');
    },

    // The pact is remembered per version; a re-born body signs again.
    hasPact() {
      return read(PACT_KEY) === PACT_VERSION;
    },

    recordPact() {
      write(PACT_KEY, PACT_VERSION);
    },

    // « ÉTEINDRE CE CORPS »: everything this device kept goes — the
    // ledger, the pact, the crossing of the Seuil, the memory of
    // artifacts and the guide to the rings. Returns how many keys left,
    // for the one who asked.
    eraseAll() {
      const keys = [STATS_KEY, PACT_KEY, ONBOARDED_KEY, ARTIFACT_MEMORY_KEY, CORPSE_GUIDE_KEY, SEALED_KEY];
      const kept = keys.filter((key) => read(key) !== null);
      for (const key of keys) remove(key);
      stats = emptyStats();
      for (const listener of listeners) listener(stats);
      return kept.length;
    },
  };
}
