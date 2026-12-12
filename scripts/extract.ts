import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { extractLayer } from './extract/run.ts'
import { SMALL_LAYER_LIMIT } from './lib/arcgis.ts'
import { catalogSchema } from './lib/catalog.ts'
import { createHttp } from './lib/http.ts'
import { CATALOG_PATH, EXTRACT_CACHE_DIR, NDJSON_DIR } from './lib/paths.ts'
import { LAYERS } from './sources.ts'

const { values, positionals } = parseArgs({
  options: {
    all: { type: 'boolean', default: false },
    small: { type: 'boolean', default: false },
  },
  allowPositionals: true,
})

const readSmallIds = async () => {
  const { layers } = catalogSchema.parse(JSON.parse(await readFile(CATALOG_PATH, 'utf8')))
  return layers.filter(({ count }) => count <= SMALL_LAYER_LIMIT).map(({ id }) => id)
}

const requestedIds = async () => {
  if (values.all) return LAYERS.map(({ id }) => id)
  return values.small ? readSmallIds() : positionals
}

const requested = new Set(await requestedIds())
const unknown = positionals.filter((id) => !LAYERS.some((layer) => layer.id === id))

if (requested.size === 0 || unknown.length > 0) {
  console.error(
    unknown.length > 0
      ? `Unknown layers: ${unknown.join(', ')}`
      : 'Usage: pnpm extract --all | --small | <layer-id>...',
  )
  process.exit(1)
}

const http = createHttp()
const failures: string[] = []

for (const layer of LAYERS.filter(({ id }) => requested.has(id))) {
  try {
    const { id, count, skipped } = await extractLayer(layer, {
      http,
      cacheDir: EXTRACT_CACHE_DIR,
      outDir: NDJSON_DIR,
      log: console.log,
    })
    console.log(`${skipped ? 'unchanged' : 'saved    '} ${String(count).padStart(9)}  ${id}`)
  } catch (error) {
    failures.push(`${layer.id}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'))
  process.exitCode = 1
}
