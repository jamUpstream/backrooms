import type { Player } from '../player/player'
import { stickKeys } from '../player/stick'
import { binds } from './accessibility'
import './mobile.css'

const get = (id: string) => document.getElementById(id)!
type Orientation = ScreenOrientation & { lock?: (mode: 'landscape') => Promise<void> }
type AppleRoot = HTMLElement & { webkitRequestFullscreen?: () => void }
type AppleDoc = Document & { webkitFullscreenElement?: Element }
const fullscreen = () =>
  document.fullscreenElement ||
  (document as AppleDoc).webkitFullscreenElement ||
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone

export function mobileScreen() {
  if (
    !matchMedia('(pointer: coarse)').matches &&
    !(
      navigator.maxTouchPoints > 0 &&
      /Android|iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent)
    )
  )
    return
  const root = document.documentElement as AppleRoot
  root.classList.add('mobile')
  const portrait = matchMedia('(orientation: portrait)')
  const gate = get('rotatePhone') as HTMLDialogElement
  const gain = get('swipeGain') as HTMLInputElement
  get('touchSpeed').hidden = get('touchGuide').hidden = false
  get('photoGuide').textContent = 'Move with the stick and arrows. Tap the shutter to save a still.'
  get('pickup').textContent = 'Tap the flashlight to switch it on'
  try {
    gain.value = localStorage.getItem('backrooms.swipe') || gain.defaultValue
  } catch {}
  gain.onchange = () => {
    try {
      localStorage.setItem('backrooms.swipe', gain.value)
    } catch {}
  }
  let pending = false
  const refresh = () => {
    const available = !!(document.fullscreenEnabled || root.webkitRequestFullscreen)
    get('touchFull').hidden = get('turnFull').hidden = !available || !!fullscreen()
    if (portrait.matches && !gate.open) gate.showModal()
    else if (!portrait.matches && gate.open) gate.close()
  }
  const enter = async () => {
    if (pending) return
    pending = true
    try {
      if (!fullscreen()) {
        if (document.fullscreenEnabled) await root.requestFullscreen({ navigationUI: 'hide' })
        else root.webkitRequestFullscreen?.()
      }
    } catch {} // Browser chrome may remain in a restricted tab.
    try {
      await (screen.orientation as Orientation | undefined)?.lock?.('landscape')
    } catch {}
    pending = false
    refresh()
  }
  gate.oncancel = (e) => e.preventDefault()
  get('turnFull').onclick = get('touchFull').onclick = enter
  get('continue').addEventListener('click', enter)
  window.addEventListener('resize', refresh)
  document.addEventListener('fullscreenchange', refresh)
  document.addEventListener('webkitfullscreenchange', refresh)
  portrait.addEventListener('change', refresh)
  refresh()
  return { enter, gate, gain }
}

