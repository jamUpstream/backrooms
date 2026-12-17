import { names, notes, type Pack } from '../player/supplies'
import type { Player } from '../player/player'
import { label } from '../player/bindings'
import { binds } from './accessibility'
import { itemArt } from './itemArt'
import './inventory.css'

const get = (id: string) => document.getElementById(id)!
const shortcut = (slot: number) => label(binds.physical(['KeyF', 'Digit1', 'Digit2'][slot]))
const subjects = notes.map((n) => n.split(' / '))
const title = (slot: number) =>
  slot === 0 ? 'Flashlight' : slot < 3 ? names[slot - 1] : subjects[slot - 3][0]
const keycap = (text: string) => {
  const key = document.createElement('kbd')
  key.textContent = text
  return key
}

export class Inventory {
  readonly dialog = get('bag') as HTMLDialogElement
  private use = get('packUse') as HTMLButtonElement
  private grid = get('stock')
  private selected = 0
  private slots: HTMLButtonElement[] = []
  constructor(
    private p: Player,
    private activate: (slot: number) => void,
  ) {
    get('packClose').onclick = () => this.dialog.close()
    this.use.onclick = () => this.activate(this.selected)
    this.dialog.addEventListener('keydown', (e) => {
      const move: Record<string, number> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowDown: 3,
        ArrowUp: -3,
      }
      if (!move[e.key]) return
      e.preventDefault()
      this.navigate(move[e.key])
    })
  }
  private navigate(delta: number) {
    let slot = this.selected
    for (let i = 0; i < this.slots.length; i++) {
      slot = (slot + delta + this.slots.length) % this.slots.length
      if (!this.slots[slot].disabled) {
        this.slots[slot].focus()
        this.slots[slot].click()
        return
      }
    }
  }
  open(pack: Pack) {
    this.selected = this.p.hasTorch
      ? 0
      : pack.count[0]
        ? 1
        : pack.count[1]
          ? 2
          : pack.pages.size
            ? 3 + Math.min(...pack.pages)
            : 0
    this.render(pack, this.selected)
    this.dialog.showModal()
    this.slots[this.selected].focus()
  }
  render(pack: Pack, selected: number, status = '') {
    const refocus = this.dialog.open
    for (const [id, level] of [
      ['packCharge', this.p.hasTorch ? this.p.battery : 0],
      ['packStamina', this.p.stamina],
    ] as const) {
      const value = Math.round(level * 100) + '%'
      const stat = get(id)
      stat.textContent = value
      stat.parentElement!.style.setProperty('--value', value)
    }
    get('pages').textContent = 'Maintenance slips  ' + pack.pages.size + ' / ' + notes.length
    this.slots = Array.from({ length: 3 + notes.length }, (_, slot) => {
      const button = document.createElement('button')
      const count =
        slot === 0
          ? Number(this.p.hasTorch)
          : slot < 3
            ? pack.count[slot - 1]
            : Number(pack.pages.has(slot - 3))
      const slip = slot >= 3
      button.type = 'button'
      button.dataset.slot = String(slot)
      if (!count && slip) {
        button.disabled = true
        button.setAttribute('aria-label', 'Uncollected slip ' + (slot - 2))
        return button
      }
      const name =
        title(slot) + (count ? (slot === 1 || slot === 2 ? ' ×' + count : '') : ' (not collected)')
      button.title = name
      button.setAttribute('aria-label', name)
      button.setAttribute('aria-controls', 'packDetail')
      button.classList.toggle('missing', !count)
      const icon = new Image()
      icon.src = itemArt(slot, this.p.torch)
      icon.alt = ''
      icon.draggable = false
      button.append(icon)
      if (!slip) {
        button.append(keycap(shortcut(slot)))
        const tag = document.createElement('strong')
        tag.textContent = slot ? '×' + count : count ? (this.p.torch ? 'ON' : 'OFF') : '—'
        button.append(tag)
      }
      button.onclick = () => this.inspect(pack, slot, '')
      return button
    })
    this.grid.replaceChildren(...this.slots)
    this.inspect(pack, selected, status)
    if (refocus) this.slots[selected].focus()
  }
  private inspect(pack: Pack, slot: number, status: string) {
    this.selected = slot
    this.slots.forEach((b, i) => {
      if (!b.disabled) b.setAttribute('aria-pressed', String(slot === i))
    })
    const note = slot >= 3
    const art = get('packArt') as HTMLImageElement
    art.src = itemArt(slot, this.p.torch)
    get('packStatus').textContent =
      status || (pack.marker ? 'Permanent marker  /  Tap to mark, hold to draw' : '')
    get('packName').textContent = title(slot)
    this.use.hidden = note
    if (note) {
      get('packType').textContent = 'Maintenance slip / 0' + (slot - 2)
      get('packDetail').textContent = subjects[slot - 3][1]
      return
    }
    const { hasTorch, torch, battery } = this.p
    const blocked =
      slot === 0
        ? !hasTorch
          ? 'Not collected'
          : battery <= 0.01
            ? 'Battery depleted'
            : ''
        : pack.blocked(slot - 1, this.p)
    get('packType').textContent =
      slot === 0 ? 'Equipment' : 'Consumable / ' + pack.count[slot - 1] + ' held'
    get('packDetail').textContent =
      slot === 0
        ? hasTorch
          ? 'A narrow beam that drives back the Dark Thing.'
          : 'Pick up the flashlight in the starting room.'
        : slot === 1
          ? 'Restores up to 65% flashlight charge.'
          : 'Restores all stamina and clears exhaustion.'
    this.use.disabled = !!blocked
    this.use.replaceChildren(blocked || (slot === 0 ? (torch ? 'Turn off' : 'Turn on') : 'Use'))
    if (!blocked) this.use.append(keycap(shortcut(slot)))
  }
}
