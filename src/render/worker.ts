import { leakSite } from '../water/leak'
import { markerSupply, supply } from '../player/supplies'
import { footSurfaces } from '../audio/foley'
import { overhangs } from '../ai/headroom'
import { room } from '../gen/room'
import { meshRoom } from './geometry'
import type { Level } from '../gen/types'
export interface Job {
  storey: number
  epoch: number
  seed: number
  x: number
  z: number
  level: Level
}
self.onmessage = ({ data }: MessageEvent<Job>) => {
  const { seed, x, z, level } = data
  const world = []
  for (let dz = -1; dz <= 1; dz++)
    for (let dx = -1; dx <= 1; dx++) world.push(room(seed, x + dx, z + dz, level, data.storey))
  const center = world[4]
  const telephone =
    center.oddity === 'telephone' ? center.loose?.find((p) => p.kind === 'telephone') : undefined
  const fixed = center.boxes.filter((b) => b.mobile === undefined)
  const loot = supply(seed, center)
  const batch = meshRoom(center, world)
  const { vertices, indices, details } = batch
  self.postMessage(
    {
      epoch: data.epoch,
      batch,
      x,
      z,
      leaves: fixed.filter((b) => b.profile === 'woodLeaf' && b.timber),
      solids: center.solids.filter((b) => b.mobile === undefined),
      scene: center.scene,
      supply: loot,
      marker: markerSupply(seed, center, !!loot),
      boards: fixed.filter((b) => b.profile === 'dryBoard'),
      phone: telephone && { x: telephone.x, z: telephone.z },
      overhead: overhangs(fixed),
      surfaces: footSurfaces(fixed),
      lamps: center.lamps,
      cuts: center.cuts,
      h: center.h,
      leak: leakSite(seed, center),
    },
    {
      transfer: [
        ...(batch.inkUV ? [batch.inkUV.buffer] : []),
        vertices.buffer,
        indices.buffer,
        batch.keys.buffer,
        details.buffer,
        batch.contacts.buffer,
      ],
    },
  )
}
