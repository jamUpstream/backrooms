import { surfacePoint } from '../../ai/climb'
import type { Entity } from '../../entities/encounters'
import type { Point } from '../../ai/navigation'
import { hash } from '../../gen/types'

type Burst = (
  frequency: number,
  duration: number,
  volume: number,
  x: number,
  z: number,
  q?: number,
  delay?: number,
  occluded?: boolean,
  height?: number,
) => void
function describe(e: Entity) {
  switch (e.kind) {
    case 'watcher':
      return 'Heavy footsteps'
    case 'passerby':
      return 'Soft footsteps'
    case 'echo':
      return 'Footsteps echo'
    case 'listener':
      if (e.splash) return 'Heavy splash'
      if (e.drop) return 'Something drops from above'
      if (e.roof) return 'Scrabbling overhead'
      return e.climb ? 'Scraping on the wall' : 'Scrabbling'
    case 'wick':
      return 'Fluttering wings'
    case 'bell':
      return 'Two bell tones'
    case 'dark':
      return 'Low rumbling'
    case 'crawler':
      return 'Ceiling scrape'
    case 'drifter':
      return 'Faint ringing'
    case 'sitter':
      return 'Quiet creak'
    case 'standing':
      return 'Low drone'
  }
}

export function voices(list: Entity[], p: Point & { yaw: number }, step: boolean, play: Burst) {
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  let cue: { actor: Entity; text: string; range: number; motion: boolean } | undefined
  for (const e of list) {
    if (e.kind === 'witness') continue
    const source = e.climb ? surfacePoint(e, 0, 0.35 * e.form.y) : undefined
    const dx = (source ?? e).x - p.x,
      dz = (source ?? e).z - p.z
    const x = dx * c - dz * s,
      z = dz * c + dx * s
    const urgent = e.state === 'chase' || e.state === 'stalk'
    // Only a planted foot makes a step. Match the gait phases in the rig.
    const last = e.heardStride
    e.heardStride = e.stride
    const moving = e.stride !== last
    const foot = e.kind === 'watcher' || e.kind === 'passerby'
    const motion = foot || e.kind === 'crawler' || (e.kind === 'listener' && !e.splash && !e.drop)
    if (e.frozen || (motion && !moving)) continue
    if (foot) {
      const half = (e.kind === 'watcher' ? 0.54 : 0.56) * e.form.z
      if (Math.floor(last / half) === Math.floor(e.stride / half)) continue
    } else if (e.kind === 'echo' ? !step : e.sound > e.age) continue
    const range = Math.hypot(x, z)
    if (range < (cue?.range ?? 18)) {
      const where =
        Math.abs(z) > Math.abs(x) ? (z > 0 ? 'behind' : 'ahead') : x > 0 ? 'right' : 'left'
      cue = { actor: e, text: describe(e) + ' / ' + where, range, motion }
    }
    const n = (hash(e.seed, Math.floor(e.age * 100), 17) % 100) / 100
    const weight = e.form.large ? Math.min(1.72, Math.sqrt(Math.max(e.form.y, e.form.x))) : 1
    const emit = (f: number, d: number, g: number, q = 1, delay = 0) =>
      play(
        (f * (0.92 + n * 0.16)) / weight,
        d * Math.sqrt(weight),
        g * (urgent ? 1.45 : 1),
        x,
        z,
        q,
        delay,
        e.blocked,
        e.kind === 'crawler'
          ? 1.45
          : e.kind === 'listener'
            ? (source?.y ?? (e.roof ? e.roof - 0.35 * e.form.y : 0.45 * e.form.y)) - 1.66
            : e.form.large
              ? Math.min(3, e.form.height * 0.72 - 1.7)
              : -0.37,
      )
    e.sound = e.age + 0.85 + n * 0.62
    if (e.enemy && urgent && moving && !foot && range < 6) {
      emit(106, 0.221, 0.84, 2.2)
      emit(79, 0.27, 0.67, 2.8, 0.163)
    }
    switch (e.kind) {
      case 'echo':
        emit(325, 0.37, 0.54, 0.75)
        emit(1790, 0.18, 0.21, 2, 0.06)
        break
      case 'listener':
        if (e.splash) {
          emit(182, 0.32, 0.76, 1.3)
          emit(1940, 0.48, 0.33, 0.67, 0.043)
          e.sound = e.age + 0.39
          break
        }
        if (e.drop) emit(630, 0.3, 0.32, 1.3)
        if (e.climb || e.roof) emit(970, 0.42, 0.225, 1.8, 0.067)
        emit(274, 0.37, 0.58, 0.8)
        emit(2130, 0.29, 0.32, 3, 0.093)
        emit(810, 0.42, 0.25, 2, 0.18)
        e.sound = e.age + (urgent ? 0.38 : 0.91)
        break
      case 'wick':
        for (let i = 0; i < 5; i++)
          emit(860 + i * 116, 0.13, 0.22, 0.81, i * (urgent ? 0.051 : 0.12))
        emit(217, 0.52, 0.35, 6)
        e.sound = e.age + (urgent ? 0.38 : 1.6)
        break
      case 'bell':
        for (const f of [431, 634, 982, 1633]) {
          emit(f, 1.13, 0.18, 85)
          emit(f * 0.938, 0.78, 0.13, 67, 0.32)
        }
        e.sound = e.age + (urgent ? 0.92 : 2.74)
        break
      case 'watcher':
        emit(91, 0.24, 1.18, 2)
        emit(704, 0.14, 0.31, 0.77)
        break
      case 'dark':
        emit(64, 1.51, 1.53, 3)
        emit(141, 1.73, 0.81, 5, 0.19)
        break
      case 'crawler':
        emit(493, 1.08, 0.38, 3)
        emit(2470, 0.54, 0.14, 6, 0.17)
        break
      case 'drifter':
        emit(1228, 1.7, 0.104, 43)
        emit(1355, 1.52, 0.093, 53, 0.085)
        break
      case 'passerby':
        emit(279, 0.41, 0.51)
        break
      case 'sitter':
        emit(1310, 0.47, 0.18, 18)
        e.sound = e.age + 7 + n * 3
        break
      case 'standing':
        emit(472, 1.33, 0.21, 3)
        if (e.form.large) emit(108, 2.6, 0.61, 2, 0.16)
        e.sound = e.age + 5
        break
    }
  }
  return cue
}
