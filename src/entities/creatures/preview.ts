import { distance, heading, point, type Point } from '../../ai/navigation'
import { Appearance } from '../peekers/family'
import {
  ceiling,
  dimensions,
  floor,
  reserved,
  smile,
  type Field,
  type Support,
} from '../peekers/sites'

export const previews = ['smiler', 'follower', 'hunter', 'spindle', 'heavy'] as const
type Preview = (typeof previews)[number]
export function hasPreview(k: string): k is Preview {
  return previews.some((id) => id === k)
}

// A held exhibit is inert even during mercy. Never use this path for a live spawn.
export function preview(
  f: Field,
  p: Point & { yaw: number },
  k: Preview,
  seed: number,
  range: number,
  support: Support = 'ground',
) {
  const n = f.nav
  for (const d of new Set([range, 5, 3.5, 2.6])) {
    for (let i = 0; i <= 32; i++) {
      const a = p.yaw + Math.ceil(i / 2) * (i % 2 ? -1 : 1) * 0.12
      const q = point(p, a, d)
      const tile = n.tile(q)
      if (!tile || reserved(f, q) || !n.sight(p, q, 1.36)) continue
      const y = floor(f, q)
      const tall = k === 'spindle'
      const fit = tall
        ? Math.min(support === 'ground' ? 1.16 : 1.62, (tile.h - y - 0.05) / 2.79)
        : smile(k)
          ? 1.38
          : Math.min(1.4, (tile.h - y - 0.05) / 2.18)
      if (fit < 0.6) continue
      for (const scale of [fit, fit * 0.8, k === 'heavy' ? Math.min(fit, 1.12) : fit * 0.63]) {
        if (scale < (k === 'heavy' ? 1.12 : 0.6)) continue
        const { height, radius } = dimensions(k, scale)
        if (!n.fits(q, q, radius, y + height + 0.025)) continue
        const suspended = tall && support === 'ceiling'
        const roof = suspended ? ceiling(f, q, scale) : undefined
        if (suspended && (!roof || n.space.level === 10)) continue
        const actor = new Appearance(k, { ...q, y, yaw: heading(q, p) }, seed, scale)
        actor.roof = roof
        actor.test = 'hold'
        actor.glow = k === 'hunter' ? 0.9 : 0
        actor.stride = 0.18 * scale
        const center =
          roof === undefined ? y + (smile(k) ? 1.4 : height * 0.59) : roof - height * 0.49
        return { actor, center, range: distance(p, q) }
      }
    }
  }
}
