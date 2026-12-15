import { View } from '../src/render/view'
import { World } from '../src/render/world'
import { torch } from '../src/render/shade'
import { type Level } from '../src/gen/types'
const v = new View()
await v.init()
const w = new World(v, 2417, 0)
let key = '',
  n = 0,
  x = 6,
  z = 10.95
v.renderer.setAnimationLoop((t) => {
  const id = location.hash.slice(1)
  if (!id) return
  if (id !== key) {
    key = id
    n = 0
    const [floor, pass] = id.split(',').map(Number) as [Level, number]
    w.reset(2417, floor)
    v.setLevel(floor)
    z = pass === 1 ? 9.78 : 10.95
    x = 6
    v.camera.position.set(x, 1.7, z)
    v.camera.rotation.set(pass === 1 ? 0.05 : -0.083, pass === 1 ? 0.65 : -0.238, 0, 'YXZ')
    torch.value.set(0, 0, 0)
    if (floor === 9) v.camera.getWorldDirection(torch.value)
  }
  w.update(x, z)
  if (w.error) throw Error(w.error)
  if (!w.ready) return
  v.draw(t / 1000)
  if (++n === 10) document.body.dataset.ready = key
})
