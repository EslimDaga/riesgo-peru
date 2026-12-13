import { createHash } from 'node:crypto'

export type StateFile = { path: string; size: number; modifiedAt: number }

export const GROUP_IDS = ['basemap', 'flood', 'landslide', 'sources', 'live'] as const
export type GroupId = (typeof GROUP_IDS)[number]

const TILE_GROUPS: readonly [GroupId, RegExp][] = [
  ['basemap', /^(peru-basemap|boundaries)\.pmtiles$/],
  ['flood', /^flood[-_].+\.pmtiles$/],
  ['landslide', /^landslide[-_].+\.pmtiles$/],
]

const ARCHIVE_NAME = /^([a-z]+)\.([0-9a-f]{16})\.tar$/

const isGroup = (id: string): id is GroupId => GROUP_IDS.some((group) => group === id)

export const groupOf = (path: string, liveLayers: readonly string[]): GroupId => {
  const [name = ''] = path.split('/').slice(-1)
  if (path.startsWith('data/raw/')) return 'sources'
  if (path.startsWith('data/ndjson/'))
    return liveLayers.some((id) => name.startsWith(`${id}.`)) ? 'live' : 'sources'
  return TILE_GROUPS.find(([, pattern]) => pattern.test(name))?.[0] ?? 'live'
}

export const archiveName = (group: GroupId, files: readonly StateFile[]) => {
  const hash = createHash('sha256')
  for (const { path, size, modifiedAt } of files.toSorted((a, b) => (a.path < b.path ? -1 : 1)))
    hash.update(`${path}:${size}:${modifiedAt}\n`)
  return `${group}.${hash.digest('hex').slice(0, 16)}.tar`
}

export const parseArchive = (name: string) => {
  const [, group = '', signature = ''] = ARCHIVE_NAME.exec(name) ?? []
  return isGroup(group) ? { group, signature } : null
}
