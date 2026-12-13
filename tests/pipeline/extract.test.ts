import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { beforeEach, describe, expect, it } from 'vitest'
import { extractLayer } from '../../scripts/extract/run.ts'
import { createHttp } from '../../scripts/lib/http.ts'
import type { ArcgisLayer, WfsLayer } from '../../scripts/sources.ts'

const layer: ArcgisLayer = {
  kind: 'arcgis',
  id: 'demo',
  group: 'flood',
  producer: 'INGEMMET',
  name: 'Demo',
  url: 'https://gis.test/rest/services/Demo/MapServer/0',
  fields: ['OBJECTID'],
}

type ServerOptions = {
  ids: readonly number[]
  pageSize?: number
  reportedCount?: number
  failWhen?: (start: number, end: number, call: number) => 'error' | 'truncate' | 'offline' | null
}

const fakeServer = ({ ids, pageSize = 2, reportedCount, failWhen }: ServerOptions) => {
  const queried: string[] = []
  const reply = (body: unknown) => new Response(JSON.stringify(body))
  const fetchImpl = async (input: string | URL | Request) => {
    const url = new URL(String(input))
    const params = url.searchParams
    if (!url.pathname.endsWith('/query'))
      return reply({
        name: 'Demo',
        geometryType: 'esriGeometryPoint',
        maxRecordCount: pageSize,
        fields: [{ name: 'OBJECTID', type: 'esriFieldTypeOID' }],
      })
    if (params.get('returnCountOnly')) return reply({ count: reportedCount ?? ids.length })
    if (params.get('returnIdsOnly')) return reply({ objectIds: ids })
    const [start = 0, end = 0] = (params.get('where')?.match(/\d+/g) ?? []).map(Number)
    queried.push(`${start}-${end}`)
    const failure = failWhen?.(start, end, queried.length) ?? null
    if (failure === 'offline') throw new TypeError('network down')
    if (failure === 'error') return reply({ error: { code: 500, message: 'too heavy' } })
    const features = ids
      .filter((id) => id >= start && id <= end)
      .map((id) => ({ type: 'Feature', geometry: null, properties: { OBJECTID: id } }))
    return reply({
      type: 'FeatureCollection',
      features: failure === 'truncate' ? features.slice(0, 1) : features,
      ...(failure === 'truncate' ? { exceededTransferLimit: true } : {}),
    })
  }
  return { fetchImpl, queried }
}

describe('extractLayer', () => {
  let root = ''
  const run = (options: ServerOptions) => {
    const server = fakeServer(options)
    const http = createHttp({ fetchImpl: server.fetchImpl, sleep: async () => {}, now: () => 0 })
    const result = extractLayer(layer, {
      http,
      cacheDir: join(root, 'cache'),
      outDir: join(root, 'out'),
      log: () => {},
    })
    return { result, queried: server.queried }
  }
  const output = () => join(root, 'out', 'demo.ndjson.gz')
  const savedIds = () =>
    gunzipSync(readFileSync(output()))
      .toString()
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line).properties.OBJECTID)

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'extract-'))
  })

  it('downloads every feature of a sparse layer', async () => {
    const { result } = run({ ids: [1, 2, 900, 5000, 5001] })
    await expect(result).resolves.toMatchObject({ count: 5, expected: 5, skipped: false })
    expect(savedIds()).toEqual([1, 2, 900, 5000, 5001])
  })

  it('resumes with only the missing windows', async () => {
    const ids = [1, 2, 3, 4, 5, 6]
    const first = run({ ids, failWhen: (start) => (start >= 3 ? 'offline' : null) })
    await expect(first.result).rejects.toThrow()
    const second = run({ ids })
    await second.result
    expect(second.queried).toEqual(['3-4', '5-6'])
    expect(savedIds()).toEqual(ids)
  })

  it.each(['error', 'truncate'] as const)('splits a window on %s', async (failure) => {
    const { result } = run({
      ids: [1, 2, 3, 4],
      failWhen: (start, end) => (start === 1 && end === 2 ? failure : null),
    })
    await result
    expect(savedIds()).toEqual([1, 2, 3, 4])
  })

  it('refuses to publish an incomplete layer', async () => {
    const { result } = run({ ids: [1, 2, 3], reportedCount: 4 })
    await expect(result).rejects.toThrow('demo: expected 4 features, got 3')
    expect(existsSync(output())).toBe(false)
  })

  it('skips a layer that has not changed', async () => {
    await run({ ids: [1, 2, 3] }).result
    const again = run({ ids: [1, 2, 3] })
    await expect(again.result).resolves.toMatchObject({ count: 3, skipped: true })
    expect(again.queried).toEqual([])
  })

  it('keeps only the parts of the latest version', async () => {
    await run({ ids: [1, 2, 3] }).result
    await run({ ids: [1, 2, 3, 4] }).result
    expect(savedIds()).toEqual([1, 2, 3, 4])
    expect(readdirSync(join(root, 'cache', 'demo'))).toHaveLength(1)
  })
})

describe('extractLayer with a paged WFS service', () => {
  const stations: WfsLayer = {
    kind: 'wfs',
    id: 'stations',
    group: 'heavy_rain',
    producer: 'SENAMHI',
    name: 'Stations',
    url: 'https://wfs.test/ows',
    typeName: 'demo:stations',
  }

  const download = async (
    total: number,
    overrides: Partial<WfsLayer> = {},
    idOf: (index: number) => number | string = (index) => index,
  ) => {
    const root = mkdtempSync(join(tmpdir(), 'extract-wfs-'))
    const starts: (string | null)[] = []
    const fetchImpl = async (input: string) => {
      const params = new URL(input).searchParams
      const start = Number(params.get('startIndex') ?? 0)
      const size = Number(params.get('count'))
      starts.push(params.get('startIndex'))
      const length = Math.max(0, Math.min(size, total - start))
      const features = Array.from({ length }, (_, index) => ({
        type: 'Feature',
        id: idOf(start + index),
        properties: { id: start + index },
      }))
      return new Response(JSON.stringify({ totalFeatures: total, features }))
    }
    const http = createHttp({ fetchImpl, sleep: async () => {}, now: () => 0 })
    let clock = 0
    const run = () =>
      extractLayer(
        { ...stations, ...overrides },
        {
          http,
          cacheDir: join(root, 'cache'),
          outDir: join(root, 'out'),
          log: () => {},
          now: () => (clock += 1),
        },
      )
    return { first: await run(), second: await run(), starts }
  }

  it('reads every page', async () => {
    const { first, starts } = await download(25_000)
    expect(first.count).toBe(25_000)
    expect(starts.slice(0, 4)).toEqual([null, null, '10000', '20000'])
  })

  it('does not ask for an offset when one page is enough', async () => {
    expect((await download(218)).starts).not.toContain('0')
  })

  it('always asks for an offset in the catalogs that change order without it', async () => {
    const { starts } = await download(1_000, { pageSize: 500 })
    expect(starts.slice(0, 3)).toEqual(['0', '0', '500'])
  })

  it('rejects a download with repeated features', async () => {
    await expect(download(1_000, { pageSize: 500 }, () => 'same')).rejects.toThrow(/repeated/)
  })

  it('downloads a live layer again even if its size did not change', async () => {
    expect((await download(218)).second.skipped).toBe(true)
    expect((await download(218, { live: true })).second.skipped).toBe(false)
  })
})
