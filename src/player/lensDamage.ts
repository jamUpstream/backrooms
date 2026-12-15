// Upper right, lower left, lower right, upper left. Each impact opens
// a new fracture or deepens an existing one without shifting the old cracks.
export function lensDamage(fatalFalls: number): [number, number, number, number] {
  const n = Math.max(0, Math.floor(fatalFalls))
  const impact = (start: number, initial: number, step: number) =>
    n < start ? 0 : Math.min(1, initial + step * (n - start))
  return [impact(1, 0.52, 0.16), impact(2, 0.47, 0.18), impact(3, 0.35, 0.2), impact(4, 0.3, 0.2)]
}
