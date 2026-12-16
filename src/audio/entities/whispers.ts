import type { Appearance, Cue } from '../../entities/peekers/family'
import type { Player } from '../../player/player'
import { hash, random } from '../../gen/types'
import { caption } from '../../ui/accessibility'

const labels = {
  breath: 'A drawn breath',
  creak: 'Dry joints creak',
  scrape: 'Fingers scrape the wall',
  tone: 'A falling tone',
  skip: 'A loud skipping loop',
  step: 'Heavy footfall',
  rip: 'Broken signal',
}
export function samples(seed: number, cue: Cue) {
  const rng = random(hash(seed, 98, 29)),
    rate = 16000
  const time = {
    skip: 0.58,
    rip: 0.27,
    creak: 0.85,
    step: 0.44,
    breath: 1.26,
    tone: 0.54,
    scrape: 0.97,
  }[cue]
  const data = new Float32Array(Math.floor(time * rate))
  let filtered = 0,
    phase = 0,
    hold = 0
  const hz = 1 + rng() * 0.19
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      u = t / time,
      n = rng() * 2 - 1
    filtered += 0.105 * (n - filtered)
    const env = Math.sin(Math.PI * u) ** 1.28
    let v = 0
    if (cue === 'skip' || cue === 'rip') {
      if (i % 6 === 0)
        hold = Math.round((Math.sin(850 * t) + Math.sin(1391 * t) + n * 1.2) * 6) / 18
      const repeat = i % 1216
      if (i < 1216) data[i] = hold * Math.sin((Math.PI * repeat) / 1216)
      else data[i] = data[repeat]
      continue
    }
    if (cue === 'breath') v = filtered * 0.89 + n * 0.018
    if (cue === 'tone') v = 0.18 * Math.sin(hz * (2160 * t - 1390 * t * t))
    if (cue === 'scrape')
      v = (n * 0.16 + filtered) * (0.46 + 0.54 * Math.cos(27 * t + Math.sin(t * 16)) ** 6)
    if (cue === 'creak') {
      phase += hz * (0.042 + 0.046 * u + 0.003 * n)
      v = 0.17 * Math.sin(phase) * (0.51 + 0.49 * Math.sin(t * 59)) + 0.32 * filtered
    }
    if (cue === 'step')
      v = (0.66 * Math.sin(421 * t - 240 * t * t) + filtered * 1.53) * Math.exp(-u * 5)
    data[i] = v * env
  }
  if (cue === 'skip' || cue === 'rip')
    for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, i / 350, (data.length - i) / 1550)
  return data
}
export function whisper(
  c: AudioContext,
  bus: GainNode,
  early: GainNode,
  e: Appearance,
  cue: Cue,
  p: Player,
) {
  const data = samples(e.seed, cue),
    src = c.createBufferSource(),
    pan = c.createPanner(),
    gain = c.createGain()
  src.buffer = c.createBuffer(1, data.length, 16000)
  src.buffer.getChannelData(0).set(data)
  src.playbackRate.value = 1 / Math.sqrt(e.scale)
  const x = e.x - p.x,
    z = e.z - p.z,
    a = p.yaw + p.rearAngle
  pan.positionX.value = x * Math.cos(a) - z * Math.sin(a)
  pan.positionZ.value = x * Math.sin(a) + z * Math.cos(a)
  pan.positionY.value = e.site.y - p.eye
  pan.refDistance = cue === 'skip' ? 9 : 5
  pan.rolloffFactor = 0.69
  gain.gain.value =
    (cue === 'skip' ? 0.35 : cue === 'step' ? 0.66 : cue === 'rip' ? 0.13 : 0.42) *
    Math.sqrt(e.scale)
  src.connect(gain).connect(pan)
  pan.connect(bus)
  pan.connect(early)
  src.start()
  caption(
    labels[cue] +
      (Math.abs(pan.positionX.value) < 1.2
        ? ''
        : pan.positionX.value > 0
          ? ' on the right'
          : ' on the left'),
    1250,
  )
}
