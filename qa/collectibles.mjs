import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const mobile = !!process.env.TOUCH
const dir = 'output/pickups-' + (process.argv[2] || 'desktop')
await mkdir(dir, { recursive: true })
const server = process.env.LIVE ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({
  viewport: mobile ? { width: 844, height: 390 } : { width: 1400, height: 900 },
  isMobile: mobile,
  hasTouch: mobile,
})
p.setDefaultTimeout(45000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 320))
})
const act = (selector) => (mobile ? p.tap(selector) : p.click(selector))
const key = (k) => (mobile ? act('[data-touch="' + k + '"]') : p.keyboard.press(k))
const shot = async (name) => {
  await p.waitForTimeout(430)
  await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 96 })
  console.log(name)
}
async function dev(first = false) {
  if (mobile) {
    await p.waitForSelector('#touchHud[data-mode=play]')
    await key('Escape')
    if (!(await p.locator('#worldTab').isVisible())) {
      await p.waitForTimeout(850)
      if (!(await p.locator('#worldTab').isVisible())) await key('Escape')
    }
    if (first) {
      await act('#worldTab')
      await act('#touchDev')
    } else await act('#devTab')
  } else await key('Backquote')
  if (first) {
    await p.fill('#phrase', 'i am here')
    await act('#unlock')
  }
  await p.waitForSelector('#developer:visible')
}
try {
  await p.addInitScript(
    ({ gl, quality }) => {
      if (gl) Object.defineProperty(navigator, 'gpu', { value: undefined })
      for (const [k, v] of Object.entries({
        intro: 'off',
        quality,
        entities: 'off',
        adaptive: 'false',
      }))
        localStorage.setItem('backrooms.' + k, v)
    },
    { gl: !!process.env.GL, quality: mobile ? 'Very Low' : 'Medium' },
  )
  await p.goto(process.env.LIVE || server.resolvedUrls.local[0])
  await act('#begin')
  await act('#flickerNo')
  await p.waitForSelector(mobile ? '#touchHud[data-mode=play]' : '#hud:visible')
  await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'))
  await p.waitForTimeout(2600)
  const galleries = {
    ink: ['marker', 'dryBoard', 'wallSwitch'],
    silver: ['mirror', 'silver'],
    wiring: ['waitingWindow', 'machinePlug', 'junctionBox', 'cableSpan'],
    covers: ['coveredSettee', 'shroud', 'coveredDesk', 'coveredPress'],
    gallery: ['mirror', 'silver', 'tiledArch', 'skylight', 'deckRail'],
    playground: ['bridge', 'crawlTube', 'playSlide', 'play'],
    fitout: [
      'archiveDesk',
      'conferenceTable',
      'cubicle',
      'boundVolume',
      'telephone',
      'party',
      'cake',
      'dinerStool',
      'suiteDoor',
      'decoSconce',
      'streetlight',
      'shopEntry',
      'tunnel',
      'tanks',
    ],
    fittings: ['tanks', 'dinerStool'],
    cleaning: ['linenCart', 'wringer', 'wetSign', 'pedalBin'],
    emergency: ['fireBottle', 'hoseReel', 'alarmBox', 'bulkheadLamp', 'redLantern'],
    ceiling: ['ceilingPanel', 'deadPanel', 'supplyVent', 'stripLight', 'twinLight', 'returnVent'],
    stairs: ['upstairs', 'downstairs', 'winding', 'stairwell', 'pit'],
    access: ['vent', 'descend', 'longLadder', 'longVent'],
    doors: ['door', 'doorHandle', 'blindDoor', 'doorHinge', 'passageDoor'],
    stockroom: ['truck', 'truckWheel', 'market', 'shelving', 'priceRail'],
    elevator: ['elevator', 'callButton', 'cabin', 'destinationPanel'],
    diveway: ['diveHood', 'diveFrame', 'airBell'],
    pools: [
      'deckRail',
      'poolTread',
      'poolLight',
      'poolGrate',
      'bathBottle',
      'soapCase',
      'poolKeys',
    ],
    oddities: ['clock', 'clockFace', 'boots', 'bucket', 'birdhouse'],
    garage: ['cone', 'bollard', 'charger', 'island', 'barrier'],
    electrical: ['cabinet', 'meter', 'breakers', 'transformer', 'wallSwitch', 'outlet'],
    industrial: ['valve', 'dial', 'headers', 'steam', 'tanks', 'intercom'],
    hotel: ['hotel', 'luggage', 'case', 'reception', 'serviceBell'],
    lounge: ['sofa', 'lamp', 'loveseat', 'till', 'register'],
    retail: ['vending', 'cooler', 'cart'],
    office: ['television', 'consoleTV', 'records', 'terminal', 'typing', 'cubicle'],
    furniture: ['chair', 'parcels', 'truck', 'chairs', 'crates', 'storage', 'lockerAisle'],
  }
  const gallery = Object.keys(galleries).find((key) => process.argv.includes('--' + key))
  if (process.argv.includes('--showroom')) {
    await dev(true)
    await p.selectOption('#forceKind', 'Deep descent')
    await act('#force')
    await act('#nextItem')
    await p.waitForSelector('#developer', { state: 'hidden' })
    await p.waitForSelector('#hint:visible:has-text("Take")')
    await shot('pass')
    await key('KeyF')
    await shot('pass-lit')
    await key('Space')
    await p.waitForSelector('#runNotice:has-text("secured")')
    await shot('secured')
    await dev()
    await act('#nextItem')
    await p.waitForSelector('#developer', { state: 'hidden' })
    await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'))
    await p.waitForSelector('#hint:visible:has-text("Exit sealed")')
    await shot('reader')
    await key('KeyF')
    await dev()
    await act('#motionProps button:has-text("Film camera")')
    await p.waitForSelector('canvas[aria-label=Motion]')
    await p.waitForTimeout(1050)
    await shot('motion')
    await dev()
    await act('#motionProps button:has-text("Model town")')
    await p.waitForSelector('#developer', { state: 'hidden' })
    await shot('town')
  } else if (gallery) {
    const exhibits = galleries[gallery]
    const office = gallery === 'office'
    const scenery = !office && gallery !== 'furniture'
    for (const [i, name] of exhibits.entries()) {
      await dev(i === 0)
      await act(
        gallery === 'access' || gallery === 'stairs'
          ? '#passages [data-kind="' + name + '"]'
          : '[data-exhibit="' + name + '"]',
      )
      await p.waitForSelector('#developer', { state: 'hidden' })
      await p.waitForFunction(() => !document.querySelector('canvas[aria-busy=true]'))
      if (gallery === 'stairs') await p.waitForTimeout(1650)
      if (scenery) await p.waitForSelector('#runNotice', { state: 'hidden' })
      await shot(name)
      if (gallery === 'ink') {
        if (name === 'marker') {
          await key('Space')
          await p.waitForFunction(() =>
            document.getElementById('find').textContent.includes('Tap for X'),
          )
          await shot('pickup')
        } else {
          await p.waitForSelector('#inkPoint', { state: 'visible' })
          await key('KeyM')
          await shot(name === 'dryBoard' ? 'marked' : 'wall')
          if (name === 'wallSwitch' && !mobile) {
            await key('Escape')
            await p.waitForFunction(async () => {
              const db = await new Promise((resolve) => {
                const q = indexedDB.open('backrooms.runs')
                q.onsuccess = () => resolve(q.result)
              })
              const file = await new Promise((resolve) => {
                const q = db.transaction('archive').objectStore('archive').get(0)
                q.onsuccess = () => resolve(q.result?.current)
              })
              db.close()
              const lines = JSON.parse(file?.run.pack || '[]')[3] || []
              return (
                lines.some((m) => m.level === 7 && m.points.length) &&
                lines.some((m) => m.level === 0 && m.radius)
              )
            })
            await p.reload()
            await act('#continue')
            await act('#flickerNo')
            await p.waitForSelector('#inkPoint:visible')
            await p.waitForSelector('#runNotice', { state: 'hidden' })
            await shot('resumed')
          } else if (!mobile) {
            await p.keyboard.down('ArrowRight')
            await p.waitForTimeout(110)
            await p.keyboard.down('m')
            await p.waitForTimeout(170)
            await p.keyboard.up('ArrowRight')
            await p.keyboard.down('ArrowUp')
            await p.waitForTimeout(170)
            await p.keyboard.up('ArrowUp')
            await p.keyboard.up('m')
            await shot('line')
          }
        }
        continue
      }
      if (scenery || (office && name !== 'typing' && name !== 'cubicle')) {
        await key('KeyF')
        await shot(name + '-lit')
        if (gallery === 'silver' && name === 'mirror' && !mobile) {
          await p.keyboard.down('e')
          await shot('lean')
          await p.keyboard.up('e')
          await p.keyboard.down('c')
          await shot('crouch')
          await p.keyboard.up('c')
          await p.keyboard.down('w')
          await shot('approach')
          await p.keyboard.up('w')
          await shot('torch-close')
          await p.keyboard.down('ArrowRight')
          await p.waitForTimeout(215)
          await p.keyboard.up('ArrowRight')
          await shot('torch-angle')
        }
        if (gallery === 'silver' && name === 'silver' && !mobile) {
          await p.keyboard.down('c')
          await shot('panels-crouch')
          await p.keyboard.up('c')
        }
        await key('KeyF')
        if (gallery === 'silver') await shot(name + '-off')
        if ((gallery === 'gallery' || gallery === 'silver') && name === 'mirror' && !mobile) {
          await p.keyboard.down('ArrowDown')
          await p.waitForTimeout(1750)
          await p.keyboard.up('ArrowDown')
          await shot('look-down')
        }
        if (gallery === 'access' && !mobile) {
          if (name === 'descend') {
            const climbing = p.locator('#hint:visible:has-text("to reverse")')
            await p.keyboard.down('w')
            await climbing.waitFor()
            await p.waitForTimeout(1200)
            await p.keyboard.up('w')
            await shot('descent-hold')
            await p.keyboard.down('s')
            await climbing.waitFor({ state: 'hidden' })
            await p.keyboard.up('s')
            await p.waitForSelector('#hint:visible:has-text("Climb down")')
          } else if (name === 'longVent') {
            await p.keyboard.down('c')
            await p.keyboard.down('w')
            await p.waitForSelector('#hint:visible:has-text("to crawl")')
            await p.waitForTimeout(1030)
            await p.keyboard.up('w')
            await key('KeyF')
            await shot('inside-vent')
            await p.keyboard.up('c')
          }
        }
        if (['door', 'blindDoor', 'passageDoor'].includes(name)) {
          const use = async (open) => {
            const prompt = (action) =>
              p.waitForSelector('#hint:visible:has-text("' + action + ' door")', { timeout: 9000 })
            await prompt(open ? 'Open' : 'Close')
            await key('Space')
            await prompt(open ? 'Close' : 'Open')
            await shot(name + (open ? '-open' : '-closed'))
          }
          await use(name !== 'door')
          await use(name === 'door')
          if (name === 'passageDoor') await use(true)
        }
        if (name === 'passageDoor' && !mobile) {
          const canvas = p.locator('body>canvas').first()
          const from = await canvas.getAttribute('aria-label')
          await p.keyboard.down('w')
          try {
            await p.waitForFunction(
              (before) =>
                document.querySelector('body>canvas').getAttribute('aria-label') !== before,
              from,
              { timeout: 18000 },
            )
          } finally {
            await p.keyboard.up('w')
          }
          console.log('Walked through', from, 'to', await canvas.getAttribute('aria-label'))
          await shot('through-door')
        }
        continue
      }
      if (!office && name !== 'storage' && name !== 'lockerAisle') continue
      const hint = (text) => p.waitForSelector('#hint:has-text("' + text + '")')
      await hint(office ? 'Hide under table' : 'Enter locker')
      await key('Space')
      await shot(name + '-open')
      await hint('Hidden')
      await shot(name + '-inside')
      await key('Space')
      await hint('Leaving cover')
      await p.waitForSelector('#hint:has-text("Leaving cover")', { state: 'hidden' })
      await shot(name + '-exit')
    }
  } else {
    for (const [i, name] of ['battery', 'almond'].entries()) {
      await dev(i === 0)
      await act('[data-exhibit="' + name + '"]')
      await p.waitForSelector('#find:has-text("Pick up ' + name + '")')
      await shot(name)
      await key('KeyF')
      await shot(name + '-lit')
      await key('KeyF')
      await key('Space')
      await p.waitForSelector('#find:has-text("collected")')
      await key('KeyI')
      const slot = '[data-slot="' + (i + 1) + '"]'
      await act(slot)
      assert.match(await p.getAttribute(slot, 'aria-label'), /1$/)
      await p.waitForFunction(() => document.querySelector('#packArt').naturalWidth === 512)
      await shot(name + '-bag')
      await act('#packClose')
      await p.waitForTimeout(450)
    }
    await dev()
    await p.selectOption('#forceKind', 'Fuse chain')
    await act('#force')
    await act('#nextItem')
    await p.waitForSelector('#hint:has-text("Take Fuse")')
    await shot('fuse')
    await key('KeyF')
    await shot('fuse-lit')
    await key('Space')
    await p.waitForSelector('#runNotice:has-text("secured")')
    await shot('fuse-collected')
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(errors)
  await shot('error')
  throw e
} finally {
  await browser.close()
  await server?.close()
}
