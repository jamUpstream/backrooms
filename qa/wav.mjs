export function encode(track, sampleRate) {
  const wav = Buffer.alloc(44 + 2 * track.length)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(sampleRate, 24)
  wav.writeUInt32LE(sampleRate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(track.length * 2, 40)
  for (let i = 0; i < track.length; i++) wav.writeInt16LE(Math.round(32767 * track[i]), 44 + i * 2)
  return wav
}
