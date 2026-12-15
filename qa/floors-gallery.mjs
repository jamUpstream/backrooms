import { readFileSync, writeFileSync } from 'node:fs'
const group = (caption, folder, items) =>
  items.map(([id, name]) => [
    name,
    caption,
    'data:image/jpeg;base64,' + readFileSync('output/' + folder + '/' + id + '.jpg', 'base64'),
  ])
const rooms = [
  ...group('Parking Garage / ground to B1', 'review/routes', [
    ['garage-down', 'Descent'],
    ['garage-down-mid', 'Halfway down'],
    ['garage-down-exit', 'B1'],
  ]),
  ...group('Abandoned Office / ground to +1', 'review/routes', [
    ['office-up', 'Ascent'],
    ['office-up-mid', 'Upper flight'],
    ['office-up-exit', 'Office +1'],
  ]),
  ...group('Yellow Rooms / ground to +1', 'review/routes', [
    ['ladder-up', 'Hatch'],
    ['ladder-up-mid', 'On the rungs'],
    ['ladder-up-exit', 'Upper rooms'],
  ]),
  ...group('Yellow Rooms / Pool Rooms', 'review/routes', [
    ['pit', 'The unguarded lip'],
    ['pit-falling', 'Free fall'],
    ['pit-splash', 'Waterline'],
    ['pit-landing', 'Pool Rooms'],
  ]),
  ...group('Abandoned Office / floor plans', 'lens/office', [
    ['clerical', 'Clerical'],
    ['records', 'Records'],
    ['boardroom', 'Boardroom'],
    ['waiting', 'Waiting room'],
    ['typing', 'Typing pool'],
    ['stripped', 'Stripped suite'],
    ['receiving', 'Receiving'],
    ['training', 'Training room'],
  ]),
  ...group('Objects out of place', 'lens/office', [
    ['ball', 'Red ball'],
    ['television', 'Television'],
    ['boots', 'Boots'],
    ['chair', 'Small chair'],
    ['clock', 'Clock'],
    ['birdhouse', 'Birdhouse'],
    ['case', 'Suitcase'],
    ['telephone', 'Telephone'],
  ]),
]
writeFileSync(
  'output/floors.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Backrooms / Between floors</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:32px max(3vw,14px);max-width:1600px;background:#14150f;color:#f6edc7;font:14px/1.4 Consolas,monospace}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:12px}header{border-top:4px solid #ebd270;padding:16px 0 30px;letter-spacing:.09em;color:#ebd270}
main{display:grid;grid-template-columns:minmax(0,1fr) 292px;gap:28px}img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#0b0c07}
h1{font-size:clamp(21px,3vw,32px);margin:5px 0}h2{font-size:12px;text-transform:uppercase;color:#c6c3a4;margin:0 0 8px;padding-top:8px}
button{cursor:pointer;font:inherit;font-size:13px;color:inherit;border:0;background:#24251a;padding:9px 8px;text-align:left}button[aria-current=true],button:hover{background:#ebd270;color:#17170e}
nav{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:11px}section{min-width:0}footer{margin-top:14px}span{color:#c6c3a4}footer button{padding:12px 16px}
@media(max-width:900px){main{grid-template-columns:1fr}header{font-size:12px}footer button{padding:9px}}
</style>
<header><strong>BACKROOMS / BETWEEN FLOORS</strong><span>SEED 2417 &middot; WEBGPU</span></header>
<main><section><img alt=""><footer><div><span id="caption"></span><h1></h1></div><div><button id="back" aria-label="Previous">&larr;</button> <button id="next" aria-label="Next">&rarr;</button></div></footer></section><aside></aside></main>
<script>
const shots=${JSON.stringify(rooms)}
const q=sel=>document.querySelector(sel)
let current=0,nav
const controls=shots.map(([title,group],i)=>{
if(group!==shots[i-1]?.[1]){
 const h=document.createElement('h2');h.textContent=group
 nav=document.createElement('nav');q('aside').append(h,nav)
}
const b=document.createElement('button');b.textContent=title;b.onclick=()=>select(i);nav.append(b);return b
})
function select(i){
 current=(i+shots.length)%shots.length
 const [title,group,url]=shots[current]
 q('img').alt=title;q('img').src=url;q('h1').textContent=title
 q('#caption').textContent=(current+1)+' / '+shots.length+'   '+group
 controls.forEach((b,j)=>b.setAttribute('aria-current',String(current===j)))
}
q('#back').onclick=()=>select(current-1)
q('#next').onclick=()=>select(current+1)
onkeydown=e=>{if(e.key==='ArrowRight')select(current+1);if(e.key==='ArrowLeft')select(current-1)}
select(0)
</script></html>`,
)
