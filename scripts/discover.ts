import { mkdir, writeFile } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import { fetchCount, fetchLayerInfo, objectIdField, resolveIdRange } from './lib/arcgis.ts'
import type { CatalogLayer } from './lib/catalog.ts'
import { createHttp, type Http } from './lib/http.ts'
import { fetchColoredCells } from './lib/map-image.ts'
import { CATALOG_PATH } from './lib/paths.ts'
import { fetchWfsFeatures, fetchWfsFields } from './lib/wfs.ts'
import {
  LAYERS,
  type ArcgisLayer,
  type GeoPdfLayer,
  type LayerSource,
  type RasterLayer,
  type WfsLayer,
} from './sources.ts'

const identity = ({ id, group, producer, name, url }: LayerSource) => ({
  id,
  group,
  producer,
  name,
  sourceUrl: url,
  license: 'no confirmada' as const,
})

const describeArcgis = async (http: Http, layer: ArcgisLayer): Promise<CatalogLayer> => {
  const info = await fetchLayerInfo(http, layer.url)
  const count = await fetchCount(http, layer.url)
  return {
    ...identity(layer),
    sourceName: info.name,
    description: info.description?.trim() || null,
    copyright: info.copyrightText?.trim() || null,
    geometryType: info.geometryType ?? null,
    count,
    idRange: await resolveIdRange(http, layer.url, objectIdField(info), count),
    fields: info.fields,
    renderer: info.drawingInfo?.renderer ?? null,
  }
}

const describeWfs = async (http: Http, layer: WfsLayer): Promise<CatalogLayer> => {
  const fields = await fetchWfsFields(http, layer.url, layer.typeName)
  const { totalFeatures } = await fetchWfsFeatures(http, layer, { start: 0, size: 1 })
  return {
    ...identity(layer),
    sourceName: layer.typeName,
    description: null,
    copyright: null,
    geometryType: fields.find(({ type }) => type.startsWith('gml:'))?.type ?? null,
    count: totalFeatures,
    idRange: null,
    fields,
    renderer: null,
  }
}

const describeRaster = async (http: Http, layer: RasterLayer): Promise<CatalogLayer> => ({
  ...identity(layer),
  sourceName: String(layer.sublayer),
  description: null,
  copyright: null,
  geometryType: 'cell',
  count: (await fetchColoredCells(http, layer)).length,
  idRange: null,
  fields: [{ name: 'color', type: 'string' }],
  renderer: null,
})

const describeGeoPdf = (layer: GeoPdfLayer): CatalogLayer => ({
  ...identity(layer),
  sourceName: basename(layer.url),
  description: null,
  copyright: null,
  geometryType: 'area',
  count: layer.count,
  idRange: null,
  fields: [{ name: 'zone', type: 'string' }],
  renderer: null,
})

const describe = async (http: Http, layer: LayerSource): Promise<CatalogLayer> => {
  switch (layer.kind) {
    case 'arcgis':
      return describeArcgis(http, layer)
    case 'wfs':
      return describeWfs(http, layer)
    case 'raster':
      return describeRaster(http, layer)
    case 'geo-pdf':
      return describeGeoPdf(layer)
  }
}

const http = createHttp()
const layers: CatalogLayer[] = []
const failures: string[] = []

for (const layer of LAYERS) {
  try {
    const entry = await describe(http, layer)
    layers.push(entry)
    console.log(`${entry.group.padEnd(20)} ${String(entry.count).padStart(9)}  ${entry.id}`)
  } catch (error) {
    failures.push(`${layer.id}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

console.log(`${layers.length} of ${LAYERS.length} layers described`)

if (failures.length > 0) {
  console.error(failures.join('\n'))
  console.error('Catalog not updated')
  process.exit(1)
}

await mkdir(dirname(CATALOG_PATH), { recursive: true })
await writeFile(CATALOG_PATH, `${JSON.stringify({ layers }, null, 2)}\n`)
