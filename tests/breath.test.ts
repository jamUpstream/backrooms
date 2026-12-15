import { expect, it } from 'vitest'
import { Breath, synthBreath, breathRate, type Puff } from '../src/audio/breath'

function simulate(seed: number, run: (t: number) => boolean) {
  const lungs = new Breath(seed)
  const events: (Puff & { time: number })[] = []
  let stamina = 1
  for (let i = 0; i < 3600; i++) {
    const time = i / 60
    const sprint = run(time)
    stamina = Math.min(1, Math.max(0, stamina + (sprint ? -0.186 : 1 / 11) / 60))
    const { puff } = lungs.tick(1 / 60, stamina, sprint)
    if (puff) events.push({ ...puff, time })
  }
  return events
}
it('leaves several seconds of true silence between resting breaths across seeds', () => {
  for (let i = 0; i < 100; i++) {
    const events = simulate(i, () => false)
    expect(events.reduce((d, p) => d + p.duration, 0)).toBeLessThan(19)
    expect(events.length).toBeGreaterThan(8)
    for (let j = 1; j < events.length; j++) {
      const a = events[j - 1],
        b = events[j]
      expect(b.inhale).toBe(!a.inhale)
      expect(b.time - a.time - a.duration).toBeGreaterThan(a.inhale ? 0.22 : 3.5)
    }
  }
})
it('does not start panting for a quick sprint and never overlaps the previous release', () => {
  for (let seed = 0; seed < 30; seed++) {
    expect(simulate(seed, (t) => t < 0.45)[0].effort).toBe(0)
    const events = simulate(seed, (t) => (t > 4 && t < 9) || (t > 19 && t < 24))
    expect(events.some((p) => p.effort > 0.56)).toBe(true)
    expect(events.filter((p) => p.time > 36).every((p) => p.effort === 0)).toBe(true)
    for (let j = 1; j < events.length; j++)
      expect(events[j].time - events[j - 1].time - events[j - 1].duration).toBeGreaterThan(0.1)
  }
})
it('generates distinct reproducible PCM breaths with soft endpoints and bounded peaks', () => {
  const events = simulate(2417, (t) => t > 5 && t < 10)
  const peaks = new Set<number>()
  for (const p of events.slice(0, 10)) {
    const data = synthBreath(p)
    expect(data.length).toBe(Math.round(p.duration * breathRate))
    expect(data[0] === 0 && data.at(-1) === 0).toBe(true)
    const peak = data.reduce((m, s) => Math.max(m, Math.abs(s)), 0)
    expect(peak).toBeLessThan(0.05)
    expect(peak).toBeGreaterThan(0.001)
    peaks.add(peak)
    expect(data.slice(1000, 1040)).toEqual(synthBreath(p).slice(1000, 1040))
  }
  expect(peaks.size).toBe(10)
})
