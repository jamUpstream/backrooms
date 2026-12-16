import { heading, point } from '../../ai/navigation'
import { darkEnough, floor, type Field } from '../peekers/sites'
import type { Appearance, Emit } from '../peekers/family'
import type { Observer } from '../encounters'

export function drift(
  e: Appearance,
  f: Field,
  p: Observer,
  dt: number,
  d: number,
  beam: boolean,
  pace: number,
  emit: Emit,
) {
  if (!darkEnough(f, e) || (!e.enemy && d < 1.4)) return 'gone'
  const hunt = e.species === 'hunter',
    watch = e.species === 'smiler'
  const dark = darkEnough(f, p)
  const separated = p.hidden || e.blocked
  e.quiet = separated ? e.quiet + dt : 0
  e.gaze = beam ? e.gaze + dt : 0
  if (e.quiet > 6 || (!hunt && d < 5.5) || (watch && beam) || e.gaze > 2.2) e.leaving = true
  e.reveal = Math.max(0, Math.min(1, e.reveal + (e.leaving ? -1.9 : 0.85) * dt))
  if (!e.reveal) return 'gone'
  const near = Math.min(1, Math.max(0, 1 - d / 16))
  e.glow = hunt ? near : 0
  e.sound -= dt
  if (e.sound <= 0 && !separated) {
    emit(e, hunt && d < 5 ? 'giggle' : 'hum')
    e.sound = hunt ? 4.2 - near * 2.5 : 7
  }
  e.yaw = heading(e, p)
  const lit = beam || !dark
  if (hunt) e.set(lit ? 'retreat' : separated ? 'stalk' : 'chase')
  if (!watch && !separated && !e.leaving) {
    const delta = lit
      ? -2.25
      : hunt
        ? p.torch && e.observed
          ? 0
          : 1.25 + 1.65 * near
        : d < 8
          ? -1.1
          : d > 11
            ? 1.42
            : 0
    const q = point(e, e.yaw, Math.min(delta * pace * dt, Math.max(0, d - 1.28)))
    // A bright doorway is a hard barrier even if the target is visible past it.
    if (darkEnough(f, q) && f.nav.fits(e, q, e.form.radius, floor(f, q) + e.form.height)) {
      e.x = q.x
      e.z = q.z
      e.site.y = floor(f, q)
    }
  }
  const closing = hunt && !separated && !lit && !e.leaving && d < 2.05 && f.nav.clear(e, p, 0.03)
  if (closing && !e.lock) emit(e, 'pulse')
  e.lock = closing ? e.lock + dt : 0
  if (e.lock >= 2.6) return 'caught'
}
