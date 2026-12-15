import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three/webgpu'

// Reproject a point from this frame into the previous camera, with a fixed
// shutter duration so the trail doesn't double when the frame rate halves.
export class Shutter {
  readonly reprojection = new Matrix4()
  private last = new Matrix4()
  private position = new Vector3()
  private orientation = new Quaternion()
  private valid = false

  reset() {
    this.valid = false
  }

  advance(camera: PerspectiveCamera, dt: number, strength: number) {
    camera.updateMatrixWorld()
    const shift = camera.position.distanceToSquared(this.position)
    const angle = camera.quaternion.angleTo(this.orientation)
    const continuous =
      this.valid &&
      dt > 0 &&
      dt < 0.1 &&
      (shift > 1e-12 || angle > 1e-6) &&
      shift < 1 &&
      angle < 0.65
    this.reprojection
      .copy(this.last)
      .multiply(camera.matrixWorld)
      .multiply(camera.projectionMatrixInverse)
    this.last.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.position.copy(camera.position)
    this.orientation.copy(camera.quaternion)
    this.valid = true
    return continuous ? Math.min(4, strength / (45 * dt)) : 0
  }
}
