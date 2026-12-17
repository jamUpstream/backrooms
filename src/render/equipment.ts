import { servicePhone, ceramicFuse } from './inspection'
import { decode } from './decode'
import pass from './models/ID-19.bin?url&inline'
import pedestal from './models/ID-98.bin?url&inline'
import panel from './models/ID-35.bin?url&inline'
import type { Kind } from '../save/schema'
const card = decode(pass, 10000)
export const serviceStand = decode(pedestal, 10000)
export const lockReader = decode(panel, 10000)

export function equipment(kind: Kind) {
  if (kind === 'Signal') return servicePhone
  if (kind === 'Fuse chain') return ceramicFuse
  return card
}
