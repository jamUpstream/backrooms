import { approaches, creatureRadius } from '../../player/contacts'
import { heading, point, distance } from '../../ai/navigation'
import { ceiling, darkEnough, floor, type Field } from '../peekers/sites'
import type { Appearance, Emit } from '../peekers/family'
import type { Observer } from '../encounters'
export function pursue(
  e: Appearance,
  f: Field,
  p: Observer,
  dt: number,
  d: number,
  beam: boolean,
  pace: number,
  emit: Emit,
) {
  const spider = e.species === 'spindle',
    suspended = spider && e.roof !== undefined,
    n = f.nav
  const canHunt = !suspended || darkEnough(f, p)
  e.gaze = spider && beam ? e.gaze + dt : 0
  if (e.gaze >= 2.15) e.set('retreat')
  e.frozen = spider && (suspended ? e.observed : beam) && e.state !== 'retreat'
  if (e.state === 'retreat') {
    const q = point(e, heading(p, e), dt * 1.9)
    if (
      (!suspended || ceiling(f, q, e.scale) === e.roof) &&
      n.fits(e, q, e.form.radius, e.roof ?? floor(f, q) + e.form.height)
    ) {
      e.site.y = floor(f, q)
      e.x = q.x
      e.z = q.z
      e.stride += dt * 1.9
    }
    e.reveal = Math.max(0, 1 - e.wait * 0.71)
    if (!e.reveal) return 'gone'
    return
  }
  // The voice comes from the creature's last position, even while it is frozen.
  if (spider && !e.blinked && !p.hidden && !e.blocked && canHunt) {
    e.blinked = true
    e.sound = 1.48 * Math.sqrt(e.scale)
    emit(e, 'call')
  }
  if (spider) e.sound -= dt
  if (e.frozen) {
    e.lock = 0
    return
  }
  const locker = p.locker
  const listen =
    locker &&
    !e.checked &&
    (!suspended || (e.roof ?? 3) - 2.79 * e.scale < 0.59) &&
    d < 4.2 + 3 * (p.breath ?? 0) &&
    (!spider || e.seed % 7 === 0)
  const sees = !e.blocked && !p.hidden
  const sensed = spider
    ? sees && canHunt
    : !p.hidden &&
      (((p.click || p.step || p.moving || p.sprint) && d < (p.crouch ? 7 : p.sprint ? 40 : 29)) ||
        (d < 1.15 && sees))
  const noise = sensed || listen
  e.quiet = noise ? 0 : e.quiet + dt
  if (listen) {
    const approach = point(locker.wait, locker.face, Math.max(0.08, e.form.radius - 0.42))
    e.aim(approach)
    if (distance(approach, e) < 0.54 && n.sight(e, locker.wait)) {
      e.yaw = heading(e, locker.inside)
      if (!e.inspectTime) emit(e, 'rattle')
      e.inspectTime += dt
      e.reach = Math.max(0, Math.min(1, (e.inspectTime - 1.4) * 1.8))
      e.set('investigate')
      return
    }
  } else {
    if (e.inspectTime) {
      e.checked = true
      e.inspectTime = 0
      e.forget()
      e.quiet = 0
      e.clearUntil = e.age + 1.65
    }
    if (sensed) e.aim(p)
  }
  // Feel along an ajar door when the last footsteps cease behind it.
  if (!spider && !noise && e.target && e.doorTime < 1.6) {
    const leaf = n
      .tile(e)
      ?.solids.find((b) => b.w === 1.133 && b.h === 2.037 && distance(b, e) < 1.45 * e.scale)
    if (leaf && n.clear(e, leaf, 0.03, 0, 0, leaf)) {
      if (!e.doorTime) emit(e, 'creak')
      e.set('investigate')
      e.yaw = heading(e, leaf)
      e.doorTime += dt
      e.reach = Math.sin(Math.PI * Math.min(1, e.doorTime / 1.6))
      return
    }
  }
  if (!listen) e.reach = Math.max(0, e.reach - dt * 2)
  if (e.age < e.clearUntil) return
  if (e.quiet > (spider ? 4 : 2.7)) {
    if (e.state !== 'lost') {
      e.forget()
      e.set('lost')
    }
    if (e.wait > 5) return 'gone'
    return
  }
  if (!e.target) return
  if (spider && e.state !== 'chase' && e.state !== 'investigate') emit(e, 'scrape')
  e.set(listen ? 'investigate' : 'chase')
  const r = e.form.radius,
    h = e.form.height,
    s = e.scale
  e.repath -= dt
  if (e.repath <= 0) {
    e.repath = 0.56
    e.path = n.route(
      e,
      e.target,
      r,
      580,
      h,
      suspended ? (_a, q) => !darkEnough(f, q) || ceiling(f, q, s) !== e.roof : undefined,
    )
  }
  // The howl marks a short rush. A steady beam still halts the ground form.
  if (spider && sensed && e.blinked && e.sound <= 0 && e.path.length) {
    emit(e, 'howl')
    e.sound = 9 + (e.seed % 5)
    e.surgeUntil = e.age + 1.45
  }
  const rate = Math.min(
    3.45,
    (pace *
      (spider
        ? (e.age < e.surgeUntil ? 2.19 : 0.76) + 1.45 * Math.max(0, Math.sin(e.age * 5.4)) ** 4
        : 1.93)) /
      Math.sqrt(s),
  )
  while (e.path.length && distance(e, e.path[0]) < 0.025) e.path.shift()
  if (e.path.length && distance(e, e.target) > (listen ? 0.12 : 0.64)) {
    const target = e.path[0],
      yaw = heading(e, target),
      len = Math.min(dt * rate, distance(e, target))
    const q = point(e, yaw, len)
    if (
      (!p.contacts?.overlaps((e.roof ?? e.site.y + h) - h, e.roof ?? e.site.y + h) ||
        !approaches(e, q, p, creatureRadius(e))) &&
      n.fits(e, q, r, floor(f, q) + h) &&
      (!suspended || (darkEnough(f, q) && ceiling(f, q, s) === e.roof))
    ) {
      e.x = q.x
      e.z = q.z
      e.yaw = yaw
      e.stride += len
      e.site.y = floor(f, q)
      if (e.stepped()) emit(e, spider ? 'scrape' : 'thump')
    }
  }
  const close = sees && d < 0.65 + 0.5 * s && canHunt && n.clear(e, p, 0.05)
  e.lock = close ? e.lock + dt : 0
  if (e.lock > 0.82 && e.age > 2) return 'caught'
}
