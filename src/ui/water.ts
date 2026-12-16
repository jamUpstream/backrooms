import { el } from './menu'
import type { Oxygen } from '../player/swim/breath'
import type { Frequency } from '../water/flood'
export class WaterMenu {
  private oxygen = el('oxygen') as HTMLSelectElement
  private frequency = el('flooding') as HTMLSelectElement
  creatures = el('waterCreatures') as HTMLInputElement
  meter = el('breathMeter') as HTMLInputElement
  constructor() {
    for (const input of [this.oxygen, this.frequency, this.creatures, this.meter]) {
      const key = 'backrooms.' + input.id
      try {
        const old = localStorage.getItem(key)
        if (old !== null) {
          if (input instanceof HTMLInputElement) input.checked = old === 'true'
          else if ([...input.options].some((o) => o.value === old)) input.value = old
        }
      } catch {}
      input.addEventListener('change', () => {
        try {
          localStorage.setItem(
            key,
            input instanceof HTMLInputElement ? String(input.checked) : input.value,
          )
        } catch {}
      })
    }
  }
  get air() {
    return this.oxygen.value as Oxygen
  }
  get events() {
    return this.frequency.value as Frequency
  }
  unlimited() {
    this.oxygen.value = 'unlimited'
    this.oxygen.dispatchEvent(new Event('change'))
  }
  show(under: boolean, air: number) {
    el('airReadout').hidden = !this.meter.checked || !under
    ;(el('airLevel') as HTMLProgressElement).value = air
  }
}
