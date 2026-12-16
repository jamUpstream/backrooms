import { shelter } from '../../ai/refuge'
import { distance, type Point } from '../../ai/navigation'
import type { Mode } from '../../entities/encounters'
import { hash } from '../../gen/types'
import { type Plan, tick } from './layout'

export type Puppet = Point & { yaw: number; phase: number; enemy: boolean }
type Hunter = Puppet & { target: Point; memory: number; route: Point[]; next: number }
export class Company {
  figures: Puppet[] = []
  hunters: Hunter[] = []
  private last = -1
  danger = 0
  update(
    plan: Plan,
    p: Point & { yaw: number; torch: boolean; keys?: Set<string>; rearAngle?: number },
    t: number,
    night: number,
    mode: Mode,
    passive: boolean,
    hostile = true,
  ) {
    const time = tick(t)
    if (
      time === this.last &&
      mode !== 'off' &&
      (hostile || !this.hunters.length) &&
      (passive || !this.figures.length)
    )
      return false
    this.last = time
    this.danger = 0
    this.figures = []
    if (mode === 'off') {
      this.hunters = []
      return false
    }
    if (night < 0.71) {
      this.hunters = []
      if (passive)
        for (let i = 0; i < 3; i++) {
          const a = time * 0.125 + i * 2.11 + (plan.seed % 17)
          const f = {
            x: (i === 1 ? -1 : 1) * (2.62 + 0.41 * Math.cos(a)),
            z: -9 + 9.6 * Math.sin(a),
            phase: time * 5 + i,
            yaw: Math.atan2(-0.41 * Math.sin(a) * (i === 1 ? -1 : 1), 9.6 * Math.cos(a)),
            enemy: false,
          }
          if (distance(f, p) > 1.9) this.figures.push(f)
        }
      return false
    }
    if (!hostile) {
      this.hunters = []
      return false
    }
    const { nav } = plan
    const sheltered = (q: Point) =>
      plan.core.items.some((o) => o.kind === 'lamp' && distance(o, q) < 3.35)
    const hiding =
      !p.torch &&
      (p.keys?.has('KeyC') || p.keys?.has('ControlLeft') || p.keys?.has('ControlRight')) &&
      shelter(p, plan.solids, 1)?.kind === 'locker'
    const count =
      mode === 'rare'
        ? 1
        : mode === 'relentless'
          ? 2
          : 1 + (hash(plan.seed, Math.floor(t / 180), 39) % 2)
    this.hunters = this.hunters.filter((h) => distance(h, p) < 52).slice(0, count)
    if (this.hunters.length < count) {
      for (let i = 0; i < 14; i++) {
        const a = p.yaw + (p.rearAngle ?? 0) + Math.sin(i * 7.3 + plan.seed) * 0.72
        const h = { x: p.x + Math.sin(a) * 26, z: p.z + Math.cos(a) * 26 }
        if (
          nav.clear(h, h, 0.55) &&
          nav.escape(p, h) &&
          !this.hunters.some((v) => distance(v, h) < 5)
        ) {
          this.hunters.push({
            ...h,
            target: { x: p.x, z: p.z },
            memory: 0,
            route: [],
            next: 0,
            yaw: 0,
            phase: 0,
            enemy: true,
          })
          break
        }
      }
    }
    for (const [i, h] of this.hunters.entries()) {
      const d = distance(h, p)
      const lit =
        hiding ||
        sheltered(p) ||
        (p.torch &&
          d < 10 &&
          (p.x - h.x) * Math.sin(p.yaw) + (p.z - h.z) * Math.cos(p.yaw) > 0.85 * d)
      const seen = !lit && d < 23 && nav.clear(h, p, 0, 1.45)
      if (seen) h.memory = time + 3
      if (lit) h.memory = 0
      const chase = h.memory > time
      if (time >= h.next || !h.route.length) {
        h.next = time + 0.52
        if (seen) h.target = { x: p.x, z: p.z }
        else if (!chase) {
          const angle = hash(plan.seed, Math.floor(time / 6), i) * 1.46e-9
          const r = lit ? 14 : 5
          h.target = { x: p.x + r * Math.sin(angle), z: p.z + r * Math.cos(angle) }
        }
        h.route = nav.route(h, h.target, 0.4, 295)
        if (!h.route.length) h.route = [h]
      }
      const q = h.route[0],
        stride = (chase ? (mode === 'relentless' ? 3.2 : 2.35) : 1.36) / 12
      if (q && distance(h, q) > 0.001) {
        const length = distance(h, q)
        h.yaw = Math.atan2(q.x - h.x, q.z - h.z)
        const step = Math.min(length, stride)
        const v = { x: h.x + Math.sin(h.yaw) * step, z: h.z + Math.cos(h.yaw) * step }
        if (
          !sheltered(v) &&
          !this.hunters.some((o) => o !== h && distance(v, o) < 1.1) &&
          nav.clear(h, v, 0.37)
        ) {
          Object.assign(h, v)
          h.phase += step * 3.7
        }
        if (length <= stride) h.route.shift()
      }
      this.figures.push(h)
      if (chase) this.danger = Math.max(this.danger, 1 - d / 24)
      if (seen && d < 0.87 && nav.clear(h, p, 0.08)) return true
    }
    return false
  }
}
