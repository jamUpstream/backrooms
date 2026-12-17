import * as T from 'three/webgpu'
import { decode } from '../decode'
import type { Joint } from '../../anim/skeleton'
import peeker from '../models/PK-01.bin?url&inline'
import gripper from '../models/GR-01.bin?url&inline'
import under from '../models/UN-01.bin?url&inline'
import digit from '../models/GR-02.bin?url&inline'
import palm from '../models/GR-03.bin?url&inline'

import mass from '../models/AN-01.bin?url&inline'
import ribs from '../models/AN-02.bin?url&inline'
import arch from '../models/AN-03.bin?url&inline'
import watcher from '../models/EV-watcher.bin?url&inline'
import listener from '../models/EV-listener.bin?url&inline'
import dark from '../models/EV-dark.bin?url&inline'
import witness from '../models/EV-witness.bin?url&inline'
import standing from '../models/EV-standing.bin?url&inline'
import sitter from '../models/EV-sitter.bin?url&inline'
import passerby from '../models/EV-passerby.bin?url&inline'
import wick from '../models/EV-wick.bin?url&inline'
import bell from '../models/EV-bell.bin?url&inline'
import leaning from '../models/EV-leaning.bin?url&inline'
import stretch from '../models/EV-stretch.bin?url&inline'
import skipper from '../models/EV-skipper.bin?url&inline'
import walker from '../models/EV-static.bin?url&inline'
import heavy from '../models/EV-heavy.bin?url&inline'
import spindle from '../models/EV-spindle.bin?url&inline'
import drifter from '../models/EV-drifter.bin?url&inline'
import crawler from '../models/EV-crawler.bin?url&inline'
import smiler from '../models/EV-smiler.bin?url&inline'
import drift from '../models/EV-drift.bin?url&inline'
import lurker from '../models/EV-lurker.bin?url&inline'
import swimmer from '../models/EV-swimmer.bin?url&inline'
import undertow from '../models/EV-undertow.bin?url&inline'

// Shared immutable bind meshes. Animated instances own their mutable vertex buffers.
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
export const trunks = { heavy: bind(mass), watcher: bind(ribs), listener: bind(arch) }
export const vigil = {
  watcher: bind(watcher),
  listener: bind(listener),
  dark: bind(dark),
  witness: bind(witness),
  standing: bind(standing),
  sitter: bind(sitter),
  passerby: bind(passerby),
  wick: bind(wick),
  bell: bind(bell),
  leaning: bind(leaning),
  stretch: bind(stretch),
  skipper: bind(skipper),
  static: bind(walker),
  heavy: bind(heavy),
  spindle: bind(spindle),
  drifter: bind(drifter),
  crawler: bind(crawler),
  smiler: bind(smiler),
  drift: bind(drift),
  lurker: bind(lurker),
  swimmer: bind(swimmer),
  undertow: bind(undertow),
}
export const casts = {
  peeker: bind(peeker),
  gripper: bind(gripper),
  under: bind(under),
  digit: bind(digit),
  palm: bind(palm),
}
export type Cast = ReturnType<typeof bind>

// Transparent apparitions use linear vertex colours instead of the world shader.
export function apparition(cast: Cast) {
  const geo = new T.BufferGeometry()
  const color = cast.paint.clone()
  for (let i = 0; i < color.array.length; i++) color.array[i] **= 2
  geo.setAttribute('color', color)
  geo.setAttribute('position', cast.p.clone().setUsage(T.DynamicDrawUsage))
  geo.setIndex(new T.BufferAttribute(cast.indices.slice(), 1))
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  mesh.material.forceSinglePass = true
  return mesh
}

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
