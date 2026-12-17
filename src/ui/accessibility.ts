import { Bindings, label, actions, padKeys, pickPad } from '../player/bindings'
import type { Player } from '../player/player'
const get = (id: string) => document.getElementById(id) as HTMLInputElement
const saved = (k: string) => {
  try {
    return localStorage.getItem('backrooms.' + k)
  } catch {
    return null
  }
}
const save = (k: string, v: string) => {
  try {
    localStorage.setItem('backrooms.' + k, v)
  } catch {}
}
export const prefs = { steady: false, reduceGlitch: false, captions: false, bgm: true }
export const binds = new Bindings(true)
export const action = (e: KeyboardEvent) => binds.action(e.code)
let expiry = 0
let captionOwner: object | undefined
export function clearCaption(owner?: object) {
  if (owner && owner !== captionOwner) return
  clearTimeout(expiry)
  captionOwner = undefined
  get('subtitle').hidden = true
}
export function caption(text: string, duration = 2200, owner?: object) {
  if (!prefs.captions) return
  captionOwner = owner
  const node = get('subtitle')
  node.textContent = text
  node.hidden = false
  clearTimeout(expiry)
  expiry = window.setTimeout(() => clearCaption(), duration)
}
export function accessibility() {
  document.body.classList.remove('pending')
  for (const k of ['steady', 'captions', 'bgm'] as const) {
    const box = get(k)
    const update = (v: boolean) => {
      prefs[k] = v
      box.checked = v
      if (k === 'captions' && !v) get('subtitle').hidden = true
    }
    update(
      saved(k) === null
        ? k === 'steady'
          ? matchMedia('(prefers-reduced-motion: reduce)').matches
          : prefs[k]
        : saved(k) === '1',
    )
    box.onchange = () => {
      update(box.checked)
      save(k, box.checked ? '1' : '0')
    }
  }
  try {
    binds.restore(JSON.parse(saved('keys') ?? '[]'))
  } catch {}
  let capture = -1
  function paint() {
    get('bindings').replaceChildren(
      ...binds.keys.map((code, i) => {
        const row = document.createElement('label'),
          b = document.createElement('button')
        row.textContent = actions[code]
        b.textContent = capture === i ? 'Press key' : label(binds.slots[i])
        b.onclick = () => {
          capture = i
          paint()
        }
        row.appendChild(b)
        return row
      }),
    )
    const hint = document.querySelector('#pickup kbd')
    if (hint) hint.textContent = label(binds.physical('KeyF'))
  }
  paint()
  get('defaults').onclick = () => {
    capture = -1
    binds.slots = [...binds.keys]
    save('keys', '[]')
    paint()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (capture < 0) return
      if (get('panel').hidden || get('aid').hidden) {
        capture = -1
        paint()
        return
      }
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.code !== 'Escape' && !binds.assign(capture, e.code)) return
      save('keys', JSON.stringify(binds.slots))
      capture = -1
      paint()
    },
    true,
  )
  document.addEventListener(
    'pointerdown',
    () => {
      if (capture >= 0) {
        capture = -1
        paint()
      }
    },
    true,
  )
}
export function gamepad(p: Player) {
  const root = document.documentElement
  const mobile = root.classList.contains('mobile')
  const touch = () => root.classList.remove('usingPad')
  if (mobile) document.addEventListener('pointerdown', touch, true)
  let held = new Set<string>(),
    prior = 0,
    active = false
  const send = (key: string, down: boolean) =>
    window.dispatchEvent(
      new KeyboardEvent(down ? 'keydown' : 'keyup', {
        code: binds.physical(key),
        key,
        bubbles: true,
        cancelable: true,
      }),
    )
  return (now: number, paused: boolean, busy: boolean) => {
    let pad: Gamepad | null | undefined
    try {
      if (!document.hidden && (mobile || document.hasFocus()) && navigator.getGamepads)
        pad = pickPad(navigator.getGamepads(), mobile)
    } catch {}
    const dt = Math.min(0.05, (now - prior) * 0.001)
    prior = now
    if (!pad && !held.size && !active) return
    const next = pad ? padKeys(pad) : new Set<string>()
    if (mobile && pad) {
      if (!p.photo && next.delete('Enter')) next.add('Tab')
      if (
        !root.classList.contains('usingPad') &&
        (next.size || Math.abs(pad.axes[2]) > 0.18 || Math.abs(pad.axes[3]) > 0.18)
      )
        root.classList.add('usingPad')
    }
    if (!!pad !== active) {
      if (!pad) touch()
      active = !!pad
      get('padInfo').textContent = pad ? 'Connected / ' + pad.id : 'Connect a standard gamepad.'
    }
    const dialog = document.querySelector('dialog[open]')
    const panel = dialog ?? (paused ? get('panel') : null)
    for (const k of held) if (!next.has(k)) send(k, false)
    for (const k of next)
      if (!held.has(k)) {
        if (!panel) {
          send(k, true)
          continue
        }
        const focused = document.activeElement as HTMLElement
        if (k === 'KeyC' || k === 'Escape' || (k === 'KeyI' && dialog?.id === 'bag')) {
          if (dialog) (dialog as HTMLDialogElement).close()
          else send('Escape', true)
          break
        } else if (dialog?.id === 'bag' && (k === 'Digit1' || k === 'Digit2')) {
          dialog.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: k === 'Digit1' ? 'ArrowLeft' : 'ArrowRight',
            }),
          )
        } else if (k === 'Space' && panel.contains(focused)) {
          focused.click()
          if (dialog?.id === 'bag' && focused.closest('#stock')) {
            const use = get('packUse')
            if (!use.hidden && !use.disabled) use.focus()
          }
        } else if (k === 'KeyI' || k === 'KeyP') {
          const nodes = Array.from(
            panel.querySelectorAll<HTMLElement>(
              'button:not(:disabled),input:not(:disabled),select:not(:disabled)',
            ),
          ).filter((n) => n.getClientRects().length)
          const i = nodes.indexOf(focused)
          nodes[i < 0 ? 0 : (i + (k === 'KeyI' ? -1 : 1) + nodes.length) % nodes.length]?.focus()
        } else if ((k === 'Digit1' || k === 'Digit2') && panel.contains(focused)) {
          const n = k === 'Digit1' ? -1 : 1
          if (focused instanceof HTMLSelectElement)
            focused.selectedIndex = Math.max(
              0,
              Math.min(focused.options.length - 1, focused.selectedIndex + n),
            )
          else if (focused instanceof HTMLInputElement && focused.type === 'range')
            focused.stepUp(n)
          else continue
          for (const type of ['input', 'change'])
            focused.dispatchEvent(new Event(type, { bubbles: true }))
        }
      }
    if (pad && !panel && !busy) {
      const look = (v = 0) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.15) ** 1.5 * dt * 1570
      p.mouseLook(look(pad.axes[2]), look(pad.axes[3]))
    }
    held = next
  }
}
