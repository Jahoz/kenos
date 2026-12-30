// KENOS identity tokens, carried from the product so the client never
// invents a colour. Sources:
//   lib/core/constants/app_colors.dart, app_durations.dart
//   lib/features/echo/domain/echo_color_theme.dart
//   lib/features/cosmic_map/application/celestial_bodies.dart
//   lib/features/cosmic_map/presentation/widgets/system_painter.dart

export const PALETTE = Object.freeze({
  voidBlack: 0x030508,
  voidBlackDeep: 0x07090f,
  pureLight: 0xf4f4f6,
  teal: 0x14b8a6,
  cyan: 0x22d3ee,
  indigo: 0x6366f1,
  purple: 0x8b5cf6,
  ember: 0xf59e0b,
  emberSoft: 0xd97706,
  rose: 0xf43f5e,
  roseText: 0xfb7185,
});

export type ThemeWire = 'TEAL' | 'INDIGO' | 'LUMEN';

// EchoColorTheme — ROSE is never a theme: destruction owns it.
// `intentionEn`/`hintEn` are the Dart's own first-journey English
// (echo_color_theme.dart, V3.52 — the Mirror's intentions).
export interface EchoTheme {
  readonly wire: ThemeWire;
  readonly intention: string;
  readonly hint: string;
  readonly intentionEn: string;
  readonly hintEn: string;
  readonly planetIndex: number;
  readonly core: number;
  readonly halo: number;
}

export const THEMES: Readonly<Record<ThemeWire, EchoTheme>> = Object.freeze({
  TEAL: Object.freeze({
    wire: 'TEAL',
    intention: 'APAISER',
    hint: 'Ce qui cherche un peu d\u2019air.',
    intentionEn: 'SOOTHE',
    hintEn: 'What is looking for a little air.',
    planetIndex: 0,
    core: PALETTE.teal,
    halo: PALETTE.cyan,
  }),
  INDIGO: Object.freeze({
    wire: 'INDIGO',
    intention: 'CONFIER',
    hint: 'Ce qui pèse et demande à être déposé.',
    intentionEn: 'CONFIDE',
    hintEn: 'What weighs and asks to be set down.',
    planetIndex: 1,
    core: PALETTE.purple,
    halo: PALETTE.indigo,
  }),
  LUMEN: Object.freeze({
    wire: 'LUMEN',
    intention: 'ÉCLAIRER',
    hint: 'Ce qui veut simplement exister un instant.',
    intentionEn: 'ILLUMINATE',
    hintEn: 'What simply wants to exist for a moment.',
    planetIndex: 2,
    core: PALETTE.pureLight,
    halo: 0xb9bbd0,
  }),
});

export const THEME_LIST: readonly EchoTheme[] = Object.freeze([THEMES.TEAL, THEMES.INDIGO, THEMES.LUMEN]);

// AppDurations — friction is a feature.
export const DURATIONS = Object.freeze({
  mindfulHoldMs: 3000,
  burnWindowMs: 10000,
  dissolveMs: 900,
  routeFadeMs: 550,
  scrambleMs: 1400,
  // reveal_sheet.dart and reception_sheet.dart: the text that is read
  // once, and the signal's reply, decipher in 1 100 — not the default.
  readingScrambleMs: 1100,
  // accretion.dart: accretionFall — a world spiral is not rushed.
  accretionFallMs: 3800,
});

// system_painter.dart: hierarchy is world law — hole > worlds > wanderers.
export const WORLD_RADIUS = Object.freeze({ hole: 0.1, planet: 0.028, wanderer: 0.01 });

export type BodyShape = 'crescent' | 'rings' | 'flare';

// celestial_bodies.dart: the named heavens. `shape` is the client's glyph.
export interface CelestialBody {
  readonly name: string;
  readonly intention: string;
  readonly theme: EchoTheme;
  readonly shape: BodyShape;
}

export const BODIES: readonly CelestialBody[] = Object.freeze([
  { name: 'LA LUNE', intention: 'APAISER', theme: THEMES.TEAL, shape: 'crescent' },
  { name: 'VÉNUS', intention: 'CONFIER', theme: THEMES.INDIGO, shape: 'rings' },
  { name: 'POLARIS', intention: 'ÉCLAIRER', theme: THEMES.LUMEN, shape: 'flare' },
]);

export const WANDERERS: readonly string[] = Object.freeze(['PLUTON', 'TRITON', 'EUROPE', 'TITAN']);

// The two stances of the eye.
export const STANCE = Object.freeze({ obliquePitchDeg: 58, skyPitchDeg: 90 });
