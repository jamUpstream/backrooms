export const actions: Record<string, string> = {
  KeyW: 'Forward',
  KeyA: 'Left',
  KeyS: 'Back',
  KeyD: 'Right',
  ShiftLeft: 'Sprint',
  KeyC: 'Crouch / dive',
  KeyQ: 'Lean left',
  KeyE: 'Lean right',
  KeyR: 'Look back',
  KeyF: 'Flashlight',
  Space: 'Pick up / answer / hide / lift / skip / swim up',
  KeyP: 'Photo mode',
  Enter: 'Save photo',
  KeyI: 'Inventory',
  Digit1: 'Use battery',
  Digit2: 'Drink almond water',
  ArrowLeft: 'Turn left',
  ArrowRight: 'Turn right',
  ArrowUp: 'Look up',
  ArrowDown: 'Look down',
  KeyJ: 'Journal',
  KeyM: 'Mark wall / hold to draw',
}
export const label = (key: string) => key.replace(/^(Key|Digit)/, '').replace('ShiftLeft', 'Shift')
export class Bindings {
  keys: string[]
  slots: string[]
  constructor(journal = false) {
    this.keys = Object.keys(actions).filter((k) => journal || (k !== 'KeyJ' && k !== 'KeyM'))
    this.slots = [...this.keys]
  }
  restore(saved: unknown) {
    if (!Array.isArray(saved)) return
    // Older saves kept a separate pickup slot just before Inventory.
    const slots = [...saved]
    const marker = this.keys.includes('KeyM')
    const prior = this.keys.length - Number(marker)
    if (this.keys.includes('KeyJ') && slots.length === prior - 1) slots.push('KeyJ')
    if (
      slots.length === prior &&
      slots[this.keys.indexOf('KeyI')] === 'Space' &&
      slots.at(-1) === 'ArrowDown'
    )
      slots.push('KeyJ')
    if (slots.length === prior + 1 && (!marker || new Set(slots).size !== slots.length))
      slots.splice(this.keys.indexOf('KeyI'), 1)
    // Assign old shortcuts first so an existing M binding swaps with the pen.
    if (slots.length === prior || slots.length === this.keys.length)
      slots.forEach((code, i) => this.assign(i, code))
  }
  physical(code: string) {
    return this.slots[this.keys.indexOf(code)] ?? code
  }
  action(code: string) {
    const i = this.slots.indexOf(code)
    return i < 0 ? (this.keys.includes(code) ? '' : code) : this.keys[i]
  }
  assign(i: number, code: string) {
    if (
      !/^(Key[A-Z]|Digit[0-9]|ShiftLeft|Space|Enter|Arrow(Up|Down|Left|Right)|Backspace|Comma|Period|Slash|Minus|Equal|BracketLeft|BracketRight)$/.test(
        code,
      )
    )
      return false
    const j = this.slots.indexOf(code)
    if (j !== -1) this.slots[j] = this.slots[i]
    this.slots[i] = code
    return true
  }
}
// Some mobile browsers expose a console pad with an empty mapping string.
// Only try the conventional layout on devices with both sticks and face buttons.
export function pickPad(pads: ArrayLike<Gamepad | null>, mobile: boolean) {
  let fallback: Gamepad | undefined
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i]
    if (!pad?.connected) continue
    if (pad.mapping === 'standard') return pad
    if (mobile && !pad.mapping && pad.axes.length >= 4 && pad.buttons.length >= 12) fallback ??= pad
  }
  return fallback
}

export function padKeys(pad: Pick<Gamepad, 'buttons' | 'axes'>) {
  const set = new Set<string>()
  const keys = [
    'Space',
    'KeyC',
    'PadTake',
    'KeyF',
    'KeyQ',
    'KeyE',
    'ShiftLeft',
    'KeyR',
    'Enter',
    'Escape',
    'ShiftLeft',
    'KeyR',
    'KeyI',
    'KeyP',
    'Digit1',
    'Digit2',
    'KeyJ',
  ]
  keys.forEach((key, i) => {
    if (pad.buttons[i]?.pressed || ((i === 6 || i === 7) && pad.buttons[i]?.value > 0.5))
      set.add(key)
  })
  if (Math.abs(pad.axes[0]) > 0.31) set.add(pad.axes[0] > 0 ? 'KeyD' : 'KeyA')
  if (Math.abs(pad.axes[1]) > 0.31) set.add(pad.axes[1] > 0 ? 'KeyS' : 'KeyW')
  return set
}
