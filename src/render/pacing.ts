import type { WebGPURenderer } from 'three/webgpu'
import { Cadence, limits } from '../settings/pacing'

// Three r187 schedules node-frame updates through its Animation context. Swap only
// the scheduling context, keeping the renderer's frame bookkeeping on every draw.
type FrameSource = Pick<Window, 'requestAnimationFrame' | 'cancelAnimationFrame'>
type Driver = { setContext(context: FrameSource): void }
export function installPacing(renderer: WebGPURenderer, queue?: GPUQueue) {
  const driver = (renderer as unknown as { _animation?: Driver })._animation
  const vsync = document.querySelector<HTMLInputElement>('#vsync')!
  const cap = document.querySelector<HTMLSelectElement>('#frameLimit')!
  const note = document.getElementById('paceNote')!
  const cadence = new Cadence()
  const channel = new MessageChannel()
  let ticket = 0,
    raf = 0,
    timer = 0,
    callback: FrameRequestCallback | undefined
  try {
    const value = Number(localStorage.getItem('backrooms.limit'))
    if (limits.some((n) => n === value)) cap.value = String(value)
    vsync.checked = localStorage.getItem('backrooms.vsync') !== 'off'
  } catch {}
  if (!queue || !driver?.setContext) {
    vsync.checked = true
    vsync.disabled = true
  }
  function apply() {
    note.textContent = vsync.checked
      ? 'Follows the display refresh rate.'
      : 'Draws independently. The browser controls display refresh.'
    try {
      localStorage.setItem('backrooms.limit', cap.value)
      localStorage.setItem('backrooms.vsync', vsync.checked ? 'on' : 'off')
    } catch {}
  }
  cap.addEventListener('change', apply)
  vsync.addEventListener('change', apply)
  apply()
  const deliver = (id: number) => {
    if (id !== ticket || !callback) return
    const fn = callback
    callback = undefined
    fn(performance.now())
  }
  channel.port1.onmessage = (e) => deliver(e.data)
  driver?.setContext?.({
    requestAnimationFrame(fn) {
      const id = ++ticket
      callback = fn
      if (vsync.checked || document.hidden) {
        raf = requestAnimationFrame(() => deliver(id))
      } else {
        // Three queues its next frame *before* drawing. Wait until this submit
        // has completed to avoid an unbounded backlog of command buffers.
        queueMicrotask(() => {
          void queue!.onSubmittedWorkDone().then(
            () => {
              if (id !== ticket) return
              const delay = cadence.delay(performance.now())
              if (delay >= 1) timer = window.setTimeout(() => deliver(id), delay)
              else channel.port2.postMessage(id)
            },
            () => deliver(id),
          )
        })
      }
      return id
    },
    cancelAnimationFrame(id) {
      if (id !== ticket) return
      ticket++
      callback = undefined
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    },
  })
  return {
    get limit() {
      return Number(cap.value)
    },
    due(now: number, paused: boolean) {
      const cap = Number(this.limit)
      return cadence.due(now, paused ? Math.min(30, cap || 30) : cap)
    },
  }
}
