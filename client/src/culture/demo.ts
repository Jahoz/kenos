// The demo's constellations (constellation_repository.dart,
// LocalConstellationRepository — and the proof's choir of ghosts):
// without credentials the rings live in this page's memory, with the
// backend's exact semantics (ADR-005). A line is sealed before it is
// kept and opened on the device at the peek and the reading, as the
// ether would carry it; the seed guard keeps its two refusals; a second
// line from one hand is refused; a ring closes by itself at its target,
// and the ether forgets it — open after a week, closed after a moon. A
// small choir of ghosts writes so the rings may close: nothing leaves
// the page. LE SALON (20260905_constellation_salon,
// 20260917090000_salon_reseed): a ring may be born behind a key — hidden
// from the map while open, its key demanded at the peek and the line,
// cut again while nobody wrote; no ghost drifts into a salon by chance.
//
// The product's own demo has no rings at all (the feature sleeps there):
// this one seeds five, at every state a traveller can meet.

import { PENTATONIC } from '../audio/audio';
import { randomBytes } from '../ether/bytes';
import { openOrNull, seal, type SealedEchoContent } from '../ether/seal';
import { StableRandom, type Vec2 } from '../sky/laws';
import type { ReportReason } from '../guards/report';
import { GENRES, encodePhrase, parsePhrase, type Genre, type ParsedPhrase, type RingState } from './corpse';
import type { ContributeInput, ContributeResult, ConstellationRepository, CorpseLine, SeededConstellation, SeedInput } from './repository';
import type { ConstellationMeta } from './wire';
import {
  CLOSED_TTL_MS,
  FETCH_LIMIT,
  FETCH_WINDOW_MS,
  OPEN_TTL_MS,
  READ_DAY_QUOTA,
  REPORT_DAY_CAP,
  SEED_CAP,
  SEED_COOLDOWN_MS,
  SEED_EXTENT,
  SEALED_MAX_CHARS,
  SEALED_MIN_CHARS,
  TARGET_MAX,
  TARGET_MIN,
  CorpseRefusal,
} from './wire';

const DAY_MS = 24 * 3600 * 1000;
// The ghosts write slowly: the first line after half a minute, then one
// every 18–40 seconds — the rings close, never in a hurry. A ring just
// sown by this hand keeps its first line for it: the ghosts give the
// seeder a moment — and never write over an open sheet, where the tail
// shown would no longer be the last.
const GHOST_FIRST_MS = 28 * 1000;
const GHOST_EVERY_MIN_MS = 18 * 1000;
const GHOST_EVERY_SPAN_MS = 22 * 1000;
const SEEDER_GRACE_MS = 45 * 1000;
const NOTE_COUNT = PENTATONIC.length;

