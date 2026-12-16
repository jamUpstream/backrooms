import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder = 'output/entities/' + (process.argv[2] || 'one'),
  outDir = 'output/encounter-test'
await mkdir(folder, { recursive: true })
const inject = `
const palette=tint.value.clone()
let draws=0
const renderFrame=view.draw.bind(view)
view.draw=(...args)=>{renderFrame(...args);draws++}
window.trial={
 traffic(headOn){
   this.isolate()
   player.releaseInput()
   this.origin()
   encounters.grace=1000
   if(headOn){player.x=4.53;player.z=6;player.yaw=-Math.PI/2}
   player.pitch=headOn?-.54:-.22
   encounters.list=[-1,1].map(i=>{
     const e=new Entity('listener',headOn?{x:6.5,z:6+i*.94}:{x:6+i*.96,z:5},124+i)
     e.yaw=headOn?(i<0?Math.PI:0):Math.PI
     e.nextClimb=Infinity
     if(headOn){e.set('patrol');e.aim({x:6.5,z:6-i*4})}
     return e
   })
 },
 probe(){
    const e=encounters.list.find(e=>e.climb)
    const c=e?.climb
    return {yaw:pose.yaw,heading:player.yaw,rear:player.rearAngle,player:{x:player.x,z:player.z},level,storey:world.storey,deaths,catches,
      mercy:encounters.grace,fall:fall?.time,wake:recovery?.time,
      progress:c?c.progress/c.length:0,reverse:c?.reverse,size:e?.form.x}
 },
 field(fatal){
   const cell=world.tiles.get(Math.floor(player.x/12)+','+Math.floor(player.z/12))
   const holes=cell.solids.filter(b=>fatal?b.fatal:b.plunge)
   const h=holes.at(-1)
   player.releaseInput();player.x=h.x;player.z=h.z+1.26;player.yaw=0;player.pitch=-.85
   return h
 },
 draws(){return draws},
 async drain(){await view.renderer.backend.device.queue.onSubmittedWorkDone()},
 setup(k,condition=0){
  if(recovery)throw Error("Unexpected recovery between encounters")
  encounters.grace=9
  encounters.time=12;encounters.nextThreat=encounters.nextVisitor=999
  encounters.nav.sync()
  player.releaseInput();player.x=6;player.z=10.95;player.pitch=-.13;player.yaw=0
  player.torch=lastTorch=condition===1;clicked=false
  tint.value.copy(palette).multiplyScalar([1,.33,.063][condition])
  const actor=new Entity(k,{x:6,z:k==='passerby'?2.34:6.23},8247)
  actor.yaw=k==='sitter'||k==='standing'?0:Math.PI
  if(k==='passerby'){actor.x=4.88;actor.aim({x:7.81,z:2.34})}
  if(k==='standing')actor.z=-2.64
  if(k==='echo')actor.z=1.15
  if(k==='drifter')actor.aim({x:7.79,z:6.23})
  if(k==='crawler'){
   const a=world.tiles.get('0,0').lamps.find(l=>l.x===6&&l.z>4)
   actor.x=a.x-.58;actor.z=a.z;actor.aim({x:a.x+1.35,z:a.z})
   player.pitch=.36
  }
  if(k==='listener'){player.pitch=-.26;actor.z=4.74}
  if(k==='dark')actor.z=5.2
  encounters.list=[actor]
  return this.read()
 },
 scale(k){
   player.releaseInput()
   encounters.nav.sync()
   encounters.time=12;encounters.grace=20
   encounters.nextVisitor=encounters.nextThreat=999
   const city=world.level===10
   const at={x:6,z:city?-5:(world.level===4 ? 4 : 4.75)}
   player.x=city?5.38:6.68;player.z=10.95;player.yaw=0;player.torch=lastTorch=false
   let actor
   for(let i=1;i<120;i++){
     const form=buildFor(encounters.nav,at,k,i)
     if(!actor || form.height>actor.form.height)actor=new Entity(k,at,i,form)
   }
   actor.yaw=k==='standing'?0:Math.PI
   player.pitch=Math.atan2(actor.form.height/2-1.7,player.z-at.z)
   encounters.list=[actor]
   return {form:actor.form,seed:actor.seed,k,level:world.level}
 },
 door(){
    encounters.list=[]
    for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
      const l=passageAt(world.seed,i,j,0)
      if(l?.kind!=='door'||l.side!==1||l.to===9||l.to===1)continue
      clear()
      jump={level:0,x:l.x,z:l.z+3.08,yaw:0,pitch:-.16}
      standby.reset(world.seed,0)
      return l
    }
 },
 ready(){return !jump&&pending?.kind==='door'&&standby.ready},
 turn(){player.yaw=Math.PI;player.pitch=-.14},
 level(){return level},
 async liveSound(){
   const mic=audio.ctx.createAnalyser()
   mic.fftSize=1024
   audio.breathing.connect(mic)
   const data=new Float32Array(mic.fftSize)
   encounters.list=[];encounters.time=12;encounters.nextThreat=encounters.nextVisitor=999
   player.x=6;player.z=10.95;player.yaw=0;player.stamina=1;player.releaseInput()
   audio.resetBreathing(world.seed)
   const sample=async seconds=>{
      let peak=0, silent=0, frames=0, effort=0
      const start=clock
      while(clock-start<seconds){
        await new Promise(requestAnimationFrame)
        mic.getFloatTimeDomainData(data)
        let high=0
        for(const n of data)high=Math.max(high,Math.abs(n))
        peak=Math.max(peak,high)
        if(high<.000001)silent++
        effort=Math.max(effort,audio.breath.effort)
        frames++
      }
      return {peak,silence:silent/frames,effort}
   }
   const rest=await sample(9)
   player.keys.add('KeyW');player.keys.add('ShiftLeft')
   const sprint=await sample(4.5)
   player.releaseInput()
   const recovery=await sample(5)
   const calm=await sample(8)
   audio.breathing.disconnect(mic)
   return {idle:rest.peak,pant:sprint.peak,rest,sprint,recovery,calm}
 },
 cue(){
   tension=new Disturbance()
   encounters.list=[]
   encounters.time=30;encounters.nextThreat=encounters.nextVisitor=999
   tension.cooldown=0
   // Enter a marked tile in the test rig without moving the underlying world.
   tension.update(.01,player,[],12,true,true,true)
   return catches
 },
 monitor(){
   const log=this.sounds=[]
   const original=audio.strike.bind(audio)
   audio.strike=(m,f,p)=>{log.push({m,f,p,at:clock});original(m,f,p)}
 },
 basin(){
   player.releaseInput()
   player.x=6;player.z=7;player.yaw=0;player.pitch=-1.02
   encounters.list=[];encounters.time=12;encounters.nextThreat=encounters.nextVisitor=999
 },
 wet(){return {x:player.x,z:player.z,depth:player.immersion,eye:player.eye,sounds:this.sounds,ring:wakes.map(w=>w.value.toArray()),at:clock}},
 detail(k){
   this.closeup(k)
   const a=encounters.list[0]
   a.z=9.23
   player.pitch=k==='watcher'?.105:k==='listener'?-.67:-.111
 },
 origin(){player.x=6;player.z=10.95;player.yaw=0;player.pitch=0},
 isolate(){encounters.list=[];encounters.nextWitness=encounters.nextVisitor=encounters.nextThreat=Infinity},
 hold(){encounters.list[0].z=Math.min(9.03,encounters.list[0].z);encounters.list[0].test='hold';effects.distort.checked=effects.glitches.checked=false},
 staticFrame(){
   this.setup('watcher')
   tension=new Disturbance()
   tension.glitch=1
   tension.update=()=>false
 },
 profile(angle){
   this.closeup('watcher')
   const a=encounters.list[0]
   a.yaw=angle
   player.pitch=-.19
   player.torch=lastTorch=false
 },
 closeup(k){
   this.setup(k,0)
   const a=encounters.list[0]
   a.z=k==='listener'?8.05:7.95
   player.pitch=k==='listener'?-.42:-.16
   player.torch=lastTorch=true
   return a.z
 },
 effect(){
   return {image:tension.image,bend:tension.bend,glitch:tension.glitch,breath:audio.breath.effort}
 },
 freezeScare(){
   encounters.list=[]
   tension.elapsed=.39;tension.variation=17;tension.side=1
   tension.update=()=>false
 },
 resetScare(){tension=new Disturbance()},
 face(angle){player.yaw=angle},
 lookDown(){player.pitch=-.85},
 read(){return {x:player.x,z:player.z,catches,recover:recovery?.time,mercy:encounters.grace,actors:encounters.list.map(e=>({k:e.kind,gaze:e.gaze,x:e.x,z:e.z,d:e.stride,state:e.state,heard:e.sound,lock:e.lock,frozen:e.frozen}))}},
 catch(){
   this.setup('watcher')
   const e=encounters.list[0];e.z=10.12;e.age=4;player.yaw=Math.PI
 },
 bench(){
  this.setup('watcher')
  encounters.list.push(...['listener','dark','sitter','drifter','standing'].map((k,i)=>new Entity(k,{x:[5.5,7.4,4.3,6.51,7.4][i],z:[5.2,4.7,6.9,2.4,8.21][i]},112+i)))
  return [view.quality,canvas.width,canvas.height]
 },
 hide(kind){
   const b=world.tiles.get('0,0').solids.find(b=>b.shelter===kind)
   player.torch=false
   player.pitch=-.12
   if(kind==='desk'){player.x=b.x;player.z=b.z+(b.deskFront??1)*(b.d/2+.35);player.yaw=b.deskFront===-1?0:Math.PI}
   else{player.x=b.x+b.w/2+.35;player.z=b.z;player.yaw=-Math.PI/2}
   return b
 },
 darkness(){
   encounters.list=[new Entity('dark',{x:6,z:4.85},56713)]
   player.torch=false;player.yaw=0;player.pitch=-.13;encounters.time=12
 },
 natural(){
   encounters.time=18;encounters.nextThreat=17;encounters.nextVisitor=999
   encounters.list=[]
 }
}
`
await build({
  build: { outDir },
  plugins: [
    {
      name: 'trial',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/main.ts')) return
        return (
          "import {Entity} from './entities/encounters';import {buildFor} from './entities/scale';import {tint,wakes} from './render/shade';" +
          code.replace(
            'await view.renderer.setAnimationLoop',
            inject + '\nawait view.renderer.setAnimationLoop',
          )
        )
      },
    },
  ],
})
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const errors = [],
  results = {}
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 500))
      console.log(errors.at(-1))
    }
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await p.addInitScript(() => localStorage.setItem('backrooms.intro', 'off'))
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#begin')
  await p.click('#flickerNo')
  await p.waitForFunction(() => !!window.trial)
  await p.evaluate(() => {
    document.getElementById('hint').style.opacity = '0'
  })
  await p.context().setOffline(true)
  const snap = (name) => p.screenshot({ path: folder + '/' + name + '.jpg', quality: 93 })
  const read = () => p.evaluate(() => window.trial.read())
  const sleep = (ms) => p.waitForTimeout(ms)
  const setup = (k, j = 0) => p.evaluate(([k, j]) => window.trial.setup(k, j), [k, j])
  const face = (a) => p.evaluate((a) => window.trial.face(a), a)
  const hold = async (key, ms) => {
    await p.keyboard.down(key)
    await sleep(ms)
    await p.keyboard.up(key)
  }
  await sleep(1000)
  if (process.argv.includes('--traffic')) {
    await p.evaluate(() => window.trial.traffic(true))
    await snap('meeting')
    await p.waitForFunction(() =>
      window.trial.read().actors.some((e) => Math.abs(e.x - 6.5) > 0.85),
    )
    await snap('yield')
    await p.waitForFunction(
      () => {
        const [a, b] = window.trial.read().actors
        return a.z > 6.25 && b.z < 5.75
      },
      null,
      { timeout: 10000 },
    )
    results.passed = await read()
    await snap('passed')
    await p.evaluate(() => window.trial.traffic(false))
    await p.keyboard.press('f')
    await p.waitForFunction(() => window.trial.read().actors.every((e) => e.d > 0.9))
    await p.keyboard.down('Shift')
    await p.keyboard.down('a')
    await p.waitForFunction(() => window.trial.read().x < 3.6)
    await p.keyboard.up('a')
    await p.keyboard.up('Shift')
    await p.evaluate(() => window.trial.face(-0.48))
    await p.keyboard.press('f')
    await snap('redirect')
    results.turn = await read()
    await p.waitForFunction(() => window.trial.read().actors.every((e) => e.z > 8.75))
    // A second click keeps both chasing long enough for the trailing body to turn.
    await p.keyboard.press('f')
    await p.waitForFunction(
      () => window.trial.read().actors.every((e) => e.x < 5.25 && e.z > 8.5),
      null,
      { timeout: 6000 },
    )
    results.redirected = await read()
    assert.equal(results.redirected.actors.length, 2)
    await p.evaluate(() => window.trial.lookDown())
    await snap('tracking')
    await p.waitForFunction(
      () => window.trial.read().actors.every((e) => e.state === 'lost'),
      null,
      { timeout: 5000 },
    )
    results.quiet = await read()
    assert.equal(results.quiet.actors.length, 2)
  } else if (process.argv.includes('--depths')) {
    const probe = () => p.evaluate(() => window.trial.probe())
    await p.evaluate(() => window.trial.isolate())
    await p.mouse.down({ button: 'right' })
    await p.waitForFunction(() => Math.abs(window.trial.probe().rear + Math.PI) < 0.01)
    results.rear = await probe()
    console.log('rear', results.rear)
    assert(Math.abs(results.rear.rear + Math.PI) < 0.01)
    await snap('behind')
    await p.mouse.up({ button: 'right' })
    await p.waitForFunction(() => Math.abs(window.trial.probe().rear) < 0.001)
    assert(Math.abs((await probe()).rear) < 0.001)
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#developer')
    await p.selectOption('#testKind', 'listener')
    await p.check('#climbTest')
    await p.selectOption('#listenerSize', '1.55')
    await snap('panel')
    await p.click('#spawnTest')
    console.log(await p.innerText('#testStatus'))
    await p.waitForFunction(() => window.trial.probe().progress > 0.12, null, { timeout: 7000 })
    results.ascent = await probe()
    await snap('approach')
    await p.waitForFunction(() => window.trial.probe().progress > 0.46)
    results.wall = await probe()
    await snap('wall')
    await p.waitForFunction(() => window.trial.probe().progress > 0.91)
    results.ceiling = await probe()
    await snap('ceiling')
    await p.waitForFunction(() => window.trial.probe().reverse)
    await p.keyboard.press('Backquote')
    await p.check('#pairTest')
    assert.equal(await p.isChecked('#climbTest'), false)
    await p.selectOption('#listenerSize', '1')
    await p.selectOption('#testRange', '9')
    await p.click('#spawnTest')
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await p.waitForFunction(
      () => {
        const a = window.trial.read().actors
        return a.length === 2 && a.every((e) => e.d > 1.35)
      },
      null,
      { timeout: 6500 },
    )
    await p.keyboard.up('w')
    await p.keyboard.up('Shift')
    results.twins = await read()
    const [a, b] = results.twins.actors
    assert(Math.hypot(a.x - b.x, a.z - b.z) >= 1.37)
    console.log(results.twins)
    await snap('pair')
    await p.evaluate(() => {
      window.trial.isolate()
      window.trial.origin()
    })
    await p.keyboard.press('Backquote')
    await p.getByRole('button', { name: 'Pit field', exact: true }).click()
    await p.waitForSelector('canvas:not([aria-busy])')
    await sleep(2700)
    await snap('field')
    const pit = async (fatal) => {
      const hole = await p.evaluate((f) => window.trial.field(f), fatal)
      await sleep(470)
      await snap(fatal ? 'rim' : 'passage')
      await p.keyboard.down('w')
      await p.waitForFunction(() => window.trial.probe().fall > 0.18, null, { timeout: 4500 })
      await p.keyboard.up('w')
      await p.waitForFunction(() => window.trial.probe().fall > 0.72)
      await snap(fatal ? 'fall' : 'drop')
      return hole
    }
    results.pit = await pit(true)
    await p.waitForFunction(() => window.trial.probe().wake > 2.9)
    await snap('wake')
    await p.waitForFunction(() => window.trial.probe().wake === undefined)
    results.after = await probe()
    console.log('after', results.after)
    assert.equal(results.after.deaths, 1)
    assert.equal(results.after.catches, 0)
    assert.equal(results.after.level, 0)
    assert.equal(results.after.mercy, 30)
    await snap('safe')
    await p.keyboard.press('Backquote')
    await p.getByRole('button', { name: 'Pit field', exact: true }).click()
    await p.waitForSelector('canvas:not([aria-busy])')
    await sleep(1100)
    results.exit = await pit(false)
    await p.waitForFunction(() => window.trial.probe().fall === undefined)
    await sleep(1500)
    results.landed = await probe()
    assert.equal(results.landed.level, results.exit.plunge.level)
    assert.equal(results.landed.storey, results.exit.plunge.storey)
    assert.equal(results.landed.deaths, 1)
    await snap('landed')
  } else if (process.argv.includes('--specimens')) {
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#developer')
    await snap('dev')
    await p.evaluate(() => window.trial.isolate())
    results.spawns = []
    const kinds = await p
      .locator('#testKind optgroup[label="Original encounters"] option')
      .evaluateAll((nodes) => nodes.map((n) => n.value))
    assert.equal(kinds.length, 12)
    assert.equal(await p.locator('#testKind option').count(), 26)
    for (const k of kinds) {
      await p.selectOption('#testKind', k)
      await p.setChecked('#testHold', k !== 'witness')
      await p.click('#spawnTest')
      const msg = await p.innerText('#testStatus')
      console.log(k, msg)
      assert(msg.includes('placed'))
      await sleep(660)
      await snap(k + '-spawn')
      const state = await read()
      assert(state.actors.some((e) => e.k === k))
      results.spawns.push({ k, msg, state })
      assert.equal(state.actors.length, 1)
      if (k === 'witness') {
        await hold('a', 430)
        await sleep(240)
        const other = await read()
        const subject = other.actors[0]
        assert.equal(subject.x, state.actors[0].x)
        assert.equal(subject.z, state.actors[0].z)
        assert(Math.abs(subject.gaze) > 0.016)
        results.sidestepped = other
        await p.evaluate(() => window.trial.face(Math.PI))
        await p.waitForFunction(() => !window.trial.read().actors.length)
        await p.evaluate(() => window.trial.origin())
      }
      await p.keyboard.press('Backquote')
      await p.waitForSelector('#developer')
    }
    await p.click('#clearTest')
    assert.equal((await read()).actors.length, 0)
    await p.selectOption('#testRange', '5')
    await p.selectOption('#testKind', 'listener')
    await p.setChecked('#testHold', false)
    await p.click('#spawnTest')
    await hold('w', 780)
    await p.waitForFunction(
      () => window.trial.read().actors.some((a) => a.k === 'listener' && a.d > 0),
      null,
      { timeout: 4000 },
    )
    results.live = await read()
    await p.keyboard.press('Backquote')
    await p.click('#lockDev')
    assert.equal((await read()).actors.length, 0)
    await p.click('#resume')
    for (const k of ['watcher', 'witness', 'listener', 'dark']) {
      await p.evaluate((k) => {
        window.trial.detail(k)
        window.trial.hold()
      }, k)
      await sleep(850)
      await snap(k + '-face')
      await p.evaluate((k) => {
        window.trial.closeup(k)
        window.trial.hold()
      }, k)
      await sleep(720)
      await snap(k + '-body')
    }
    await p.evaluate(() => window.trial.profile(0.62 * Math.PI))
    await sleep(680)
    await snap('profile')
  } else if (process.argv.includes('--horror')) {
    await setup('watcher')
    await p.waitForFunction(() => window.trial.effect().glitch > 0)
    results.trigger = await p.evaluate(() => window.trial.effect())
    await p.waitForFunction(
      () => window.trial.effect().glitch === 0 && window.trial.effect().bend > 0,
    )
    for (const k of ['watcher', 'listener', 'dark']) {
      await setup(k)
      await sleep(790)
      await snap(k)
      await p.evaluate((k) => window.trial.closeup(k), k)
      await sleep(620)
      await snap(k + '-near')
      await p.evaluate((k) => window.trial.detail(k), k)
      await sleep(636)
      await snap(k + '-detail')
    }
    for (const [i, a] of [0.62, 0.85, 1.43].entries()) {
      await p.evaluate((a) => window.trial.profile(a * Math.PI), a)
      await sleep(650)
      await snap('profile-' + i)
    }
    await p.evaluate(() => window.trial.staticFrame())
    await sleep(380)
    await p.evaluate(() => window.trial.lookDown())
    await snap('tracking')
    await p.waitForFunction(
      () => window.trial.read().actors.every((e) => e.state === 'lost'),
      null,
      { timeout: 5000 },
    )
    results.quiet = await read()
    assert.equal(results.quiet.actors.length, 2)
    await p.evaluate(() => window.trial.resetScare())
    await p.evaluate(() => window.trial.monitor())
    await p.keyboard.down('w')
    await p.waitForFunction(() => window.trial.wet().sounds.length > 0)
    await p.keyboard.up('w')
    const wet = () => p.evaluate(() => window.trial.wet())
    results.carpet = await wet()
    console.log(results.carpet)
    assert(results.carpet.sounds.some((x) => x.m === 1))
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    await p.locator('#floors button').nth(1).click()
    await p.waitForSelector('canvas:not([aria-busy])')
    await sleep(2900)
    await p.evaluate(() => window.trial.basin())
    await sleep(380)
    results.rest = await wet()
    assert(results.rest.depth > 0.9)
    await snap('water-still')
    await p.keyboard.down('c')
    await sleep(350)
    results.crouch = await wet()
    console.log(results.crouch)
    assert(results.crouch.ring.some((r) => r[3] > 1.4))
    await snap('water-crouch')
    await sleep(1400)
    assert.deepEqual((await wet()).ring, results.crouch.ring)
    await p.keyboard.down('w')
    await p.waitForFunction(() => window.trial.wet().sounds.some((x) => x.m === 8 && x.p !== 0))
    await sleep(540)
    results.wade = await wet()
    await snap('water-wade')
    await p.keyboard.up('w')
    await p.keyboard.up('c')
    await sleep(600)
    results.rise = await wet()
    console.log(results.rise)
    assert(results.rise.ring.some((r) => r[3] > 1 && r[2] > results.wade.at))
    assert(results.wade.sounds.some((x) => x.m === 8 && x.p !== 0))
    assert(results.wade.sounds.some((x) => x.m === 8 && x.p === 0))
    await p.keyboard.down('w')
    await p.waitForFunction(() => window.trial.wet().sounds.some((x) => x.m === 8 && x.f > 1))
    await p.keyboard.up('w')
    results.walk = await wet()
    assert(results.walk.sounds.slice(results.rise.sounds.length).some((x) => x.m === 8 && x.f > 1))
  } else if (process.argv.includes('--breathing')) {
    results.audio = await p.evaluate(() => window.trial.liveSound())
    console.log(results.audio)
    const { rest, sprint, calm } = results.audio
    assert(rest.peak > 0 && rest.silence > 0.64)
    assert(sprint.peak > rest.peak * 2 && sprint.silence > 0.14)
    assert(calm.peak < sprint.peak * 0.44 && calm.silence > 0.55)
    await p.evaluate(() => window.trial.catch())
    await p.waitForFunction(() => window.trial.read().catches === 1)
    await p.waitForFunction(() => window.trial.read().recover === undefined)
    results.respawn = await read()
  } else if (process.argv.includes('--mood')) {
    results.defaults = await p.evaluate(() =>
      ['volume', 'turnDelay', 'movement'].map((k) => document.getElementById(k).valueAsNumber),
    )
    assert.deepEqual(results.defaults, [100, 150, 100])
    for (const k of ['watcher', 'listener', 'dark', 'sitter', 'passerby', 'standing']) {
      await setup(k, 1)
      await sleep(740)
      await snap(k)
    }
    for (const k of ['watcher', 'listener', 'dark']) {
      await p.evaluate((k) => window.trial.closeup(k), k)
      await p.waitForFunction(() => window.trial.effect().bend > 0.04)
      await sleep(242)
      await snap(k + '-near')
    }
    const count = await p.evaluate(() => window.trial.cue())
    await p.waitForFunction(() => window.trial.effect().image > 0.08)
    await p.waitForFunction(() => window.trial.effect().image === 0)
    assert.equal((await read()).catches, count)
    results.harmless = true
    await p.evaluate(() => window.trial.freezeScare())
    await sleep(210)
    await snap('startle')
    await p.evaluate(() => window.trial.resetScare())
    results.audio = await p.evaluate(() => window.trial.liveSound())
    console.log(results.audio)
    assert(results.audio.pant > results.audio.idle)
    const door = await p.evaluate(() => window.trial.door())
    results.door = door
    console.log(door)
    await p.waitForFunction(() => window.trial.ready())
    await sleep(740)
    await snap('entrance')
    await p.keyboard.down('w')
    await p.waitForFunction((z) => window.trial.read().z < z + 1.31, door.z)
    await snap('hinge')
    await p.waitForFunction((z) => window.trial.read().z < z - 2.42, door.z)
    await p.keyboard.up('w')
    assert.equal(await p.evaluate(() => window.trial.level()), door.to)
    await p.evaluate(() => window.trial.turn())
    await sleep(710)
    await snap('reverse')
    await p.keyboard.down('w')
    await p.waitForFunction((z) => window.trial.read().z > z + 1.8, door.z)
    await p.keyboard.up('w')
    assert.equal(await p.evaluate(() => window.trial.level()), 0)
    results.returned = true
    await p.keyboard.press('Escape')
    await p.click('#encounterTab')
    await p.uncheck('#disturb')
    await p.uncheck('#scares')
    results.preferences = await p.evaluate(() =>
      ['scares', 'disturb'].map((k) => localStorage.getItem('backrooms.' + k)),
    )
    assert.deepEqual(results.preferences, ['off', 'off'])
  } else if (process.argv.includes('--scale')) {
    results.forms = []
    for (const level of [0, 4, 10]) {
      if (level) {
        await p.keyboard.press('Backquote')
        if (level === 4) {
          await p.fill('#phrase', 'i am here')
          await p.keyboard.press('Enter')
        }
        await p.locator('#floors button').nth(level).click()
        await p.waitForSelector('canvas:not([aria-busy])')
        await sleep(3400)
      }
      const kinds =
        level === 10
          ? ['standing', 'watcher']
          : level === 4
            ? ['watcher', 'listener', 'dark', 'standing']
            : ['watcher', 'listener', 'dark']
      for (const k of kinds) {
        const a = await p.evaluate((k) => window.trial.scale(k), k)
        await sleep(550)
        console.log(a.level, k, a.seed, a.form.height, a.form.radius)
        results.forms.push({ ...a, frame: await read() })
        await snap(level + '-' + k)
        assert.equal(a.level, level)
        assert(a.form.large)
      }
    }
  } else {
    if (!process.argv.includes('--cover')) {
      for (const k of [
        'watcher',
        'listener',
        'dark',
        'passerby',
        'sitter',
        'crawler',
        'drifter',
        'echo',
        'standing',
      ]) {
        results[k] = []
        for (let j = 0; j < 3; j++) {
          await setup(k, j)
          if (k === 'echo') await hold('w', 740)
          if (k === 'listener' && j === 0) await hold('w', 605)
          await sleep(810)
          await snap(k + '-' + j)
          results[k].push(await read())
        }
        if (k === 'watcher' || k === 'standing' || k === 'sitter') {
          await face(Math.PI)
          await sleep(1570)
          await face(0)
          await sleep(240)
        }
        if (k === 'listener') {
          await p.keyboard.press('f')
          await p.keyboard.down('c')
          await p.waitForFunction(() => window.trial.read().actors[0]?.state === 'lost', null, {
            timeout: 6000,
          })
          await p.keyboard.up('c')
        }
        if (k === 'dark') {
          await p.keyboard.press('f')
          await sleep(680)
        }
        if (k === 'passerby' || k === 'drifter') await hold('w', 1280)
        if (k === 'echo' || k === 'crawler') await sleep(550)
        if (k === 'echo') await hold('w', 1020)
        results[k].push(await read())
        console.log(k, JSON.stringify(results[k].map((s) => s.actors[0]?.state)))
      }
      await p.setViewportSize({ width: 1920, height: 1080 })
      await sleep(480)
      results.dimensions = await p.evaluate(() => window.trial.bench())
      await sleep(1950)
      await snap('six')
      results.fps = await p.evaluate(async () => {
        await window.trial.drain()
        const start = performance.now(),
          first = window.trial.draws()
        let n = 0,
          minimum = 6
        while (performance.now() - start < 5500) {
          await new Promise(requestAnimationFrame)
          n++
          minimum = Math.min(minimum, window.trial.read().actors.length)
        }
        const submitted = window.trial.draws() - first
        await window.trial.drain()
        return { fps: (submitted * 1000) / (performance.now() - start), minimum, raf: n, submitted }
      })
      console.log(results.dimensions, results.fps)
      await p.setViewportSize({ width: 960, height: 540 })
      await p.evaluate(() => window.trial.catch())
      await p.waitForFunction(() => window.trial.read().catches === 1, null, { timeout: 6000 })
      await sleep(510)
      await snap('caught')
      await p.waitForFunction(() => window.trial.read().mercy === 30)
      await sleep(2580)
      await snap('wake')
      await p.waitForFunction(() => window.trial.read().recover === undefined)
      results.recovery = await read()
      assert(Math.hypot(results.recovery.x - 6, results.recovery.z - 10.95) > 40)
      assert.equal(results.recovery.actors.length, 0)
      console.log('respawn', results.recovery)
      await p.keyboard.press('Escape')
      await p.click('#encounterTab')
      await p.selectOption('#entities', 'off')
      assert.equal(await p.isDisabled('#visitors'), true)
      await p.locator('#catches').scrollIntoViewIfNeeded()
      await snap('menu')
      assert.equal((await read()).actors.length, 0)
      await p.selectOption('#entities', 'normal')
      await p.uncheck('#visitors')
      assert.deepEqual(
        await p.evaluate(() => [
          localStorage.getItem('backrooms.entities'),
          localStorage.getItem('backrooms.passive'),
        ]),
        ['normal', 'off'],
      )
      await p.check('#visitors')
      await p.keyboard.press('Escape')
      assert(results.fps.minimum === 6)
      assert(results.echo.some((r) => r.actors[0]?.heard > 0))
    }
    await p.keyboard.press('Backquote')
    await p.fill('#phrase', 'i am here')
    await p.keyboard.press('Enter')
    for (const kind of ['desk', 'locker', 'dark']) {
      const target =
        kind === 'locker'
          ? p.locator('[data-section="locked"]')
          : p.locator('#floors button').nth(kind === 'desk' ? 2 : 9)
      await target.click()
      await p.waitForSelector('canvas:not([aria-busy])')
      await sleep(580)
      if (kind !== 'dark') {
        await p.evaluate((k) => window.trial.hide(k), kind)
        await p.keyboard.down('c')
        await p.waitForFunction(() =>
          document.getElementById('hint').textContent.includes('Hidden'),
        )
        await sleep(1300)
        await snap('hide-' + kind)
        await p.keyboard.up('c')
        await p.keyboard.press('Backquote')
      } else {
        await p.evaluate(() => window.trial.darkness())
        await p.waitForFunction(() => window.trial.read().actors[0]?.state === 'chase', null, {
          timeout: 4200,
        })
        await p.keyboard.press('f')
        await p.waitForFunction(() => window.trial.read().actors[0]?.state === 'retreat', null, {
          timeout: 3500,
        })
        await sleep(420)
        await snap('beam')
        await p.evaluate(() => window.trial.natural())
        await p.waitForFunction(() => window.trial.read().actors.length > 0, null, {
          timeout: 9500,
        })
        results.natural = await read()
        console.log('natural', results.natural)
      }
    }
  }
  results.errors = errors
  console.log(results.dimensions, results.fps, errors)
  assert.deepEqual(errors, [])
} finally {
  await writeFile(folder + '/results.json', JSON.stringify(results, null, 2))
  await browser.close()
  await server.close()
}
