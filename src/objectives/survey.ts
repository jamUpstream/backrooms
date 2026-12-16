import { names, wings, floorName } from '../gen/routes'
import { sublevels } from '../gen/sublevels'
import type { Book, Task } from '../save/schema'
import type { Plan } from './plan'

export const floors = [...names, ...sublevels.map((s) => floorName(s.level, s.storey))]
export function survey(book: Book) {
  const seen = new Set(book.places.filter((e) => e.count > 0).map((e) => e.id))
  const missingFloors = floors.filter((id) => !seen.has(id))
  const missingWings = wings.filter((id) => !seen.has(id))
  const left = missingFloors.length + missingWings.length
  return {
    missingFloors,
    missingWings,
    left,
    counts: [
      floors.length - missingFloors.length + '/' + floors.length + ' floors',
      wings.length - missingWings.length + '/' + wings.length + ' wings',
    ],
  }
}

export function brief(plan: Plan, t: Task, status: ReturnType<typeof survey>) {
  const s = plan.steps[t.step]
  if (!s) return 'Outside reached. Explore freely.'
  if (s.door)
    return status.left
      ? 'Visit the remaining floors and Yellow Rooms wings.'
      : 'Find the exit door and open the passage.'
  const progress = t.step + ' / ' + (plan.steps.length - 1)
  return t.kind === 'Deep descent'
    ? 'Recover the service keycard.'
    : t.kind === 'Signal'
      ? 'Answer the service phones in sequence.  ' + progress
      : 'Collect the ceramic fuses.  ' + progress
}
