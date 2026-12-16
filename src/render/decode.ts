import * as T from 'three/webgpu'

// scripts/models/bake.py stores metres in signed 16-bit coordinates.
// Small instruments use 10 micrometres per step, furniture uses 0.1 mm.
export function decode(url: string, units = 100000) {
  const raw = atob(url.slice(url.indexOf(',') + 1))
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const view = new DataView(bytes.buffer)
  const count = view.getUint32(0, true)
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const paint = new Float32Array(count * 3)
  const finish = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const offset = 4 + i * 14
    for (let c = 0; c < 3; c++) {
      positions[i * 3 + c] = view.getInt16(offset + c * 2, true) / units
      normals[i * 3 + c] = view.getInt8(offset + 6 + c) / 127
      paint[i * 3 + c] = (bytes[offset + 9 + c] / 255) ** 2
    }
    finish[i * 2] = bytes[offset + 12] / 255
    finish[i * 2 + 1] = bytes[offset + 13] / 255
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
  geometry.setAttribute('paint', new T.BufferAttribute(paint, 3))
  geometry.setAttribute('finish', new T.BufferAttribute(finish, 2))
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer, 4 + 14 * count), 1))
  geometry.computeBoundingSphere()
  return geometry
}
