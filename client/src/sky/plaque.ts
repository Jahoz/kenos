// The plaque of a world (celestial_bodies.dart, celestial_plaque.dart):
// the words each named heaven carries, and the sentence of what orbits
// it. Straight apostrophes, as the product writes them.

export type HeavenName = 'LA LUNE' | 'VÉNUS' | 'POLARIS' | 'PLUTON' | 'TRITON' | 'EUROPE' | 'TITAN';

export interface PlaqueWord {
  readonly title: string;
  readonly kind: string;
  readonly poem: string;
}

// [name in the sky, name on the plaque, nature, two lines]
const WORDS: readonly (readonly [HeavenName, string, string, string])[] = [
  ['LA LUNE', 'La Lune', 'SATELLITE DE LA TERRE', 'On lui confie ce qui doit descendre :\nla marée, la nuit, le recommencement.'],
  ['VÉNUS', 'Vénus', "PLANÈTE — L'ÉTOILE DU BERGER", "L'amour, à voix basse :\nce qu'on ose enfin confier."],
  ['POLARIS', 'Polaris', 'ÉTOILE FIXE', 'Le point qui ne bouge pas quand tout tourne :\nla clarté, le cap.'],
  ['PLUTON', 'Pluton', 'PLANÈTE NAINE', "Déclassée mais toujours là :\nla petite voix qu'aucune liste ne retient."],
  ['TRITON', 'Triton', 'SATELLITE DE NEPTUNE', "Elle orbite à l'envers :\nl'exil qui remonte à contre-courant."],
  ['EUROPE', 'Europe', 'SATELLITE DE JUPITER', 'Un océan tiède sous la glace :\nce qui dort en toi, intact.'],
  ['TITAN', 'Titan', 'SATELLITE DE SATURNE', "Une brume épaisse et dorée :\nce qu'on pressent sans le voir encore."],
];

export const PLAQUE_WORDS: Readonly<Record<HeavenName, PlaqueWord>> = Object.freeze(
  Object.fromEntries(WORDS.map(([name, title, kind, poem]) => [name, Object.freeze({ title, kind, poem })])) as Record<
    HeavenName,
    PlaqueWord
  >,
);

// The words of a heaven named as the sky names it — null for a light
// that carries none.
export function plaqueWord(name: string): PlaqueWord | null {
  return Object.hasOwn(PLAQUE_WORDS, name) ? PLAQUE_WORDS[name as HeavenName] : null;
}

export const PLAQUE_LINES = Object.freeze({
  travel: 'Voyager vers',
  back: 'Revenir au vide',
});

// What orbits an anchor, told — plural above one (celestial_plaque.dart).
export function orbitLine(intention: string, count: number): string {
  const many = count > 1;
  return `Les échos lancés pour ${intention.toLowerCase()} orbitent ici.\n${count} écho${many ? 's' : ''} ${many ? 'dérivent' : 'dérive'} autour d'elle en ce moment.`;
}
