import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const isRunning = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

const createLock = async (path: string) => {
  try {
    await writeFile(path, String(process.pid), { flag: 'wx' })
    return true
  } catch {
    return false
  }
}

export const withLock = async (path: string, task: () => Promise<void>) => {
  await mkdir(dirname(path), { recursive: true })
  if (!(await createLock(path))) {
    const owner = Number(await readFile(path, 'utf8').catch(() => ''))
    if (owner > 0 && isRunning(owner)) return false
    await rm(path, { force: true })
    if (!(await createLock(path))) return false
  }
  try {
    await task()
  } finally {
    await rm(path, { force: true })
  }
  return true
}
