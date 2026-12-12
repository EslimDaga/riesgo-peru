const HEADER_SIZE = 32
const FIELD_SIZE = 32
const HEADER_END = 0x0d
const DELETED = 0x2a

type Field = { name: string; offset: number; length: number }

const readFields = (file: Buffer, headerLength: number): Field[] => {
  const fields: Field[] = []
  let offset = 1
  for (let start = HEADER_SIZE; start + FIELD_SIZE <= headerLength; start += FIELD_SIZE) {
    if (file[start] === HEADER_END) break
    const name = file.toString('latin1', start, start + 11).split('\0')[0] ?? ''
    const length = file.readUInt8(start + 16)
    fields.push({ name, offset, length })
    offset += length
  }
  return fields
}

export const readDbf = (file: Buffer): Record<string, string>[] => {
  const count = file.readUInt32LE(4)
  const headerLength = file.readUInt16LE(8)
  const recordLength = file.readUInt16LE(10)
  const fields = readFields(file, headerLength)
  return Array.from({ length: count }, (_, index) => headerLength + index * recordLength)
    .filter((start) => start + recordLength <= file.length && file[start] !== DELETED)
    .map((start) =>
      Object.fromEntries(
        fields.map(({ name, offset, length }) => [
          name,
          file.toString('utf8', start + offset, start + offset + length).trim(),
        ]),
      ),
    )
}
