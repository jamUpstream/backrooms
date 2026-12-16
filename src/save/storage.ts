import { read, recover, seal, validateRun, type Pair, type RecordFile, type Run } from './schema'
export type Command = {
  op: 'list' | 'load' | 'write' | 'import' | 'delete' | 'legacy' | 'pack'
  slot: number
  run?: Run
  picture?: string
  raw?: string
}
let connection: Promise<IDBDatabase> | undefined
function database() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const q = indexedDB.open('backrooms.runs', 1)
    q.onupgradeneeded = () => q.result.createObjectStore('archive')
    q.onblocked = () => reject(Error('Storage blocked. Close other game tabs and try again.'))
    q.onerror = () => reject(q.error)
    q.onsuccess = () => {
      q.result.onversionchange = () => {
        q.result.close()
        connection = undefined
      }
      resolve(q.result)
    }
  }).catch((e) => {
    connection = undefined
    throw e
  }))
}
export async function execute(c: Command) {
  const db = await database()
  let file: RecordFile | undefined
  if (c.op === 'import') file = read(JSON.parse(c.raw!))
  if (c.op === 'write') {
    if (!validateRun(c.run!)) throw Error('Run could not be saved. Previous save kept.')
    file = seal(c.run!, c.picture || '', Date.now())
  }
  return new Promise((resolve, reject) => {
    const writing = !!file || c.op === 'delete' || c.op === 'pack'
    const tx = db.transaction('archive', writing ? 'readwrite' : 'readonly')
    const store = tx.objectStore('archive')
    let result: unknown
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(tx.error ?? Error('Storage unavailable.'))
    const key = c.op === 'legacy' || c.op === 'pack' ? 'pack:' + c.slot : c.slot
    if (c.op === 'delete') {
      store.delete(key)
      return
    }
    if (c.op === 'pack') {
      store.put(c.raw, key)
      return
    }
    const q = store.get(key)
    q.onsuccess = () => {
      try {
        if (c.op === 'legacy') {
          result = q.result
          return
        }
        const pair: Pair = q.result ?? {}
        const previous = recover(pair)
        if (file) {
          store.put({ current: file, backup: previous?.file }, key)
          result = file.preview
        } else if (previous)
          result =
            c.op === 'list'
              ? { preview: previous.file.preview, recovered: previous.recovered }
              : previous
      } catch (err) {
        reject(err)
      }
    }
  })
}
