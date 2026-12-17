import { describe, expect, it } from 'vitest'
import { mixHorror } from '../src/audio/horror'
import { samples } from '../src/audio/entities/whispers'
import { lineAudio } from '../src/audio/telephone'

const packed = Object.keys(import.meta.glob('../src/audio/local/*.json')).length > 0
function rms(data: Float32Array) {
  return Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length)
}

describe(packed ? 'Edited horror mix' : 'Procedural fallback', () => {
  for (const cue of ['thump', 'howl', 'skip', 'rip', 'laugh', 'buzz'] as const) {
    it(cue + ' retains timing, headroom and level', () => {
      const phone = cue === 'laugh' || cue === 'buzz'
      const dry = phone ? lineAudio(cue) : samples(2417, cue)
      const wet = mixHorror(cue, dry.slice())
      const peak = wet.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
      const delta = rms(wet.map((v, i) => v - dry[i]))

      expect(wet.length).toBe(dry.length)
      expect(peak).toBeLessThan(packed ? 0.83 : 1)
      expect(peak).toBeGreaterThan(0.06)
      expect(rms(wet) / rms(dry)).toBeGreaterThan(0.75)
      expect(rms(wet) / rms(dry)).toBeLessThan(1.25)
      if (packed) expect(delta).toBeGreaterThan(0.005)
      else expect(delta).toBe(0)
      if (phone) {
        expect(wet.subarray(0, 4410)).toEqual(dry.subarray(0, 4410))
        expect(wet.subarray(60417)).toEqual(dry.subarray(60417))
      }
    })
  }
  it('leaves ordinary footsteps alone', () => {
    const dry = samples(42, 'step')
    expect(mixHorror('step', dry.slice())).toEqual(dry)
  })
})
