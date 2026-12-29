// The Exquisite Corpse — « les constellations » of the product
// (constellation_repository.dart, constellation_figure.dart,
// note_phrase.dart, artifact_memory.dart and the seed guard,
// 20260906100000_seed_guard.sql): rings sown in the void that strangers
// fill one blind line at a time, each seeing only the line before, and
// that close by themselves into artifacts — readable by all, again and
// again. Here the ether is a demo one, in memory: nothing leaves the
// page, and a small choir of ghosts writes so the rings may close.
//
// The product's own demo has no rings at all (the feature sleeps there):
// this one seeds five, at every state a traveller can meet.

import { PENTATONIC } from './audio.js';
import { StableRandom, resolveResting } from './laws.js';
import { createReportLedger } from './report.js';

export const GENRES = Object.freeze({ POEM: 'POEM', MELODY: 'MELODY' });
export const LINE_MAX = 140;
// The purge (20260901110000_constellations.sql): the ether forgets an
// open ring after a week, a closed one after thirty days.
export const OPEN_TTL_MS = 7 * 24 * 3600 * 1000;
// The seed guard: one seed every two minutes per hand, five open at once.
export const SEED_COOLDOWN_MS = 2 * 60 * 1000;
export const SEED_CAP = 5;
// artifact_memory.dart: a read marker fades after a week; the reliquaire
// holds seven objects — the eighth returns the oldest to the sky.
export const READ_TTL_MS = 7 * 24 * 3600 * 1000;
export const KEEP_LIMIT = 7;
export const MEMORY_KEY = 'kenos.artifact_memory';
// local_echo_store.dart: the guide to the rings, shown once.
export const GUIDE_KEY = 'kenos.corpse_guide';

// Every refusal the ether can raise, with its word (constellation_refusal.dart).
export const REFUSAL = Object.freeze({
  alreadyContributed: 'KENOS_ALREADY_CONTRIBUTED',
  rateLimit: 'KENOS_RATE_LIMIT',
  closed: 'KENOS_CLOSED',
  notFound: 'KENOS_NOT_FOUND',
  invalidLength: 'KENOS_INVALID_LENGTH',
  invalidState: 'KENOS_INVALID_STATE',
  seedCap: 'KENOS_SEED_CAP',
});

export class CorpseRefusal extends Error {
  constructor(token) {
    super(token);
    this.name = 'CorpseRefusal';
  }
}

export function contributeRefusalMessage(error) {
  switch (error !== null && typeof error === 'object' ? error.message : '') {
    case REFUSAL.alreadyContributed:
      return 'TA PHRASE EST DÉJÀ DANS CE CORPS.';
    case REFUSAL.rateLimit:
      return 'LE CIEL SOUFFLE — REVIENS DANS DEUX MINUTES.';
    case REFUSAL.closed:
      return 'LE POÈME S\'EST REFERMÉ AILLEURS.';
    case REFUSAL.notFound:
      return 'CET ANNEAU A RETOURNÉ AU VIDE.';
    case REFUSAL.invalidLength:
      return 'LA PHRASE EST TROP LONGUE POUR LE CIEL.';
    default:
      return 'L\'ÉTHER A REFUSÉ LA LIGNE.';
  }
}

export function seedRefusalMessage(error) {
  switch (error !== null && typeof error === 'object' ? error.message : '') {
    case REFUSAL.rateLimit:
      return 'LE CIEL SOUFFLE — DEUX MINUTES ENTRE DEUX ANNEAUX.';
    case REFUSAL.seedCap:
      return 'TA MAIN TIENT DÉJÀ CINQ POÈMES OUVERTS.';
    default:
      return 'L\'ÉTHER A REFUSÉ LA CONSTELLATION.';
  }
}

// A refused artifact report (V3.51): the reader who judges a poem worthy
// of the guardian's eye deserves the reason of every refusal.
export function reportRefusalMessage(error) {
  switch (error !== null && typeof error === 'object' ? error.message : '') {
    case REFUSAL.invalidState:
      return 'RIEN N\'EST LISIBLE DANS CET ANNEAU.';
    case REFUSAL.notFound:
      return 'CET ARTEFACT A RETOURNÉ AU VIDE.';
    default:
      return 'L\'ÉTHER A REFUSÉ LE SIGNALEMENT.';
  }
}

