import { execFile } from 'node:child_process'
import { rename } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { promisify } from 'node:util'
import { TILE_CACHE_DIR } from './paths.ts'

const run = promisify(execFile)
const MAX_BUFFER = 64 * 1024 * 1024

export type LayerInput = { name: string; path: string }

const execute = async (command: string, args: readonly string[]) => {
  await run(command, args, { maxBuffer: MAX_BUFFER })
}

export const buildTiles = (
  output: string,
  layers: readonly LayerInput[],
  zooms: readonly [number, number],
  options: readonly string[],
) =>
  execute('tippecanoe', [
    '--force',
    '--quiet',
    '--read-parallel',
    `--minimum-zoom=${zooms[0]}`,
    `--maximum-zoom=${zooms[1]}`,
    `--output=${output}`,
    ...options,
    ...layers.map(({ name, path }) => `--named-layer=${name}:${path}`),
  ])

export const joinTiles = async (output: string, inputs: readonly string[]) => {
  const draft = resolve(TILE_CACHE_DIR, `draft-${basename(output)}`)
  await execute('tile-join', [
    '--force',
    '--quiet',
    '--no-tile-size-limit',
    `--output=${draft}`,
    ...inputs,
  ])
  await rename(draft, output)
}
