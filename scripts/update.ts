import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { withLock } from './lib/lock.ts'
import { CERTIFICATES_PATH, UPDATE_LOCK_PATH } from './lib/paths.ts'
import { isCodeReleased } from './lib/release.ts'

type Step = {
  name: string
  args: readonly string[]
  options?: readonly string[]
  needs?: string
  isAllowed?: () => Promise<boolean>
}

const STEPS: readonly Step[] = [
  { name: 'download', args: ['extract.ts', '--all'] },
  { name: 'build', args: ['build.ts'], options: ['--max-old-space-size=8000'] },
  { name: 'publish', args: ['publish.ts'], needs: 'build', isAllowed: isCodeReleased },
]

const log = (message: string) => console.log(`${new Date().toISOString()} ${message}`)

const runStep = async ({ name, args: [script = '', ...args], options = [] }: Step) => {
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
  const finished = new Set<string>()
  for (const step of STEPS) {
    if (step.needs && !finished.has(step.needs)) log(`${step.name} skipped`)
    else if (step.isAllowed && !(await step.isAllowed()))
      log(`${step.name} skipped: the code is not released yet`)
    else if (await runStep(step)) finished.add(step.name)
    else process.exitCode = 1
  }
})

if (!started) log('another update is still running')
