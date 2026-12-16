import type { Command } from './storage'
import StorageWorker from './worker?worker'
const worker = new StorageWorker()
let serial = 0
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>()
worker.onmessage = ({ data: { id, value, error } }) => {
  const p = pending.get(id)
  if (error) p?.reject(Error(error))
  else p?.resolve(value)
  pending.delete(id)
}
worker.onerror = () => {
  for (const p of pending.values()) p.reject(Error('Save storage unavailable.'))
  pending.clear()
}
export function archive<T = void>(cmd: Command) {
  return new Promise<T>((resolve, reject) => {
    const id = ++serial
    pending.set(id, { resolve: (v) => resolve(v as T), reject })
    worker.postMessage({ id, cmd })
  })
}
