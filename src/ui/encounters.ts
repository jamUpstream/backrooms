import { prefs } from './accessibility'
import type { Mode } from '../entities/encounters'

export function encounterSettings(onChange: (mode: Mode, visitors: boolean) => void) {
  const mode = document.getElementById('entities') as HTMLSelectElement
  const visitors = document.getElementById('visitors') as HTMLInputElement
  const controls = [
    'disturb',
    'scares',
    'glitches',
    'hostile',
    'peekers',
    'smilers',
    'creatures',
  ].map((id) => document.getElementById(id) as HTMLInputElement)
  for (const c of controls) {
    try {
      c.checked = localStorage.getItem('backrooms.' + c.id) !== 'off'
    } catch {}
    c.onchange = () => {
      apply()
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
  const jumps = document.getElementById('jumpscares') as HTMLSelectElement
  try {
    const value = localStorage.getItem('backrooms.jumpscares')
    if (value && ['full', 'reduced', 'off'].includes(value)) jumps.value = value
  } catch {}
  jumps.onchange = () => {
    try {
      localStorage.setItem('backrooms.jumpscares', jumps.value)
    } catch {}
  }
  function apply() {
    jumps.disabled = mode.value === 'off'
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
  const reduced = document.getElementById('reduceGlitch') as HTMLInputElement
  try {
    reduced.checked = localStorage.getItem('backrooms.reduceGlitch') === 'on'
  } catch {}
  prefs.reduceGlitch = reduced.checked
  reduced.onchange = () => {
    prefs.reduceGlitch = reduced.checked
    try {
      localStorage.setItem('backrooms.reduceGlitch', reduced.checked ? 'on' : 'off')
    } catch {}
  }
  apply()
  return {
    jumps,
    hostile: controls[3],
    peekers: controls[4],
    reduced,
    distort: controls[0],
    scares: controls[1],
    glitches: controls[2],
  }
}
