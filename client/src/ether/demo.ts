// The demo ether, mirrored from lib/features/echo/data/local_echo_repository.dart
// (seeding law, volumes, depths, comet rate) plus the culture the app
// bundles (assets/vestiges.json) and three credited poems from the
// product's own artifact backlog. Deterministic: same seed, same sky.
// The proof seals nothing — texts live in clear here and only ever open
// for the single reader, as in the product's demo mode.

import { THEMES, type EchoTheme, type ThemeWire } from '../sky/tokens';
import { StableRandom, launchCoords, resolveResting, type Vec2 } from '../sky/laws';
import type { Echo, EchoMedia, Vestige } from './echo';
import type { Excerpt } from './excerpt';

// The product's own curated confidences (the first twelve feed the crowd).
const SEEDS: readonly (readonly [string, ThemeWire])[] = Object.freeze([
  ['Je souris toute la journée puis je pleure dans le métro.', 'INDIGO'],
  ['Je n’ai jamais osé dire que ce travail m’épuisait.', 'TEAL'],
  ['J’ai peur du silence, parce que j’y entends tout ce que je fuis.', 'LUMEN'],
  ['Je fais semblant depuis si longtemps que je ne sais plus qui je suis.', 'INDIGO'],
  ['Je voudrais disparaître quelques semaines, sans prévenir personne.', 'TEAL'],
  ['Je n’ai jamais dit à mon père à quel point j’étais fier de lui.', 'LUMEN'],
  ['Parfois je regarde les inconnus et je me demande qui les serre dans ses bras.', 'INDIGO'],
  ['Je répète mes conversations du soir avant de m’endormir.', 'TEAL'],
  ['J’ai l’impression de réussir ma vie et de rater la mienne.', 'LUMEN'],
  ['Le vide me terrifie, et pourtant c’est là que je respire.', 'INDIGO'],
  ['Je porte un secret si lourd que mon dos en courbe.', 'TEAL'],
  ['Personne ne sait que j’ai failli tout arrêter, l’an dernier.', 'LUMEN'],
]);

// local_echo_repository.dart: the demo ether's volume.
const CURATED_COUNT = 14;
const CROWD_COUNT = 106;
const MEMORY_MOON_MINUTES = 60 * 24 * 30;

// The product's cadence: one echo every twenty seconds (launch_echo).
export const LAUNCH_CADENCE_MS = 20000;
export const ECHO_MAX_CHARS = 280;
export const TRACE_MAX_CHARS = 140;

// A vestige shard as bundled, before it gains its resting place.
export interface VestigeShard {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly source: string;
  readonly x: number;
  readonly y: number;
}

// assets/vestiges.json — the twelve shards the app bundles, at their
// bundled positions. Re-lisible: culture never burns.
export const VESTIGES: readonly VestigeShard[] = Object.freeze([
  { id: 'v001', kind: 'CITATION', text: 'Tu es fait pour te vider, comme le ciel se vide de ses nuages.', source: 'après Rilke', x: 0.7857, y: 0.7329 },
  { id: 'v002', kind: 'ÉTYMOLOGIE', text: 'KÉNOSE — du grec kenôsis, « vidange, dépouillement ». S\'empty de soi-même pour faire place.', source: 'grec ancien', x: 0.3991, y: 0.6935 },
  { id: 'v003', kind: 'CITATION', text: 'Le silence est un ami qui ne trahit jamais.', source: 'Confucius', x: 0.777, y: 0.95 },
  { id: 'v004', kind: 'ÉTYMOLOGIE', text: 'DÉRIVE — du latin derivare, « détourner de sa source ». Perdre sa source pour trouver son cours.', source: 'latin', x: 0.1499, y: 0.8295 },
  { id: 'v005', kind: 'CITATION', text: 'Ce que nous appelons le vide est plein de ce que nous ne savons pas nommer.', source: 'après Bachelard', x: 0.5812, y: 0.8692 },
  { id: 'v006', kind: 'HAÏKU', text: 'dans le grand silence\nune pensée confiée —\nla neige tombe seule', source: 'haïku', x: 0.7218, y: 0.574 },
  { id: 'v007', kind: 'ÉTYMOLOGIE', text: 'VACANCE — du latin vacare, « être vide ». Le vide comme disponibilité, pas comme manque.', source: 'latin', x: 0.4463, y: 0.95 },
  { id: 'v008', kind: 'CITATION', text: 'Personne n’a jamais noyé ses soucis en les gardant pour soi.', source: 'proverbe', x: 0.8864, y: 0.7981 },
  { id: 'v009', kind: 'HISTOIRE', text: 'Les bouteilles à la mer existent depuis le VIe siècle. Le plus long voyage connu : 92 ans avant d’être trouvé.', source: 'histoire', x: 0.3302, y: 0.848 },
  { id: 'v010', kind: 'CITATION', text: 'On ne se libère pas de ce qu’on garde. On se libère de ce qu’on donne.', source: 'anonyme', x: 0.6358, y: 0.708 },
  { id: 'v011', kind: 'ÉTYMOLOGIE', text: 'SILENCE — du latin silere, « se taire ». Ce qui reste quand le bruit a dit tout ce qu’il savait.', source: 'latin', x: 0.0902, y: 0.9068 },
  { id: 'v012', kind: 'HAÏKU', text: 'le vide respire\nentre deux confidences —\nl’étoile attend son heure', source: 'haïku', x: 0.6117, y: 0.95 },
]);

