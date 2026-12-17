import * as T from 'three/webgpu'
import { decode } from '../decode'
import type { Joint } from '../../anim/skeleton'
import peeker from '../models/PK-01.bin?url&inline'
import gripper from '../models/GR-01.bin?url&inline'
import under from '../models/UN-01.bin?url&inline'
import digit from '../models/GR-02.bin?url&inline'
import palm from '../models/GR-03.bin?url&inline'

// Shared immutable bind meshes. Only the dynamic Body buffer goes to the GPU.
function bind(url: string) {
  const geo = decode(url, 10000)
  // The world shader expects the same square-root colour encoding as props.
  const paint = geo.getAttribute('paint') as T.BufferAttribute
  for (let i = 0; i < paint.array.length; i++) paint.array[i] = Math.sqrt(paint.array[i])
  return {
    p: geo.getAttribute('position') as T.BufferAttribute,
    n: geo.getAttribute('normal') as T.BufferAttribute,
    paint,
    finish: geo.getAttribute('finish') as T.BufferAttribute,
    indices: geo.index!.array,
  }
}
export const casts = {
  peeker: bind(peeker),
  gripper: bind(gripper),
  under: bind(under),
  digit: bind(digit),
  palm: bind(palm),
}
export type Cast = ReturnType<typeof bind>

// Cross sections share one frame on either side of a knuckle. Use the
// contact plane as the final tangent so the pad stays flat as the IK bends.
const frames = Array.from({ length: 5 }, () => ({
  axis: new T.Vector3(),
  width: new T.Vector3(),
  depth: new T.Vector3(),
}))
export function bendDigit(chain: Joint[], low: boolean) {
  const end = chain.length - 1
  for (let j = 0; j <= end; j++) {
    const { axis, width, depth } = frames[j]
    const a = chain[Math.max(0, j - 1)],
      b = chain[Math.min(end, j + 1)]
    axis
      .set(b.x - a.x, j === end && low ? 0 : b.y - a.y, j === end && !low ? 0 : b.z - a.z)
      .normalize()
    if (low) depth.set(0, -1, 0)
    else if (j === 0) depth.set(1, 0, 0)
    else depth.set(0, 0, 1)
    width.crossVectors(depth, axis).normalize()
    depth.crossVectors(axis, width)
  }
  return frames
}
