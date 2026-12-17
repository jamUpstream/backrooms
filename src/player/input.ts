import { action } from '../ui/accessibility'
import type { Player } from './player'
export function input(
  canvas: HTMLCanvasElement,
  p: Player,
  paused: () => boolean,
  busy: () => boolean,
  open: () => void,
  resume: () => void,
  save: () => void,
  sound: () => void,
  access: () => void,
  torchUsed: () => void,
  take: () => boolean,
  blocked: () => boolean,
  swimming: () => boolean,
) {
  const state = { drag: false }
  let dragging = false,
    locked = false
  function lock() {
    if(document.documentElement.classList.contains('mobile'))return
    if (document.pointerLockElement === canvas) return
    try {
      void canvas.requestPointerLock()?.catch(() => (state.drag = true))
    } catch {
      state.drag = true
    }
  }
  document.addEventListener('pointerlockerror', () => (state.drag = true))
  document.addEventListener('pointerlockchange', () => {
    if (locked && !document.pointerLockElement && !paused()) open()
    locked = document.pointerLockElement === canvas
    if (locked) state.drag = false
  })
  window.addEventListener('blur', () => {
    if (!paused()) open()
  })
  document.addEventListener('mousemove', (e) => {
    if (!paused() && !busy() && (document.pointerLockElement === canvas || dragging))
      p.mouseLook(e.movementX, e.movementY)
  })
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onmousedown = (e) => {
    if (e.button === 2) {
      if (!paused() && !busy() && !p.photo) p.keys.add('MouseRight')
      return
    }
    if (e.button !== 0) return
    if (paused()) return
    sound()
    if (state.drag) dragging = true
    else if (document.pointerLockElement === canvas) {
      if (p.photo) save()
      else if (!busy()) {
        p.markTap = true
        p.keys.add('MouseLeft')
      }
    } else lock()
  }
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) p.keys.delete('MouseRight')
    if (e.button === 0) {
      dragging = false
      p.keys.delete('MouseLeft')
    }
  })
  window.addEventListener('keydown', (e) => {
    if (blocked()) return
    if (e.repeat || e.isComposing || document.querySelector('dialog[open]')) return
    if ((action(e) === 'Backquote' || e.key === '`') && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault()
      if (!busy()) access()
      return
    }
    if (e.key === 'Escape') {
      if (paused()) resume()
      else open()
      return
    }
    if (paused() || e.metaKey || e.altKey) return
    // Consume a pickup here so the same press cannot also start a lift or enter cover.
    const key = action(e)
    if (key === 'Space') p.swimUp = true
    if ((key === 'Space' || key === 'PadTake') && !p.photo && take()) {
      e.preventDefault()
      return
    }
    if ((key === 'KeyM' || key === 'PadTake') && !p.photo && !busy()) {
      p.markTap = true
      p.keys.add(key)
      e.preventDefault()
      return
    }
    if (action(e) === 'ShiftLeft' || action(e) === 'ShiftRight') {
      p.keys.add(action(e))
      return
    }
    if (
      ![
        'KeyA',
        'KeyD',
        'KeyW',
        'KeyS',
        'KeyR',
        'KeyQ',
        'KeyE',
        'KeyC',
        'KeyP',
        'KeyF',
        'Space',
        'ControlLeft',
        'ControlRight',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Enter',
      ].includes(action(e))
    )
      return
    e.preventDefault()
    sound()
    if (action(e) === 'KeyF' && p.toggleTorch()) torchUsed()
    if (action(e) === 'KeyP') p.photo = !p.photo
    if (action(e) === 'Enter' && p.photo) save()
    p.press(key, swimming())
  })

  window.addEventListener('keyup', (e) => {
    if (action(e) === 'Space') p.swimUp = false
    if (p.photo || action(e) !== 'Space') p.keys.delete(action(e))
  })
  return { state, lock }
}
