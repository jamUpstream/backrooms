import { floorName } from '../gen/routes'
import type { Plan } from './plan'
import type { Task, Floor } from '../save/schema'
import type { Point } from '../ai/navigation'

export function same(s: Pick<Floor, 'level' | 'storey'>, f: Pick<Floor, 'level' | 'storey'>) {
  return s.level === f.level && s.storey === f.storey
}
export function target(plan: Plan, step: number, f: Floor) {
  const s = plan.steps[step]
  if (!s) return
  if (same(s, f)) return { q: s, label: s.label }
  const prev = plan.steps[step - 1]
  const gate =
    prev && same(prev, f)
      ? prev
      : s.via?.link.level === f.level && f.storey === 0
        ? s.via
        : undefined
  if (gate?.link && gate.approach)
    return {
      q: gate.approach,
      link: gate.link,
      label: gate.link.kind + ' to ' + floorName(gate.link.to, gate.link.storey ?? 0),
    }
}
export function bearing(p: Point, q: Point) {
  const a = Math.atan2(q.x - p.x, p.z - q.z)
  return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][
    (8 + Math.round((4 * a) / Math.PI)) % 8
  ]
}
export function direction(plan: Plan, t: Task, p: Floor) {
  const s = plan.steps[t.step]
  if (!s) return 'Passage open. Outside reached.'
  const dest = target(plan, t.step, p)
  if (!dest) return 'Return to ' + floorName(s.level, s.storey) + ' for ' + s.label + '.'
  return (
    dest.label +
    ' / ' +
    Math.round(Math.hypot(p.x - dest.q.x, p.z - dest.q.z)) +
    ' m ' +
    bearing(p, dest.q) +
    '.'
  )
}
export function first(plan: Plan) {
  const item =
    plan.kind === 'Signal'
      ? 'Answer three service phones in sequence'
      : plan.kind === 'Deep descent'
        ? 'Recover the service keycard'
        : 'Collect three ceramic fuses'
  return (
    'Maintenance slip / ' +
    item +
    '. Visit every named floor and Yellow Rooms wing to release the lock. Hold Tab to check progress.'
  )
}
export function instructions(plan: Plan, n: number) {
  const next = plan.steps[n + 1]
  if (!next) return 'Exit unsealed.'
  const clue = next.door
    ? 'The exit requires a complete survey.'
    : plan.kind === 'Signal'
      ? 'Listen for another ringing line.'
      : 'Another fuse is missing.'
  const impressions = [
    'The carpet smells damp.',
    'There is chlorine in the air.',
    'A copier feeds the same sheet over and over.',
    'Tyres squeal on bare concrete.',
    'The ceiling disappears above the pillars.',
    'Steam leaks through a joint.',
    'The transformers are humming.',
    'Dust has settled on the abandoned desks.',
    'A bell rings at an empty reception desk.',
    'Even the emergency lights are out.',
    'The street has no end.',
  ]
  return (
    clue + ' ' + impressions[next.level] + (next.storey ? ' The floor number is different.' : '')
  )
}
export function advance(plan: Plan, t: Task) {
  if (t.kind !== plan.kind || !plan.steps[t.step]) return
  const line = instructions(plan, t.step++)
  t.hints.push(line)
  return line
}
export function pocket(plan: Plan, t: Task) {
  return plan.steps
    .slice(0, t.step)
    .filter((s) => !s.door && !s.label.startsWith('Telephone'))
    .map((s) => s.label)
}
export function trails(plan: Plan, index: number, f: Floor) {
  const s = plan.steps[index],
    prev = plan.steps[index - 1]
  if (!s) return []
  if (prev && same(prev, f)) {
    const next = prev.passage ?? s.path
    let common = 0
    while (
      common < prev.path.length &&
      common < next.length &&
      prev.path[common].x === next[common].x &&
      prev.path[common].z === next[common].z
    )
      common++
    return [[...prev.path.slice(common).reverse(), ...next.slice(Math.max(0, common - 1))]]
  }
  if (s.via && s.via.link.level === f.level && f.storey === 0) return [s.via.path]
  return same(s, f) ? [s.path] : []
}
