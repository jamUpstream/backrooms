import type { WebGPURenderer } from 'three/webgpu'
import { Cadence, limits } from '../settings/pacing'

// Three r187 schedules node-frame updates through its Animation context. Swap only
// the scheduling context, keeping the renderer's frame bookkeeping on every draw.
type FrameSource = Pick<Window, 'requestAnimationFrame' | 'cancelAnimationFrame'>
type Driver = { setContext(context: FrameSource): void }
export function installPacing(renderer: WebGPURenderer, queue?: GPUQueue, mobile = false) {
  const driver = (renderer as unknown as { _animation?: Driver })._animation
  const vsync = document.querySelector<HTMLInputElement>('#vsync')!
  const cap = document.querySelector<HTMLSelectElement>('#frameLimit')!
  const note = document.getElementById('paceNote')!
  const gl = (renderer.backend as unknown as { gl?: WebGL2RenderingContext }).gl
  // Older fallback builds always persisted VSync as on, even on phones
  // where the control was disabled. Keep explicit mobile choices separately.
  const syncKey = mobile ? 'backrooms.mobileVsync' : 'backrooms.vsync'
  vsync.checked = !mobile
  const cadence = new Cadence()
  const channel = new MessageChannel()
  let ticket = 0,
    raf = 0,
    timer = 0,
    callback: FrameRequestCallback | undefined
  try {
    const value = Number(localStorage.getItem('backrooms.limit'))
    if (limits.some((n) => n === value)) cap.value = String(value)
    const stored = localStorage.getItem(syncKey)
    if (stored !== null) vsync.checked = stored !== 'off'
  } catch {}
  if ((!queue && !gl?.fenceSync) || !driver?.setContext) {
    vsync.checked = true
    vsync.disabled = true
  }
  function apply() {
    note.textContent = vsync.checked
      ? 'Follows the display refresh rate.'
      : 'Draws independently. The browser controls display refresh.'
    try {
      localStorage.setItem('backrooms.limit', cap.value)
      if (!vsync.disabled) localStorage.setItem(syncKey, vsync.checked ? 'on' : 'off')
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
  function schedule(id: number) {
    if (id !== ticket) return
    const delay = cadence.delay(performance.now())
    if (delay >= 1) timer = window.setTimeout(() => deliver(id), delay)
    else channel.port2.postMessage(id)
  }
  function syncFallback(id: number) {
    if (id !== ticket) return
    vsync.checked = true
    vsync.disabled = true
    apply()
    raf = requestAnimationFrame(() => deliver(id))
  }
  // WebGL fences must be checked in a later task. Never spin on the GPU
  // and never queue up more draws while the previous frame is outstanding.
  function afterGL(id: number, ctx: WebGL2RenderingContext) {
    const fence = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!fence) return syncFallback(id)
    ctx.flush()
    function check() {
      if (id !== ticket) {
        ctx.deleteSync(fence)
        return
      }
      const status = ctx.clientWaitSync(fence!, 0, 0)
      if (status === ctx.TIMEOUT_EXPIRED) {
        window.setTimeout(check, 1)
        return
      }
      ctx.deleteSync(fence)
      if (status === ctx.WAIT_FAILED) syncFallback(id)
      else schedule(id)
    }
    window.setTimeout(check, 0)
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
          if (id !== ticket) return
          if (queue)
            void queue.onSubmittedWorkDone().then(
              () => schedule(id),
              () => syncFallback(id),
            )
          else if (gl) afterGL(id, gl)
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
