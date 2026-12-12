import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { withLock } from './lib/lock.ts'
import { CERTIFICATES_PATH, UPDATE_LOCK_PATH } from './lib/paths.ts'

const STEPS = [
  { name: 'download', args: ['extract.ts', '--all'], options: [] },
  { name: 'build', args: ['build.ts'], options: ['--max-old-space-size=8000'] },
]

const log = (message: string) => console.log(`${new Date().toISOString()} ${message}`)

const runStep = async ({ name, args: [script = '', ...args], options }: (typeof STEPS)[number]) => {
  log(`${name} started`)
  const child = spawn(
    process.execPath,
    [...options, resolve(import.meta.dirname, script), ...args],
    { stdio: 'inherit', env: { ...process.env, NODE_EXTRA_CA_CERTS: CERTIFICATES_PATH } },
  )
  const [code] = await once(child, 'exit')
  log(`${name} ${code === 0 ? 'finished' : `failed with code ${code}`}`)
  return code === 0
}

const started = await withLock(UPDATE_LOCK_PATH, async () => {
  for (const step of STEPS) if (!(await runStep(step))) process.exitCode = 1
})

if (!started) log('another update is still running')
