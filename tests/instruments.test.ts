import { expect, it } from 'vitest'
import { Box3, Vector3, Mesh } from 'three/webgpu'
import { generate } from '../src/objectives/plan'
import { propBody } from '../src/physics/props'
import { PropBatch } from '../src/render/loose'
import { ObjectiveView } from '../src/render/objective'
import { room } from '../src/gen/room'
import { supply } from '../src/player/supplies'
import { locateExhibit } from '../src/gen/showcase'
import {
  batteryCell,
  almondTin,
  ceramicFuse,
  inspectionLight,
  servicePhone,
} from '../src/render/inspection'
import { equipment } from '../src/render/equipment'

it('keeps the game meshes indexed and sized in metres with unit normals', () => {
  for (const geometry of [inspectionLight, servicePhone, batteryCell, almondTin, ceramicFuse]) {
    const { position, normal, paint, finish } = geometry.attributes
    const ids = geometry.index!
    expect(ids.array).toBeInstanceOf(Uint16Array)
    expect(ids.count % 3).toBe(0)
    expect(ids.count / 3).toBeLessThan(30000)
    expect(ids.array.every((i) => i < position.count)).toBe(true)
    for (const a of [normal, paint, finish]) expect(a.count).toBe(position.count)
    const v = new Vector3()
    let error = 0
    for (let i = 0; i < position.count; i++)
      error = Math.max(error, Math.abs(1 - v.fromBufferAttribute(normal, i).length()))
    expect(error).toBeLessThan(0.01)
  }
  inspectionLight.computeBoundingBox()
  expect(inspectionLight.boundingBox!.getSize(new Vector3()).x).toBeCloseTo(0.344, 3)
  servicePhone.computeBoundingBox()
  const box = servicePhone.boundingBox!
  expect(box.min.y).toBeCloseTo(0, 5)
  expect(
    new Box3(new Vector3(-0.2055, 0, -0.1865), new Vector3(0.2055, 0.2, 0.1865)).containsBox(box),
  ).toBe(true)
})

it('keeps the body fixed, the receiver rigid and a continuous coil between anchors', () => {
  const { finish, position } = servicePhone.attributes
  const weights = new Set<number>()
  for (let i = 0; i < position.count; i++) {
    const w = finish.getY(i)
    if (position.getX(i) < -0.13) weights.add(w)
    else if (position.getY(i) < 0.1 && w !== 0) throw Error('Base moves')
    else if (position.getY(i) > 0.155 && w !== 1) throw Error('Detached handset')
  }
  const sorted = Array.from(weights).sort((a, b) => a - b)
  expect(sorted[0]).toBe(0)
  expect(sorted.at(-1)).toBe(1)
  expect(sorted.every((w, i) => !i || w - sorted[i - 1] < 0.013)).toBe(true)
})

it('keeps the phone, sound and duplicate on a displaced or toppled cabinet', () => {
  const prop = propBody({ kind: 'telephone', x: 12, y: 0.3, z: 8, size: 1 }, true)
  const moving = new PropBatch(1, 0, [prop], new Uint8Array())
  const phone = moving.mountPhone(1)
  const audio = { x: 0, z: 0 }
  moving.sync(audio)
  const location = () => new Vector3().setFromMatrixPosition(phone.matrix)
  expect(location().y).toBeCloseTo(1.4425)
  prop.body.position.set(14, 1, 9)
  prop.body.quaternion.setFromEuler(0, 0, Math.PI / 2)
  moving.sync(audio)
  expect(location().x).toBeCloseTo(14 - (1.1425 - prop.center))
  expect(location().y).toBeCloseTo(1)
  expect(audio.x).toBeCloseTo(14 - 0.64)
  expect(audio.z).toBe(9)
  const copy = moving.duplicate(0).children[0] as Mesh
  expect(copy.geometry).toBe(servicePhone)
  expect(copy.material).not.toBe(phone.material)
})

it('leaves the Signal stand for pickup then clears it, including on a floor change', () => {
  const plan = generate(2417, 'Signal')
  const [here, there] = plan.steps
  const view = new ObjectiveView()
  const frame = (n: number, t: number, place = here) =>
    view.update(plan, n, 2417, place, 'None', true, false, undefined, t)
  const containsPhone = () =>
    view.group.children.some((stand) =>
      stand.children.some((item) => item instanceof Mesh && item.geometry === servicePhone),
    )
  expect(equipment('Signal')).toBe(servicePhone)
  frame(0, 1)
  expect(containsPhone()).toBe(true)
  view.answer(plan, 0, 1)
  frame(1, 1.6)
  expect(containsPhone()).toBe(true)
  frame(1, 4)
  expect(containsPhone()).toBe(false)
  frame(0, 5)
  const old = view.group.children[0]
  view.answer(plan, 0, 5)
  frame(1, 5.1, there)
  expect(old.parent).toBeNull()
  expect(containsPhone()).toBe(true)
})

it('seats the three collectibles on their supports with distinct metal and painted finishes', () => {
  expect(equipment('Fuse chain')).toBe(ceramicFuse)
  for (const [geometry, height] of [
    [batteryCell, 0.159],
    [almondTin, 0.2045],
    [ceramicFuse, 0.313],
  ] as const) {
    geometry.computeBoundingBox()
    const box = geometry.boundingBox!
    expect(box.min.y).toBeCloseTo(0, 5)
    expect(box.max.y).toBeCloseTo(height, 4)
    expect(Math.max(box.max.x, box.max.z, -box.min.x, -box.min.z)).toBeLessThan(0.064)
    const { finish } = geometry.attributes
    const samples = Array.from({ length: finish.count }, (_, i) => finish.getY(i))
    expect(Math.max(...samples)).toBeGreaterThan(0.7)
    expect(Math.min(...samples)).toBeLessThan(0.12)
  }
})

it('takes Dev to actual uncollected items within pickup distance without replacing them', () => {
  for (const seed of [2417, 0, 1789]) {
    const taken = new Set<string>()
    for (const key of ['battery', 'almond'] as const) {
      for (let i = 0; i < 3; i++) {
        const p = locateExhibit(seed, key, undefined, taken)!
        const [x, z] = p.id.split(',').map(Number)
        const item = supply(seed, room(seed, x, z, p.level))!
        expect(taken.has(item.id)).toBe(false)
        expect(item.kind).toBe(key === 'battery' ? 0 : 1)
        expect(Math.hypot(p.x - item.x, p.z - item.z)).toBeLessThan(1.48)
        expect((p.x - item.x) * Math.sin(p.yaw) + (p.z - item.z) * Math.cos(p.yaw)).toBeGreaterThan(
          0.7,
        )
        taken.add(item.id)
      }
    }
  }
})