// ── The figure (constellation_figure.dart) ─────────────────────────────
// Every line is a star at the next golden-angle station around the seed:
// the constellation draws itself as strangers write. The id signs the
// figure — FNV-1a over its code units, in a 31-bit domain so the web's
// doubles stay exact — into a rotation, a spin and an inner radius.

export const GOLDEN_ANGLE = 2 * Math.PI * 0.38196601125010515;

export function figureSignature(id) {
  let h = 186522613; // FNV offset basis, 31-bit domain
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    const xl = h & 0xffff;
    const xh = h >> 16;
    h = (((xh * 0x01000193) & 0x7fffffff) * 65536 + xl * 0x01000193) & 0x7fffffff;
  }
  return h;
}

// Star k's place in unit-figure space (centre 0,0; radius ≤ 1). k = 0 is
// the innermost station; the figure grows outward as it fills.
export function starAt(k, target, id) {
  const t = Math.max(target, 2);
  const kk = Math.max(0, Math.min(k, t - 1));
  const h = figureSignature(id);
  const rotation = (2 * Math.PI * (h % 10007)) / 10007;
  const spin = h % 2 === 0 ? 1 : -1;
  const inner = 0.36 + 0.16 * ((h >> 8) % 1000) / 999;
  const radius = inner + ((1 - inner) * kk) / (t - 1);
  const angle = rotation + spin * kk * GOLDEN_ANGLE;
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

// ── The note phrase (note_phrase.dart) ─────────────────────────────────
// One line of a SONG: 1..8 indices into the pentatonic scale, each held
// as long as the stranger held it. Wordless by construction.

export const PHRASE_MAX_NOTES = 8;
export const HOLD_MIN_MS = 120;
export const HOLD_MAX_MS = 4000;
export const HOLD_DEFAULT_MS = 1400;
const NOTE_COUNT = PENTATONIC.length;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// kenos_wave.dart — the height is the note: bottom low, top crystalline.
export function noteForY(normalizedY) {
  return clamp(Math.floor((1 - normalizedY) * NOTE_COUNT), 0, NOTE_COUNT - 1);
}

// NotePhrase.holds: a sane, bounded value per note whatever the payload
// says — a missing hold is the default, an invalid one a flutter; never
// silence.
export function phraseHolds(count, raw = []) {
  const holds = [];
  for (let i = 0; i < count; i += 1) {
    const given = i < raw.length;
    const number = given && typeof raw[i] === 'number' && Number.isFinite(raw[i]);
    const held = !given ? HOLD_DEFAULT_MS : number ? Math.trunc(raw[i]) : -1;
    holds.push(clamp(held, HOLD_MIN_MS, HOLD_MAX_MS));
  }
  return holds;
}

// The sealed payload: as small as the thought, rhythm included.
export function encodePhrase(notes, holds) {
  return JSON.stringify({ n: notes, d: holds });
}

// Null for a poem's text (or a malformed payload — it then reads as
// silence, never an error).
export function parsePhrase(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('{')) return null;
  let decoded;
  try {
    decoded = JSON.parse(raw);
  } catch {
    return null;
  }
  if (decoded === null || typeof decoded !== 'object' || !Array.isArray(decoded.n)) return null;
  const notes = decoded.n.map((n) => (typeof n === 'number' ? Math.trunc(n) : -1));
  const valid = notes.length > 0 && notes.length <= PHRASE_MAX_NOTES && notes.every((n) => n >= 0 && n < NOTE_COUNT);
  if (!valid) return null;
  const rawHolds = Array.isArray(decoded.d) ? decoded.d : [];
  return { notes, holds: phraseHolds(notes.length, rawHolds) };
}

// In pentatonic steps: a third up, a fourth up, a third down, an octave
// either way — every one consonant by law (the Symphonie's own steps).
const CONSONANT_STEPS = Object.freeze([2, 3, -2, 5, -5]);

// A ghost's phrase: two to six notes that continue the song — the next
// phrase sets out from where the last one ended.
function ghostPhrase(random, previous) {
  const count = 2 + Math.floor(random.next() * 5);
  let note = previous === null ? 6 + Math.floor(random.next() * 8) : previous[previous.length - 1];
  const notes = [];
  const holds = [];
  for (let i = 0; i < count; i += 1) {
    note = clamp(note + CONSONANT_STEPS[Math.floor(random.next() * CONSONANT_STEPS.length)], 0, NOTE_COUNT - 1);
    notes.push(note);
    holds.push(180 + Math.floor(random.next() * 9) * 60);
  }
  return { notes, holds };
}

