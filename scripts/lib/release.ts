import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { ROOT_DIR } from './paths.ts'

const GENERATED = ['data', 'public']
const BRANCH = 'origin/main'

type Git = (...args: string[]) => Promise<string>

const run = promisify(execFile)

const projectGit: Git = async (...args) => (await run('git', args, { cwd: ROOT_DIR })).stdout.trim()

export const isCodeReleased = async (git: Git = projectGit) => {
  const ignored = GENERATED.map((folder) => `:(exclude)${folder}`)
  const changes = await git('status', '--porcelain', '--', '.', ...ignored)
  if (changes) return false
  const published = await git('rev-parse', BRANCH).catch(() => null)
  return (await git('rev-parse', 'HEAD')) === published
}
