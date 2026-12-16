import * as T from 'three/webgpu'
import { workshop } from './workshop'
import { Inventory } from '../ui/inventory'
import { names, Pack, type Supply } from '../player/supplies'
import { binds, action } from '../ui/accessibility'
import { label } from '../player/bindings'
import type { Player } from '../player/player'
import type { World } from './world'
import { tint } from './shade'

function model(kind: number) {
  const { box, append, band, ring, wire, print, finish } = workshop()
  if (kind === 2) {
    box(0.225, 0.003, 0.28, 0xe4d9bd, 0, 0.002, 0)
    box(0.12, 0.001, 0.021, 0x823723, -0.031, 0.004, -0.092)

    // Creased carbon copy, perforated binding strip and bent wire clip.
    print(0.002, 0.0005, 0.258, 0xae7060, -0.087, 0.0037, 0)
    for (let j = 0; j < 17; j++) {
      const z = -0.065 + j * 0.009
      if (j === 5 || j === 11) continue
      let x = -0.076
      for (let n = 0; n < 6; n++) {
        const w = 0.009 + 0.004 * ((j * 7 + n * 11) % 7)
        if (x + w > 0.092) break
        print(w, 0.0007, 0.0018, 0x514941, x + w / 2, 0.004, z)
        x += w + 0.005
      }
    }
    for (let n = 0; n < 8; n++)
      append(
        new T.CylinderGeometry(0.003, 0.003, 0.0008, 20),
        0.004,
        0x4d4631,
        -0.1,
        -0.109 + n * 0.031,
      )
    const flap = new T.PlaneGeometry(0.04, 0.28, 16, 1).rotateX(-Math.PI / 2)
    const pos = flap.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setY(i, 0.012 * ((pos.getX(i) + 0.02) / 0.04) ** 3)
    flap.computeVertexNormals()
    append(flap, 0.0037, 0xe4d9bd, 0.092, 0)
    wire(
      [
        [0.08, 0.005, -0.097],
        [0.08, 0.005, -0.14],
        [0.074, 0.005, -0.145],
        [0.068, 0.005, -0.14],
        [0.068, 0.005, -0.109],
        [0.074, 0.005, -0.106],
        [0.075, 0.005, -0.133],
      ],
      0.0011,
      0x76736b,
    )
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
        80,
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

    ring(0.046, 0.003, 0.201, 0xfff3cf)
    ring(0.039, 0.001, 0.202, 0x88785c)
    ring(0.048, 0.002, 0.006, 0x756d54)
    for (const y of [0.024, 0.029, 0.161, 0.166, 0.171]) ring(0.054, 0.001, y, 0xc09e67)
    append(
      new T.CylinderGeometry(0.012, 0.012, 0.001, 36).scale(1, 1, 1.45),
      0.2016,
      0x403831,
      0,
      -0.021,
    )
    ring(0.011, 0.0026, 0.205, 0xb5a389, 0, 0.012)
    box(0.014, 0.003, 0.021, 0xddd6bd, 0, 0.204, -0.005)
    append(new T.CylinderGeometry(0.003, 0.004, 0.004, 28), 0.205, 0x786f60)
    for (let i = 0; i < 25; i++) {
      const a = 2.82 + i * 0.024
      append(
        new T.BoxGeometry(i % 3 ? 0.0008 : 0.0017, 0.029, 0.0008).rotateY(a),
        0.069,
        0x233933,
        0.055 * Math.sin(a),
        0.055 * Math.cos(a),
      )
    }
    for (const y of [0.059, 0.064, 0.127]) print(0.036, 0.002, 0.003, 0xffdfa2, 0, y, 0.054)
  } else {
    box(0.137, 0.072, 0.083, 0x242629, 0, 0.036, 0)
    box(0.139, 0.038, 0.084, 0xeeb13c, 0, 0.043, 0)
    for (const x of [-0.039, 0.039]) {
      append(new T.CylinderGeometry(0.013, 0.016, 0.012, 36), 0.077, 0xc5bd9e, x)
      box(0.016, 0.001, 0.003, 0xfff3cc, x, 0.0726, 0.027)
      if (x > 0) box(0.003, 0.001, 0.014, 0xfff3cc, x, 0.0726, 0.027)
    }

    for (const y of [0.006, 0.067]) box(0.139, 0.004, 0.084, 0x665c49, 0, y, 0)
    for (const x of [-0.039, 0.039]) {
      ring(0.015, 0.002, 0.074, 0x161716, x)
      ring(0.012, 0.002, 0.083, 0xe9ddc3, x)
      append(new T.CylinderGeometry(0.009, 0.01, 0.001, 36), 0.084, x > 0 ? 0xd8b689 : 0x302b24, x)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        append(
          new T.BoxGeometry(0.002, 0.008, 0.002).rotateY(a),
          0.079,
          0x908870,
          x + 0.014 * Math.sin(a),
          0.014 * Math.cos(a),
        )
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 19; j++)
        print(
          j % 3 ? 0.002 : 0.004,
          0.022,
          0.0015,
          0x29241f,
          j * 0.004 - 0.036,
          0.044,
          0.042 * side,
        )
      print(0.022, 0.021, 0.002, 0x8b3020, 0.051, 0.044, 0.042 * side)
      print(0.014, 0.003, 0.002, 0xffefbf, 0.051, 0.044, 0.043 * side)
      print(0.003, 0.014, 0.002, 0xffefbf, 0.051, 0.044, 0.043 * side)
      for (let j = 0; j < 3; j++)
        print(0.07 - j * 0.012, 0.001, 0.002, 0xa6956e, -0.01, 0.012 + j * 0.003, 0.041 * side)
    }
  }
  return finish()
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
      names[this.near.kind] +
        ' collected / ' +
        (document.documentElement.classList.contains('mobile')
          ? 'Inventory'
          : label(binds.physical('KeyI')) + ' Inventory'),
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
        hint.textContent =
          (document.documentElement.classList.contains('mobile')
            ? 'Hand'
            : label(binds.physical('Space'))) +
          ' / Pick up ' +
          names[this.near.kind]
    }
  }
}
