import { encode } from './wav.mjs'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

// Render only the actual breathing channel, without the room and footstep mix.
const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { Breath, synthBreath, breathRate } = await server.ssrLoadModule('/src/audio/breath.ts')
  const clock = new Breath(2417)
  const length = 24,
    fps = 60
  const track = new Float32Array(breathRate * length)
  let stamina = 1
  const events = []
  for (let i = 0; i < length * fps; i++) {
    const at = i / fps,
      running = at >= 6 && at < 11
    stamina = Math.max(0, Math.min(1, stamina + (running ? -0.186 : 1 / 11) / fps))
    const { puff } = clock.tick(1 / fps, stamina, running)
    if (!puff) continue
    const wave = synthBreath(puff)
    const offset = Math.round(at * breathRate)
    track.set(wave.subarray(0, track.length - offset), offset)
    events.push({ at, ...puff })
  }
  const wav = encode(track, breathRate)
  await mkdir('output/audio', { recursive: true })
  await writeFile('output/audio/breath.wav', wav)
  await writeFile('output/audio/timing.json', JSON.stringify(events, null, 2))
  console.table(
    events.map((e) => ({
      time: e.at.toFixed(2),
      length: e.duration.toFixed(2),
      direction: e.inhale ? 'in' : 'out',
      peak: (e.gain * 0.186).toFixed(4),
    })),
  )
} finally {
  await server.close()
}
