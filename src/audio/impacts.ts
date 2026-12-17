import type { LooseKind } from '../gen/loose'

// Body frequency, contact frequency, resonance and decay for each prop.
const materials: Record<LooseKind, [number, number, number, number]> = {
  ball: [136, 540, 3.6, 0.19],
  boot: [97, 710, 0.86, 0.12],
  cone: [194, 970, 2.6, 0.21],
  bucket: [349, 2071, 8, 0.52],
  clock: [391, 3520, 6.5, 0.29],
  carton: [155, 1230, 0.68, 0.16],
  crate: [88, 730, 2.3, 0.31],
  chair: [144, 1780, 4.2, 0.34],
  visitor: [206, 2380, 5.3, 0.42],
  case: [103, 1110, 1.65, 0.24],
  birdhouse: [289, 1380, 3.1, 0.21],
  television: [72, 1220, 2.1, 0.37],
  telephone: [247, 2870, 4.8, 0.22],
}
export function impact(kind: LooseKind, force: number, variation: number) {
  const [base, edge, q, life] = materials[kind]
  const tune = 0.935 + variation * 0.13
  return {
    body: base * tune,
    edge: edge * tune * (0.66 + 0.38 * force),
    resonance: q,
    decay: life * (0.65 + 0.45 * force),
    weight: force * (q > 4 ? 0.19 : 0.12) * (0.37 + 0.63 * force),
  }
}
