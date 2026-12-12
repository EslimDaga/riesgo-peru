import { crc32, deflateSync } from 'node:zlib'

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const BIT_DEPTH = 4
const INDEXED_COLOR = 3
const LENGTH_BYTES = 4

const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const framed = Buffer.alloc(body.length + LENGTH_BYTES * 2)
  framed.writeUInt32BE(data.length, 0)
  body.copy(framed, LENGTH_BYTES)
  framed.writeUInt32BE(crc32(body), body.length + LENGTH_BYTES)
  return framed
}

const header = (size: number) => {
  const data = Buffer.alloc(13)
  data.writeUInt32BE(size, 0)
  data.writeUInt32BE(size, 4)
  data.writeUInt8(BIT_DEPTH, 8)
  data.writeUInt8(INDEXED_COLOR, 9)
  return data
}

const packRows = (pixels: Uint8Array, size: number) => {
  const stride = Math.ceil(size / 2) + 1
  const rows = Buffer.alloc(stride * size)
  pixels.forEach((value, index) => {
    const row = Math.floor(index / size)
    const column = index - row * size
    const target = row * stride + 1 + (column >> 1)
    rows[target] = (rows[target] ?? 0) | (column % 2 === 0 ? value << 4 : value)
  })
  return rows
}

export const encodeIndexedPng = (
  pixels: Uint8Array,
  size: number,
  colors: readonly string[],
): Buffer<ArrayBufferLike> =>
  Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header(size)),
    chunk('PLTE', Buffer.from(`000000${colors.map((color) => color.slice(1)).join('')}`, 'hex')),
    chunk('tRNS', Buffer.from([0, ...colors.map(() => 255)])),
    chunk('IDAT', deflateSync(packRows(pixels, size), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
