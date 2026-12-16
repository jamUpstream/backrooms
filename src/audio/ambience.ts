import type { Level } from '../gen/types'

export function lampCue(level: Level, section?: string) {
  if (section === 'red' || level === 6) return 'Electrical tick'
  if (level === 10) return 'Street light clicks'
  if (level === 1 || level === 8 || level === 9) return 'Light fixture clicks'
  return 'Fluorescent click'
}

export function ambientCue(
  level: Level,
  section: string | undefined,
  scene: string | undefined,
  depth: number,
  under: boolean,
) {
  if (under) return { text: 'Muffled boom', hz: 113, duration: 1.75, q: 3 }
  if (depth > 0.02 || level === 1) {
    if (section === 'deep') return { text: 'Hollow underwater knock', hz: 183, duration: 2, q: 6 }
    if (section === 'red') return { text: 'Low pipe resonance', hz: 225, duration: 1.8, q: 12 }
    return { text: 'Water echoes', hz: 920, duration: 1.25, q: 18 }
  }
  if (section === 'ice') return { text: 'Ice cracks', hz: 1960, duration: 0.32, q: 5 }
  if (scene === 'plant' || scene === 'tunnel' || level === 3 || level === 4)
    return { text: 'Distant metal clang', hz: 403, duration: 1.65, q: 24 }
  if (scene === 'storage' || scene === 'market' || scene === 'party' || scene === 'play')
    return { text: 'Something shifts', hz: 532, duration: 0.65, q: 1.5 }
  if (level === 10) return { text: 'Wind gust', hz: 310, duration: 2.1, q: 0.7 }
  if (level === 6) return { text: 'Relay clicks', hz: 1640, duration: 0.15, q: 4 }
  if (level === 2 || level === 7) return { text: 'Paper rustles', hz: 2180, duration: 0.84, q: 1.2 }
  if (level === 8) return { text: 'Distant chime', hz: 766, duration: 1.9, q: 51 }
  return { text: 'Distant knock', hz: 398, duration: 0.52, q: 6 }
}
