import { readFile, rename, stat, writeFile } from 'node:fs/promises'
import { z } from 'zod'
import type { HazardId } from '../../lib/hazards.ts'
import { manifestSchema, type DataSource, type Manifest } from '../../lib/manifest.ts'
import { CATALOG_PATH, MANIFEST_PATH } from '../lib/paths.ts'
import { viewerUrl } from '../lib/source-link.ts'
import { SEISMIC_DISTRICTS } from '../sources.ts'
import { inputFile } from './cache.ts'
import { readReportedEarthquakes } from './hazards/earthquake-catalog.ts'
import type { HazardInput } from './hazards/source.ts'

const catalogSchema = z.object({
  layers: z.array(
    z.object({
      id: z.string(),
      producer: z.string(),
      sourceUrl: z.url(),
      sourceName: z.string(),
    }),
  ),
})

const peruDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' })
const receiptSchema = z.object({ count: z.number() })

const readOrigin = async (id: string) => {
  if (id === SEISMIC_DISTRICTS.id)
    return {
      producer: SEISMIC_DISTRICTS.producer,
      sourceUrl: SEISMIC_DISTRICTS.url,
      count: SEISMIC_DISTRICTS.count,
    }
  const { layers } = catalogSchema.parse(JSON.parse(await readFile(CATALOG_PATH, 'utf8')))
  const layer = layers.find((candidate) => candidate.id === id)
  if (!layer) throw new Error(`Layer ${id} is not in the catalog`)
  const { count } = receiptSchema.parse(JSON.parse(await readFile(inputFile(id), 'utf8')))
  return { producer: layer.producer, sourceUrl: viewerUrl(layer), count }
}

const countItems = async (items: AsyncIterable<unknown>) => (await Array.fromAsync(items)).length

export const describeSource = async (
  hazard: HazardId,
  { id, title, layers, shown }: HazardInput,
): Promise<DataSource> => {
  const { mtime } = await stat(inputFile(id))
  const retrievedAt = peruDate.format(mtime)
  const origin = await readOrigin(id)
  const total = shown && (await countItems(shown()))
  return {
    id,
    hazard,
    layers: [...layers],
    title,
    retrievedAt,
    ...origin,
    ...(total !== undefined && total !== origin.count && { shown: total }),
  }
}

export const findLatestEarthquake = async (): Promise<Manifest['latestEarthquake']> => {
  const earthquakes = await Array.fromAsync(readReportedEarthquakes())
  const latest = earthquakes.toSorted((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0]
  if (!latest) return null
  const [lng, lat] = latest.position
  return {
    lng,
    lat,
    magnitude: latest.magnitude,
    depth: latest.depth ?? 0,
    place: latest.place ?? '',
    occurredAt: latest.occurredAt,
  }
}

export const writeManifest = async (manifest: Manifest) => {
  const content = `${JSON.stringify(manifestSchema.parse(manifest), null, 2)}\n`
  await writeFile(`${MANIFEST_PATH}.tmp`, content)
  await rename(`${MANIFEST_PATH}.tmp`, MANIFEST_PATH)
}
