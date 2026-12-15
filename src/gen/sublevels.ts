import type { Level } from './types'

// Names belong to physical storeys. Keep the original 11-way route permutation
// and the renderer's paired-layer identifiers independent of the directory.
type RGB = [number, number, number]
function floor<K extends string>(
  key: K,
  level: Level,
  storey: number,
  name: string,
  light: RGB,
  fog: RGB,
  hz: number,
  tail: number,
) {
  return { key, level, storey, name, light, fog, hz, tail }
}
export const sublevels = [
  floor('sun', 1, 1, 'Sunlit Pools', [1.56, 1.12, 0.99], [0.68, 0.41, 0.31], 63, 3.9),
  floor('arcade', 1, 2, 'Tidal Arcade', [0.52, 0.9, 1.45], [0.05, 0.18, 0.35], 42, 4.3),
  floor('deep', 1, -1, 'The Deep End', [0.34, 0.48, 0.54], [0.012, 0.036, 0.049], 31, 3.4),
  floor('red', 1, -2, 'Sanguine Reservoir', [1.19, 0.102, 0.066], [0.145, 0.009, 0.006], 24, 4.7),
  floor('ice', 0, -1, 'The Icy Rooms', [0.76, 1.1, 1.42], [0.23, 0.32, 0.39], 72, 1.65),
  floor('records', 2, 1, 'Records Annex', [0.98, 0.98, 0.74], [0.082, 0.078, 0.049], 46, 1.1),
  floor('park', 3, -1, 'Blue Deck', [0.46, 0.81, 1.22], [0.017, 0.045, 0.097], 41, 2.55),
  floor('garden', 4, 1, 'Concrete Garden', [1.25, 1.43, 0.92], [0.16, 0.21, 0.09], 74, 3.15),
  floor('locked', 5, -1, 'Locked', [0.91, 1.14, 1.06], [0.044, 0.079, 0.062], 55, 0.9),
  floor('electro', 6, 1, 'Electropolis', [0.72, 0.82, 1.02], [0.042, 0.051, 0.066], 84, 3.33),
  floor('window', 7, 1, 'Blackout Offices', [1.39, 1.11, 0.81], [0.16, 0.135, 0.09], 38, 1.92),
  floor(
    'library',
    8,
    1,
    'Promethei Bibliotheca',
    [1.65, 1.03, 0.58],
    [0.092, 0.033, 0.009],
    34,
    2.49,
  ),
  floor('snack', 9, 1, 'The Snackrooms', [1.28, 1.08, 0.89], [0.11, 0.087, 0.066], 61, 1.57),
  floor('mill', 10, -1, 'Mill District', [0.95, 0.79, 0.77], [0.31, 0.185, 0.159], 45, 1.43),
]
export type Sublevel = (typeof sublevels)[number]
export function sublevel(level: number, storey: number) {
  return storey === 0 ? undefined : sublevels.find((s) => s.level === level && s.storey === storey)
}
export const deckLabel = (storey: number) => (storey > 0 ? '+' + storey : 'B' + -storey)
