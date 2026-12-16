import type { Run } from '../../save/schema'
import { completion, description, roster } from '../../journal/book'
import { notes, Pack } from '../../player/supplies'
import { direction, first, pocket } from '../../objectives/progress'
import { place, type Plan } from '../../objectives/plan'
import { button, node, duration } from './archive'
export function journal(r: Run, plan: Plan, mode: string, done: () => void) {
  const dialog = node('logbook') as HTMLDialogElement
  const { task: t, book: b } = r
  const pack = Pack.load(r.pack)
  const complete = t.step === plan.steps.length
  const header = document.createElement('header')
  header.append(
    'Field journal',
    button('Close', () => dialog.close()),
  )
  const meta = document.createElement('p')
  meta.textContent =
    'World ' + r.seed + '   /   ' + completion(b, complete, pack.pages.size) + '% discovered'
  const nav = document.createElement('nav'),
    list = document.createElement('section')
  function row(title: string, body: string, pic?: string) {
    const a = document.createElement('article'),
      box = document.createElement('div'),
      name = document.createElement('strong'),
      label = document.createElement('p')
    name.textContent = title
    label.textContent = body
    if (pic !== undefined) {
      if (pic) {
        const img = new Image()
        img.alt = ''
        img.src = pic
        a.append(img)
      } else {
        const ghost = document.createElement('span')
        ghost.className = 'outline'
        a.append(ghost)
      }
    }
    box.append(name, label)
    a.append(box)
    list.append(a)
  }
  const sections: Record<string, () => void> = {
    Objective: () => {
      row(t.kind, complete ? 'Outside reached.' : first(plan))
      plan.steps.slice(0, t.step).forEach((s) => row(s.label, place(s) + ' / Complete'))
      if (mode !== 'None') t.hints.slice(1).forEach((h, i) => row('Transmission ' + (i + 1), h))
      if (mode === 'Clear' && !complete)
        row('Next step', r.motion ? 'Return to the main floors.' : direction(plan, t, r))
    },
    Levels: () =>
      b.places.forEach((e) =>
        row(
          e.id + '  /  ' + e.count + (e.count === 1 ? ' visit' : ' visits'),
          description(r.seed, e.id),
          e.picture,
        ),
      ),
    Creatures: () => {
      for (const e of b.actors)
        row(
          roster[e.id] ?? e.id,
          'Seen ' +
            e.count +
            '   /   Caught ' +
            e.caught +
            '\n' +
            (e.facts.join(' ') || 'Still observing.'),
          e.picture,
        )
      for (const id of Object.keys(roster))
        if (!b.actors.some((e) => e.id === id)) row('Undiscovered', 'No sighting recorded.', '')
    },
    'Items & slips': () => {
      row('Equipment', [...b.goods, ...pocket(plan, t)].join(' / ') || 'Nothing collected.')
      notes.forEach((n, i) => {
        const [title, body] = n.split(' / ')
        if (pack.pages.has(i)) row(title, body)
        else row('Slip ' + (i + 1), 'Not recovered.')
      })
    },
    Events: () => b.events.forEach((s, i) => row(String(i + 1).padStart(2, '0'), s)),
    Stats: () => {
      for (const [label, value] of [
        ['Play time', duration(r.seconds)],
        ['Distance walked', Math.floor(b.distance) + ' m'],
        ['Places visited', b.places.length],
        ['Floors visited', r.directory.length],
        ['Caught', r.catches],
        ['Fatal falls', r.deaths],
      ])
        row(String(label), String(value))
    },
  }
  function select(key: string) {
    for (const b of nav.children) b.setAttribute('aria-pressed', String(b.textContent === key))
    list.replaceChildren()
    sections[key]()
    if (!list.childElementCount) row('No entries yet', 'Discoveries appear here as you explore.')
    list.scrollTop = 0
  }
  for (const k of Object.keys(sections)) nav.append(button(k, () => select(k)))
  dialog.replaceChildren(header, meta, nav, list)
  select('Objective')
  dialog.onclose = done
  dialog.showModal()
}
