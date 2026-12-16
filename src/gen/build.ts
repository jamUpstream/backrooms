import { type Room, M, type Box } from './types'
export function builder(r: Room) {
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    m = M.Metal,
    solid = false,
    detail = true,
    a = 0,
  ) {
    const b: Box = { x, y, z, w, h, d, m, color, a, detail }
    r.boxes.push(b)
    if (solid) r.solids.push(b)
    return b
  }
  function tube(
    x: number,
    y: number,
    z: number,
    size: number,
    length: number,
    color: number,
    axis: 'x' | 'y' | 'z' = 'z',
    m = M.Metal,
  ) {
    const b = part(x, y, z, size, size, length, color, m)
    b.round = true
    if (axis === 'x') b.a = Math.PI / 2
    if (axis === 'y') b.pitch = Math.PI / 2
    return b
  }
  function glow(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    power: number,
    tone = 0xffffff,
    phase = 0,
  ) {
    const b = part(x, y, z, w, h, d, tone, M.Diffuser, false, false)
    b.power = power
    b.phase = phase
    r.lamps.push({ x, y: y - 0.05, z, power, phase })
    return b
  }
  return { part, tube, glow }
}
