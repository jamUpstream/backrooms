import type { LooseKind } from '../gen/loose'
// Mass relative to displaced water. Porous objects gain weight after contact.
export function density(kind: LooseKind, soak: number) {
  switch (kind) {
    case 'ball':
      return 0.23
    case 'bucket':
      return 0.37
    case 'carton':
      return 0.46 + 0.66 * Math.min(1, soak / 65)
    case 'case':
      return 0.67 + 0.42 * Math.min(1, soak / 105)
    case 'visitor':
    case 'chair':
      return 0.79
    case 'cone':
      return 0.58
    case 'boot':
      return 0.94
    case 'crate':
      return 1.105
    case 'television':
      return 1.27
    default:
      return 1.38
  }
}
export function buoyancy(
  kind: LooseKind,
  seconds: number,
  lo: number,
  hi: number,
  top: number,
  vy: number,
) {
  const wet = Math.max(0, Math.min(1, (top - lo) / Math.max(0.02, hi - lo)))
  return { wet, lift: wet * (9.81 / density(kind, seconds) - vy * 6.8) }
}
