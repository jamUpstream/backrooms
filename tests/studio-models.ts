// Retain validation for the retired studio casts without bundling them into the game.
import { bind, heavyTorso, vigil as active } from '../src/render/glitch/faces'
import ribs from '../src/render/models/AN-02.bin?url&inline'
import arch from '../src/render/models/AN-03.bin?url&inline'
import watcher from '../src/render/models/EV-watcher.bin?url&inline'
import listener from '../src/render/models/EV-listener.bin?url&inline'
import dark from '../src/render/models/EV-dark.bin?url&inline'
import witness from '../src/render/models/EV-witness.bin?url&inline'
import standing from '../src/render/models/EV-standing.bin?url&inline'
import sitter from '../src/render/models/EV-sitter.bin?url&inline'
import passerby from '../src/render/models/EV-passerby.bin?url&inline'
import wick from '../src/render/models/EV-wick.bin?url&inline'
import bell from '../src/render/models/EV-bell.bin?url&inline'

export const trunks = { heavy: heavyTorso, watcher: bind(ribs), listener: bind(arch) }
export const vigil = {
  watcher: bind(watcher),
  listener: bind(listener),
  dark: bind(dark),
  witness: bind(witness),
  standing: bind(standing),
  sitter: bind(sitter),
  passerby: bind(passerby),
  wick: bind(wick),
  bell: bind(bell),
  ...active,
}
