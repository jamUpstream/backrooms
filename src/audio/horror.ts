import { recording } from './recordings'
import type { Cue } from '../entities/peekers/family'
import type { Reply } from './telephone'

const dryGain = {
  thump: 0.91,
  howl: 0.75,
  skip: 0.78,
  rip: 0.78,
  laugh: 0.32,
  buzz: 0.86,
}
// Mix into each freshly synthesized mono buffer before pitch and spatialization.
// Leave both receiver clicks intact, including their original volume.
export function mixHorror(cue: Cue | Reply, data: Float32Array) {
  const layer = recording(cue)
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
