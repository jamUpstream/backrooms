import { preview } from 'vite'
import { chromium } from 'playwright'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--enable-precise-memory-info',
  ],
})
const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
p.on('pageerror', (e) => console.log('error', e.message))
p.on('console', (m) => {
  if (m.type() === 'error') console.log('error', m.text())
})
await p.addInitScript(() => {
  localStorage.setItem('backrooms.intro', 'off')
  localStorage.setItem('backrooms.quality', 'Medium')
  localStorage.setItem('backrooms.entities', 'off')
  const original = Worker.prototype.postMessage
  window.saves = []
  let last = performance.now()
  Worker.prototype.postMessage = function (...args) {
    const t = performance.now()
    const result = original.apply(this, args)
    if (args[0]?.cmd?.op === 'write') {
      const row = { time: t, post: performance.now() - t }
      window.saves.push(row)
      const before = last
      requestAnimationFrame(() => (row.frame = performance.now() - before))
    }
    return result
  }
  window.framesSeen = 0
  function tick() {
    window.framesSeen++
    last = performance.now()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})
try {
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin')
  await p.click('#flickerNo')
  await p.waitForTimeout(7000)
  const dev = await p.context().newCDPSession(p)
  for (let m = 0; m <= 10; m++) {
    if (m) await p.waitForTimeout(60000)
    await dev.send('HeapProfiler.collectGarbage')
    const { usedSize } = await dev.send('Runtime.getHeapUsage')
    console.log(
      m,
      usedSize,
      await p.evaluate(() => {
        const n = window.framesSeen
        window.framesSeen = 0
        return JSON.stringify({
          fps: n / 60,
          saves: window.saves.length,
          last: window.saves.at(-1),
        })
      }),
    )
  }
} finally {
  await browser.close()
  await server.close()
}
