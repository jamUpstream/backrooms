import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Inventory } from '../ui/inventory'
import { names, Pack, type Supply } from '../player/supplies'
import { binds, action } from '../ui/accessibility'
import { label } from '../player/bindings'
import type { Player } from '../player/player'
import type { World } from './world'
import { tint } from './shade'

// Each pickup is a single mesh. The cylindrical profile and printed bands
// share the same unit system as desks, floor seams and the hand light.
function model(kind: number) {
  const pos: number[] = [],
    rgb: number[] = []
  function append(g: T.BufferGeometry, y: number, color: number, x = 0, z = 0) {
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      c = new T.Color(color)
    for (let j = 0; j < (g.index?.count ?? p.count); j++) {
      const i = g.index?.getX(j) ?? j
      pos.push(x + p.getX(i), y + p.getY(i), z + p.getZ(i))
      const f = 0.69 + 0.28 * n.getY(i) + 0.21 * n.getX(i) + 0.1 * n.getZ(i)
      rgb.push(c.r * f, c.g * f, c.b * f)
    }
    g.dispose()
  }
  const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) =>
    append(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.19), y, c, x, z)
  const band = (r: number, h: number, y: number, c: number) =>
    append(new T.CylinderGeometry(r, r, h, 48), y, c)
  if (kind === 2) {
    box(0.225, 0.003, 0.28, 0xe4d9bd, 0, 0.002, 0)
    box(0.12, 0.001, 0.021, 0x823723, -0.031, 0.004, -0.092)
    for (let j = 0; j < 12; j++)
      box(0.12 + 0.02 * (j % 4), 0.0007, 0.0024, 0x413836, 0, 0.004, -0.062 + j * 0.013)
    box(0.054, 0.0008, 0.015, 0x544b36, 0.061, 0.004, 0.109)
  } else if (kind === 1) {
    append(
      new T.LatheGeometry(
        [
          [0, 0],
          [0.045, 0],
          [0.05, 0.006],
          [0.054, 0.017],
          [0.054, 0.18],
          [0.047, 0.194],
          [0.047, 0.2],
          [0, 0.2],
        ].map(([x, y]) => new T.Vector2(x, y)),
        56,
      ),
      0,
      0xc9b187,
    )
    band(0.0545, 0.127, 0.094, 0x518e83)
    for (const y of [0.006, 0.197]) band(0.049, 0.008, y, 0xdbd6be)
    for (const y of [0.039, 0.148]) band(0.055, 0.005, y, 0xffce64)
    for (let j = 0; j < 3; j++)
      append(
        new T.SphereGeometry(0.018, 24, 16).scale(0.54, 1.35, 0.35).rotateZ((j - 1) * 0.39),
        0.094,
        0xedce8d,
        (j - 1) * 0.012,
        0.052,
      )
    append(new T.TorusGeometry(0.011, 0.003, 12, 28).rotateX(1.57), 0.204, 0x998c71)
  } else {
    box(0.137, 0.072, 0.083, 0x242629, 0, 0.036, 0)
    box(0.139, 0.038, 0.084, 0xeeb13c, 0, 0.043, 0)
    for (const x of [-0.039, 0.039]) {
      append(new T.CylinderGeometry(0.013, 0.016, 0.012, 36), 0.077, 0xc5bd9e, x)
      box(0.016, 0.001, 0.003, 0xfff3cc, x, 0.0726, 0.027)
      if (x > 0) box(0.003, 0.001, 0.014, 0xfff3cc, x, 0.0726, 0.027)
    }
    for (let j = 0; j < 6; j++) box(0.006, 0.022, 0.002, 0x29241f, j * 0.011 - 0.028, 0.044, 0.042)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  return g
}
const el = (id: string) => document.getElementById(id)!
export class Supplies {
  private models = names.map((_, i) => model(i))
  private items = new Map<Supply, T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>>()
  pack = new Pack()
  onChange?: (raw: string, kind?: number) => void
  restore(seed: number, raw: string) {
    this.key = 'backrooms.supplies.' + seed
    this.pack = Pack.load(raw)
    this.near = undefined
  }
  private key = ''
  private near?: Supply
  private inventory: Inventory
  get dialog() {
    return this.inventory.dialog
  }
  private message = 0
  private enabled = false
  constructor(
    private p: Player,
    resume: () => void,
    private effect: () => void,
    private torchUsed: () => void,
  ) {
    this.inventory = new Inventory(p, (slot) => this.useSlot(slot))
    this.dialog.onclose = resume
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      const key = action(e)
      if (
        !this.dialog.open &&
        (!this.enabled || document.querySelector('dialog[open]') || !el('panel').hidden)
      )
        return
      if (key === 'KeyI') {
        e.preventDefault()
        if (this.dialog.open) {
          this.dialog.close()
          return
        }
        this.p.releaseInput()
        this.inventory.open(this.pack)
        if (document.pointerLockElement) document.exitPointerLock()
      } else if (key === 'KeyF' && this.dialog.open) {
        e.preventDefault()
        this.useSlot(0)
      } else if (key === 'Digit1' || key === 'Digit2') {
        e.preventDefault()
        this.useSlot(key === 'Digit1' ? 1 : 2)
      }
    })
  }
  get canTake() {
    return this.enabled && !!this.near
  }
  take() {
    if (!this.canTake || !this.near || !this.pack.take(this.near)) return false
    this.feedback(
      names[this.near.kind] + ' collected / ' + label(binds.physical('KeyI')) + ' Inventory',
      this.near.kind,
    )
    this.near = undefined
    return true
  }
  private feedback(text: string, kind?: number) {
    this.effect()
    this.message = performance.now() + 2000
    el('find').hidden = false
    el('find').textContent = text

    this.onChange?.(this.pack.save(), kind)
  }
  private useSlot(slot: number) {
    if (slot === 0) {
      if (this.p.toggleTorch()) {
        this.torchUsed()
        this.inventory.render(this.pack, slot, this.p.torch ? 'Flashlight on' : 'Flashlight off')
      }
      return
    }
    const kind = slot - 1
    const used = this.pack.use(kind, this.p)
    const status = used
      ? kind
        ? 'Stamina restored'
        : 'Flashlight recharged'
      : this.pack.blocked(kind, this.p)
    if (used) this.feedback(status)
    else if (!this.dialog.open) {
      this.message = performance.now() + 1400
      el('find').hidden = false
      el('find').textContent = status
    }
    if (this.dialog.open) this.inventory.render(this.pack, slot, status)
  }
  update(w: World, active: boolean, play: boolean) {
    const key = 'backrooms.supplies.' + w.seed
    if (this.key !== key) {
      this.key = key
      try {
        this.pack = Pack.load(localStorage.getItem(key) ?? '')
      } catch {
        this.pack = new Pack()
      }
    }
    this.enabled = play
    this.near = undefined
    const present = new Set<Supply>()
    if (active)
      for (const t of w.tiles.values()) {
        const a = t.supply
        if (!a || this.pack.taken.has(a.id)) continue
        const d = Math.hypot(this.p.x - a.x, this.p.z - a.z)
        if (d > 16) continue
        present.add(a)
        let m = this.items.get(a)
        if (!m) {
          m = new T.Mesh(this.models[a.kind], new T.MeshBasicMaterial({ vertexColors: true }))
          m.position.set(a.x, a.y, a.z)
          m.rotation.y = a.z * 17
          w.layer.add(m)
          this.items.set(a, m)
        }
        const ambient = t.lamps.reduce(
          (v, l) => v + l.power / (1 + (l.x - a.x) ** 2 + (l.z - a.z) ** 2),
          0,
        )
        const facing =
          ((this.p.x - a.x) * Math.sin(this.p.yaw) + (this.p.z - a.z) * Math.cos(this.p.yaw)) /
          Math.max(0.01, d)
        m.material.color
          .setRGB(tint.value.x, tint.value.y, tint.value.z)
          .multiplyScalar(w.level === 9 ? 0.0001 : Math.min(0.9, 0.14 + 0.86 * ambient))
        if (this.p.torch && facing > 0.78) m.material.color.addScalar(2 / (1 + d * d))
        if (d < 1.48 && (d < 0.72 || facing > 0.33)) this.near = a
      }
    for (const [a, m] of this.items)
      if (!present.has(a)) {
        m.removeFromParent()
        m.material.dispose()
        this.items.delete(a)
      }
    const hint = el('find')
    if (!play) hint.hidden = true
    else if (performance.now() > this.message) {
      hint.hidden = !this.near
      if (this.near)
        hint.textContent = label(binds.physical('Space')) + ' / Pick up ' + names[this.near.kind]
    }
  }
}