// ── The traveller's memory (artifact_memory.dart) ──────────────────────
// Device-local by contract: never a byte to the network. The read markers
// fade after a week; the reliquaire keeps seven objects, oldest first.

export function createArtifactMemory(storage, now = Date.now) {
  let readAt = {};
  let kept = [];
  let contributed = [];
  let closureTold = [];
  let loaded = false;

  function persist() {
    try {
      storage.setItem(
        MEMORY_KEY,
        JSON.stringify({ read: readAt, kept, contributed, closureTold }),
      );
    } catch {
      // Not kept — the page keeps remembering for the session.
    }
  }

  function load() {
    if (loaded) return;
    loaded = true;
    let raw = null;
    try {
      raw = storage.getItem(MEMORY_KEY);
    } catch {
      // Forbidden: nothing kept.
    }
    if (raw === null || raw === '') return;
    try {
      const data = JSON.parse(raw);
      if (data === null || typeof data !== 'object') return;
      const nowMs = now();
      const read = data.read !== null && typeof data.read === 'object' ? data.read : {};
      for (const id of Object.keys(read)) {
        const at = read[id];
        if (typeof at === 'number' && nowMs - at < READ_TTL_MS) readAt[id] = at;
      }
      kept = keptFrom(data.kept);
      contributed = listOf(data.contributed);
      closureTold = listOf(data.closureTold);
    } catch {
      // Corrupted: starting fresh.
    }
  }

  function listOf(value) {
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
  }

  function keptFrom(value) {
    if (!Array.isArray(value)) return [];
    const out = [];
    for (const item of value) {
      if (item === null || typeof item !== 'object' || typeof item.id !== 'string' || !Array.isArray(item.texts)) continue;
      out.push({
        id: item.id,
        kind: item.kind === 'vestige' ? 'vestige' : 'constellation',
        x: typeof item.x === 'number' ? item.x : 0.5,
        y: typeof item.y === 'number' ? item.y : 0.5,
        texts: item.texts.filter((text) => typeof text === 'string'),
        target: typeof item.target === 'number' ? Math.trunc(item.target) : 0,
        keptAt: typeof item.keptAt === 'number' ? item.keptAt : 0,
        curatedBy: typeof item.curatedBy === 'string' ? item.curatedBy : null,
      });
    }
    return out;
  }

  return {
    isRead(id) {
      load();
      return Object.prototype.hasOwnProperty.call(readAt, id);
    },
    markRead(id) {
      // First thing in a session, this is the load: nothing kept may be
      // overwritten by an empty hand.
      load();
      readAt[id] = now();
      persist();
    },
    // One line per stranger per corpse: the sky never again OFFERS
    // composition to hands that already gave.
    contributedTo(id) {
      load();
      return contributed.includes(id);
    },
    markContributed(id) {
      if (contributed.includes(id)) return;
      contributed.push(id);
      persist();
    },
    // Closures already TOLD: the sky whispers a closure ONCE.
    closureTold(id) {
      load();
      return closureTold.includes(id);
    },
    markClosureTold(id) {
      if (closureTold.includes(id)) return;
      closureTold.push(id);
      persist();
    },
    isKept(id) {
      load();
      return kept.some((item) => item.id === id);
    },
    keptById(id) {
      load();
      return kept.find((item) => item.id === id) ?? null;
    },
    kept() {
      load();
      return kept;
    },
    // Keeps an artifact in this sky. Over the limit, the oldest returns
    // to the sky — it is returned (null when nothing had to go).
    keep(artifact) {
      kept = kept.filter((item) => item.id !== artifact.id);
      let released = null;
      while (kept.length >= KEEP_LIMIT) released = kept.shift() ?? null;
      kept.push(artifact);
      persist();
      return released;
    },
  };
}

// ── The demo ether ─────────────────────────────────────────────────────

const DAY_MS = 24 * 3600 * 1000;
const SEEDER_GRACE_MS = 45 * 1000;
// The ghosts write slowly: the first line after half a minute, then one
// every 18–40 seconds — the rings close, never in a hurry.
const GHOST_FIRST_MS = 28 * 1000;
const GHOST_EVERY_MIN_MS = 18 * 1000;
const GHOST_EVERY_SPAN_MS = 22 * 1000;

