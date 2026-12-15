import type { Eye } from './glimpse'
import type { Passage } from '../gen/routes'
import { ease } from '../player/opening'
type Type = 'door' | 'stairs' | 'lift' | 'drop' | 'wall'
export type Scene = {
  type: Type
  duration: number
  yaw: number
  pitch: number
  light: [number, number, number]
  cue:
    | 'hum'
    | 'water'
    | 'printer'
    | 'engine'
    | 'clang'
    | 'steam'
    | 'relay'
    | 'paper'
    | 'chime'
    | 'dark'
    | 'air'
}
function shot(
  type: Type,
  duration: number,
  yaw: number,
  pitch: number,
  light: Scene['light'],
  cue: Scene['cue'],
): Scene {
  return { type, duration, yaw, pitch, light, cue }
}
export const arrivals = [
  shot('wall', 6.7, 0.26, 0.08, [1.24, 1, 0.63], 'hum'),
  shot('door', 7.2, -0.19, -0.19, [0.57, 1.11, 1.45], 'water'),
  shot('lift', 6.1, 0.235, 0.135, [0.8, 1.08, 1.12], 'printer'),
  shot('stairs', 6.9, -0.37, -0.12, [1.32, 0.86, 0.5], 'engine'),
  shot('lift', 7, 0.21, 0.26, [0.92, 0.86, 0.7], 'clang'),
  shot('drop', 5.8, -0.28, 0.12, [1.4, 0.68, 0.35], 'steam'),
  shot('wall', 6.4, 0.235, -0.132, [1.22, 0.86, 0.65], 'relay'),
  shot('door', 6.5, -0.29, -0.18, [1.08, 0.91, 0.66], 'paper'),
  shot('stairs', 7, 0.32, 0.09, [1.26, 0.78, 0.56], 'chime'),
  shot('drop', 5.7, -0.12, -0.14, [0.33, 0.46, 0.77], 'dark'),
  shot('door', 7.5, -0.34, 0.38, [0.71, 0.88, 1.22], 'air'),
]
const fallback = shot('door', 6, 0.16, 0.08, [1, 1, 1], 'air')
export function sceneFor(id: number, passage?: Passage) {
  const definition = arrivals[id] ?? fallback
  const type =
    passage === 'vent' ? 'wall' : passage === 'ladder' ? 'stairs' : (passage ?? definition.type)
  return { ...definition, type }
}
export class Arrival {
  elapsed = 0
  held = 0
  private settle = 0
  constructor(
    readonly id: number,
    readonly scene: Scene,
    readonly origin: Eye,
  ) {}
  get progress() {
    return Math.min(1, this.elapsed / this.scene.duration)
  }
  advance(dt: number, hold: boolean) {
    this.settle = Math.max(0, this.settle + (hold ? dt : -dt))
    this.held = hold ? this.held + dt : 0
    this.elapsed = this.held >= 0.5 ? this.scene.duration : this.elapsed + dt
    return this.progress === 1
  }
  sample(bob: number) {
    const t = this.progress,
      base = this.origin,
      { type, yaw, pitch } = this.scene
    const weight = 1 - ease(this.settle, 0.05, 0.48)
    const sweep = weight * ease(t, 0, 0.49) * (1 - ease(t, 0.51, 1))
    const shake = weight * Math.sin(t * Math.PI * 8) * Math.sin(Math.PI * t) * bob
    const dip =
      type === 'drop'
        ? -0.17 * weight * ease(t, 0, 0.15) * (1 - ease(t, 0.15, 0.52))
        : type === 'stairs'
          ? 0.032 * shake
          : type === 'lift'
            ? 0.022 * Math.sin(t * 42) * sweep
            : 0.011 * shake
    const forward =
      type === 'door' ? 0.078 * sweep : type === 'wall' ? 0.064 * Math.sin(t * 6.28) * sweep : 0
    return {
      ...base,
      x: base.x - forward * Math.sin(base.yaw),
      z: base.z - forward * Math.cos(base.yaw),
      y: base.y + dip,
      pitch: Math.max(
        -1.46,
        Math.min(1.46, base.pitch + pitch * sweep + (type === 'drop' ? dip : 0)),
      ),
      yaw: base.yaw + yaw * sweep,
      roll: base.roll + (type === 'wall' ? 0.036 : 0.008) * shake,
    }
  }
}
export class Arrivals {
  seen = new Set<number>()
  pending?: { id: number; passage?: Passage }
  active?: Arrival
  enter(from: number, id: number, passage?: Passage, replay = false) {
    this.pending = undefined
    if (replay || (from !== id && !this.seen.has(id))) this.pending = { id, passage }
  }
  begin(eye: Eye, chasing: boolean, blocked: boolean) {
    if (this.active || !this.pending || chasing || blocked) return
    const { id, passage } = this.pending
    this.pending = undefined
    return (this.active = new Arrival(id, sceneFor(id, passage), { ...eye }))
  }
  advance(dt: number, hold: boolean) {
    const clip = this.active
    if (!clip || !clip.advance(dt, hold)) return false
    this.seen.add(clip.id)
    this.active = undefined
    return true
  }
}
