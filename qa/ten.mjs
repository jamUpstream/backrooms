import assert from 'node:assert/strict'
export const stage = `
 hall(l){
 const a=hallForQA(world.seed)
 const x=(a.x+1)*12,z=(a.z+1)*12
 this.go(l)
 if(l!==12){jump.x=x+6;jump.z=z+7}
 },
 ten(k){
 const a=hallForQA(world.seed)
 const x=(a.x+1)*12,z=(a.z+1)*12
 if(inMotion){motion.ascent.mounted=false;motion.time=27;player.x=x+6;player.z=z+6;motion.play(0,player,encounters)}
 clearFamily();family.field=field();family.next=family.hostileAt=family.nextNew=Infinity
 encounters.list=[];encounters.grace=0;encounters.nextVisitor=encounters.nextWitness=encounters.nextThreat=Infinity
 const nav=field().nav;nav.sync()
 const bank=(inMotion?motion.plan.solids:world.solids).find(b=>b.bank&&Math.abs(b.x-x-9)<.4&&Math.abs(b.z-z-9)<.4)
 if(!bank)throw Error('no bank at '+[level,x,z])
 const base={x:x+6,z:z+9.35}
 Object.assign(player,base,{yaw:0,pitch:-.107,torch:!inMotion&&level!==0&&k!=='hunter',hasTorch:true})
 if(k==='locker'||k==='vent'){
   const c=local(bank,bank.a,k==='vent'?-1.14:-2.48,k==='vent'?.22:-.73)
   Object.assign(player,c,{yaw:k==='vent'?-Math.PI/2:heading(c,bank),pitch:k==='vent'?0:-.27})
   if(k==='vent')player.keys.add('Space')
 }else{
 const stage=(kind,dx,dz,s)=>{
 const q={x:base.x+dx,z:base.z-dz}
 const e=new Appearance(kind,{...q,y:0,yaw:heading(q,base)},8466,s)
 e.roof=nav.tile(q).h;e.test='hold';e.reveal=1;e.age=2.1;e.stride=.24;e.glow=.8
 family.list.push(e)
 return e
 }
 if(k==='load'){
   const r={x:a.x+1,z:a.z+1,h:nav.tile(base).h,boxes:[],lamps:world.lamps,solids:[],cuts:[],level,storey:0}
   for(const side of [-1,1])r.solids.push({x:base.x+side*2.27,z:base.z-6.55,w:.47,d:4.4,h:2,a:-Math.PI/2,shelter:'locker',bank:{double:false,count:10,seed:side+41}})
   doorsForQA(r,42)
   this.release=view.add(batchForQA(r,[r]))
   stage('heavy',-1.4,4.92,1.4);stage('spindle',1.38,5,1.52)
   stage('hunter',-3.64,5.31,1.24);stage('follower',3.64,5.31,1.24)
   player.pitch=.131
   if(level===9)for(const actor of family.list)actor.test=undefined
 }else if(k==='jump'){
   jumps.remaining=0;jumps.active=undefined
   jumps.start('hunter',comfortMode(),8466,false,false)
 }else{
   const roof=nav.tile(base).h
   const e=stage(k,0,k==='spindle'?4.5:3.21,k==='spindle'?Math.min(1.54,(roof-.06)/2.79):k==='heavy'?1.4:1.39)
   if(k==='spindle')player.pitch=Math.atan2(roof-e.scale*1.31-1.7,4.5)
 }
 }
 return {count:family.list.length,roof:nav.tile(base).h}
 },
 watcher(){
 const spot=cover.locker
 const q=point(spot.wait,spot.face,5)
 const e=new LockerActor('watcher',q,487)
 e.yaw=heading(q,spot.inside)
 encounters.list.push(e)
 },
 visit(){return [encounters.visits.active?.phase,encounters.list.length,!!cover.locker,encounters.list[0]?.ventLook,encounters.visits.roll%100]},
 inspect(){
 const spot=cover.locker
 const q=point(spot.wait,spot.face,.37)
 const e=new Appearance('heavy',{...q,y:0,yaw:heading(q,spot.inside)},682,1)
 family.list.push(e)
 },
 warning(){return family.list.some(e=>e.inspectTime>0)},
 mode(){return jumps.active?.mode},
 check(){return [cover.active,!!cover.locker,jumps.active?.time??0,view.quality,apparitions.smoke.size,apparitions.shapes.size]},
 leave(){player.keys.add('Space')},
 resetTen(){jumps.active=undefined;jumps.remaining=0;this.release?.();this.release=undefined;clearFamily()},
`
export async function review(p, shoot, toggle, contact, report) {
  const check = () => p.evaluate(() => window.seen.check())
  const set = (k) => p.evaluate((k) => window.seen.ten(k), k)
  if (process.argv.includes('--locker-visit')) {
    await p.evaluate(() => window.seen.hall(3))
    await p.waitForFunction(() => window.seen.ready() && window.seen.streamed())
    await p.waitForTimeout(700)
    for (const k of ['locker', 'heavy']) {
      await set(k)
      await p.waitForTimeout(420)
      await shoot(k)
    }
    const visit = () => p.evaluate(() => window.seen.visit())
    for (let retry = 0; retry < 10; retry++) {
      await set('vent')
      await p.waitForFunction(() => window.seen.check()[1])
      const [, , , , roll] = await visit()
      if (roll < 60) break
      await p.evaluate(() => window.seen.leave())
      await p.waitForFunction(() => !window.seen.check()[0])
    }
    console.log('inside', await visit())
    await p.evaluate(() => window.seen.watcher())
    await p.waitForFunction(() => window.seen.visit()[0] === 'approach', null, { timeout: 3500 })
    await shoot('approach')
    await p.waitForFunction(() => window.seen.visit()[3] === 1, null, { timeout: 9000 })
    await shoot('staring')
    report.push(await visit())
    await p.waitForFunction(() => !window.seen.visit()[1], null, { timeout: 8500 })
    assert((await visit())[2])
    await shoot('vanished')
    report.push(await visit())
    console.log('visit', report)
    return
  }
  const levels = process.argv.includes('--load')
    ? [0, 9]
    : process.argv.includes('--gl')
      ? [3]
      : [0, 3, 7, 12, 9]
  for (const l of levels) {
    await p.evaluate((l) => window.seen.hall(l), l)
    await p.waitForFunction(() => window.seen.ready() && window.seen.streamed(), null, {
      timeout: 45000,
    })
    await p.waitForTimeout(620)
    if (l === 9) await fitLoad('live')
    if (l === 9) {
      await contact('hunter')
      continue
    }
    for (const [tier, id] of l === 3
      ? [
          ['Medium', 1],
          ['Very Low', 4],
          ['Ultra Low', 5],
        ]
      : [['Medium', 1]]) {
      await toggle('quality', tier)
      for (const k of ['locker', 'heavy', 'spindle', 'hunter', 'jump']) {
        const setup = await set(k)
        if (k === 'jump') await p.waitForFunction(() => window.seen.check()[2] > 0.76)
        else await p.waitForTimeout(470)
        const info = await check()
        console.log(l, id, k, info)
        assert.equal(info[3], id)
        await shoot(l + '-' + id + '-' + k)
        report.push({ l, id, k, setup, info })
        if (k === 'jump') await p.evaluate(() => window.seen.resetTen())
      }
    }
    await toggle('quality', 'Medium')
    if (l === 3) {
      for (const [kind, toggleId] of [
        ['heavy', 'creatures'],
        ['hunter', 'smilers'],
      ]) {
        await set(kind)
        await toggle(toggleId, false)
        assert.equal((await p.evaluate(() => window.seen.frame())).n, 0)
        await toggle(toggleId, true)
      }
      for (const mode of ['off', 'reduced', 'full']) {
        await toggle('jumpscares', mode)
        await set('jump')
        assert.equal(await p.evaluate(() => window.seen.mode()), mode)
        await p.waitForFunction(() => window.seen.check()[2] > 0.54)
        await shoot('comfort-' + mode)
        await p.evaluate(() => window.seen.resetTen())
      }
    }
    await set('vent')
    await p.waitForFunction(() => window.seen.check()[1], null, { timeout: 5500 })
    await shoot(l + '-vent')
    if (l === 3) {
      await p.evaluate(() => window.seen.inspect())
      await p.waitForFunction(() => window.seen.warning(), null, { timeout: 5000 })
      assert((await check())[1])
      await shoot('check')
    } else await p.evaluate(() => window.seen.leave())
    await p.waitForFunction(() => !window.seen.check()[0], null, { timeout: 10000 })
    if (l === 0) await fitLoad('load')
    async function fitLoad(key) {
      await set('load')
      await p.waitForTimeout(l === 9 ? 1100 : 2700)
      await shoot(key)
      await p.evaluate(() => (window.seen.ticks.length = 0))
      await p.waitForTimeout(5000)
      const info = await check()
      assert.deepEqual(info.slice(3), [1, 2, 2])
      const times = await p.evaluate(() => window.seen.ticks)
      const fps = (1000 * (times.length - 1)) / (times.at(-1) - times[0])
      const intervals = times
        .slice(1)
        .map((t, i) => t - times[i])
        .sort((a, b) => a - b)
      const stats = {
        key,
        fps,
        p95: intervals[Math.floor(intervals.length * 0.95)],
        max: intervals.at(-1),
      }
      console.log('load', stats)
      report.push(stats)
      await p.evaluate(() => window.seen.resetTen())
    }
  }
}