type Mode = 'play' | 'photo' | 'skip' | 'off'
type Contact = { x: number; y: number; key: string; node: HTMLElement }
export function touchControls(
  p: Player,
  screen: NonNullable<ReturnType<typeof mobileScreen>>,
  pause: () => void,
) {
  const hud = get('touchHud'),
    field = get('touchField'),
    stick = get('stick')
  const knob = stick.querySelector('span')!
  const fingers = new Map<number, Contact>()
  const button = (key: string) =>
    hud.querySelector<HTMLButtonElement>('[data-touch="' + key + '"]')!
  const lamp = button('KeyF'),
    crouch = button('KeyC'),
    hand = button('Space')
  let mode: Mode = 'off',
    walk = new Set<string>(),
    radius = 40
  function send(key: string, down: boolean) {
    if (!key) return
    if (key === 'skip') key = 'Space'
    window.dispatchEvent(
      new KeyboardEvent(down ? 'keydown' : 'keyup', {
        code: binds.physical(key),
        key,
        bubbles: true,
        cancelable: true,
      }),
    )
  }
  function steer(x: number, y: number) {
    const d = Math.hypot(x, y)
    const next = stickKeys(x / radius, y / radius, walk.has('ShiftLeft'))
    for (const k of walk) if (!next.has(k)) send(k, false)
    for (const k of next) if (!walk.has(k)) send(k, true)
    walk = next
    const scale = Math.min(1, radius / Math.max(d, 1))
    knob.style.transform = 'translate(' + x * scale + 'px,' + y * scale + 'px)'
    stick.classList.toggle('run', walk.has('ShiftLeft'))
  }
  function held(key: string) {
    for (const f of fingers.values()) if (f.key === key) return true
    return false
  }
  function release(id: number) {
    const f = fingers.get(id)
    if (!f) return
    fingers.delete(id)
    if (f.key === 'move') {
      steer(0, 0)
      stick.removeAttribute('style')
    } else if (f.key !== 'look' && !held(f.key)) send(f.key, false)
    f.node.classList.remove('held')
  }
  function reset() {
    for (const id of fingers.keys()) release(id)
  }
  function look(dx: number, dy: number) {
    const scale = ((1750 / Math.max(innerWidth, 600)) * gain.valueAsNumber) / 100
    p.mouseLook(dx * scale, dy * scale)
  }
  const gain = screen.gain
  // Activate on the completed tap. Opening on pointerdown can put the
  // menu's close button underneath the browser's subsequent click.
  const panel = get('panel')
  const pauseButton = button('Escape')
  function openPause(event: Event) {
    event.stopPropagation()
    if (
      panel.hidden &&
      (mode === 'play' || mode === 'photo') &&
      !document.querySelector('dialog[open]')
    ) {
      reset()
      pause()
    }
  }
  pauseButton.onclick = openPause
  // A second finger may not generate a compatibility click.
  pauseButton.onpointerup = (e) => {
    if (!e.isPrimary && pauseButton.contains(document.elementFromPoint(e.clientX, e.clientY)))
      openPause(e)
  }
  hud.oncontextmenu = (e) => e.preventDefault()
  hud.onpointerdown = (e) => {
    if (document.querySelector('dialog[open]') || !get('panel').hidden) return
    if (mode === 'off' || screen.gate.open || e.button !== 0) return
    const node = (e.target as Element).closest('button') ?? field
    if (node.id === 'touchFull' || node.dataset.touch === 'Escape') return
    const x = e.clientX,
      y = e.clientY
    let key = node.dataset.touch
    if (node === field) {
      if (mode === 'skip') return
      key = x < innerWidth * 0.43 ? 'move' : 'look'
    }
    if (!key) return
    e.preventDefault()
    for (const f of fingers.values())
      if (f.key === key || (node !== field && f.node === node)) return
    hud.setPointerCapture(e.pointerId)
    const finger = { node, x, y, key }
    fingers.set(e.pointerId, finger)
    if (key === 'move') {
      const box = stick.getBoundingClientRect()
      radius = box.width * 0.38
      const cx = box.left + box.width / 2,
        cy = box.top + box.height / 2
      if (Math.hypot(cx - x, cy - y) < box.width * 0.56) {
        finger.x = cx
        finger.y = cy
        steer(x - cx, y - cy)
      } else {
        stick.style.left = x - box.width / 2 + 'px'
        stick.style.bottom = innerHeight - y - box.height / 2 + 'px'
      }
    } else if (key !== 'look') {
      node.classList.add('held')
      send(key, true)
    }
  }
  hud.onpointermove = (e) => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y
    if (f.key === 'move') steer(dx, dy)
    else if (
      f.key === 'look' ||
      f.key === 'KeyM' ||
      f.key === 'KeyC' ||
      f.key === 'Space' ||
      f.node.dataset.touch === 'KeyQ' ||
      f.node.dataset.touch === 'KeyE'
    ) {
      look(dx, dy)
      f.x = e.clientX
      f.y = e.clientY
    } else if (f.node.dataset.touch === 'KeyR') {
      const k = Math.abs(dx) < 24 ? 'KeyR' : dx < 0 ? 'KeyQ' : 'KeyE'
      if (f.key !== k) {
        const prior = f.key
        const alreadyHeld = held(k)
        f.key = k
        if (!held(prior)) send(prior, false)
        if (!alreadyHeld) send(k, true)
      }
    }
  }
  hud.onpointerup = hud.onpointercancel = hud.onlostpointercapture = (e) => release(e.pointerId)
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
  window.addEventListener('resize', reset)
  let lastVertical: boolean | undefined,
    lastAction: boolean | undefined,
    lastTorch: boolean | undefined
  return (next: Mode, swim: boolean, interact: boolean) => {
    if (mode !== next) {
      reset()
      mode = next
      hud.dataset.mode = mode
      hud.hidden = mode === 'off'
    }
    if (mode !== 'play' && mode !== 'photo') return
    const vertical = swim || p.photo,
      use = interact && !p.photo
    const latched = !vertical && p.toggleCrouch ? String(p.crouchLatched) : null
    if (crouch.getAttribute('aria-pressed') !== latched) {
      if (latched === null) crouch.removeAttribute('aria-pressed')
      else crouch.setAttribute('aria-pressed', latched)
    }
    if (lastVertical !== vertical) hud.classList.toggle('vertical', (lastVertical = vertical))
    if (lastAction !== use) {
      hud.classList.toggle('useHand', (lastAction = use))
      hand.classList.toggle('ready', use)
    }
    if (lamp.disabled !== !p.hasTorch) lamp.disabled = !p.hasTorch
    if (lastTorch !== p.torch) lamp.setAttribute('aria-pressed', String((lastTorch = p.torch)))
  }
}
