import type { Well } from './volumes'
export function safeTime(depth: number, horizontal: number, generous = false) {
  // Allow for paddling against the strongest current and the fear surcharge.
  return (depth / 1.35 + horizontal / 1.15 + 2) * 1.72 < (generous ? 70 : 40)
}
export function solvable(w: Well) {
  // Any point below the hood is <= 3.2 m from an open end. Allow an
  // extra lane change to clear a support. Other columns ascend directly.
  return w.depth >= 2 && (!w.tube || w.depth > 3.5) && safeTime(w.depth, w.tube ? 6.4 : 0)
}
