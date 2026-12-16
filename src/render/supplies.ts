import * as T from 'three/webgpu'
import { workshop } from './workshop'
import { Inventory } from '../ui/inventory'
import { names, Pack, type Supply } from '../player/supplies'
import { binds, action } from '../ui/accessibility'
import { label } from '../player/bindings'
import type { Player } from '../player/player'
import type { World } from './world'
import { tint } from './incident'
import { almondTin, batteryCell, instrument } from './inspection'

function maintenanceSlip() {
  const { box, append, wire, print, finish } = workshop()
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
  return finish()
}
const el = (id: string) => document.getElementById(id)!
export class Supplies {
  private models = [batteryCell, almondTin, maintenanceSlip()]
  private items = new Map<
    Supply,
    T.Mesh<T.BufferGeometry, T.MeshBasicMaterial | T.MeshBasicNodeMaterial>
  >()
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
          const ambient = t.lamps.reduce(
            (v, l) => v + l.power / (1 + (l.x - a.x) ** 2 + (l.z - a.z) ** 2),
            0,
          )
          const exposure = w.level === 9 ? 0.0001 : Math.min(0.9, 0.14 + 0.86 * ambient)
          m =
            a.kind === 2
              ? new T.Mesh(this.models[a.kind], new T.MeshBasicMaterial({ vertexColors: true }))
              : instrument(this.models[a.kind], exposure).mesh
          m.position.set(a.x, a.y, a.z)
          m.rotation.y = a.z * 17
          m.userData.exposure = exposure
          w.layer.add(m)
          this.items.set(a, m)
        }
        const facing =
          ((this.p.x - a.x) * Math.sin(this.p.yaw) + (this.p.z - a.z) * Math.cos(this.p.yaw)) /
          Math.max(0.01, d)
        if (m.material instanceof T.MeshBasicMaterial) {
          m.material.color
            .setRGB(tint.value.x, tint.value.y, tint.value.z)
            .multiplyScalar(m.userData.exposure)
          if (this.p.torch && facing > 0.78) m.material.color.addScalar(2 / (1 + d * d))
        }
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
