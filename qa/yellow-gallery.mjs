import { readFileSync, writeFileSync } from 'node:fs'
const picture = (key) =>
  'data:image/jpeg;base64,' + readFileSync('output/lens/yellow/' + key + '.jpg', 'base64')
const shots = [
  ['entry', 'Entrance', 'Start facing forward'],
  ['arcade', 'Arched counter', 'Left of the lobby'],
  ['atrium', 'Atrium', 'Right of the lobby'],
  ['manila', 'Manila records room', 'Behind the lobby'],
  ['showroom', 'Showroom', 'Ahead and left'],
  ['shutters', 'Shuttered shops', 'Ahead and right'],
  ['colonnade', 'Colonnade', '23 m ahead'],
  ['shafts', 'Shaft hall', '35 m ahead'],
  ['blackout', 'Red corridor', '47 m ahead'],
  ['lintel', 'Opening detail', 'North wall of lobby'],
  ['arc', 'Vault detail', 'Arched counter'],
]
writeFileSync(
  'output/yellow-rooms.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yellow Rooms / Seed 2417</title>
<style>
body{background:#13130e;color:#f0e8c6;max-width:1100px;margin:0 auto;padding:28px;font:15px/1.5 Consolas,monospace}
header,footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px}
header{border-top:3px solid #e6c962;padding-top:18px}b{color:#e6c962;letter-spacing:.1em;text-transform:uppercase}h1{font:36px/1.1 Georgia,serif;margin:.6em 0}img{display:block;width:100%;margin:20px 0 12px}
button{background:#242217;border:1px solid #6c6546;color:inherit;font:inherit;padding:.68em 1em;cursor:pointer}
button:hover,button[aria-current=true]{color:#19170f;background:#ebcc65}
nav{display:flex;gap:8px;flex-wrap:wrap;margin:1.5em 0}
footer,p{color:#bfb89b}small{letter-spacing:.08em}
</style>
<header><b>Backrooms / Seed 2417</b><small>WEBGPU &nbsp; &bull; &nbsp; EYE HEIGHT 1.70 M</small></header>
<h1>Yellow Rooms</h1><p>Select a room or use the arrow keys. Directions assume the starting view. Compare the entrance with and without the Found footage effect.</p>
<img id="photo" alt="Yellow Rooms"><footer><span id="where"></span><button id="switch">Show untreated</button></footer><nav></nav>
<script>
const photos=${JSON.stringify(shots.map(([key, title, location]) => [picture(key), title, location]))}
const original='${picture('ungraded')}'
const element=id=>document.getElementById(id)
let n=0
let plain=false
const buttons=photos.map((photo,j)=>{const b=document.createElement('button');b.textContent=photo[1];b.onclick=()=>show(j);document.querySelector('nav').appendChild(b);return b})
function show(i){
 n=(i+photos.length)%photos.length
 plain=false
 element('photo').src=photos[n][0]
 element('photo').alt=photos[n][1]
 element('where').textContent=photos[n][1]+' / '+photos[n][2]
 element('switch').hidden=n!==0
 element('switch').textContent='Show untreated'
 buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===n)))
}
element('switch').onclick=()=>{plain=!plain;element('photo').src=plain?original:photos[0][0];element('switch').textContent=plain?'Show Found footage':'Show untreated'}
window.onkeydown=e=>{if(e.key==='ArrowLeft')show(n-1);if(e.key==='ArrowRight')show(n+1)}
show(0)
</script></html>`,
)