// What the strangers wrote. Anonymous, short, in the product's own voice.
const GHOST_LINES = Object.freeze([
  'j\'ai laissé la porte ouverte au vent',
  'et le vent a pris ma place à table',
  'personne n\'a remarqué qu\'il manquait une chaise',
  'alors la lumière s\'est assise un moment',
  'dans la cuisine une horloge sans aiguilles',
  'comptait quand même les silences',
  'la ville rangeait ses ombres en cercles parfaits',
  'sous le trottoir une rivière se souvenait de la mer',
  'quelqu\'un avait écrit mon nom sur la vitre',
  'la buée l\'a effacé avant que je puisse le lire',
  'et la nuit est descendue comme un rideau qu\'on tire doucement',
  'les réverbères ont baissé la voix',
  'j\'ai marché jusqu\'au bout du quai',
  'le dernier train emportait des valises pleines d\'hiver',
  'dans ma poche une clef qui n\'ouvrait plus rien',
  'je l\'ai posée sur le rebord pour le premier passant',
  'la pluie a recommencé à écrire sur les carreaux',
  'chaque goutte était une lettre sans destinataire',
  'et le matin est revenu les mains vides',
  'le café fumait à côté d\'un livre refermé',
  'dehors les passants marchaient l\'ombre en avant',
  'j\'ai suivi la mienne un long moment',
  'elle m\'a conduit jusqu\'à un jardin sans clôture',
  'là, quelqu\'un avait semé des pierres en attendant des fleurs',
]);

