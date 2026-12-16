import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { writeFile } from 'node:fs/promises'
const base = 'output/playwright/seen-' + process.argv[2] + '/'
const b = await chromium.launch({ channel: 'chrome' })
const page = await b.newPage({ viewport: { width: 1120, height: 9 * 158 } })
const keys = [
  'leaning',
  'peeker',
  'gripper',
  'under',
  'stretch',
  'skipper',
  'static',
  'duplicate',
  'patch',
]
await writeFile(
  base + 'sheet.html',
  '<style>body{margin:0;background:#151515;color:white}img{width:280px;height:158px}</style>' +
    keys
      .flatMap((k) =>
        [0, 7, 3, 12].map((l) => '<img src="' + l + '-' + k + '.jpg" alt="' + k + '">'),
      )
      .join(''),
)
await page.goto(pathToFileURL(base + 'sheet.html').href)
await page.screenshot({ path: base + 'sheet.jpg', quality: 95 })
const labels = [
  'The Leaning One',
  'The Peeker',
  'The Gripper',
  'The Underneath',
  'The Stretch',
  'The Skipper',
  'Static Walker',
  'The Duplicate',
  'Missing Patch',
]
await page.setViewportSize({ width: 1980, height: 800 })
await page.evaluate((labels) => {
  const style = document.createElement('style')
  style.textContent = `
 body{padding:18px 18px 22px;background:#161714;font:18px Arial,sans-serif;color:#f4edd8;display:grid;grid-template-columns:repeat(4,480px);gap:8px}
 img{width:480px;height:270px;display:block}
 h1,h2{grid-column:1/-1;margin:12px 0 0;font-size:23px;font-weight:500}
 h1{font-size:36px;margin-bottom:10px}
 div{font:17px Consolas,monospace;letter-spacing:1.5px;color:#bdbcae}
 `
  document.head.append(style)
  const images = [...document.images]
  if (images.length !== 36 || images.some((i) => !i.naturalWidth)) throw Error('Incomplete review')
  const title = document.createElement('h1')
  title.textContent = 'Backrooms   /   Expansion 9'
  document.body.prepend(title)
  for (const name of ['YELLOW ROOMS', 'OFFICES', 'PARKING GARAGE', 'MOTION']) {
    const tag = document.createElement('div')
    tag.textContent = name
    images[0].before(tag)
  }
  labels.forEach((name, i) => {
    const tag = document.createElement('h2')
    tag.textContent = name
    images[i * 4].before(tag)
  })
}, labels)
await page.screenshot({ path: base + 'review.jpg', quality: 94, fullPage: true })
await b.close()
