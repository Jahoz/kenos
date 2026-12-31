// KENOS identity tokens, mirrored from the product so the proof never
// invents a colour. Sources:
//   lib/core/constants/app_colors.dart, app_durations.dart
//   lib/features/echo/domain/echo_color_theme.dart
//   lib/features/cosmic_map/application/celestial_bodies.dart
//   lib/features/cosmic_map/presentation/widgets/system_painter.dart
// Registry entry: `kenos` in ../portfolio-os/PROJECT_DESIGN_REGISTRY.md.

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

// EchoColorTheme — ROSE is never a theme: destruction owns it.
export const THEMES = Object.freeze({
  TEAL: Object.freeze({
    wire: 'TEAL',
    intention: 'APAISER',
    hint: 'Ce qui cherche un peu d\u2019air.',
    planetIndex: 0,
    core: PALETTE.teal,
    halo: PALETTE.cyan,
  }),
  INDIGO: Object.freeze({
    wire: 'INDIGO',
    intention: 'CONFIER',
    hint: 'Ce qui pèse et demande à être déposé.',
    planetIndex: 1,
    core: PALETTE.purple,
    halo: PALETTE.indigo,
  }),
  LUMEN: Object.freeze({
    wire: 'LUMEN',
    intention: 'ÉCLAIRER',
    hint: 'Ce qui veut simplement exister un instant.',
    planetIndex: 2,
    core: PALETTE.pureLight,
    halo: 0xb9bbd0,
  }),
});

// AppDurations — friction is a feature.
export const DURATIONS = Object.freeze({
  mindfulHoldMs: 3000,
  burnWindowMs: 10000,
  dissolveMs: 900,
  routeFadeMs: 550,
  scrambleMs: 1400,
  // accretion.dart: accretionFall — a world spiral is not rushed.
  accretionFallMs: 3800,
});

// system_painter.dart: hierarchy is world law — hole > worlds > wanderers.
export const WORLD_RADIUS = Object.freeze({ hole: 0.1, planet: 0.028, wanderer: 0.01 });

// celestial_bodies.dart: the named heavens. `shape` is the proof's glyph.
export const BODIES = Object.freeze([
  { name: 'LA LUNE', intention: 'APAISER', theme: THEMES.TEAL, shape: 'crescent' },
  { name: 'VÉNUS', intention: 'CONFIER', theme: THEMES.INDIGO, shape: 'rings' },
  { name: 'POLARIS', intention: 'ÉCLAIRER', theme: THEMES.LUMEN, shape: 'flare' },
]);

export const WANDERERS = Object.freeze(['PLUTON', 'TRITON', 'EUROPE', 'TITAN']);

// The two stances the proof judges side by side.
export const STANCE = Object.freeze({ obliquePitchDeg: 58, skyPitchDeg: 90 });