// supabase/snippets/artifact_backlog.sql — three credited, public-domain
// poems the product curates into CLOSED constellations. The Vestiges law
// holds: real fragments, credited, never fabricated confidences.
export interface ArtifactPoem {
  readonly poet: string;
  readonly title: string;
  readonly note: string;
  readonly seed: Vec2;
  readonly lines: readonly string[];
}

// A poem seeded into the sky: it gains an id and its resting place.
export interface Artifact extends ArtifactPoem {
  readonly id: string;
  readonly at: Vec2;
}

export const ARTIFACTS: readonly ArtifactPoem[] = Object.freeze([
  {
    poet: 'VICTOR HUGO',
    title: 'Demain, dès l’aube',
    note: 'Les Contemplations, 1856',
    seed: { x: 0.24, y: 0.3 },
    lines: [
      'Demain, dès l’aube, à l’heure où blanchit la campagne,',
      'Je partirai. Vois-tu, je sais que tu m’attends.',
      'J’irai par la forêt, j’irai par la montagne.',
      'Je ne puis demeurer loin de toi plus longtemps.',
    ],
  },
  {
    poet: 'PAUL VERLAINE',
    title: 'Le ciel est, par-dessus le toit…',
    note: 'Sagesse, 1880',
    seed: { x: 0.86, y: 0.42 },
    lines: [
      'Le ciel est, par-dessus le toit,',
      'Si bleu, si calme !',
      'Un arbre, par-dessus le toit,',
      'Berce sa palme.',
    ],
  },
  {
    poet: 'PAUL VERLAINE',
    title: 'La lune blanche…',
    note: 'La Bonne Chanson, 1870',
    seed: { x: 0.4, y: 0.86 },
    lines: ['La lune blanche', 'Luit dans les bois ;', 'De chaque branche', 'Part une voix', 'Sous la ramée.'],
  },
]);

// local_echo_repository.dart: _demoTraces — not every stranger leaves a
// trace; silence is also an answer. The last one is the POC's own: a
// line that carries weight, so the author's quiet door under the trace
// (reception_sheet.dart, V3.88) can be met — in the product's demo pool,
// every trace is light and the door never stands.
export const DEMO_TRACES: readonly string[] = Object.freeze([
  'Reçu. Respiré. Merci.',
  'Tu n’es pas seul dans le noir.',
  'Ça m’a fait du bien de lire ça.',
  'Je te vois. Ça va aller.',
  'Ton écho a trouvé quelqu’un ce soir.',
  'Lu deux fois. Brûlé une seule.',
  'J’aurais voulu l’écrire moi-même.',
  'Garde le cap. Je le garde avec toi.',
  'Moi aussi j’ai eu envie d’en finir, un hiver. Le printemps est revenu quand même.',
]);

