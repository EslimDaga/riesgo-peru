import type { Buffer } from 'node:buffer'

export type Bitmap = {
  width: number
  height: number
  colorAt: (x: number, y: number) => readonly [red: number, green: number, blue: number]
}

const SIGNATURE = 'BM'
const ROW_BITS = 32
const SUPPORTED_BITS = new Set([24, 32])

export const readBitmap = (data: Buffer): Bitmap => {
  const bits = data.length > 54 ? data.readUInt16LE(28) : 0
  if (data.toString('latin1', 0, 2) !== SIGNATURE || !SUPPORTED_BITS.has(bits))
    throw new Error('Unknown bitmap format')
  const offset = data.readUInt32LE(10)
  const width = data.readInt32LE(18)
  const signedHeight = data.readInt32LE(22)
  const height = Math.abs(signedHeight)
  const stride = Math.ceil((width * bits) / ROW_BITS) * (ROW_BITS / 8)
  return {
    width,
    height,
    colorAt: (x, y) => {
      const row = signedHeight < 0 ? y : height - 1 - y
      const start = offset + row * stride + (x * bits) / 8
      return [data.readUInt8(start + 2), data.readUInt8(start + 1), data.readUInt8(start)]
    },
  }
}
