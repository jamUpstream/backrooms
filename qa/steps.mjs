import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

import { encode } from './wav.mjs'
const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { synthStep, stepRate } = await server.ssrLoadModule('/src/audio/steps.ts')
  const { M, random } = await server.ssrLoadModule('/src/gen/types.ts')
  const track = new Float32Array(stepRate * 14)
  const rng = random(2417)
  let start = 0.18
  for (const [material, count, gap, force] of [
    ['Carpet', 4, 0.55, 1],
    ['Concrete', 4, 0.53, 1],
    ['Tile', 4, 0.49, 1],
    ['Water', 4, 0.73, 1.16],
    ['Water', 2, 0.98, 0.52],
    ['Water', 2, 0.9, 0.27],
  ]) {
    let max = 0,
      power = 0
    for (let i = 0; i < count; i++) {
      const data = synthStep(M[material], rng, force)
      const offset = Math.round(start * stepRate)
      for (const [j, v] of data.entries()) {
        track[offset + j] += v
        max = Math.max(max, Math.abs(v))
        power += v * v
      }
      start += gap
    }
    console.log(
      material,
      force,
      'peak',
      max.toFixed(3),
      'integrated per step',
      (power / count).toFixed(2),
    )
  }
  await mkdir('output/audio', { recursive: true })
  await writeFile('output/audio/steps.wav', encode(track, stepRate))
} finally {
  await server.close()
}
