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

export type Variant = (typeof variants)[keyof typeof variants][number]
export function choices(kind: string): readonly Variant[] {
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
