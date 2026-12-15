import type { Mode } from '../entities/encounters'

export function encounterSettings(onChange: (mode: Mode, visitors: boolean) => void) {
  const mode = document.getElementById('entities') as HTMLSelectElement
  const visitors = document.getElementById('visitors') as HTMLInputElement
  const controls = ['disturb', 'scares', 'glitches'].map(
    (id) => document.getElementById(id) as HTMLInputElement,
  )
  for (const c of controls) {
    try {
      c.checked = localStorage.getItem('backrooms.' + c.id) !== 'off'
    } catch {}
    c.onchange = () => {
      try {
        localStorage.setItem('backrooms.' + c.id, c.checked ? 'on' : 'off')
      } catch {}
    }
  }
  try {
    const m = localStorage.getItem('backrooms.entities')
    if (m && ['off', 'rare', 'normal', 'relentless'].includes(m)) mode.value = m
    visitors.checked = localStorage.getItem('backrooms.passive') !== 'off'
  } catch {}
  function apply() {
    for (const c of controls) c.disabled = mode.value === 'off'
    visitors.disabled = mode.value === 'off'
    onChange(mode.value as Mode, visitors.checked)
  }
  mode.onchange = visitors.onchange = () => {
    apply()
    try {
      localStorage.setItem('backrooms.entities', mode.value)
      localStorage.setItem('backrooms.passive', visitors.checked ? 'on' : 'off')
    } catch {}
  }
  apply()
  return { distort: controls[0], scares: controls[1], glitches: controls[2] }
}
