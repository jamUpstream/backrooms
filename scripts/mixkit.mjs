// Mixkit Sound Effects Free License. See README for titles and download instructions.
// Input recordings and intermediate edits stay local. Vite embeds the edits in game.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const layers = {}
const dir = 'src/audio/local'
mkdirSync(dir, { recursive: true })

function cut(file, start, seconds, rate, filters) {
  const raw = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    'output/mixkit/' + file,
    '-ss',
    String(start),
    '-t',
    String(seconds),
    '-af',
    filters,
    '-ac',
    '1',
    '-ar',
    String(rate),
    '-f',
    'f32le',
    'pipe:1',
  ])
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
}

// Render at each existing cue's native rate. Taper the edges before peak matching.
function render(name, rate, length, peak, attack, release, voice) {
  const n = Math.floor(rate * length)
  const signal = new Float32Array(n)
  let max = 0
  for (let i = 0; i < n; i++) {
    const t = i / rate
    const edge = Math.min(1, t / attack, (n - 1 - i) / rate / release)
    signal[i] = voice(i, t) * Math.sin((edge * Math.PI) / 2) ** 2
    max = Math.max(max, Math.abs(signal[i]))
  }
  if (!(max > 1e-5) || !Number.isFinite(max)) throw Error('Missing or invalid audio for ' + name)
  const out = Buffer.alloc(n * 2)
  for (let i = 0; i < n; i++) out.writeInt16LE(Math.round((signal[i] * 32767 * peak) / max), 2 * i)
  layers[name] = out.toString('base64')
  console.log(name, n, 'samples')
}

// Keep the heel attack close to the animated plant. The low synthesized
// floor resonance continues after the crunch fades away.
const stomp = cut('3046.mp3', 1.49, 0.85, 16000, 'highpass=f=58,lowpass=f=1850')
render(
  'thump',
  16000,
  0.69,
  0.32,
  0.009,
  0.27,
  (i, t) => (stomp[i] + 0.25 * stomp[Math.floor(i * 0.72)]) * Math.exp(-2.1 * t),
)

// Fold a second, descending throat resonance below the existing high cry.
const roar = cut('1973.wav', 0.09, 1.95, 16000, 'highpass=f=110,lowpass=f=4200')
render(
  'howl',
  16000,
  1.14,
  0.37,
  0.052,
  0.29,
  (i, t) => roar[Math.floor(i * (1.36 - 0.15 * t))] + 0.42 * roar[Math.floor(i * 0.85)],
)

// Sync the repeated dropouts with the Skipper's 76 ms clock.
const interference = cut('2566.wav', 11.4, 3, 16000, 'highpass=f=310,lowpass=f=3900')
render('skip', 16000, 0.58, 0.29, 0.01, 0.08, (i) => {
  const cell = i % 1216
  const offset = Math.floor(i / 3648) * 2780
  return interference[cell + offset] * Math.sin((Math.PI * cell) / 1216) ** 2
})
render(
  'rip',
  16000,
  0.27,
  0.24,
  0.012,
  0.091,
  (i, t) => interference[22100 + Math.floor(i * (1.6 - 1.4 * t))],
)

// Telephone line. Leave the switch contacts at both ends entirely dry.
const laugh = cut('409.wav', 0.05, 2.65, 22050, 'highpass=f=345,lowpass=f=2820')
render('laugh', 22050, 2.54, 0.21, 0.026, 0.17, (i, t) => {
  const k = Math.floor(i * (0.94 - 0.055 * t))
  return Math.tanh(3 * (laugh[k] + 0.23 * (laugh[k - 2810] ?? 0)))
})
const radio = cut('2566.wav', 2.1, 2.75, 22050, 'highpass=f=290,lowpass=f=2400')
render(
  'buzz',
  22050,
  2.54,
  0.125,
  0.08,
  0.18,
  (i, t) => radio[i] * (0.61 + 0.39 * Math.cos(t * 13 + Math.sin(19 * t))),
)

// Individual contacts only. Discard the next footfall, original tempo and room tail.
// Keep the earlier four-recording workflow usable on its own.
const shoes = [
  ['hard', '543.wav', [1.464, 2.432, 3.386], 0.193, 0.339, 'highpass=f=130,lowpass=f=6700'],
  ['soft', '534.wav', [0.817, 2.027, 3.209], 0.244, 0.18, 'highpass=f=155,lowpass=f=4400'],
  ['wet', '536.wav', [0.104, 1.124, 2.19], 0.289, 0.29, 'highpass=f=285,lowpass=f=6900'],
]
if (shoes.every(([, file]) => existsSync('output/mixkit/' + file))) {
  for (const [name, file, starts, length, peak, filters] of shoes) {
    starts.forEach((start, i) => {
      const step = cut(file, start, length + 0.02, 16000, filters)
      // Round very narrow transients so the quieter texture behind them survives.
      const max = step.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
      render(name + i, 16000, length, peak, 0.006, length * 0.52, (j) =>
        Math.tanh((step[j] * (name === 'soft' ? 1.15 : 2)) / max),
      )
    })
  }
} else
  console.log('Using synthesized shoe textures. See README for the optional footstep recordings.')

writeFileSync(dir + '/horror.json', JSON.stringify(layers))
