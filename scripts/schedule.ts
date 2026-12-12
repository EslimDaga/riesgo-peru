import { execFile } from 'node:child_process'
import { access, mkdir, rm, writeFile } from 'node:fs/promises'
import { homedir, userInfo } from 'node:os'
import { delimiter, dirname, resolve } from 'node:path'
import { promisify } from 'node:util'
import { launchAgentPlist } from './lib/launch-agent.ts'
import { LOGS_DIR } from './lib/paths.ts'

const LABEL = 'pe.hazard-map.update'
const TIME = { hour: 6, minute: 0 }
const TOOLS = ['tippecanoe', 'pmtiles', 'unzip']
const ROOT = resolve(import.meta.dirname, '..')
const PLIST_PATH = resolve(homedir(), 'Library/LaunchAgents', `${LABEL}.plist`)
const DOMAIN = `gui/${userInfo().uid}`

const run = promisify(execFile)

const locate = async (tool: string) => (await run('which', [tool])).stdout.trim()

const toolPath = async (node: string) => {
  const tools = await Promise.all(TOOLS.map(locate))
  return [...new Set([...[node, ...tools].map((tool) => dirname(tool)), '/usr/bin', '/bin'])].join(
    delimiter,
  )
}

const unload = () => run('launchctl', ['bootout', `${DOMAIN}/${LABEL}`]).catch(() => undefined)

const install = async () => {
  await Promise.all([dirname(PLIST_PATH), LOGS_DIR].map((path) => mkdir(path, { recursive: true })))
  const node = await locate('node')
  const plist = launchAgentPlist({
    label: LABEL,
    command: [node, resolve(ROOT, 'scripts/update.ts')],
    directory: ROOT,
    path: await toolPath(node),
    logPath: resolve(LOGS_DIR, 'update.log'),
    ...TIME,
  })
  await unload()
  await writeFile(PLIST_PATH, plist)
  await run('launchctl', ['bootstrap', DOMAIN, PLIST_PATH])
  console.log(`Daily update installed at ${PLIST_PATH}`)
}

const remove = async () => {
  await unload()
  await rm(PLIST_PATH, { force: true })
  console.log('Daily update removed')
}

const start = async () => {
  await run('launchctl', ['kickstart', `${DOMAIN}/${LABEL}`])
  console.log('Daily update started')
}

const status = async () => {
  await access(PLIST_PATH)
  const { stdout } = await run('launchctl', ['print', `${DOMAIN}/${LABEL}`])
  console.log(stdout.match(/^\t(state|runs|last exit code) = .*/gm)?.join('\n'))
}

const ACTIONS: Record<string, () => Promise<void>> = { install, remove, start, status }
const action = ACTIONS[process.argv[2] ?? '']

if (action) await action()
else {
  console.error(`Usage: pnpm schedule ${Object.keys(ACTIONS).join(' | ')}`)
  process.exitCode = 1
}
