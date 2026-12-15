// The same artwork is used at slot and inspection scale. All profiles and
// print are local SVG so the inventory also stays sharp on the retro tiers.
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
  gradient('ink', ['1a2021', '454548', '27292b', '0c0d10', '171619']),
  gradient('yellow', ['a55413', 'ffce51', 'f0a222', 'bd6614', '804214']),
  gradient('glass', ['173931', '3d8178', '68a597', '407c70', '235854', '123939', '1e4b45']),
  gradient('label', ['79512a', 'e4be76', 'ffdf9f', 'ebc58d', 'ba8d5a', '865533', 'ac824b']),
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
function cell() {
  return `<g transform="translate(120 120) rotate(23) translate(-120 -120)">
  <path d="M58 56L100 39L180 49L141 70Z" fill="#75736a" stroke="#2c2921" stroke-width="3"/>
  <path d="M65 56L101 43L172 49L139 66Z" fill="#292825"/>
  <g transform="rotate(7 120 120)">
    ${[88, 132]
      .map(
        (x, j) => `<ellipse cx="${x}" cy="53" rx="15" ry="7" fill="#111"/>
      <rect x="${x - 12}" y="39" width="24" height="14" rx="4" fill="url(#metal)"/>
      <ellipse cx="${x}" cy="40" rx="12" ry="6" fill="#e2dabe"/>
      <ellipse cx="${x}" cy="40" rx="8" ry="3.7" fill="${j ? '#30312c' : '#a39c88'}"/>`,
      )
      .join('')}
  </g>
  <path d="M140 69L180 49V180L140 202Z" fill="#141519"/>
  <path d="M141 91L180 71V141L141 162Z" fill="#9b5418"/>
  <path d="M58 56L141 69V202L58 189Z" fill="url(#ink)" stroke="#252425" stroke-width="2"/>
  <g transform="translate(58 56) skewY(9)">
    <path d="M0 22H83V94H0Z" fill="url(#yellow)"/>
    <path d="M11 12h13m-6-6v12m44-6h12" stroke="#e3dfcf" stroke-width="3"/>
    <text x="41" y="69" text-anchor="middle" font-size="49" fill="#211c18" font-weight="900">9V</text>
    <text x="41" y="85" text-anchor="middle" font-size="10" letter-spacing="1" fill="#261f16" font-weight="bold">ALKALINE</text>
    ${repeat(12, (i) => `<rect x="${12 + i * 3.7}" y="105" width="${(i % 3) + 1}" height="12" fill="#bcb5a1"/>`)}
    <path d="M2 3v125m76-125v127" stroke="#fff4cf" opacity=".38" stroke-width="2"/>
    <path d="M0 130H83" stroke="#8e8469" stroke-width="3"/>
  </g>
  <path d="M142 70L178 51M178 52V180M142 198l36-19" fill="none" stroke="#b49c75"/>
  ${repeat(8, (i) => `<path d="M149 ${104 + 3.5 * i}l24-13" stroke="#45301d" stroke-width="1.5"/>`)}
 </g>`
}
function tin() {
  return `<g transform="rotate(14 120 120)">
  <path d="M75 44Q74 56 67 65V192Q69 213 120 213Q171 213 173 192V65Q166 56 165 44" fill="url(#label)"/>
  <path d="M67 69Q120 91 173 69V181Q120 208 67 181Z" fill="url(#glass)"/>
  <path d="M68 76Q120 98 172 76M68 173Q120 198 172 173" fill="none" stroke="url(#label)" stroke-width="4"/>
  <g fill="url(#label)" stroke="#67442c" stroke-width="1.2">
    ${[-42, 42, 0].map((t) => `<path transform="rotate(${t} 120 134)" d="M120 97Q99 118 120 135Q141 118 120 97ZM120 105Q114 120 120 131" />`).join('')}
  </g>
  <g fill="#fce8b9" text-anchor="middle" font-family="Georgia,serif" font-weight="bold"><text x="120" y="155" font-size="18">ALMOND</text><text x="121" y="172" font-size="12" letter-spacing="3.5">WATER</text></g>
  <path d="M75 61V184M87 72V194" stroke="white" stroke-width="5" opacity=".105"/>
  <path d="M71 191Q120 219 169 191V198Q120 225 71 198Z" fill="url(#metal)"/>
  <ellipse cx="120" cy="46" rx="47" ry="15" fill="url(#metal)"/>
  <ellipse cx="120" cy="42" rx="46" ry="14" fill="url(#lens)" stroke="#e2dcc8" stroke-width="2"/>
  <ellipse cx="120" cy="42" rx="40" ry="11" fill="#888879" stroke="#454841"/>
  <path d="M112 51q-15-7 1-10h13q16 3 1 10" fill="#716b5c" stroke="#aaa697"/><ellipse cx="120" cy="40" rx="10" ry="5" fill="none" stroke="#d9d5c3" stroke-width="4"/>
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
  const id = slot === 0 && lit ? -1 : slot
  const old = pictures.get(id)
  if (old) return old
  const item =
    slot === 0 ? flashlight(lit) : slot === 1 ? cell() : slot === 2 ? tin() : slip(slot - 2)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480" font-family="Arial,sans-serif"><defs>${defs}</defs>${item}</svg>`
  const url = 'data:image/svg+xml,' + encodeURIComponent(svg)
  pictures.set(id, url)
  return url
}