function uuidFrom(rng: StableRandom): string {
  const bytes = Array.from({ length: 16 }, () => Math.floor(rng.next() * 256));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// An identity for a thought launched from THIS device. Scenery, never a
// secret: the real ether hands out UUIDs server-side.
function freshId(): string {
  return uuidFrom(new StableRandom(Date.now()));
}

// What travelled with the demo's confidences: the two cultural doors the
// product's own demo seeds (local_echo_repository.dart), and a few
// shores' names on the first crowd — scenery, so the reader's veil,
// fragment and door have something to open before any backend.
const DEMO_DOORS: Readonly<Record<number, Excerpt>> = Object.freeze({
  0: Object.freeze({ kind: 'song', id: '4cOdK2wGLETKBW3PvgPWqT', startSeconds: 0 }),
  1: Object.freeze({ kind: 'video', id: 'jfKfPfyJRdk', startSeconds: 0 }),
});
const DEMO_DOOR_CYCLES = 3;
const DEMO_ORIGINS: Readonly<Record<number, string>> = Object.freeze({
  2: 'France · Hauts-de-France · Calais',
  3: 'Belgique · Bruxelles · Bruxelles',
  5: 'Suisse · Genève · Genève',
  8: 'Canada · Québec · Montréal',
  11: 'France · Provence-Alpes-Côte d\u2019Azur · Marseille',
});

// The seeded ether: the echoes, the culture at rest, the closed poems.
export interface DemoEther {
  readonly echoes: Echo[];
  readonly vestiges: Vestige[];
  readonly artifacts: Artifact[];
}

// `scenery` — { image, audio }, drawn at load by media.js when it can:
// one confidence carries each.
export function buildDemoEther(nowMs: number, seed = 7, scenery: { readonly image?: EchoMedia | null; readonly audio?: EchoMedia | null } = {}): DemoEther {
  const rng = new StableRandom(seed);
  const crowd: (readonly [string, ThemeWire])[] = [];
  for (let n = 0; n < CURATED_COUNT + CROWD_COUNT; n += 1) {
    crowd.push(SEEDS[n % SEEDS.length]!);
  }
  const echoes: Echo[] = crowd.map(([text, wire], n) => {
    const theme = THEMES[wire];
    const createdAt = nowMs - Math.floor(rng.next() * MEMORY_MOON_MINUTES) * 60000;
    const born = launchCoords(theme.planetIndex, createdAt, () => rng.next());
    const comet = rng.next() < 0.18;
    const seedIndex = n % SEEDS.length;
    const door = DEMO_DOORS[seedIndex];
    const doorOrigin = DEMO_ORIGINS[seedIndex];
    return {
      id: uuidFrom(rng),
      text,
      theme,
      createdAt,
      coordX: born.x,
      coordY: born.y,
      coordZ: 0.15 + rng.next() * 0.75,
      momentum: comet ? 1 + Math.floor(rng.next() * 3) : 0,
      parentId: null,
      isMine: false,
      excerpt: n < SEEDS.length * DEMO_DOOR_CYCLES && door ? door : null,
      origin: n < SEEDS.length && doorOrigin ? doorOrigin : '',
      media: n === 4 && scenery.image ? scenery.image : n === 6 && scenery.audio ? scenery.audio : null,
    };
  });

  const vestiges: Vestige[] = VESTIGES.map((shard) => ({ ...shard, at: { x: shard.x, y: shard.y } }));

  // Artifacts REST: outside the hole, off the lanes, never stacked.
  const occupied: Vec2[] = [];
  const artifacts: Artifact[] = ARTIFACTS.map((poem, index) => {
    const at = resolveResting(poem.seed, occupied);
    occupied.push(at);
    return { ...poem, id: `artifact-${index}`, at };
  });

  return { echoes, vestiges, artifacts };
}

// What the Mirror hands a launch: the thought, its theme, the moment.
export interface LaunchedEchoInput {
  readonly text: string;
  readonly theme: EchoTheme;
  readonly nowMs: number;
  readonly excerpt?: Excerpt | null;
  readonly origin?: string;
  readonly media?: EchoMedia | null;
}

// The Mirror's launch (sendEcho): a thought is born beside the body of
// its intention, against the eye (z = 1), sealed — even its author will
// never read it again. One thing may travel with it — an image, a
// voice, a cultural door — and the shore's name, when its author chose
// to say it.
export function makeLaunchedEcho({ text, theme, nowMs, excerpt = null, origin = '', media = null }: LaunchedEchoInput): Echo {
  const born = launchCoords(theme.planetIndex, nowMs, Math.random);
  return {
    id: freshId(),
    text,
    theme,
    createdAt: nowMs,
    coordX: born.x,
    coordY: born.y,
    coordZ: 1,
    momentum: 0,
    parentId: null,
    isMine: true,
    excerpt,
    origin,
    media,
  };
}

// The phoenix (reboundEcho): the read echo died atomically; the gesture
// re-seals its text for ONE new reader, same place, momentum + 1 — the
// comet keeps its parent's hue, and what travelled with it.
export function makeRebound(echo: Echo, nowMs: number): Echo {
  return {
    id: freshId(),
    text: echo.text,
    theme: echo.theme,
    createdAt: nowMs,
    coordX: echo.coordX,
    coordY: echo.coordY,
    coordZ: 1,
    momentum: echo.momentum + 1,
    parentId: echo.id,
    isMine: true,
    excerpt: echo.excerpt,
    origin: echo.origin,
    media: echo.media,
  };
}
