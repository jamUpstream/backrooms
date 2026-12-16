import { hash } from '../../gen/types'
import { glitching } from '../peekers/sites'
import type { Appearance } from '../peekers/family'

export class Director {
  owner?: Appearance
  age = 0
  wait = 0
  private serial = 0
  reset() {
    this.owner = undefined
    this.age = this.wait = 0
    this.serial = 0
  }
  advance(dt: number, list: Appearance[]) {
    this.wait = Math.max(0, this.wait - dt)
    if (this.owner) {
      this.age += dt
      if (this.age >= 0.66 || !list.includes(this.owner)) this.owner = undefined
    }
  }
  start(e: Appearance) {
    if (this.wait || this.owner || !glitching(e.species)) return false
    this.owner = e
    this.age = 0
    this.wait = e.enemy ? 1.6 : 5 + (hash(e.seed, ++this.serial, 71) % 6)
    return true
  }
  strength(reduced: boolean) {
    if (!this.owner) return 0
    const wave = Math.sin((Math.PI * this.age) / 0.66) ** 2
    return wave * (reduced ? 0.16 : 1) * (this.owner.enemy ? 0.88 : 0.58)
  }
}