// What the strangers wrote. Anonymous, short, in the product's own voice.
const GHOST_LINES: readonly string[] = Object.freeze([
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

// In pentatonic steps: a third up, a fourth up, a third down, an octave
// either way — every one consonant by law (the Symphonie's own steps).
const CONSONANT_STEPS: readonly number[] = Object.freeze([2, 3, -2, 5, -5]);

// A ring as the demo ether holds it: its lines sealed, as the real one
// keeps them — the ether never sees a line in clear, not even this one.
// LE SALON: a ring born behind a door carries its key (16 bytes hex, as
// seed_constellation mints it — the shape the link carries); null = a
// public ring. Open, it does not exist on the map.
interface DemoRing {
  readonly id: string;
  readonly seed: Vec2;
  readonly kind: Genre;
  readonly target: number;
  readonly createdAt: number;
  readonly seededByMe: boolean;
  readonly curatedBy: string | null;
  readonly lines: SealedEchoContent[];
  inviteToken: string | null;
  state: RingState;
  closedAt: number | null;
}

// What the ether's clock says changed: a ring the purge forgot, or a
// ghost's line given (closed: the ring just shut itself).
export type CorpseEvent =
  | { readonly type: 'forgotten'; readonly id: string }
  | { readonly type: 'line'; readonly id: string; readonly closed: boolean };

export interface DemoConstellationOptions {
  readonly now?: () => number;
  // The latency the real ether pays; none by default — the Dart's demo
  // answers at once.
  readonly latencyMs?: number;
  // The demo's five rings (a closed poem, one half written, a virgin one
  // planted, a closed song, a song being played).
  readonly demoSeeds?: boolean;
  // Whether the page holds a ring's sheet: the ghosts keep away from it.
  readonly held?: (id: string) => boolean;
  // The SQL's random(): the target a seed draws.
  readonly random?: () => number;
}

function uuid(): string {
  const bytes = randomBytes(16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function ringId(n: number): string {
  return `c0ffee00-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

// A door's key, as seed_constellation cuts it: sixteen random bytes, hex
// for the URL — the shape the link in circulation carries (`/#/c/<32 hex>`).
function doorKey(): string {
  return [...randomBytes(16)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// A ghost's phrase: two to six notes that continue the song — the next
// phrase sets out from where the last one ended.
function ghostPhrase(random: StableRandom, previous: number[] | null, noteCount: number): ParsedPhrase {
  const count = 2 + Math.floor(random.next() * 5);
  let note = previous === null ? 6 + Math.floor(random.next() * 8) : previous[previous.length - 1]!;
  const notes: number[] = [];
  const holds: number[] = [];
  for (let i = 0; i < count; i += 1) {
    note = Math.max(0, Math.min(noteCount - 1, note + CONSONANT_STEPS[Math.floor(random.next() * CONSONANT_STEPS.length)]!));
    notes.push(note);
    holds.push(180 + Math.floor(random.next() * 9) * 60);
  }
  return { notes, holds };
}

// Five rings, deterministic: a closed poem, one half written, a virgin
// one planted, a closed song, a song being played.
interface SeedSpec {
  readonly n: number;
  readonly kind: Genre;
  readonly ageDays: number;
  readonly target: number;
  readonly seed: Vec2;
  readonly lines: readonly string[];
}

function seedSpecs(random: StableRandom): SeedSpec[] {
  const song: string[] = [];
  let previous: number[] | null = null;
  for (let phrase = 0; phrase < 6; phrase += 1) {
    const made = ghostPhrase(random, previous, NOTE_COUNT);
    previous = made.notes;
    song.push(encodePhrase(made.notes, made.holds));
  }
  return [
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
}

export class DemoConstellations implements ConstellationRepository {
  private readonly now: () => number;
  private readonly latencyMs: number;
  private readonly random: () => number;
  private readonly held: (id: string) => boolean;
  private readonly rng = new StableRandom(20260103);
  private readonly rings: DemoRing[] = [];
  // The hand that writes from this page: one line per ring, one report
  // per ring (the PKs (constellation_id, contributor_id) and
  // (constellation_id, reporter_id)).
  private readonly contributed = new Set<string>();
  private readonly reported = new Map<string, number>();
  private readonly readRings = new Set<string>();
  private readonly readAt: number[] = [];
  private readonly ghostOrder: number[] = Array.from({ length: GHOST_LINES.length }, (_, i) => i);
  // The salons whose link left this device: their guests may come.
  private readonly guestsInvited = new Set<string>();
  private ghostCursor = 0;
  private nextGhostAt: number;

  private constructor(options: DemoConstellationOptions, nowMs: number) {
    this.now = options.now ?? (() => Date.now());
    this.latencyMs = options.latencyMs ?? 0;
    this.random = options.random ?? Math.random;
    this.held = options.held ?? (() => false);
    this.nextGhostAt = nowMs + GHOST_FIRST_MS;
    // Fisher–Yates in the stable LCG: the strangers never write twice the
    // same line in one session, and not in the page's own order.
    for (let i = this.ghostOrder.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rng.next() * (i + 1));
      [this.ghostOrder[i], this.ghostOrder[j]] = [this.ghostOrder[j]!, this.ghostOrder[i]!];
    }
  }

  /** Opens the demo ether: its five rings sealed before the first gaze. */
  static async open(options: DemoConstellationOptions = {}): Promise<DemoConstellations> {
    const nowMs = options.now?.() ?? Date.now();
    const ether = new DemoConstellations(options, nowMs);
    if (options.demoSeeds ?? true) {
      const specs = seedSpecs(new StableRandom(20260103));
      for (const spec of specs) {
        ether.rings.push({
          id: ringId(spec.n),
          seed: spec.seed,
          kind: spec.kind,
          target: spec.target,
          createdAt: nowMs - spec.ageDays * DAY_MS,
          seededByMe: false,
          curatedBy: null,
          lines: await Promise.all(spec.lines.map((line) => seal(line))),
          inviteToken: null,
          state: spec.lines.length >= spec.target ? 'CLOSED' : 'OPEN',
          closedAt: spec.lines.length >= spec.target ? nowMs - (spec.ageDays - 1) * DAY_MS : null,
        });
      }
    }
    return ether;
  }

  private wait(): Promise<void> {
    if (this.latencyMs <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      setTimeout(resolve, this.latencyMs);
    });
  }

  private metaOf(ring: DemoRing): ConstellationMeta {
    return {
      id: ring.id,
      seed: ring.seed,
      state: ring.state,
      lineCount: ring.lines.length,
      target: ring.target,
      kind: ring.kind,
      curatedBy: ring.curatedBy,
      createdAt: ring.createdAt,
    };
  }

  private byId(id: string): DemoRing | null {
    return this.rings.find((ring) => ring.id === id) ?? null;
  }

  // The last line of a ring, opened on this device — what the ether
  // hands back with its key, exactly once, for the one who continues it.
  private async tailOf(ring: DemoRing): Promise<CorpseLine | null> {
    const last = ring.lines[ring.lines.length - 1];
    if (last === undefined) return null;
    const clear = await openOrNull(last.keyB64, last.payloadB64);
    return clear === null ? null : { number: 0, text: clear };
  }

  // The demo has no cross-device truth: this hand's own set is the ether.
  async hasContributed(id: string): Promise<boolean> {
    await this.wait();
    return this.contributed.has(id);
  }

  // seed_constellation, then the seed guard's trigger — in the SQL's order.
  // Invited = LE SALON: the ring is born behind a door, and the key crosses
  // the wire exactly once, to the sower (p_invited).
  async seed({ x, y, kind = GENRES.POEM, invited = false }: SeedInput): Promise<SeededConstellation> {
    await this.wait();
    const nowMs = this.now();
    if (x < SEED_EXTENT.min || x > SEED_EXTENT.max || y < SEED_EXTENT.min || y > SEED_EXTENT.max) throw new CorpseRefusal('invalidCoords');
    if (kind !== GENRES.POEM && kind !== GENRES.MELODY) throw new CorpseRefusal('invalidKind');
    // The function's own cadence: a line this hand gave to a ring born
    // less than two minutes ago.
    const fresh = (ring: DemoRing): boolean => ring.createdAt > nowMs - SEED_COOLDOWN_MS;
    if (this.rings.some((ring) => fresh(ring) && this.contributed.has(ring.id))) throw new CorpseRefusal('rateLimit');
    // The trigger's: every seed the hand actually dropped, and its cap.
    if (this.rings.some((ring) => ring.seededByMe && fresh(ring))) throw new CorpseRefusal('rateLimit');
    if (this.rings.filter((ring) => ring.seededByMe && ring.state === 'OPEN').length >= SEED_CAP) throw new CorpseRefusal('seedCap');
    const ring: DemoRing = {
      id: uuid(),
      seed: { x, y },
      kind,
      target: TARGET_MIN + Math.floor(this.random() * (TARGET_MAX - TARGET_MIN + 1)),
      createdAt: nowMs,
      seededByMe: true,
      curatedBy: null,
      lines: [],
      inviteToken: invited ? doorKey() : null,
      state: 'OPEN',
      closedAt: null,
    };
    this.rings.push(ring);
    return { meta: this.metaOf(ring), inviteToken: ring.inviteToken };
  }

  // The door guards the writing (contribute_line): the token check lives
  // inside the locked read — a missing key and a wrong one raise the SAME
  // error, the door says nothing about what is behind it.
  private refusesKey(ring: DemoRing, inviteToken: string | undefined): boolean {
    return ring.inviteToken !== null && (inviteToken === undefined || inviteToken === '' || inviteToken !== ring.inviteToken);
  }

  async contribute({ id, text, inviteToken }: ContributeInput): Promise<ContributeResult> {
    // The line is sealed on-device like an echo: the ether's length
    // bounds are the SEALED payload's.
    const sealed = await seal(text);
    await this.wait();
    const nowMs = this.now();
    if (sealed.payloadB64.length < SEALED_MIN_CHARS || sealed.payloadB64.length > SEALED_MAX_CHARS) throw new CorpseRefusal('invalidLength');
    const ring = this.byId(id);
    if (ring === null) throw new CorpseRefusal('notFound');
    if (ring.state !== 'OPEN') throw new CorpseRefusal('closed');
    if (this.refusesKey(ring, inviteToken)) throw new CorpseRefusal('inviteUnknown');
    const previous = await this.tailOf(ring);
    // One line per stranger: the primary key makes the second
    // contribution a violation the ether translates.
    if (this.contributed.has(id)) throw new CorpseRefusal('alreadyContributed');
    this.contributed.add(id);
    ring.lines.push(sealed);
    const count = ring.lines.length;
    // Auto-close at the target: the corpse is complete.
    if (count >= ring.target) {
      ring.state = 'CLOSED';
      ring.closedAt = nowMs;
    }
    return { count, previous };
  }

  async peekPrevious(id: string, inviteToken?: string): Promise<CorpseLine | null> {
    await this.wait();
    const ring = this.byId(id);
    if (ring === null) throw new CorpseRefusal('notFound');
    if (ring.state !== 'OPEN') throw new CorpseRefusal('closed');
    if (this.refusesKey(ring, inviteToken)) throw new CorpseRefusal('inviteUnknown');
    return this.tailOf(ring);
  }

  // fetch_constellations: parity with the ether — an open salon does not
  // exist on the map; closed, it joins the sky like any artifact.
  async fetchVisible(): Promise<readonly ConstellationMeta[]> {
    await this.wait();
    const nowMs = this.now();
    return this.rings
      .filter((ring) => ring.createdAt > nowMs - FETCH_WINDOW_MS && (ring.inviteToken === null || ring.state === 'CLOSED'))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, FETCH_LIMIT)
      .map((ring) => this.metaOf(ring));
  }

  // fetch_invited_constellation: the key resolves the ring's metadata,
  // blind as the map. A token out of the ether's bounds and a key the
  // door does not know raise the same word.
  async fetchInvited(token: string): Promise<ConstellationMeta> {
    await this.wait();
    if (token.length < 16 || token.length > 128) throw new CorpseRefusal('inviteUnknown');
    const ring = this.rings.find((candidate) => candidate.inviteToken === token);
    if (ring === undefined) throw new CorpseRefusal('inviteUnknown');
    return this.metaOf(ring);
  }

  // reseed_salon_key (20260917090000): the sower cuts a fresh key for an
  // OPEN, UNTOUCHED door. Absent, public and not-this-hand's rings all
  // answer KENOS_NOT_FOUND — the door's silence; a closed ring keeps its
  // last key; one line and the door is locked forever. The ring's
  // seven-day life is untouched.
  async reseedKey(id: string): Promise<string> {
    await this.wait();
    const ring = this.byId(id);
    if (ring === null || ring.inviteToken === null || !ring.seededByMe) throw new CorpseRefusal('notFound');
    if (ring.state !== 'OPEN') throw new CorpseRefusal('closed');
    if (ring.lines.length > 0) throw new CorpseRefusal('linesExist');
    const fresh = doorKey();
    ring.inviteToken = fresh;
    return fresh;
  }

  // Every refusal reads as "no reading" — never an error surface, as the
  // Dart's read(): unknown, still open, or the day's measure spent.
  async read(id: string): Promise<readonly CorpseLine[] | null> {
    await this.wait();
    const ring = this.byId(id);
    if (ring === null || ring.state !== 'CLOSED') return null;
    const nowMs = this.now();
    const today = Math.floor(nowMs / DAY_MS);
    const readToday = this.readAt.filter((at) => Math.floor(at / DAY_MS) === today).length;
    if (!this.readRings.has(id) && readToday >= READ_DAY_QUOTA) return null;
    const lines: CorpseLine[] = [];
    for (const [index, line] of ring.lines.entries()) {
      // A line that fails to open reads as silence — never an error.
      lines.push({ number: index + 1, text: (await openOrNull(line.keyB64, line.payloadB64)) ?? '' });
    }
    if (!this.readRings.has(id)) {
      this.readRings.add(id);
      this.readAt.push(nowMs);
    }
    return lines;
  }

  async report(id: string, reason: ReportReason): Promise<boolean> {
    await this.wait();
    if (!['INAPPROPRIATE', 'SPAM', 'DANGER', 'OTHER'].includes(reason)) throw new CorpseRefusal('invalidReportReason');
    const ring = this.byId(id);
    if (ring === null) throw new CorpseRefusal('notFound');
    // Only a CLOSED artifact is readable, only a readable thing can be judged.
    if (ring.state !== 'CLOSED') throw new CorpseRefusal('invalidState');
    const nowMs = this.now();
    for (const [reported, at] of this.reported) {
      if (nowMs - at > DAY_MS) this.reported.delete(reported);
    }
    // The guardian's list is not a billboard either: ten flags a day per
    // hand is a concerned sky, more is a storm.
    if (this.reported.size >= REPORT_DAY_CAP) throw new CorpseRefusal('rateLimit');
    if (this.reported.has(id)) return false;
    this.reported.set(id, nowMs);
    return true;
  }

  // LE SALON, the demo's guests: the link left this device (« J'AI
  // PARTAGÉ ») — from here on the strangers it reached may knock. On the
  // real ether they are the people the sower chose; here the choir plays
  // them, at the ghosts' own pace, behind the door.
  inviteGuests(id: string): void {
    this.guestsInvited.add(id);
  }

  // Whether the ether's clock owes a change this frame: a purge, a ghost.
  dueNow(): boolean {
    const nowMs = this.now();
    return nowMs >= this.nextGhostAt || this.rings.some((ring) => this.expired(ring, nowMs));
  }

  private expired(ring: DemoRing, nowMs: number): boolean {
    if (ring.state === 'OPEN') return nowMs - ring.createdAt > OPEN_TTL_MS;
    return ring.closedAt !== null && nowMs - ring.closedAt > CLOSED_TTL_MS;
  }

  // The ether's clock: the purge (kenos_purge), and the ghosts. Returns
  // what changed — the sky redraws, the page whispers.
  async tick(): Promise<CorpseEvent[]> {
    const nowMs = this.now();
    const events: CorpseEvent[] = [];
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const ring = this.rings[i];
      if (ring === undefined || !this.expired(ring, nowMs)) continue;
      this.rings.splice(i, 1);
      events.push({ type: 'forgotten', id: ring.id });
    }
    if (nowMs >= this.nextGhostAt) {
      this.nextGhostAt = nowMs + GHOST_EVERY_MIN_MS + this.rng.next() * GHOST_EVERY_SPAN_MS;
      // A salon is behind its door: nobody drifts into it by chance — the
      // guests come once its link left the device (inviteGuests).
      const open = this.rings.filter((ring) => {
        if (ring.state !== 'OPEN' || this.held(ring.id)) return false;
        if (ring.inviteToken !== null && !this.guestsInvited.has(ring.id)) return false;
        return !(ring.seededByMe && nowMs - ring.createdAt < SEEDER_GRACE_MS);
      });
      const ring = open[Math.floor(this.rng.next() * open.length)];
      if (ring !== undefined) {
        // A ghost writes blind too: it continues the tail it alone is shown.
        const last = ring.lines[ring.lines.length - 1];
        const previous = ring.kind === GENRES.MELODY && last !== undefined ? (await openOrNull(last.keyB64, last.payloadB64)) : null;
        const parsed = previous === null ? null : parsePhrase(previous);
        const text = ring.kind === GENRES.MELODY
          ? encode(ghostPhrase(this.rng, parsed === null ? null : parsed.notes, NOTE_COUNT))
          : GHOST_LINES[this.ghostOrder[this.ghostCursor % this.ghostOrder.length]!]!;
        this.ghostCursor += 1;
        ring.lines.push(await seal(text));
        const closed = ring.lines.length >= ring.target;
        if (closed) {
          ring.state = 'CLOSED';
          ring.closedAt = this.now();
        }
        events.push({ type: 'line', id: ring.id, closed });
      }
    }
    return events;
  }
}

function encode(phrase: ParsedPhrase): string {
  return encodePhrase(phrase.notes, phrase.holds);
}

export async function createDemoConstellations(options: DemoConstellationOptions = {}): Promise<DemoConstellations> {
  return DemoConstellations.open(options);
}
