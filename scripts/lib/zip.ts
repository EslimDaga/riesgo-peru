import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)
const MAX_BUFFER = 512 * 1024 * 1024

export const readZipEntry = async (archive: string, entry: string): Promise<Buffer> => {
  const { stdout } = await run('unzip', ['-p', archive, entry], {
    encoding: 'buffer',
    maxBuffer: MAX_BUFFER,
  })
  return stdout
}
