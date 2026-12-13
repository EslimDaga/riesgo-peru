import { execFile } from 'node:child_process'
import { readdir, stat } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { promisify } from 'node:util'
import {
  BUILD_CACHE_DIR,
  MANUAL_DIR,
  NDJSON_DIR,
  ROOT_DIR,
  TILE_CACHE_DIR,
  TILES_DIR,
} from '../lib/paths.ts'
import { LAYERS, SEISMIC_DISTRICTS } from '../sources.ts'
import { GROUP_IDS, groupOf, type GroupId, type StateFile } from './groups.ts'

const FOLDERS: readonly [string, RegExp][] = [
  [NDJSON_DIR, /\.(ndjson\.gz|json)$/],
  [BUILD_CACHE_DIR, /\.json$/],
  [TILE_CACHE_DIR, /^(?!draft-).+\.pmtiles$/],
  [TILES_DIR, /\.pmtiles$/],
]

const LIVE_LAYERS = LAYERS.filter(({ live }) => live).map(({ id }) => id)

const run = promisify(execFile)

const listPaths = async () => {
  const found = await Promise.all(
    FOLDERS.map(async ([folder, pattern]) =>
      (await readdir(folder))
        .filter((name) => pattern.test(name))
        .map((name) => resolve(folder, name)),
    ),
  )
  return [...found.flat(), resolve(MANUAL_DIR, SEISMIC_DISTRICTS.archive)]
}

const describeFile = async (path: string): Promise<StateFile> => {
  const { size, mtimeMs } = await stat(path)
  return { path: relative(ROOT_DIR, path), size, modifiedAt: mtimeMs }
}

export const readGroups = async () => {
  const files = await Promise.all((await listPaths()).map(describeFile))
  const groups = new Map<GroupId, StateFile[]>(GROUP_IDS.map((id) => [id, []]))
  for (const file of files) groups.get(groupOf(file.path, LIVE_LAYERS))?.push(file)
  return groups
}

export const pack = (archive: string, files: readonly StateFile[]) =>
  run(
    'tar',
    [
      '--format=pax',
      '--no-xattrs',
      '-cf',
      archive,
      '-C',
      ROOT_DIR,
      ...files.map(({ path }) => path),
    ],
    { env: { ...process.env, COPYFILE_DISABLE: '1' } },
  )

export const unpack = (archive: string) => run('tar', ['-xf', archive, '-C', ROOT_DIR])
