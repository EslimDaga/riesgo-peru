import { lstat, rm, symlink } from 'node:fs/promises'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')

await rm(resolve(ROOT, 'public/vendor'), { recursive: true, force: true })

const tilesLink = resolve(ROOT, 'public/tiles')
const linkExists = await lstat(tilesLink).then(
  () => true,
  () => false,
)
if (!process.env.NEXT_PUBLIC_TILES_URL && !linkExists) await symlink('../data/tiles', tilesLink)
