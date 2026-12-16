import cell from './BT-09.webp'
import tin from './AW-01.webp'

// The bag uses the same artwork at slot and inspection scale.
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
const gradient = (id: string, colors: string[], vertical = false) =>
  `<linearGradient id="${id}" ${vertical ? 'x2="0" y2="1"' : ''}>${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`
const defs = [
  gradient('metal', [
    '292a29',
    '909088',
    'f9f8de',
    'a5a59d',
    '6a6964',
    '303031',
    '5c5c58',
    '232321',
  ]),
  gradient(
    'alloy',
    ['393c3d', 'cdcdbd', '767770', '535451', '242425', '121416', '52524d', '2d2d2a'],
    true,
  ),
  gradient('grip', ['151615', '52514b', '383834', '252622', '151614', '0b0c0a', '23241e'], true),
  gradient('stripe', ['77401e', 'ffe7a4', 'ffbd3e', 'd9880d', '86460e', '63370d', 'a66a1e'], true),
  gradient('lens', ['4b5049', 'dadaca', '817e6c', 'efe9c8', '858371', 'e8dfbc', '5f645f'], true),
  gradient('yellow', ['a55413', 'ffce51', 'f0a222', 'bd6614', '804214']),
  gradient('page', ['b59862', 'e5cea0', 'f3dfb1', 'dbc79a', 'd9bf8d', 'ad905d']),
].join('')

