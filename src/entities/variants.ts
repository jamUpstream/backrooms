import type { Entity, Kind } from './encounters'
import { hash } from '../gen/types'

const visitors = ['Original', 'Bowed', 'Vacant'] as const
export const variants = {
  watcher: ['Original', 'Hollow', 'Crooked'],
  listener: ['Original', 'Buried', 'Upturned'],
  dark: ['Original', 'Veiled', 'Listing'],
  witness: visitors,
  sitter: visitors,
  passerby: visitors,
  standing: visitors,
  wick: ['Original', 'Folded', 'Spread'],
  bell: ['Original', 'Narrow', 'Flared'],
} as const satisfies Partial<Record<Kind, readonly [string, string, string]>>

const builds = ['Brute', 'Hunched', 'Grinning'] as const
export type HeavyBuild = (typeof builds)[number]
export function heavyBuild(e: Pick<Entity, 'test' | 'seed' | 'previewVariant'>): HeavyBuild {
  if (e.test === 'hold') for (const name of builds) if (name === e.previewVariant) return name
  const roll = hash(e.seed, 0x4b, 0x91) % 10
  return builds[roll < 5 ? 0 : roll < 8 ? 1 : 2]
}

export type Variant = HeavyBuild | (typeof variants)[keyof typeof variants][number]
export function choices(kind: string): readonly Variant[] {
  if (kind === 'heavy') return builds
  return Object.hasOwn(variants, kind) ? variants[kind as keyof typeof variants] : []
}

// Cosmetic only. Sampling a separate hash keeps AI rolls and encounter timing intact.
export function appearanceOf(
  e: Pick<Entity, 'kind' | 'seed' | 'test' | 'previewVariant'>,
): Variant {
  const options = choices(e.kind)
  if (!options.length) return 'Original'
  if (e.test === 'hold' && e.previewVariant && options.includes(e.previewVariant))
    return e.previewVariant
  const roll = hash(e.seed, 0xface, 0x71) % 10
  return options[roll < 6 ? 0 : roll < 8 ? 1 : 2]
}
