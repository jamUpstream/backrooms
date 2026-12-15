import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const name = process.argv[2] || 'review',
  dir = 'output/halls/' + name,
  outDir = 'output/halls-build'
await mkdir(dir, { recursive: true })
const source = `
import {sublevels} from './gen/sublevels'
import {View,grade,lens} from './render/view'
import {World} from './render/world'
import {findHall,entrance} from './gen/halls/layout'
import {hallFade,visibility,torch} from './render/shade'
import {Motion} from './render/stopmotion/motion'
import {miniature} from './render/optics'
import {Player} from './player/player'
import {Encounters} from './entities/encounters'
import {useFallback} from './render/compat'
if(location.search.includes('gl-check'))useFallback()
const v=new View()
async function init(){
 await v.init()
 document.body.classList.remove('pending')
 document.body.replaceChildren(v.renderer.domElement)
 document.body.style.margin='0'
 const seed=2417,w=new World(v,seed,0),p=new Player(),e=new Encounters(w)
 e.mode='off'
 const hall=findHall(seed,location.search.includes('bench'))
 const front=entrance(hall)
 let m
 const wait=()=>new Promise(ok=>requestAnimationFrame(ok))
 const render=()=>{
 if(m)m.play(.01,p,e)
 else w.update(p.x,p.z)
 visibility.value=w.coverage
 const cam=v.camera
 cam.position.set(p.x,1.68-(v.level===1?.5:0),p.z)
 cam.rotation.set(-.046,p.yaw,0,'YXZ')
 if(v.level===9)cam.getWorldDirection(torch.value)
 else torch.value.set(0,0,0)
 v.draw(performance.now()/1000)
 }
 window.shot=async(l,mid,tier=1)=>{
 const floor=location.search.includes('storeys')?sublevels[l]:undefined
 if(floor)l=floor.level
 const pos=mid?{x:12*(hall.x+Math.floor(hall.w/2)) +6,z:12*(hall.z+Math.floor(hall.d/2))+6}:front
 Object.assign(p,pos,{yaw:mid?.56:.19})
 if(tier!==v.quality){v.quality=tier;v.resize()}
 if(l===11){
 if(!m){w.reset(seed,0);w.layer.visible=false;m=new Motion(seed);v.scene.add(m);m.set(23,1);v.camera.far=150;v.camera.updateProjectionMatrix();miniature.value=1}
 }else{
 if(w.level!==l||!mid)w.reset(seed,l,floor?.storey)
 v.setLevel(l,seed,floor?.storey)
 hallFade.value=1
 let stable=0
 for(let j=0;j<2200&&stable<8;j++){
 const n=w.tiles.size
 for(let k=0;k<3;k++)w.update(p.x,p.z)
 if(w.error)throw Error(w.error)
 if(w.coverage>58&&n===w.tiles.size&&w.pending.size===0)stable++
 else stable=0
 await wait()
 }
 }
 for(let j=0;j<24;j++){render();await wait()}
 return {hall,tiles:w.tiles.size,coverage:w.coverage}
 }
 window.walk=async()=>{
 const times=[]
 const gpu=(await navigator.gpu.requestAdapter())?.info
 const cross=async(sign)=>{
   const elapsed=[]
   for(let k=0;k<230;k++){
     const t=performance.now()
     p.z+=sign*.044
     hallFade.value+=(Number(w.span>0)-hallFade.value)*.03
     render();await wait()
     elapsed.push(performance.now()-t)
   }
   return {worst:Math.max(...elapsed),p99:elapsed.sort((a,b)=>b-a)[2]}
 }
 const start=performance.now()
 for(let i=0;i<600&&performance.now()-start<7000;i++){
 const t=performance.now()
 p.z-=.027
 render();await wait()
 times.push(performance.now()-t)
 }
 const fps=1000*times.length/(performance.now()-start)
 await window.shot(0,false)
 const leave=await cross(1)
 const enter=await cross(-1)
 return {gpu:[gpu?.vendor,gpu?.architecture],width:v.renderer.domElement.width,quality:v.quality,hall,fps,worst:Math.max(...times),frames:times.length,leave,enter}
 }
}
init()
`
await build({
  build: { outDir },
  plugins: [
    {
      name: 'halls',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.ts')) return source
      },
    },
  ],
})
const srv = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const bench = name === 'bench'
  const p = await b.newPage({
    viewport: bench ? { width: 1920, height: 1080 } : { width: 896, height: 504 },
  })
  p.on('pageerror', (e) => {
    if (!errors.length) console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (!errors.length) console.log(m.text().slice(0, 480))
      errors.push(m.text())
    }
  })
  await p.goto(srv.resolvedUrls.local[0] + '?' + name)
  await p.waitForFunction(() => window.shot)
  for (let l = 0; l < (bench ? 1 : name === 'storeys' ? 14 : 12); l++) {
    for (let m = 0; m < 2; m++) {
      const report = await p.evaluate(([l, m]) => window.shot(l, m), [l, m])
      console.log(l, m, report.tiles, report.coverage)
      if (!l && !m) console.log(report.hall)
      if (errors.length) throw Error(errors[0])
      await p.screenshot({ path: dir + '/' + l + '-' + m + '.jpg', quality: 93 })
    }
    if (bench) {
      const stats = await p.evaluate(() => window.walk())
      console.log(stats)
      await writeFile(dir + '/result.json', JSON.stringify(stats))
      for (const tier of [0, 2, 3, 4, 5]) {
        await p.evaluate((q) => window.shot(0, true, q), tier)
        await p.screenshot({ path: dir + '/tier-' + tier + '.jpg', quality: 93 })
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await srv.close()
}
