import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const groups = [
  ['watcher', 'listener', 'dark', 'wick', 'bell'],
  ['witness', 'standing', 'sitter', 'passerby', 'drifter'],
  ['leaning', 'stretch', 'static', 'skipper', 'crawler'],
  ['smiler', 'follower', 'hunter', 'heavy', 'spindle'],
  ['drift', 'lurker', 'swimmer', 'undertow', 'ceiling'],
]
const labels = [
  'The Watcher',
  'The Listener',
  'The Dark Thing',
  'The Wick',
  'The Bell',
  'The Witness',
  'Standing Room',
  'The Sitter',
  'The Passerby',
  'Lantern Drifter',
  'The Leaning One',
  'The Stretch',
  'Static Walker',
  'The Skipper',
  'Ceiling Crawler',
  'Watcher Smiler',
  'Following Smiler',
  'Hunting Smiler',
  'The Heavy',
  'Bacteria / ground',
  'The Drift',
  'The Lurker',
  'The Long Swimmer',
  'The Undertow',
  'Bacteria / ceiling',
]
const gait = process.argv.includes('--gait')
const levels = { leaning: 7, stretch: 7, static: 12, skipper: 3 }
const recast = process.argv.includes('--recast')
const study = [
  ['study-heavy-0', 'The Heavy / Brute'],
  ['study-heavy-1', 'The Heavy / Hunched'],
  ['study-heavy-2', 'The Heavy / Grinning'],
  ['study-smiler', 'Watcher Smiler'],
  ['study-follower', 'Following Smiler'],
  ['study-hunter', 'Hunting Smiler'],
  ['playwright/seen-recast2/3-peeker-detail', 'The Peeker'],
  ['playwright/seen-recast2/7-gripper-detail', 'The Gripper'],
  ['study-swimmer', 'The Long Swimmer'],
  ['study-drift', 'The Drift'],
  ['study-lurker', 'The Lurker'],
  ['study-undertow', 'The Undertow'],
]
const cards = recast
  ? study.map(
      ([src, name]) => `<figure><img src="${src}.jpg"><figcaption>${name}</figcaption></figure>`,
    )
  : gait
    ? ['heavy', 'spindle', 'watcher', 'listener'].flatMap((k) =>
        [0, 1, 2, 3].map((i) => {
          const name = labels[groups.flat().indexOf(k)]
          return (
            '<figure><img src="playwright/seen-anatomy/' +
            k +
            '-' +
            i +
            '.jpg"><figcaption>' +
            name +
            ' &nbsp; / &nbsp; ' +
            (i + 1) +
            '</figcaption></figure>'
          )
        }),
      )
    : groups.flat().map((k, i) => {
        const src = levels[k]
          ? 'playwright/seen-vigil/' + levels[k] + '-' + k + '-detail.jpg'
          : 'study-' + k + '.jpg'
        return '<figure><img src="' + src + '"><figcaption>' + labels[i] + '</figcaption></figure>'
      })
const file = recast
  ? 'output/recast-gallery.html'
  : gait
    ? 'output/gait-gallery.html'
    : 'output/vigil-gallery.html'
await writeFile(
  file,
  `<!doctype html><meta charset="utf-8"><style>
body{margin:22px;display:grid;grid-template-columns:repeat(${recast ? 3 : gait ? 4 : 5},396px);gap:10px;background:#11120f;color:#efe9db}
figure{margin:0}img{display:block;object-fit:cover;width:396px;height:${gait ? 412 : 364}px}
figcaption{font:19px Arial,sans-serif;padding:10px 0 14px}
</style>` + cards.join(''),
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: recast ? 1252 : gait ? 1658 : 2064, height: 960 },
  })
  await page.goto(pathToFileURL(file).href)
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  await page.screenshot({
    path: recast
      ? 'docs/screenshots/recast.jpg'
      : gait
        ? 'docs/screenshots/gait.jpg'
        : 'docs/screenshots/vigil.jpg',
    quality: 94,
    fullPage: true,
  })
} finally {
  await browser.close()
}