function ringId(n) {
  return `c0ffee00-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

// Five rings, deterministic: a closed poem, one half written, a virgin
// one planted, a closed song, a song being played. Their seeds are chosen
// so that no two share a line of sight from the eye's opening stance.
function seedDemo(nowMs, random, occupied) {
  const song = [];
  let previous = null;
  for (let phrase = 0; phrase < 6; phrase += 1) {
    const made = ghostPhrase(random, previous);
    previous = made.notes;
    song.push(encodePhrase(made.notes, made.holds));
  }
  const specs = [
    {
      n: 1, kind: GENRES.POEM, ageDays: 9, target: 4, seed: { x: 0.22, y: 0.3 },
      lines: [
        'La mer est montée jusqu\'à ma fenêtre',
        'et y a posé une chaise vide',
        'quelqu\'un s\'est assis sans avoir de visage',
        'depuis, la maison respire plus lentement',
      ],
    },
    {
      n: 2, kind: GENRES.POEM, ageDays: 3, target: 6, seed: { x: 0.69, y: 0.57 },
      lines: [
        'Il y a une ville sous ma langue',
        'ses rues sonnent creux quand vient la nuit',
        'j\'y allume une fenêtre pour personne',
      ],
    },
    { n: 3, kind: GENRES.POEM, ageDays: 1, target: 5, seed: { x: 0.41, y: 0.79 }, lines: [] },
    { n: 4, kind: GENRES.MELODY, ageDays: 12, target: 4, seed: { x: 0.83, y: 0.24 }, lines: song.slice(0, 4) },
    { n: 5, kind: GENRES.MELODY, ageDays: 5, target: 5, seed: { x: 0.3, y: 0.04 }, lines: song.slice(4, 6) },
  ];
  return specs.map((spec) => {
    const at = resolveResting(spec.seed, occupied);
    occupied.push(at);
    const closed = spec.lines.length >= spec.target;
    const createdAt = nowMs - spec.ageDays * DAY_MS;
    return {
      id: ringId(spec.n),
      seed: spec.seed,
      at,
      state: closed ? 'CLOSED' : 'OPEN',
      kind: spec.kind,
      target: spec.target,
      lines: [...spec.lines],
      createdAt,
      closedAt: closed ? createdAt + DAY_MS : null,
      seededByMe: false,
    };
  });
}

let freshCounter = 0;
function freshRingId() {
  freshCounter += 1;
  return `d3ad0000-${Date.now().toString(16).padStart(8, '0')}-4000-8000-${freshCounter.toString(16).padStart(12, '0')}`;
}

// `occupied` are the anchors already taken by what rests (vestiges,
// artifacts): a ring never stacks on another body. `now` is the wall
// clock (createdAt counts in real time, not in the sky's).
export function createCorpseStore({ storage, occupied = [], now = Date.now }) {
  const memory = storage === null ? null : createArtifactMemory(storage, now);
  const rng = new StableRandom(20260103);
  const rings = seedDemo(now(), rng, occupied.slice());
  const held = new Set();
  // The hands that already flagged, per artifact (LocalConstellationRepository,
  // `_reported`) — parity with the one-report-per-hand PK (V3.51).
  const reports = createReportLedger();
  let version = 0;
  let lastSeedAt = -Infinity;
  let nextGhostAt = now() + GHOST_FIRST_MS;
  const ghostOrder = Array.from({ length: GHOST_LINES.length }, (_, i) => i);
  // Fisher–Yates in the stable LCG: the strangers never write twice the
  // same line in one session, and not in the page's own order.
  for (let i = ghostOrder.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [ghostOrder[i], ghostOrder[j]] = [ghostOrder[j], ghostOrder[i]];
  }
  let ghostCursor = 0;

  const ringById = (id) => rings.find((ring) => ring.id === id) ?? null;

  // What the sky shows: the rings, and the kept constellations whose
  // original left the ether (the reliquaire merges in, ember-marked).
  // Computed once per version — the sky asks at every frame.
  let shownCache = null;
  let shownVersion = -1;
  function shown() {
    if (shownCache !== null && shownVersion === version) return shownCache;
    const keptRings = memory === null
      ? []
      : memory
          .kept()
          .filter((item) => item.kind === 'constellation' && ringById(item.id) === null)
          .map((item) => ({
            id: item.id,
            seed: { x: item.x, y: item.y },
            at: resolveResting({ x: item.x, y: item.y }, rings.map((ring) => ring.at)),
            state: 'CLOSED',
            kind: phraseKind(item.texts),
            target: item.texts.length,
            lines: [...item.texts],
            createdAt: null,
            closedAt: null,
            seededByMe: false,
            reliquary: true,
          }));
    shownCache = [...rings, ...keptRings];
    shownVersion = version;
    return shownCache;
  }

  // A kept song is known like a live one: every line parses as a phrase.
  function phraseKind(texts) {
    return texts.length > 0 && texts.every((text) => parsePhrase(text) !== null) ? GENRES.MELODY : GENRES.POEM;
  }

  function addGhostLine(ring) {
    const isSong = ring.kind === GENRES.MELODY;
    if (isSong) {
      const last = ring.lines.length > 0 ? parsePhrase(ring.lines[ring.lines.length - 1]) : null;
      const made = ghostPhrase(rng, last === null ? null : last.notes);
      ring.lines.push(encodePhrase(made.notes, made.holds));
    } else {
      const line = GHOST_LINES[ghostOrder[ghostCursor % ghostOrder.length]];
      ghostCursor += 1;
      ring.lines.push(line);
    }
    if (ring.lines.length >= ring.target) {
      ring.state = 'CLOSED';
      ring.closedAt = now();
      return true;
    }
    return false;
  }

  const store = {
    memory,
    rings,

    get version() {
      return version;
    },

    shown,
    ringById,

    hold(id) {
      held.add(id);
    },

    release(id) {
      held.delete(id);
    },

    // LE SEMIS (corpse_screen.dart): the seed falls ±0.06 around the eye,
    // in serene real estate — never on the hole, the lanes, the beacon or
    // another ring. The seed guard's two refusals are the ether's own.
    seed({ x, y, kind = GENRES.POEM }) {
      const nowMs = now();
      if (nowMs - lastSeedAt < SEED_COOLDOWN_MS) throw new CorpseRefusal(REFUSAL.rateLimit);
      const mineOpen = rings.filter((ring) => ring.seededByMe && ring.state === 'OPEN').length;
      if (mineOpen >= SEED_CAP) throw new CorpseRefusal(REFUSAL.seedCap);
      // The wander and the measure come from the stable LCG — the
      // product's house style: a deterministic stream, nothing for a
      // security rule to mistrust. Neither is a secret: a ring's place
      // is on the sky for all to see.
      const at = resolveResting(
        { x: clamp(x + (rng.next() - 0.5) * 0.12, -0.55, 1.55), y: clamp(y + (rng.next() - 0.5) * 0.12, -0.55, 1.55) },
        rings.map((ring) => ring.at),
      );
      lastSeedAt = nowMs;
      const ring = {
        id: freshRingId(),
        seed: at,
        at,
        state: 'OPEN',
        kind,
        target: 4 + Math.floor(rng.next() * 4),
        lines: [],
        createdAt: nowMs,
        closedAt: null,
        seededByMe: true,
      };
      rings.push(ring);
      version += 1;
      return ring;
    },

    // The classic rule: one CONTINUES — the tail of the poem shows
    // itself before the line is given, never the whole.
    peek(id) {
      const ring = ringById(id);
      if (ring === null) throw new CorpseRefusal(REFUSAL.notFound);
      if (ring.lines.length === 0) return null;
      return { number: ring.lines.length, text: ring.lines[ring.lines.length - 1] };
    },

    contribute(id, payload) {
      const ring = ringById(id);
      if (ring === null) throw new CorpseRefusal(REFUSAL.notFound);
      if (ring.state !== 'OPEN') throw new CorpseRefusal(REFUSAL.closed);
      if (memory !== null && memory.contributedTo(id)) throw new CorpseRefusal(REFUSAL.alreadyContributed);
      if (typeof payload !== 'string' || payload.length < 1 || payload.length > 2000) {
        throw new CorpseRefusal(REFUSAL.invalidLength);
      }
      ring.lines.push(payload);
      const closed = ring.lines.length >= ring.target;
      if (closed) {
        ring.state = 'CLOSED';
        ring.closedAt = now();
      }
      if (memory !== null) memory.markContributed(id);
      version += 1;
      return { count: ring.lines.length, closed };
    },

    // An artifact: finished poems are read whole, by anyone, as many
    // times as the sky passes by — nothing is consumed.
    read(id) {
      const ring = shown().find((item) => item.id === id);
      if (ring === null || ring.state !== 'CLOSED' || ring.lines.length === 0) return null;
      return ring.lines.map((text, index) => ({ number: index + 1, text }));
    },

    // LE GARDER DANS MON CIEL (artifact_memory.dart): the reliquaire.
    // Returns the object the limit sent back to the sky, if any.
    keep(artifact) {
      const released = memory === null ? null : memory.keep(artifact);
      version += 1;
      return released;
    },

    // SIGNALER CE POÈME (V3.51): only a CLOSED artifact is readable,
    // only a readable thing can be judged. One demo device, one hand: a
    // second report is "already flagged". Returns whether it was recorded.
    report(id) {
      const ring = ringById(id);
      if (ring === null) throw new CorpseRefusal(REFUSAL.notFound);
      if (ring.state !== 'CLOSED' || ring.lines.length === 0) throw new CorpseRefusal(REFUSAL.invalidState);
      return reports.file(id);
    },

    // A kept relic re-read from the reliquaire is a private memory:
    // nothing to report, nothing the guardian could reach.
    reportable(id) {
      return ringById(id) !== null;
    },

    // The ether's clock: the purge, and the ghosts. Returns what changed
    // — the sky redraws, the page whispers — and bumps the version.
    tick() {
      const nowMs = now();
      const events = [];
      let changed = false;
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const ring = rings[i];
        if (ring.state === 'OPEN' && nowMs - ring.createdAt > OPEN_TTL_MS) {
          rings.splice(i, 1);
          events.push({ type: 'forgotten', id: ring.id });
          changed = true;
        }
      }
      if (nowMs >= nextGhostAt) {
        nextGhostAt = nowMs + GHOST_EVERY_MIN_MS + rng.next() * GHOST_EVERY_SPAN_MS;
        // A ring just sown by this hand keeps its first line for it: the
        // ghosts give the seeder a moment — and never write over an open
        // sheet, where the tail shown would no longer be the last.
        const open = rings.filter((ring) => {
          if (ring.state !== 'OPEN' || held.has(ring.id)) return false;
          return !(ring.seededByMe && nowMs - ring.createdAt < SEEDER_GRACE_MS);
        });
        if (open.length > 0) {
          const ring = open[Math.floor(rng.next() * open.length)];
          const closed = addGhostLine(ring);
          events.push({ type: 'line', ring, closed });
          changed = true;
        }
      }
      if (changed) version += 1;
      return events;
    },
  };
  return store;
}
