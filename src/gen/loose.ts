import { SIZE, type Room } from './types'

export type LooseKind =
  | 'ball'
  | 'visitor'
  | 'chair'
  | 'case'
  | 'boot'
  | 'cone'
  | 'bucket'
  | 'clock'
  | 'birdhouse'
  | 'carton'
  | 'crate'
  | 'television'
  | 'telephone'

export interface Loose {
  kind: LooseKind
  x: number
  y: number
  z: number
  size: number
  yaw?: number
  dimensions?: [number, number, number]
}

// The box and all the tape, labels and battens following it move as one.
export function parcel(room: Room, first: number, kind: 'carton' | 'crate' = 'carton') {
  const { x, y, z, w, h, d } = room.boxes[first]
  loose(room, first, kind, x, y - h / 2, z).dimensions = [w, h, d]
}

// Tag every fitting before the batcher sorts them into geometry families.
// Keep placement footprints until generation, cover and loot checks finish.
export function loose(
  room: Room,
  first: number,
  kind: LooseKind,
  x: number,
  y: number,
  z: number,
  size = 1,
) {
  const list = (room.loose ??= [])
  const spec: Loose = { kind, x: x + SIZE * room.x, y, z: z + SIZE * room.z, size }
  const id = list.push(spec) - 1
  for (let i = first; i < room.boxes.length; i++) {
    const b = room.boxes[i]
    b.detail = true
    b.mobile = id
  }
  return spec
}
