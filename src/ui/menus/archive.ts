import { archive } from '../../save/client'
import { slots, type Run, type RecordFile, type Preview } from '../../save/schema'
import './folio.css'
export const node = (id: string) => document.getElementById(id)!
export function button(label: string, click: () => void, disabled = false) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = click
  b.disabled = disabled
  return b
}
let timer = 0
export function notice(text: string, ms = 4200) {
  const n = node('runNotice')
  n.textContent = text
  n.hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (n.hidden = true), ms)
}
export function picture(canvas: HTMLCanvasElement, w = 192, h = 108) {
  const thumb = document.createElement('canvas')
  thumb.width = w
  thumb.height = h
  thumb.getContext('2d')!.drawImage(canvas, 0, 0, w, h)
  return thumb.toDataURL('image/jpeg', 0.64)
}
export const duration = (s: number) =>
  Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm ' + Math.floor(s % 60) + 's'
type Load = { file: RecordFile; recovered: boolean }
type Info = { preview: Preview; recovered: boolean }
export class ArchiveMenu {
  dialog = node('archive') as HTMLDialogElement
  latest = -1
  error = (e: unknown) => {
    const s = e instanceof Error ? e.message : 'Storage unavailable.'
    if (this.dialog.open) node('storageInfo').textContent = s
    else notice(s, 9000)
  }
  constructor(
    private title: () => boolean,
    private saveable: () => boolean,
    private snapshot: () => Run,
    private load: (r: Run) => void,
  ) {
    node('dismiss').onclick = () => this.dialog.close()
    node('browse').onclick = node('manage').onclick = () => this.show()
    node('continue').onclick = () => this.restore(this.latest)
    node('wipe').onclick = async () => {
      if (confirm('Delete the autosave and its backup?'))
        try {
          await archive({ op: 'delete', slot: 0 })
          notice('Autosave deleted.')
        } catch (e) {
          this.error(e)
        }
    }
    void this.refresh().catch(this.error)
  }
  thumbnail = ''
  async write(slot: number) {
    if (!this.saveable()) return
    try {
      await archive({ op: 'write', slot, run: this.snapshot(), picture: this.thumbnail })
      if (slot) {
        await this.refresh()
        node('storageInfo').textContent = 'Saved to ' + slots[slot] + '.'
      }
    } catch (e) {
      this.error(e)
    }
  }
  async restore(slot: number) {
    try {
      const { file, recovered } = await archive<Load>({ op: 'load', slot })
      this.dialog.close()
      this.load(file.run)
      if (recovered) notice('The latest save was damaged. Loaded its backup.', 12000)
    } catch (e) {
      this.error(e)
    }
  }
  show() {
    this.dialog.showModal()
    node('storageInfo').textContent = this.title()
      ? 'Stored on this device.'
      : this.saveable()
        ? 'Choose a manual slot.'
        : 'Saving unavailable during a chase or sequence.'
    void this.refresh().catch(this.error)
  }
  async refresh() {
    const unreadable = new Set<number>()
    const data = await Promise.all(
      slots.map((_, slot) =>
        archive<Info | undefined>({ op: 'list', slot }).catch((e) => {
          unreadable.add(slot)
          this.error(e)
          return undefined
        }),
      ),
    )
    const rows = node('slots')
    rows.replaceChildren()
    let latest = -1
    data.forEach((info, slot) => {
      const p = info?.preview
      if (p && p.time > (data[latest]?.preview.time ?? -1)) latest = slot
      const row = document.createElement('article'),
        description = document.createElement('div')
      const img = new Image()
      if (p?.picture) img.src = p.picture
      img.alt = ''
      const title = document.createElement('strong')
      title.textContent =
        slots[slot] +
        (p ? '  /  ' + p.name : unreadable.has(slot) ? '  /  Unavailable' : '  /  Empty')
      const desc = document.createElement('p')
      desc.textContent = p
        ? 'Seed ' +
          p.seed +
          '    ' +
          duration(p.seconds) +
          '    ' +
          p.progress +
          '\n' +
          new Date(p.time).toLocaleString() +
          (info?.recovered ? ' / Damaged save, backup available' : '')
        : ''
      description.append(title, desc)
      if (!this.title() && slot)
        description.append(
          button(
            'Save',
            () => {
              if (!p || confirm('Replace ' + slots[slot] + '?')) void this.write(slot)
            },
            !this.saveable(),
          ),
        )
      if (p)
        description.append(
          button('Load', () => this.restore(slot)),
          button('Export', async () => {
            try {
              const { file } = await archive<Load>({ op: 'load', slot })
              const a = document.createElement('a')
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(file)], { type: 'application/json' }),
              )
              a.download = 'backrooms-' + p.seed + '-' + slot + '.json'
              a.click()
              setTimeout(() => URL.revokeObjectURL(a.href), 5000)
            } catch (e) {
              this.error(e)
            }
          }),
        )
      if (slot)
        description.append(
          button('Import', () => {
            const field = node('file') as HTMLInputElement
            field.value = ''
            field.onchange = async () => {
              const f = field.files?.[0]
              if (!f || (p && !confirm('Replace ' + slots[slot] + '?'))) return
              try {
                if (f.size > 16000000) throw Error('File too large.')
                await archive({ op: 'import', slot, raw: await f.text() })
                await this.refresh()
                node('storageInfo').textContent = 'File verified and imported.'
              } catch (e) {
                this.error(e)
              }
            }
            field.click()
          }),
        )
      if (p || unreadable.has(slot))
        description.append(
          button('Delete', async () => {
            if (!confirm('Delete ' + slots[slot] + ' and its backup?')) return
            try {
              await archive({ op: 'delete', slot })
              await this.refresh()
            } catch (e) {
              this.error(e)
            }
          }),
        )
      row.append(img, description)
      rows.append(row)
    })
    this.latest = latest
    node('continue').hidden = latest < 0
    const p = data[latest]?.preview
    node('recent').textContent = p ? p.name + '   /   ' + duration(p.seconds) : ''
  }
}
