import { exhibits, locateExhibit, type Exhibit } from '../gen/showcase'
import { binds } from './accessibility'
import { label } from '../player/bindings'
import { entrance, findHall } from '../gen/halls/layout'
import { Adaptive, initialTier, labels } from '../settings/quality'
import { sublevels, deckLabel } from '../gen/sublevels'
import { approaches, availableApproaches, findApproach } from '../gen/approach'
import { SPAWN, type Level } from '../gen/types'
import type { Player } from '../player/player'
import { grade, lens, type View } from '../render/view'
import {
  sectionLanding,
  floorSeed,
  floorName,
  names,
  wings,
  wingNames,
  wingLocation,
  type SpecialWing,
} from '../gen/routes'
export const el = (id: string) => document.getElementById(id)!
const input = (id: string) => el(id) as HTMLInputElement
const selected = (id: string) => (el(id) as HTMLSelectElement).selectedIndex
export function fail(e: unknown) {
  el('loader').hidden = true
  el('notice').hidden = false
  el('notice').textContent = e instanceof Error ? e.message : String(e)
  el('panel').hidden = el('hud').hidden = true
}
export class Menu {
  private governor = new Adaptive()
  private choose(q: number) {
    this.view.quality = q
    input('quality').value = labels[q]
    this.view.resize()
    this.resolution()
  }
  async benchmark(device?: GPUDevice) {
    if (!this.view.adaptive) return
    if (!device) {
      this.choose(0)
      return
    }
    const begin = performance.now()
    for (let i = 0; i < 4; i++) this.view.draw(0.01 * i)
    await device.queue.onSubmittedWorkDone()
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
    this.choose(
      initialTier({
        ms: (performance.now() - begin) / 4,
        width: innerWidth,
        height: innerHeight,
        ratio: devicePixelRatio,
        cores: navigator.hardwareConcurrency || 4,
        memory,
        maxTexture: device.limits.maxTextureDimension2D,
        maxBuffer: device.limits.maxBufferSize,
      }),
    )
  }
  adapt(fps: number) {
    const q = this.governor.sample(this.view.quality, fps)
    if (this.view.quality !== q) this.choose(q)
    el('suggest').hidden = !this.governor.suggest
  }