// Draw along the pickup's turned axis. The near edges of the rings and the
// reflector share one projection so the head stays round at both icon sizes.
function flashlight(on: boolean) {
  const body = (x: number, end: number, r: number, R: number, fill: string) => {
    const arc = (size: number) => `A${size * 0.46} ${size} 0 0 0`
    return `<path d="M${x} ${120 - r} ${arc(r)} ${x} ${120 + r} L${end} ${120 + R} ${arc(R)} ${end} ${120 - R}Z" fill="url(#${fill})"/>`
  }
  const band = (x: number, r: number, fill = 'grip', w = 4) => `
    <ellipse cx="${x + w}" cy="120" rx="${r * 0.46}" ry="${r}" fill="#101210"/>
    ${body(x, x + w, r, r, fill)}
    <path d="M${x + 1} ${120 - r}a${r * 0.46} ${r} 0 0 0 0 ${2 * r}" fill="none" stroke="#efe8cc" stroke-width=".85" opacity=".41"/>`
  return `<defs>
    <radialGradient id="shine" cx=".47" cy=".44" r=".6">
      <stop stop-color="#121918"/><stop offset=".38" stop-color="#495255"/>
      <stop offset=".75" stop-color="#b2b3a1"/><stop offset=".88" stop-color="#fff7cf"/><stop offset="1" stop-color="#4a524d"/>
    </radialGradient>
    <radialGradient id="lit"><stop stop-color="#fff"/><stop offset=".7" stop-color="#fffce0"/><stop offset="1" stop-color="#ffdf86"/></radialGradient>
    <radialGradient id="spill"><stop stop-color="#fff4aa" stop-opacity=".88"/><stop offset="1" stop-color="#ffd356" stop-opacity="0"/></radialGradient>
  </defs>
  <g transform="translate(-3 3) rotate(-39 120 120)">
    ${body(18, 24, 17, 23, 'grip')}
    ${body(24, 151, 23, 24, 'alloy')}
    ${[24, 30, 36, 44, 50].map((x) => band(x, 24)).join('')}
    ${body(54, 148, 23, 24, 'grip')}
    ${repeat(16, (i) => {
      const theta = (i - 7.5) * 0.185,
        y = 120 + 23 * Math.sin(theta),
        x = 55 - 10.5 * Math.cos(theta)
      return `<path d="M${x} ${y}h93" stroke="#070805" stroke-width="2" opacity=".78"/><path d="M${x} ${y - 0.9}h93" stroke="#cbc6a8" stroke-width=".9" opacity=".42"/>`
    })}
    ${band(145, 25)}
    ${body(150, 178, 24, 37, 'alloy')}
    ${band(151, 26)}
    ${band(158, 30)}
    <g transform="translate(153 103) rotate(27)">
      <ellipse rx="10" ry="8" fill="#151816" stroke="#bdbbad"/>
      <ellipse cy="-1" rx="7" ry="5" fill="url(#yellow)" stroke="#261d10"/>
      <path d="M-4 -3q4-3 8 0" fill="none" stroke="#fff3c6"/>
    </g>
    ${body(176, 213, 37, 37, 'alloy')}
    ${[173, 179, 185].map((x) => band(x, 38)).join('')}
    ${band(191, 38, 'stripe', 12)}
    ${band(203, 38)}
    ${band(208, 38, 'alloy', 5)}
    ${band(213, 38)}
    <ellipse cx="217" cy="120" rx="17" ry="37" fill="url(#metal)" stroke="#141814" stroke-width="1.1"/>
    <ellipse cx="217" cy="120" rx="15.4" ry="34" fill="#16191a"/>
    <ellipse cx="217" cy="120" rx="14.1" ry="31.5" fill="url(#shine)"/>
    <path d="M206 100L214 116 223 92Q214 84 206 100M215 125L228 138Q225 147 216 150Z" fill="#fff9df" opacity=".55"/>
    <ellipse cx="213" cy="120" rx="6" ry="12" fill="#232722" stroke="#d8d9c3" stroke-width="1.3"/>
    <ellipse cx="213.5" cy="120" rx="3.6" ry="7.4" fill="#fcda78"/>
    ${on ? '<ellipse cx="217" cy="120" rx="14" ry="31" fill="url(#lit)"/><ellipse cx="217" cy="120" rx="35" ry="49" fill="url(#spill)"/>' : ''}
    <path d="M207 108Q218 83 225 102L210 129Z" fill="white" opacity=".35"/>
  </g>`
}
function slip(n: number) {
  return `<g transform="rotate(${-13 + n * 4} 120 120)">
  <path d="M47 27L194 25V184L165 216L46 214Z" fill="url(#page)" stroke="#806744"/>
  <path d="M47 122L194 117" stroke="#766949" stroke-width="3" opacity=".33"/>
  <path d="M47 124L194 118" stroke="#ffedc4" stroke-width="2" opacity=".51"/>
  <path d="M163 216L158 180L194 183Z" fill="#816741" opacity=".52"/>
  <path d="M165 216L164 185L194 184Z" fill="#ecd6a5"/>
  <path d="M62 50h114v29H62z" fill="#813724"/>
  <text x="119" y="71" font-weight="bold" fill="#f2ddb6" font-family="monospace" font-size="19" text-anchor="middle">LOG / 0${n}</text>
  ${repeat(10, (i) => `<path d="M65 ${91 + i * 9.6}h${110 - ((i * n * 17) % 38)}" stroke="#574736" stroke-width="${i % 3 ? 2 : 3}" opacity=".76"/>`)}
  <path d="M62 198q32-16 11-12t20 9l13-7 11 6 11-9" stroke="#564735" fill="none" stroke-width="2"/>
  <path d="M82 34v-6q0-17-14-9q-3 2-3 15v15q0 9 8 3v-23" fill="none" stroke="#46443e" stroke-width="4"/>
  <path d="M81 32v-6q0-16-13-7l-2 3v24" fill="none" stroke="#ddd9c6" stroke-width="1.5"/>
 </g>`
}
const pictures = new Map<number, string>()
export function itemArt(slot: number, lit = false) {
  if (slot === 1) return cell
  if (slot === 2) return tin
  const id = slot === 0 && lit ? -1 : slot
  const old = pictures.get(id)
  if (old) return old
  const item = slot === 0 ? flashlight(lit) : slip(slot - 2)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480" font-family="Arial,sans-serif"><defs>${defs}</defs>${item}</svg>`
  const url = 'data:image/svg+xml,' + encodeURIComponent(svg)
  pictures.set(id, url)
  return url
}
