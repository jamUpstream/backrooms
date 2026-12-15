import { readFileSync, writeFileSync } from 'node:fs'
const jpg = (file) => 'data:image/jpeg;base64,' + readFileSync('output/' + file + '.jpg', 'base64')
const levels = [
  'Yellow Rooms',
  'Pool Rooms',
  'Office Blocks',
  'Parking Garage',
  'Habitable Zone',
  'Pipe Dreams',
  'Electrical Station',
  'Abandoned Office',
  'Terror Hotel',
  'Lights Out',
  'Endless City',
]
const values = levels.map((level, i) =>
  ['baseline', 'one', 'two', 'three', 'four', 'final'].map((folder, k) =>
    Array.from({ length: k === 5 ? 10 : 7 }, (_, j) => jpg('realism/' + folder + '/' + i + '-' + j)),
  ),
)
const vent = ['wall-vent', ...Array.from({ length: 9 }, (_, i) => 'turn-' + i), 'wall-exit'].map((s) =>
  jpg('review/routes/' + s),
)
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Backrooms / Image review</title>
<style>
*{box-sizing:border-box}body{background:#17170f;color:#f3edd3;font:15px/1.5 Consolas,monospace;margin:auto;max-width:1170px;padding:32px 24px}
header,nav,footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
header{border-top:3px solid #eaca65;padding-top:14px}
b,small{font-weight:700;text-transform:uppercase;letter-spacing:.11em;font-size:13px;color:#e9cf79}
b:before{content:'';display:inline-block;background:repeating-linear-gradient(115deg,currentColor 0 4px,transparent 4px 7px);width:31px;height:12px;margin-right:9px}
select,button{color:inherit;background:#212118;font:inherit;padding:.65em 1em;border:1px solid #635c42;cursor:pointer}
select:hover,button:hover{color:#ffe690;border-color:currentColor}
h1{font:700 clamp(24px,3vw,38px)/1.15 Georgia,serif;margin:.8em 0 .6em}img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;margin:16px 0}
button[aria-pressed=true]{background:#eaca65;color:#1b180d}
footer,p{color:#c5bea1}footer{padding:0 0 12px;border-bottom:1px solid #514934}
#controls{display:flex;gap:9px}
</style>
<header><b>Backrooms</b><small>Seed 2417 &nbsp; / &nbsp; WebGPU</small></header>
<h1 id="heading">Image review</h1>
<nav><select id="location" aria-label="Location"><option>Vent passage</option>${levels.map((n) => '<option>' + n + '</option>').join('')}</select>
<select hidden id="round" aria-label="Image set">${['Before', '01 / Lighting', '02 / Materials', '03 / Fittings', '04 / Optics', 'Final / Random survey'].map((n) => '<option>' + n + '</option>').join('')}</select>
<div id="controls"><button id="previous">Back</button><button id="next">Next</button></div></nav>
<img id="frame" alt="First-person camera view">
<footer><span id="angle"></span><small id="count"></small></footer>
<p>Left and right arrows change the view. Choose a room to compare the review rounds. The vent sequence follows one continuous crawl between the Yellow Rooms and Pipe Dreams.</p>
<script>
const photos=${JSON.stringify(values)}
const vent=${JSON.stringify(vent)}
const el=id=>document.getElementById(id)
const place=el('location'),round=el('round')
let j=0
round.selectedIndex=4
function show(step){
const level=place.selectedIndex-1
const duct=level<0
const i=round.selectedIndex
const set=duct?vent:photos[level][i]
j=(j+step+set.length)%set.length
round.hidden=duct
el('frame').src=set[j]
el('heading').textContent=duct?'Behind the wall':place.value
el('angle').textContent=duct?(j===0?'Yellow Rooms / Inlet':j===10?'Pipe Dreams / Outlet':'Crawl path / '+j):i===5?'Random position '+(j+1):['Passage','Open room','Corner','Fixture','Wall','Looking up','Looking down'][j]
el('count').textContent=(j+1)+' / '+set.length
}
place.onchange=()=>{j=1;show(0)}
round.onchange=()=>show(0)
el('next').onclick=()=>show(1)
el('previous').onclick=()=>show(-1)
window.onkeydown=e=>{if(e.target.tagName!=='SELECT'&&['ArrowLeft','ArrowRight'].includes(e.key))show(e.key==='ArrowRight'?1:-1)}
show(0)
</script></html>`
writeFileSync('output/backrooms-preview.html', html)
