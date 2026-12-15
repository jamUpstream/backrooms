import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'src/levels/motion/sound.ts')
  const result = await page.evaluate(async () => {
    const { MusicBox } = await import('/src/levels/motion/sound.ts')
    const { Ascent } = await import('/src/levels/motion/ascent.ts')
    const { town } = await import('/src/levels/motion/layout.ts')
    const route = new Ascent(2417),
      door = town(2417).door
    async function render(p, disconnect = false) {
      const ctx = new OfflineAudioContext(2, 24000, 24000)
      const music = new MusicBox(ctx, ctx.destination, ctx.createBuffer(1, 24000, 24000), 2417)
      if (disconnect) music.crank.disconnect()
      music.update(0, 50, 1, 0, true, 0, route.reel(p, door))
      const samples = await ctx.startRendering()
      music.dispose()
      return [samples.getChannelData(0), samples.getChannelData(1)]
    }
    const foot = { ...route.point(0), yaw: 0 }
    const control = await render(foot, true)
    const diff = async (p) =>
      (await render(p)).map((a, c) =>
        Math.sqrt(a.reduce((s, v, i) => s + (v - control[c][i]) ** 2, 0) / a.length),
      )
    const hidden = await diff(foot)
    route.reveal = 5
    const townMix = await diff({ x: 0, z: 0, yaw: 0 }),
      trail = await diff(foot)
    route.mounted = true
    const studio = await diff({ x: door.x, z: door.z + route.site.offset - 1, yaw: Math.PI })
    const right = await diff({ x: door.x - 2, z: door.z + route.site.offset, yaw: 0 })
    return { hidden, townMix, trail, studio, right }
  })
  console.log(result)
  // Allow the rounding noise of subtracting independent float32 oscillator renders.
  assert([...result.hidden, ...result.townMix].every((v) => v < 1e-7))
  assert(result.trail[0] > 0 && result.studio[0] > result.trail[0] * 3)
  assert(result.right[1] > result.right[0] * 2)
} finally {
  await browser.close()
  await server.close()
}
