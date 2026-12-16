import { execute, type Command } from './storage'
let tail = Promise.resolve()
self.onmessage = ({ data }: { data: { id: number; cmd: Command } }) => {
  tail = tail.then(async () => {
    try {
      self.postMessage({ id: data.id, value: await execute(data.cmd) })
    } catch (e) {
      const name = (e as Error).name
      const error =
        name === 'QuotaExceededError'
          ? 'Storage full. Previous save kept. Export or delete a slot.'
          : name === 'SecurityError' || name === 'InvalidStateError'
            ? 'Storage is blocked. Enable site storage to save.'
            : name === 'SyntaxError'
              ? 'Invalid save file.'
              : (e as Error).message
      self.postMessage({ id: data.id, error })
    }
  })
}
