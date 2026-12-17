import { mixHorror } from '../horror'
import type { Appearance, Cue } from '../../entities/peekers/family'
import type { Player } from '../../player/player'
import { hash, random } from '../../gen/types'
import { caption } from '../../ui/accessibility'

const labels = {
  call: 'A voice repeats two broken syllables',
  howl: 'A shrill howl',
  pulse: 'A breath catches beside you',
  hum: 'A low wavering hum',
  giggle: 'A thin rising giggle',
  thump: 'A heavy step shakes the floor',
  rattle: 'The latch rattles. Leave the locker!',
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
    call: 1.32,
    howl: 1.14,
    pulse: 1.6,
    hum: 1.68,
    giggle: 1.14,
    thump: 0.69,
    rattle: 1.2,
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
    if (cue === 'call' || cue === 'howl') {
      // Two resonances above a rough glottal pulse. The second syllable
      // rises like a question. A noisy high register takes over on pursuit.
      const howl = cue === 'howl'
      const syllable =
        Math.exp(-(((u - 0.25) / 0.145) ** 2)) + Math.exp(-(((u - 0.68) / 0.205) ** 2))
      const pitch = howl
        ? 182 + 197 * Math.sin(Math.PI * u) + 26 * Math.sin(67 * t)
        : 104 + 58 * u + 9 * Math.sin(16 * t)
      phase += (2 * Math.PI * hz * pitch * (1 + filtered * 0.045)) / rate
      const pulse = Math.sin(phase + 0.34 * Math.sin(phase * 0.5))
      const throat =
        Math.sin(phase * 3 + 1.62 * pulse) + 0.58 * Math.sin(phase * 7 + 1.4 * Math.sin(t * 8))
      v = howl
        ? 0.19 * throat + 0.1 * pulse + 0.19 * filtered + 0.046 * n
        : syllable * (0.16 * pulse + 0.112 * throat + 0.21 * filtered) + 0.061 * filtered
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
    if (cue === 'hum')
      v = 0.39 * Math.sin(556 * t + Math.sin(t * 12) * 0.71) + 0.14 * Math.sin(857 * t)
    if (cue === 'pulse') v = (filtered + 0.21 * Math.sin(392 * t)) * Math.sin(t * 7) ** 4
    if (cue === 'giggle')
      v = 0.31 * Math.sin(hz * 2262 * t + 13 * Math.sin(t * 31)) * Math.sin(t * 11) ** 4
    if (cue === 'thump')
      v = (0.79 * Math.sin(358 * t - 91 * t * t) + 0.7 * filtered + 0.105 * n) * Math.exp(-3 * u)
    if (cue === 'rattle')
      v =
        (0.38 * Math.sin(5102 * t) + 0.31 * n + 0.24 * Math.sin(8761 * t)) * Math.sin(13 * t) ** 10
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
  const data = mixHorror(cue, samples(e.seed, cue)),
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
  pan.refDistance =
    cue === 'call' || cue === 'howl' ? 16 : cue === 'thump' ? 18 : cue === 'skip' ? 9 : 5
  pan.rolloffFactor = 0.69
  gain.gain.value =
    (cue === 'thump'
      ? 0.96
      : cue === 'skip'
        ? 0.35
        : cue === 'step'
          ? 0.66
          : cue === 'rip'
            ? 0.13
            : 0.42) * Math.sqrt(e.scale)
  src.connect(gain).connect(pan)
  pan.connect(bus)
  pan.connect(early)
  src.start()
  caption(
    (cue === 'scrape' && e.species === 'spindle'
      ? e.roof !== undefined
        ? 'Scraping overhead'
        : 'Scraping across the floor'
      : labels[cue]) +
      (Math.abs(pan.positionX.value) < 1.2
        ? ''
        : pan.positionX.value > 0
          ? ' on the right'
          : ' on the left'),
    1250,
  )
}
