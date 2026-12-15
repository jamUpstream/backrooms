import { bakeDusk } from './bake'
self.onmessage = ({ data: seed }: MessageEvent<number>) => {
  const data = bakeDusk(seed)
  self.postMessage(data, {
    transfer: [
      data.points.buffer,
      data.tints.buffer,
      data.noise.buffer,
      data.indices.buffer,
      ...data.trees.map((t) => t.buffer),
    ],
  })
}
