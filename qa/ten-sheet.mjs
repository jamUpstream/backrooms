import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const base = 'output/playwright/seen-' + process.argv[2] + '/'
const rows = [
  ['Locker bank', 'locker'],
  ['Through the vents', 'vent'],
  ['The Heavy', 'heavy'],
  ['The Spindle', 'spindle'],
  ['Hunting Smiler', 'hunter'],
  ['Camera scare', 'jump'],
]
const columns = [
  ['Yellow Rooms', 0, 1],
  ['Garage', 3, 1],
  ['Offices', 7, 1],
  ['Motion', 12, 1],
  ['Very Low', 3, 4],
  ['Ultra Low', 3, 5],
]
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1960, height: 800 } })
  for (const [title, subset, name] of [
    ['Expansion 10', columns.slice(0, 4), 'review'],
    ['Parking garage', columns.slice(4), 'tiers'],
  ]) {
    const n = subset.length,
      w = 480
    await p.setViewportSize({ width: (w + 8) * n + 28, height: 800 })
    const html =
      `<style>
 body{margin:18px;color:#e9e5d8;background:#151616;font:19px Arial;display:grid;grid-template-columns:repeat(${n},${w}px);gap:8px}
 h1,h2{font-weight:normal;grid-column:1/-1;margin:14px 0 0}h1{font-size:32px;margin-bottom:16px}h2{font-size:21px}
 span{font:16px Consolas;color:#bfb9a7;text-transform:uppercase;letter-spacing:1px}
 img{width:${w}px;height:${(w * 9) / 16}px}
 </style><h1>Backrooms &nbsp; / &nbsp; ${title}</h1>` +
      subset.map(([label]) => '<span>' + label + '</span>').join('') +
      rows
        .filter(([, key]) => name === 'review' || key !== 'vent')
        .map(
          ([label, key]) =>
            '<h2>' +
            label +
            '</h2>' +
            subset
              .map(
                ([, level, id]) =>
                  '<img src="' + level + '-' + (key === 'vent' ? '' : id + '-') + key + '.jpg">',
              )
              .join(''),
        )
        .join('')
    await writeFile(base + name + '.html', html)
    await p.goto(pathToFileURL(base + name + '.html').href)
    await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    await p.screenshot({ path: base + name + '.jpg', fullPage: true, quality: 93 })
  }
} finally {
  await b.close()
}
