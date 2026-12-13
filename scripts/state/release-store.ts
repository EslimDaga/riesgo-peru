import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { z } from 'zod'
import { ROOT_DIR } from '../lib/paths.ts'

const TAG = 'pipeline-state'
const NOTES = 'Downloaded sources and tiles that the daily update reuses.'

const run = promisify(execFile)
const releasesSchema = z.array(z.object({ tagName: z.string() }))
const assetsSchema = z.object({ assets: z.array(z.object({ name: z.string() })) })

const gh = async (...args: string[]) => (await run('gh', args, { cwd: ROOT_DIR })).stdout

const releaseExists = async () => {
  const releases = releasesSchema.parse(
    JSON.parse(await gh('release', 'list', '--limit', '100', '--json', 'tagName')),
  )
  return releases.some(({ tagName }) => tagName === TAG)
}

export const listArchives = async () => {
  if (!(await releaseExists())) return []
  const { assets } = assetsSchema.parse(
    JSON.parse(await gh('release', 'view', TAG, '--json', 'assets')),
  )
  return assets.map(({ name }) => name)
}

export const prepareStore = async () => {
  if (await releaseExists()) return
  await gh('release', 'create', TAG, '--prerelease', '--title', 'Pipeline state', '--notes', NOTES)
}

export const uploadArchive = (path: string) => gh('release', 'upload', TAG, path, '--clobber')

export const downloadArchive = (name: string, directory: string) =>
  gh('release', 'download', TAG, '--pattern', name, '--dir', directory, '--clobber')

export const deleteArchive = (name: string) => gh('release', 'delete-asset', TAG, name, '--yes')
