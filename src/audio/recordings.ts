// Optional local render from npm run audio:prepare. Inline it with the game so
// even the first encounter needs no fetch, codec startup or extra audio node.
const pack = import.meta.glob<Record<string, string>>('./local/*.json', {
  eager: true,
  import: 'default',
})['./local/horror.json']

const layers = new Map<string, Float32Array>()
if (pack) {
  for (const [cue, encoded] of Object.entries(pack)) {
    const bytes = atob(encoded)
    const layer = new Float32Array(bytes.length / 2)
    for (let i = 0; i < layer.length; i++) {
      const value = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8)
      layer[i] = (value >= 32768 ? value - 65536 : value) / 32768
    }
    layers.set(cue, layer)
  }
}

export const recording = (name: string) => layers.get(name)
