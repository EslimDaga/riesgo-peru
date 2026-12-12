import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import {
  fetchCount,
  fetchFeatures,
  fetchIdRange,
  fetchIds,
  fetchLayerInfo,
  objectIdField,
  SMALL_LAYER_LIMIT,
  type Feature,
} from '../lib/arcgis.ts'
import { RemoteError, type Http } from '../lib/http.ts'
import { fetchWfsFeatures, type WfsPage } from '../lib/wfs.ts'
import type { ArcgisLayer, LayerSource, WfsLayer } from '../sources.ts'
import {
  dropOldParts,
  listParts,
  mergeParts,
  readReceipt,
  writePart,
  writeReceipt,
  type Part,
} from './store.ts'
import { idWindows, rangeWindows, splitWindow, type IdWindow } from './windows.ts'

const PROGRESS_STEP = 50
const WFS_PAGE_SIZE = 10_000

export type ExtractDeps = {
  http: Http
  cacheDir: string
  outDir: string
  log: (message: string) => void
  now?: () => number
}

export type ExtractResult = { id: string; count: number; expected: number; skipped: boolean }

type Plan = {
  expected: number
  signature: string
  windows: IdWindow[]
  load: (window: IdWindow) => Promise<Feature[] | null>
}

const fingerprint = (fields: readonly string[]) =>
  createHash('sha256').update(fields.join()).digest('hex').slice(0, 8)

const sumCounts = (parts: readonly Part[]) => parts.reduce((total, { count }) => total + count, 0)

const isInside = (part: IdWindow, window: IdWindow) =>
  part.start >= window.start && part.end <= window.end

const isSame = (part: IdWindow, window: IdWindow) =>
  part.start === window.start && part.end === window.end

const planWindows = async (
  http: Http,
  url: string,
  idField: string,
  count: number,
  pageSize: number,
) => {
  if (count <= SMALL_LAYER_LIMIT) return idWindows(await fetchIds(http, url), pageSize)
  const { min, max } = await fetchIdRange(http, url, idField)
  return rangeWindows(min, max, pageSize)
}

const planArcgis = async (layer: ArcgisLayer, http: Http): Promise<Plan> => {
  const info = await fetchLayerInfo(http, layer.url)
  const idField = objectIdField(info)
  const fields = layer.fields ?? ['*']
  const expected = await fetchCount(http, layer.url)
  const windows = await planWindows(http, layer.url, idField, expected, info.maxRecordCount)
  const load = async (window: IdWindow) => {
    try {
      const page = await fetchFeatures(http, layer.url, idField, fields, window)
      return page.truncated ? null : page.features
    } catch (error) {
      if (error instanceof RemoteError && error.kind === 'overloaded') return null
      throw error
    }
  }
  const signature = [
    expected,
    windows.at(0)?.start ?? 0,
    windows.at(-1)?.end ?? 0,
    info.maxRecordCount,
    fingerprint(fields),
  ].join('-')
  return { expected, signature, windows, load }
}

const planWfs = async (layer: WfsLayer, http: Http): Promise<Plan> => {
  const read = (page: WfsPage) => fetchWfsFeatures(http, layer.url, layer.typeName, page)
  const { totalFeatures } = await read({ start: 0, size: 1 })
  const load = async ({ start, end }: IdWindow) =>
    (await read({ start, size: end - start + 1 })).features
  return {
    expected: totalFeatures,
    signature: `${totalFeatures}-${WFS_PAGE_SIZE}`,
    windows: rangeWindows(0, totalFeatures - 1, WFS_PAGE_SIZE),
    load,
  }
}

const planLayer = (layer: LayerSource, http: Http) =>
  layer.kind === 'arcgis' ? planArcgis(layer, http) : planWfs(layer, http)

const collectWindow = async (
  window: IdWindow,
  cached: readonly Part[],
  dir: string,
  load: Plan['load'],
): Promise<Part[]> => {
  const exact = cached.find((part) => isSame(part, window))
  if (exact) return [exact]
  const nested = cached.filter((part) => isInside(part, window))
  const features = nested.length > 0 ? null : await load(window)
  if (features) return [await writePart(dir, window, features)]
  const halves = splitWindow(window)
  if (!halves) throw new Error(`Object ${window.start} cannot be downloaded`)
  const first = await collectWindow(halves[0], nested, dir, load)
  return [...first, ...(await collectWindow(halves[1], nested, dir, load))]
}

export const extractLayer = async (
  layer: LayerSource,
  { http, cacheDir, outDir, log, now = Date.now }: ExtractDeps,
): Promise<ExtractResult> => {
  const { expected, signature: layout, windows, load } = await planLayer(layer, http)
  const signature = layer.live ? `${layout}-${now()}` : layout
  const target = join(outDir, `${layer.id}.ndjson.gz`)
  const receiptPath = join(outDir, `${layer.id}.json`)
  const receipt = await readReceipt(receiptPath)
  if (receipt?.signature === signature)
    return { id: layer.id, count: receipt.count, expected, skipped: true }

  const dir = join(cacheDir, layer.id, signature)
  const cached = await listParts(dir)
  const parts: Part[] = []
  for (const [index, window] of windows.entries()) {
    parts.push(...(await collectWindow(window, cached, dir, load)))
    if ((index + 1) % PROGRESS_STEP === 0)
      log(`${layer.id}: ${index + 1}/${windows.length} windows, ${sumCounts(parts)} features`)
  }

  const count = sumCounts(parts)
  if (count !== expected)
    throw new Error(`${layer.id}: expected ${expected} features, got ${count}`)
  await mkdir(outDir, { recursive: true })
  await mergeParts(dir, parts, target)
  await writeReceipt(receiptPath, { signature, count })
  await dropOldParts(join(cacheDir, layer.id), layer.live ? null : signature)
  return { id: layer.id, count, expected, skipped: false }
}
