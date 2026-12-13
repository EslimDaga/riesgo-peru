import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pack, readGroups, unpack } from './state/files.ts'
import { archiveName, parseArchive } from './state/groups.ts'
import {
  deleteArchive,
  downloadArchive,
  listArchives,
  prepareStore,
  uploadArchive,
} from './state/release-store.ts'

const withFolder = async (task: (folder: string) => Promise<void>) => {
  const folder = await mkdtemp(join(tmpdir(), 'state-'))
  try {
    await task(folder)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

const restore = async () => {
  const names = (await listArchives()).filter(parseArchive)
  if (names.length === 0) throw new Error('There is no saved state. Run "pnpm state save" first.')
  for (const name of names)
    await withFolder(async (folder) => {
      await downloadArchive(name, folder)
      await unpack(join(folder, name))
      console.log(`${name} restored`)
    })
}

const save = async () => {
  await prepareStore()
  const stored = await listArchives()
  for (const [group, files] of await readGroups()) {
    const name = archiveName(group, files)
    if (stored.includes(name)) {
      console.log(`${name} unchanged`)
      continue
    }
    await withFolder(async (folder) => {
      await pack(join(folder, name), files)
      await uploadArchive(join(folder, name))
    })
    for (const old of stored) if (parseArchive(old)?.group === group) await deleteArchive(old)
    console.log(`${name} saved`)
  }
}

const ACTIONS: Record<string, () => Promise<void>> = { restore, save }
const action = ACTIONS[process.argv[2] ?? '']

if (action) await action()
else {
  console.error(`Usage: pnpm state ${Object.keys(ACTIONS).join(' | ')}`)
  process.exitCode = 1
}