  get bob() {
    return input('bob').checked ? input('movement').valueAsNumber / 100 : 0
  }
  get delay() {
    return input('turnDelay').valueAsNumber
  }
  get volume() {
    return input('sound').checked ? input('volume').valueAsNumber / 100 : 0
  }
  get opened() {
    return !el('panel').hidden
  }
  private start = 0
  private level: Level = 0
  private storey = 0
  constructor(
    private view: View,
    player: Player,
    restart: (seed: number) => void,
    resume: () => void,
    save: () => void,
    private jump: (
      l: Level,
      point?: {
        x: number
        z: number
        yaw?: number
        pitch?: number
        diveY?: number
        hall?: boolean
        castle?: boolean
        phonePreview?: boolean
      },
      area?: SpecialWing,
      storey?: number,
    ) => void,
  ) {
    const quality = input('quality'),
      automatic = input('adaptive')
    quality.value = labels[view.quality]
    automatic.checked = view.adaptive
    if (document.documentElement.classList.contains('mobile')) {
      input('turnDelay').value = '0'
      input('optics').checked = input('found').checked = false
      input('depthEnabled').checked = input('motionBlur').checked = false
    }
    const toggle = input('toggleCrouch')
    try {
      toggle.checked = localStorage.getItem('backrooms.toggleCrouch') === 'on'
    } catch {}
    player.toggleCrouch = toggle.checked
    toggle.onchange = () => {
      player.toggleCrouch = toggle.checked
      player.crouchLatched = false
      try {
        localStorage.setItem('backrooms.toggleCrouch', toggle.checked ? 'on' : 'off')
      } catch {}
    }
    const filter = el('filter') as HTMLSelectElement,
      strength = input('mix')
    try {
      const saved = JSON.parse(localStorage.getItem('backrooms.filter') || 'null')
      if (saved && Array.from(filter.options).some((o) => o.value === saved.name)) {
        filter.value = saved.name
        if (Number.isFinite(saved.strength)) strength.valueAsNumber = saved.strength
      }
    } catch {}
    for (const node of [filter, strength])
      node.addEventListener('input', () => {
        try {
          localStorage.setItem(
            'backrooms.filter',
            JSON.stringify({
              name: filter.value,
              strength: strength.valueAsNumber,
            }),
          )
        } catch {}
      })
    const cameraKeys = ['depthEnabled', 'dof', 'autoFocus', 'focus', 'motionBlur', 'blurAmount', 'found', 'optics']
    try {
      const saved = JSON.parse(localStorage.getItem('backrooms.camera') || '{}')
      for (const id of cameraKeys) {
        const field = input(id)
        if (field.type === 'checkbox') {
          if (typeof saved[id] === 'boolean') field.checked = saved[id]
        } else if (Number.isFinite(saved[id])) field.valueAsNumber = saved[id]
      }
    } catch {}
    const saveCamera = () => {
      const state: Record<string, boolean | number> = {}
      for (const id of cameraKeys) {
        const field = input(id)
        state[id] = field.type === 'checkbox' ? field.checked : field.valueAsNumber
      }
      try {
        localStorage.setItem('backrooms.camera', JSON.stringify(state))
      } catch {}
    }
    for (const id of cameraKeys) input(id).addEventListener('input', saveCamera)
    const saveQuality = () => {
      this.governor = new Adaptive()
      el('suggest').hidden = true
      if (automatic.checked && labels.findIndex((v) => v === quality.value) >= 4)
        quality.value = 'Low'
      try {
        localStorage.setItem('backrooms.adaptive', String(automatic.checked))
        if (automatic.checked) localStorage.removeItem('backrooms.quality')
        else localStorage.setItem('backrooms.quality', quality.value)
      } catch {}
    }
    quality.addEventListener('input', () => {
      automatic.checked = false
      saveQuality()
    })
    automatic.addEventListener('input', saveQuality)
    el('suggest').onclick = () => {
      this.governor.dismiss()
      el('suggest').hidden = true
    }
    const vignette = input('vignette'),
      exposure = input('exposure')
    let standard = { vignette: vignette.value, exposure: exposure.value }
    let currentTier = -1
    const update = () => {
      const tier = labels.findIndex((v) => v === quality.value)
      if (tier !== currentTier) {
        if (tier >= 4) {
          if (currentTier < 4) standard = { vignette: vignette.value, exposure: exposure.value }
          vignette.value = vignette.max
          exposure.value = '-1'
        } else if (currentTier >= 4) {
          vignette.value = standard.vignette
          exposure.value = standard.exposure
        }
        currentTier = tier
      }
      for (const node of document.querySelectorAll<HTMLInputElement>('input[type=range]')) {
        const suffix =
          node.id === 'turnDelay'
            ? ' ms'
            : node.id === 'focus'
              ? ' m'
              : node.id === 'fov'
                ? '°'
                : node.id === 'exposure'
                  ? ' EV'
                  : '%'
        node.parentElement!.querySelector('output')!.textContent =
          node.id === 'turnDelay' && !node.valueAsNumber ? 'Off' : node.value + suffix
      }
      el('mixRow').hidden = filter.selectedIndex === 0
      grade.value.set(
        selected('filter'),
        input('exposure').valueAsNumber,
        input('mix').valueAsNumber / 100,
        grade.value.w,
      )
      lens.value.set(
        +input('vignette').value / 40,
        +input('grain').value / 30,
        +input('lens').value / 100,
        +input('bloom').value / 50,
      )
      const autoFocus = input('autoFocus').checked
      view.focus = autoFocus ? 0 : input('focus').valueAsNumber
      const focusEnabled = input('depthEnabled').checked
      const blurEnabled = input('motionBlur').checked
      el('apertureRow').hidden = el('autoFocusRow').hidden = !focusEnabled
      el('focusRow').hidden = !focusEnabled || autoFocus
      el('shutterRow').hidden = !blurEnabled
      view.aperture = focusEnabled ? input('dof').valueAsNumber / 28 : 0
      view.motionBlur = blurEnabled ? input('blurAmount').valueAsNumber / 100 : 0
      view.mood = input('found').checked ? input('mood').valueAsNumber / 100 : 0
      el('atmosphere').hidden = !input('found').checked
      view.adaptive = input('adaptive').checked

      view.automatic = input('auto').checked
      if (!input('noise').checked) lens.value.y = 0
      if (!input('optics').checked) lens.value.x = lens.value.z = lens.value.w = 0
      view.camera.fov = +input('fov').value
      view.camera.updateProjectionMatrix()
      if (view.quality !== tier) {
        view.quality = tier
        view.resize()
      }
      this.resolution()
    }
    for (const node of document.querySelectorAll('input[type=range],input[type=checkbox],select'))
      node.addEventListener('input', update)
    update()
    input('free').onchange = () => {
      player.photo = input('free').checked
    }
    input('torch').onchange = () => {
      player.torch = input('torch').checked && player.hasTorch && player.battery > 0.01
      input('torch').checked = player.torch
    }
    for (const tab of ['camera', 'world', 'encounter', 'aid', 'dev'])
      el(tab + 'Tab').onclick = () => {
        for (const name of ['camera', 'world', 'encounter', 'aid', 'dev'])
          el(name).hidden = name !== tab
        for (const name of ['camera', 'world', 'encounter', 'aid', 'dev'])
          el(name + 'Tab').setAttribute('aria-pressed', String(tab === name))
        document.querySelector('#panel h1')!.textContent = {
          camera: 'Camera & light',
          world: 'World & sound',
          encounter: 'Encounters',
          aid: 'Accessibility',
          dev: 'Developer',
        }[tab]!
        el('content').scrollTop = 0
      }
    const seed = input('seed')
    seed.oninput = () => (seed.value = seed.value.replace(/\D/g, ''))
    seed.form!.onsubmit = (e) => {
      e.preventDefault()
      restart(Number(seed.value) >>> 0)
    }

    el('lockDev').onclick = () => {
      player.developer = false
      el('developer').hidden = el('devTab').hidden = true
      el('worldTab').click()
      el('worldTab').focus()
    }
    el('shuffle').onclick = () => restart(crypto.getRandomValues(new Uint32Array(1))[0])
    el('save').onclick = save
    el('close').onclick = el('resume').onclick = resume
    window.addEventListener('resize', () => this.resolution())
  }
  get printScale() {
    return selected('print') ? 3840 / Math.max(innerWidth, innerHeight) : 0
  }
  resolution() {
    const c = this.view.renderer.domElement
    const w = this.printScale ? Math.floor(innerWidth * this.printScale) : c.width
    const h = this.printScale ? Math.floor(innerHeight * this.printScale) : c.height
    el('resolution').textContent = w + ' × ' + h + ' · ' + input('quality').value
  }
  access(p: Player, seed: number, cancel: () => void) {
    const reveal = () => {
      this.directory(p, seed)
      el('devTab').click()
      el('devTab').focus()
    }
    if (p.developer) return reveal()
    const dialog = el('access') as HTMLDialogElement
    const field = input('phrase')
    const error = el('accessError')
    const clear = () => {
      error.textContent = ''
      field.removeAttribute('aria-invalid')
    }
    clear()
    field.value = ''
    field.oninput = clear
    el('cancelAccess').onclick = () => dialog.close()
    dialog.onclose = () => {
      field.value = ''
      if (p.developer) reveal()
      else cancel()
    }
    field.form!.onsubmit = (e) => {
      e.preventDefault()
      if (field.value !== 'i am here') {
        error.textContent = 'Incorrect passphrase. Try again.'
        field.setAttribute('aria-invalid', 'true')
        field.select()
        return
      }
      p.developer = true
      dialog.close()
    }
    dialog.showModal()
    field.focus()
  }
  collectedSupplies?: () => ReadonlySet<string>
  private lastExhibit?: { seed: number; key: Exhibit; id: string }
  private directory(player: Player, seed: number) {
    el('developer').hidden = el('devTab').hidden = !player.developer
    if (!player.developer) return
    const button = (label: string, onJump: () => void) => {
      const b = document.createElement('button')
      b.textContent = label
      b.onclick = onJump
      return b
    }
    el('exhibitStatus').textContent = 'Choose the same room again for another location.'
    el('exhibits').replaceChildren(
      ...(Object.keys(exhibits) as Exhibit[]).map((key) => {
        const b = button(exhibits[key][0], () => {
          if (!player.developer) return
          const last = this.lastExhibit
          const spot = locateExhibit(
            seed,
            key,
            last?.seed === seed && last.key === key ? last.id : undefined,
            this.collectedSupplies?.(),
          )
          if (!spot) {
            el('exhibitStatus').textContent =
              key === 'marker' && this.collectedSupplies?.().has('marker')
                ? 'Marker already in your pack. Choose Writing board to try it.'
                : 'No clear approach found for this seed.'
            return
          }
          this.lastExhibit = { seed, key, id: spot.id }
          this.jump(
            spot.level,
            { ...spot, phonePreview: key === 'telephone' },
            undefined,
            spot.storey,
          )
        })
        b.dataset.exhibit = key
        return b
      }),
    )
    el('motionProps').replaceChildren(
      ...(
        [
          ['Slide', 0, -58, 0.38, -0.15],
          ['Film camera', 9.17, -59.46, 2.238, -0.067],
          ['Model town', 8.7, -59.1, 0, -0.06],
          ['Swings', -5, -60, 2.14, -0.24],
          ['Ball pit', -5, -60, 0.97, -0.23],
        ] as const
      ).map(([title, x, z, yaw, pitch]) =>
        button(title, () => this.jump(0, { x, z, yaw, pitch, castle: true })),
      ),
    )
    const status = el('passageStatus')
    status.textContent = 'Face an entrance on this floor. Choose again to find another.'
    el('passages').replaceChildren(
      button('Vast hall', () =>
        this.jump(
          this.level,
          { ...entrance(findHall(seed)), yaw: 0, hall: true },
          undefined,
          this.storey,
        ),
      ),
      ...availableApproaches(this.level).map((kind) => {
        const b = button(approaches[kind], () => {
          const dest = findApproach(seed, this.level, this.storey, player, kind)
          if (dest) this.jump(this.level, dest, undefined, this.storey)
          else status.textContent = 'No matching entrance nearby. Move farther and retry.'
        })
        b.dataset.kind = kind
        return b
      }),
    )
    const deck = input('deck')
    deck.value = '0'
    const go = (id: Level, area?: SpecialWing) => {
      if (!deck.reportValidity()) return
      const floor = deck.valueAsNumber
      const dest = area ? wingLocation(floorSeed(seed, floor), area) : SPAWN
      if (dest) this.jump(id, dest, area, floor)
    }
    el('floors').replaceChildren(...names.map((name, i) => button(name, () => go(i as Level))))
    for (const pool of [true, false]) {
      const entries = sublevels.filter((a) => (a.level === 1) === pool)
      el(pool ? 'poolFloors' : 'otherFloors').replaceChildren(
        ...entries.map((a) => {
          const b = button(a.name, () =>
            this.jump(a.level, sectionLanding(seed, a), undefined, a.storey),
          )
          b.dataset.section = a.key
          const address = document.createElement('span')
          address.textContent = (pool ? '' : names[a.level] + ' ') + deckLabel(a.storey)
          b.append(address)
          return b
        }),
      )
    }
    el('wings').replaceChildren(...wings.map((id) => button(wingNames[id], () => go(0, id))))
  }
  show(
    seed: number,
    level: Level,
    p: Player,
    visited: ReadonlyMap<string, { level: Level; storey: number; swimRoute?: string }>,
    storey = 0,
  ) {
    this.level = level
    this.storey = storey
    this.directory(p, seed)
    const guide = el('localFloors')
    guide.replaceChildren()
    for (const entry of sublevels
      .filter((a) => a.level === level)
      .sort((a, b) => b.storey - a.storey)) {
      const row = document.createElement('div')
      row.className = 'row'
      row.textContent = deckLabel(entry.storey) + ' / ' + entry.name
      const where = document.createElement('output')
      const distance = entry.storey - storey
      where.textContent =
        distance === 0
          ? 'Here'
          : Math.abs(distance) +
            (Math.abs(distance) === 1 ? ' floor ' : ' floors ') +
            (distance > 0 ? 'up' : 'down')
      row.append(where)
      guide.append(row)
    }
    const log = el('visited')
    log.replaceChildren()
    for (const [label, loc] of visited) {
      const button = document.createElement('button')
      button.textContent = label + (loc.swimRoute === 'swim' ? ' / Swim-through' : '')
      button.disabled = loc.level === level && loc.storey === storey
      button.onclick = () => this.jump(loc.level, undefined, undefined, loc.storey)
      log.append(button)
    }
    el('panel').hidden = false
    el('hud').hidden = true
    input('seed').value = String(seed)
    input('free').checked = p.photo
    input('torch').disabled = !p.hasTorch
    input('torch').checked = p.torch
    el('location').textContent = floorName(level, storey)
    this.resolution()
  }
  close() {
    el('panel').hidden = true
    ;(document.activeElement as HTMLElement)?.blur()
  }
  resetWelcome() {
    this.start = 0
  }
  dismissWelcome() {
    this.start = -1e6
  }
  hud(p: Player, fps: number, hint: string, locked: boolean, drag: boolean) {
    el('notice').hidden = true
    const rate = fps + ' FPS'
    if (el('rate').textContent !== rate) el('rate').textContent = el('fps').textContent = rate
    if (!this.start) this.start = performance.now()
    el('hud').hidden = this.opened || p.photo
    if (el('hud').hidden) return
    el('tabPrompt').hidden = locked && performance.now() - this.start > 12000
    el('settings').hidden = locked
    el('fps').hidden = !input('counter').checked
    const msg =
      hint ||
      (performance.now() - this.start < 6200
        ? document.documentElement.classList.contains('mobile')
          ? 'Left stick to walk / Swipe right side to look'
          : drag
            ? 'Drag to look'
            : locked
              ? ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((k) => label(binds.physical(k))).join('') +
                ' to walk / ' +
                label(binds.physical('KeyI')) +
                ' inventory / Esc for settings'
              : 'WASD to walk  ·  Click to look  ·  Esc for settings'
        : '')
    if (el('hint').textContent !== msg) el('hint').textContent = msg
    el('hint').hidden = !msg
    for (const name of ['battery', 'stamina'] as const) {
      const bar = el(name)
      bar.hidden = name === 'battery' ? !p.torch && p.battery > 0.06 : p.stamina >= 0.999
      if (!bar.hidden) bar.style.setProperty('--width', Math.round(p[name] * 100) + '%')
    }
  }
}
