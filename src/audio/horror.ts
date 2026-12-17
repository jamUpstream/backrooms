import type { Cue } from '../entities/peekers/family'
import type { Reply } from './telephone'

// Optional local render from npm run audio:prepare. Inline it with the game so
// even the first encounter needs no fetch, codec startup or extra audio node.
const pack = import.meta.glob<Record<string, string>>('./local/*.json', {
  eager: true,
  import: 'default',
})['./local/horror.json']

const dryGain = {
  thump: 0.91,
  howl: 0.75,
  skip: 0.78,
  rip: 0.78,
  laugh: 0.32,
  buzz: 0.86,
}
const layers = new Map<string, Float32Array>()
if (pack) {
  for (const [cue, encoded] of Object.entries(pack)) {
    const bytes = atob(encoded)
    const layer = new Float32Array(bytes.length / 2)
    for (let i = 0; i < layer.length; i++) {
      const value = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8)
      layer[i] = (value >= 32768 ? value - 65536 : value) / 32768
    }
    layers.set(cue, layer)
  }
}

// Mix into each freshly synthesized mono buffer before pitch and spatialization.
// Leave both receiver clicks intact, including their original volume.
export function mixHorror(cue: Cue | Reply, data: Float32Array) {
  const layer = layers.get(cue)
  if (!layer || !(cue in dryGain)) return data
  const offset = cue === 'laugh' || cue === 'buzz' ? 4410 : 0
  const gain = dryGain[cue as keyof typeof dryGain]
  for (let i = 0; i < layer.length; i++) {
    const mixed = data[i + offset] * gain + layer[i]
    data[i + offset] =
      Math.abs(mixed) <= 0.72
        ? mixed
        : Math.sign(mixed) * (0.72 + 0.1 * Math.tanh((Math.abs(mixed) - 0.72) * 10))
  }
  return data
}
