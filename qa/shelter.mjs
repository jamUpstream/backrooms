import { build, preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const outDir = 'output/shelter-build',
  dir = 'output/playwright/' + (process.argv[2] || 'shelter') + '/'
await mkdir(dir, { recursive: true })
await build({
  build: { outDir },
  plugins: [
    {
      name: 'shelter',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts'))
          return (
            "import {Entity} from './entities/encounters';import {room as sampleRoom} from './gen/room';" +
            code.replace(
              'await view.renderer.setAnimationLoop',
              `
 window.test={player,view,cover,sampleRoom,get ai(){return encounters},get world(){return world},
 go(level,storey){
   clear()
   player.developer=true
   jump={level,storey,x:6,z:10.95,yaw:0,pitch:-.1}
   standby.reset(world.seed,level,storey)
 },
 ready(level,storey){return !jump && world.level===level && world.storey===storey && world.ready},
 at(kind){
   encounters.list=[];encounters.nextVisitor=encounters.nextWitness=encounters.nextThreat=Infinity
   const b=world.tiles.get('0,0').solids.find(b=>b.shelter===kind)
   player.torch=false;player.pitch=-.21
   if(kind==='desk'){player.x=b.x;player.z=b.z+(b.deskFront??1)*(b.d/2+1.02);player.yaw=b.deskFront===-1?Math.PI:0}
   else{player.x=b.x+b.w/2+1.05;player.z=b.z;player.yaw=Math.PI/2}
   return b
 },
 draw(kind,wall){
   encounters.list=[];encounters.nextVisitor=encounters.nextWitness=encounters.nextThreat=Infinity
   player.x=6;player.z=10.95;player.yaw=0;player.pitch=0
   let e
   if(kind==='listener'){
     e=spawnTest(encounters,player,kind,5,true,1,wall)
     if(!e)throw Error('placement')
     if(wall){player.yaw=Math.atan2(player.x-e.climb.wall.x,player.z-e.climb.wall.z);player.pitch=.09}
     else player.pitch=Math.atan2(e.roof-1.53,player.z-e.z)
   }else{
     e=new Entity(kind,{x:6,z:8.04},55)
     e.yaw=Math.PI;e.test='hold';player.pitch=-.236
     encounters.list=[e]
   }
   return [e.x,e.z,e.roof,e.climb,player.pitch]
 }}
 await view.renderer.setAnimationLoop`,
            )
          )
      },
    },
  ],
})
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0 },
})
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1024, height: 632 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 450))
      errors.push(m.text())
    }
  })
  await p.addInitScript(() => localStorage.setItem('backrooms.intro', 'off'))
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin', { timeout: 60000 })
  const rooms = process.argv[3] === 'rooms'
  await p.waitForSelector('#flickerChoice:visible')
  assert.equal(await p.evaluate(() => document.pointerLockElement), null)
  if (rooms) await p.screenshot({ path: dir + 'prompt.jpg' })
  await p.click(rooms ? '#flickerYes' : '#flickerNo')
  assert.equal(await p.isChecked('#steady'), rooms)
  await p.waitForFunction(() => window.test?.world.ready)
  const snap = (name) => p.screenshot({ path: dir + name + '.jpg', quality: 93 })
  async function go(l, s = 0) {
    await p.evaluate(([l, s]) => window.test.go(l, s), [l, s])
    await p.waitForFunction(([l, s]) => window.test.ready(l, s), [l, s])
    await p.waitForTimeout(720)
  }
  if (rooms) {
    await p.waitForTimeout(1100)
    await snap('start')
    for (const [l, names] of [
      [0, ['party', 'play', 'bridge', 'market', 'lounge', 'storage', 'door', 'writing', 'print']],
      [2, ['waiting']],
      [4, ['tunnel']],
      [5, ['plant']],
    ]) {
      const selected = names.filter(
        (name) => !process.argv[4] || process.argv.slice(4).includes(name),
      )
      if (!selected.length) continue
      if (l) await go(l)
      for (const name of selected) {
        const loc = await p.evaluate(
          ([l, name]) => {
            const { world, ai, player, sampleRoom } = window.test
            ai.list = []
            ai.nextVisitor = ai.nextWitness = ai.nextThreat = Infinity
            for (let k = 1; k <= 16; k++)
              for (let i = -k; i <= k; i++)
                for (let j = -k; j <= k; j++) {
                  if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue
                  const r = sampleRoom(world.seed, i, j, l)
                  let x = i * 12 + 6,
                    z = j * 12 + 10.9,
                    yaw = 0,
                    pitch = name === 'tunnel' ? 0.21 : -0.14
                  if (name === 'door') {
                    const b = r.boxes.find(
                      (o) => o.w === 1.133 && o.h === 2.037 && Math.abs(o.a) > 1,
                    )
                    if (!b) continue
                    x = b.x + 0.69
                    z = b.z + 2
                    pitch = -0.24
                  } else if (name === 'print' || name === 'writing') {
                    const b = r.boxes.find(
                      (o) =>
                        o.print &&
                        o.w > o.d &&
                        (name === 'print' ? o.print.layer >= 6 : o.print.layer < 6),
                    )
                    if (!b) continue
                    x = b.x
                    z = b.z + 2.1
                    pitch = -0.11
                  } else if (name === 'bridge' || name === 'play') {
                    if (r.scene !== 'play' || (name === 'bridge') !== r.h >= 3.34) continue
                  } else if (r.scene !== name) continue
                  Object.assign(player, { x, z, yaw, pitch, torch: false })
                  return [i, j, x, z]
                }
          },
          [l, name],
        )
        assert.ok(loc, name)
        console.log(name, loc)
        await p.waitForTimeout(250)
        await p.waitForFunction(() => window.test.world.coverage > 23)
        await p.waitForTimeout(1040)
        if (l) await p.waitForTimeout(1100)
        await snap(name)
        const detailViews = {
          storage: [['truck', 7.93, 10.45, -0.452, -0.527]],
          lounge: [['lamp', 3.01, 4.86, 0.506, -0.36]],
          tunnel: [['intercom', 3.68, 6.31, 1.57, -0.22]],
          party: [['cake', 8.43, 9.15, 0, -0.55]],
          market: [
            ['cart', 6.09, 10.37, -0.85, -0.57],
            ['till', 5.55, 9.87, 0.78, -0.43],
          ],
          waiting: [['cooler', 6.54, 6.62, -0.365, -0.42]],
          plant: [['valve', 4.77, 7.01, 1.11, -0.18]],
        }
        for (const [label, x, z, yaw, pitch] of detailViews[name] ?? []) {
          await p.evaluate(
            ([x, z, yaw, pitch]) => Object.assign(window.test.player, { x, z, yaw, pitch }),
            [loc[0] * 12 + x, loc[1] * 12 + z, yaw, pitch],
          )
          await p.waitForTimeout(670)
          await snap(label)
        }
        if (name === 'bridge' || name === 'play') {
          const [i, j] = loc
          for (const [tag, z, dx, angle] of [
            ['slide', 10.69, 1.17, 0.29],
            ['stairs', 10.45, -1.25, -0.31],
            ['joint', 6.84, 0.21, 0.94],
          ]) {
            await p.evaluate(
              ([i, j, z, dx, a]) => {
                const { world, player, sampleRoom } = window.test
                const slide = sampleRoom(world.seed, i, j, 0).boxes.find(
                  (b) => b.profile === 'slide',
                )
                const dir = Math.sign(slide.x - i * 12 - 6)
                Object.assign(player, {
                  x: i * 12 + 6 + dx * dir,
                  z: j * 12 + z,
                  yaw: -dir * a,
                  pitch: z > 8 ? -0.27 : 0.015,
                })
              },
              [i, j, z, dx, angle],
            )
            await p.waitForTimeout(540)
            await snap(name + '-' + tag)
          }
        }
        if (name === 'storage') {
          await p.evaluate(
            ([i, j]) =>
              Object.assign(window.test.player, {
                x: i * 12 + 6.96,
                z: j * 12 + 6.4025,
                yaw: -Math.PI / 2,
                pitch: -0.341,
              }),
            loc,
          )
          await p.waitForTimeout(600)
          await snap('steel')
          await p.keyboard.press('Space')
          await p.waitForFunction(() => window.test.cover.session?.progress === 1)
          await snap('inside')
          await p.keyboard.press('Space')
          await p.waitForFunction(() => !window.test.cover.active)
        }
      }
    }
    assert.deepEqual(errors, [])
    console.log('Room review passed')
  } else if (process.argv[3] === 'figures') {
    await p.setViewportSize({ width: 1280, height: 820 })
    await p.waitForTimeout(1550)
    for (const [kind, angle, name, torch] of [
      ['sitter', 2.14, 'profile', false],
      ['sitter', Math.PI / 2, 'side', true],
      ['sitter', Math.PI, 'front', false],
      ['sitter', 2.76, 'lit', true],
      ['sitter', 0.49, 'rear', false],
      ['passerby', 2.4, 'passerby', false],
      ['standing', 0.7, 'standing', false],
      ['witness', Math.PI, 'witness', true],
    ]) {
      await p.evaluate(
        ([kind, angle, torch]) => {
          const t = window.test
          t.draw(kind)
          const e = t.ai.list[0]
          e.yaw = angle
          if (kind === 'passerby') e.stride = 0.272
          t.player.torch = torch
          t.player.pitch = kind === 'sitter' ? -0.312 : -0.256
          t.player.z = 10.55
        },
        [kind, angle, torch],
      )
      await p.waitForTimeout(460)
      await snap(name)
    }
    assert.deepEqual(errors, [])
    console.log('Figure checks passed')
  } else if (process.argv[3] === 'doors') {
    await p.evaluate(() => {
      const { sampleRoom, world, player, ai } = window.test
      ai.list = []
      ai.nextVisitor = ai.nextWitness = ai.nextThreat = Infinity
      for (let radius = 1; radius <= 5; radius++)
        for (let i = -radius; i <= radius; i++)
          for (let j = -radius; j <= radius; j++) {
            if (Math.max(Math.abs(i), Math.abs(j)) !== radius) continue
            const room = sampleRoom(world.seed, i, j, 0)
            const leaf = room.boxes.find((b) => b.hinge !== undefined)
            if (!leaf) continue
            Object.assign(player, {
              x: leaf.x,
              z: leaf.z + 1.86,
              yaw: 0,
              pitch: -0.32,
            })
            return
          }
      throw Error('No hinged room in sample')
    })
    await p.waitForTimeout(1900)
    await snap('yellow')
    await go(5, -1)
    for (const sign of [1, -1]) {
      await p.evaluate((sign) => {
        const t = window.test,
          b = t.at('locker'),
          player = t.player
        const count = Math.round(b.d / 0.635)
        player.z = b.z + ((Math.floor(count / 2) + 0.5) / count - 0.5) * b.d
        player.x = b.x + sign * (b.w / 2 + 1.21)
        player.yaw = (sign * Math.PI) / 2
        player.pitch = -0.32
        player.torch = sign === 1
      }, sign)
      await p.waitForFunction(
        () => document.querySelector('#hint').textContent.includes('Enter locker'),
        null,
        { timeout: 5000 },
      )
      await p.waitForTimeout(490)
      const name = sign === 1 ? 'locker' : 'reverse'
      if (sign === 1) {
        await snap('torch')
        await p.evaluate(() => (window.test.player.torch = false))
        await p.waitForTimeout(500)
      }
      await snap(name)
      await p.keyboard.press('Space')
      await p.waitForFunction(() => window.test.cover.session?.progress > 0.34)
      await snap(name + '-opening')
      await p.waitForFunction(() => window.test.cover.session?.progress === 1)
      await p.waitForTimeout(220)
      await snap(name + '-inside')
      await p.keyboard.press('Space')
      await p.waitForFunction(() => !window.test.cover.active)
      await snap(name + '-exit')
    }
    await go(8)
    await p.evaluate(() => {
      const { player, ai } = window.test
      ai.list = []
      ai.nextVisitor = ai.nextWitness = ai.nextThreat = Infinity
      Object.assign(player, {
        x: 6,
        z: 6.27,
        yaw: -Math.PI / 2 + 0.15,
        pitch: -0.31,
        torch: false,
      })
    })
    await p.waitForTimeout(600)
    await snap('hotel')
    assert.deepEqual(errors, [])
    console.log('Door checks passed')
  } else {
    await go(1)
    for (const wall of [false, true]) {
      console.log(await p.evaluate((wall) => window.test.draw('listener', wall), wall))
      await p.waitForTimeout(540)
      await snap(wall ? 'wall' : 'ceiling')
    }
    await p.evaluate(() => {
      const t = window.test
      t.draw('listener', false)
      t.ai.list[0].test = 'live'
      t.ai.grace = Infinity
    })
    await p.keyboard.down('w')
    await p.keyboard.press('f')
    await p.waitForFunction(() => window.test.ai.list[0]?.drop, null, {
      timeout: 6000,
    })
    await p.keyboard.up('w')
    await p.keyboard.down('c')
    await p.evaluate(() => (window.test.player.pitch = 0.19))
    await snap('release')
    await p.waitForFunction(() => !window.test.ai.list[0].drop)
    await p.evaluate(() => (window.test.player.pitch = -0.26))
    await p.waitForTimeout(330)
    await snap('landing')
    await p.keyboard.up('c')
    for (const kind of ['locker', 'desk']) {
      if (kind === 'locker') await go(5, -1)
      else await go(2)
      console.log(await p.evaluate((k) => window.test.at(k), kind))
      await p.waitForTimeout(470)
      await snap(kind)
      console.log(await p.innerText('#hint'))
      await p.keyboard.press('Space')
      await p.waitForTimeout(490)
      await snap(kind + '-opening')
      await p.waitForTimeout(960)
      await snap(kind + '-inside')
      assert.equal(await p.evaluate(() => window.test.cover.hidden), true)
      await p.keyboard.press('Space')
      await p.waitForTimeout(1430)
      assert.equal(await p.evaluate(() => window.test.cover.active), false)
      await snap(kind + '-closed')
    }
    await go(0)
    for (const k of ['dark', 'wick', 'bell']) {
      await p.evaluate((k) => window.test.draw(k), k)
      await p.waitForTimeout(510)
      await snap(k)
      if (k !== 'dark') {
        await p.evaluate((k) => {
          const { ai, player } = window.test
          ai.list[0].test = 'live'
          player.torch = k === 'wick'
        }, k)
        if (k === 'bell') await p.keyboard.down('a')
        await p.waitForFunction(() => window.test.ai.list[0]?.state === 'chase', null, {
          timeout: 3000,
        })
        await p.keyboard.up('a')
        await p.evaluate(() => (window.test.player.torch = false))
        await p.waitForFunction(() => window.test.ai.list[0]?.state === 'lost', null, {
          timeout: 3000,
        })
      }
    }
    assert.deepEqual(errors, [])
    console.log('Passed, no browser errors')
  }
} finally {
  await b.close()
  await server.close()
}
