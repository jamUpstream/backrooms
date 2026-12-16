import { Box3, DoubleSide, Mesh, MeshBasicMaterial } from 'three/webgpu'
import { propNames, type Room } from '../src/gen/types'
import { furnishings } from '../src/render/furnishings'
import { meshRoom, propOffset, shapeTag, hingeTag } from '../src/render/geometry'

// Read the actual instance transforms and physics bindings after packing.
export function fixtures(r: Room) {
  const { details: d, bodies } = meshRoom(r, [r])
  const material = new MeshBasicMaterial({ side: DoubleSide })
  return (profile: keyof typeof furnishings) => {
    const result = []
    for (let i = 0; i < d.length; i += 13) {
      if (propNames[Math.floor(d[i + 7] / shapeTag) - propOffset] !== profile) continue
      const mesh = new Mesh(furnishings[profile](), material)
      mesh.position.fromArray(d, i)
      mesh.scale.set(d[i + 3], d[i + 4], -d[i + 5])
      mesh.rotation.set(d[i + 12] >= hingeTag ? 0 : d[i + 12], d[i + 6], 0, 'YXZ')
      mesh.updateMatrixWorld()
      result.push({ mesh, bounds: new Box3().setFromObject(mesh), id: bodies?.[i] })
    }
    return result
  }
}
