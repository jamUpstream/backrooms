export type Oxygen = 'normal' | 'generous' | 'unlimited'
export class Breath {
  air = 1
  update(dt: number, mode: Oxygen, under: boolean, fast = false, afraid = false) {
    if (mode === 'unlimited') this.air = 1
    else if (!under) this.air = Math.min(1, this.air + dt / 4)
    else
      this.air = Math.max(
        0,
        this.air -
          (dt * (1 + Number(fast) * 0.48 + Number(afraid) * 0.24)) /
            (mode === 'generous' ? 70 : 40),
      )
    if (this.air < 1e-9) this.air = 0
    return this.air === 0
  }
}
