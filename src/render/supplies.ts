import * as T from 'three/webgpu'
import { decode } from './decode'
import slip from './models/ID-28.bin?url&inline'
import { Inventory } from '../ui/inventory'
import { names, Pack, type Supply } from '../player/supplies'
import { binds, action } from '../ui/accessibility'
import { label } from '../player/bindings'
import type { Player } from '../player/player'
import type { World } from './world'

import { almondTin, batteryCell, instrument, markerPen } from './inspection'

const maintenanceSlip = decode(slip, 10000)
const el = (id: string) => document.getElementById(id)!
export class Supplies {
  private models = [batteryCell, almondTin, maintenanceSlip, markerPen]
  private items = new Map<Supply, T.Mesh<T.BufferGeometry, T.MeshBasicNodeMaterial>>()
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
  get canMark() {
    return this.enabled && this.pack.marker
  }
  get markerHint() {
    const key = document.documentElement.classList.contains('mobile')
      ? 'Pen'
      : label(binds.physical('KeyM')) + ' / LMB / Pad X'
    return 'Marker  /  ' + key + ' near wall  /  Tap for X, hold to draw'
  }
  get canTake() {
    return this.enabled && !!this.near
  }
  take() {
    if (!this.canTake || !this.near || !this.pack.take(this.near)) return false
    this.feedback(
      this.near.kind === 3
        ? this.markerHint
        : names[this.near.kind] +
            ' collected / ' +
            (document.documentElement.classList.contains('mobile')
              ? 'Inventory'
              : label(binds.physical('KeyI')) + ' Inventory'),
      this.near.kind,
    )
    this.near = undefined
    return true
  }
  inkFull() {
    this.message = performance.now() + 3000
    el('find').hidden = false
    el('find').textContent = 'Marker empty / trail limit reached'
  }
  private feedback(text: string, kind?: number) {
    this.effect()
    this.message = performance.now() + (kind === 3 ? 6000 : 2000)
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
    let nearest = 1.48
    if (active)
      for (const t of w.tiles.values())
        for (const a of [t.supply, t.marker]) {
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
            m = instrument(this.models[a.kind], exposure).mesh
            m.position.set(a.x, a.y, a.z)
            m.rotation.y = a.yaw ?? a.z * 17
            w.layer.add(m)
            this.items.set(a, m)
          }
          const facing =
            ((this.p.x - a.x) * Math.sin(this.p.yaw) + (this.p.z - a.z) * Math.cos(this.p.yaw)) /
            Math.max(0.01, d)

          if (
            a.yaw !== undefined &&
            (this.p.x - a.x) * Math.sin(a.yaw) + (this.p.z - a.z) * Math.cos(a.yaw) <= 0
          )
            continue
          if (d < nearest && (d < 0.72 || facing > 0.33)) {
            this.near = a
            nearest = d
          }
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
