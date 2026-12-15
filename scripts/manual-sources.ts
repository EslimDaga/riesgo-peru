import { execFile } from 'node:child_process'
import { access, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { MANUAL_DIR, ROOT_DIR } from './lib/paths.ts'
import { SEISMIC_DISTRICTS } from './sources.ts'

const BUCKET = 'hazard-sources'
const ARCHIVES = [SEISMIC_DISTRICTS.archive]
const WRANGLER = resolve(ROOT_DIR, 'node_modules/.bin/wrangler')

const run = promisify(execFile)

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  )

const transfer = (command: 'get' | 'put', archive: string) =>
  run(WRANGLER, [
    'r2',
    'object',
    command,
    `${BUCKET}/sigrid/${archive}`,
    '--file',
    resolve(MANUAL_DIR, archive),
    '--remote',
  ])

const download = async () => {
  await mkdir(MANUAL_DIR, { recursive: true })
  for (const archive of ARCHIVES) {
    if (await exists(resolve(MANUAL_DIR, archive))) continue
    await transfer('get', archive)
    console.log(`${archive} downloaded`)
  }
}

const upload = async () => {
  for (const archive of ARCHIVES) {
    await transfer('put', archive)
    console.log(`${archive} uploaded`)
  }
}

const ACTIONS: Record<string, () => Promise<void>> = { download, upload }
const action = ACTIONS[process.argv[2] ?? '']

if (action) await action()
else {
  console.error(`Usage: node scripts/manual-sources.ts ${Object.keys(ACTIONS).join(' | ')}`)
  process.exitCode = 1
}
