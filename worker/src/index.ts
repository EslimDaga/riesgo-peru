import type { R2Bucket, R2Object, R2Range } from '@cloudflare/workers-types'

type Env = { TILES: R2Bucket }

const SHARED_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD',
  'Access-Control-Allow-Headers': 'Range',
  'Access-Control-Expose-Headers': 'ETag, Content-Range, Content-Length',
  'Access-Control-Max-Age': '86400',
  'X-Content-Type-Options': 'nosniff',
}
const IMMUTABLE = 'public, max-age=31536000, immutable'
const SHORT_LIVED = 'public, max-age=300'
const FILE_NAME = /^(?:[\w-]+(?:\.[0-9a-f]+)?\.pmtiles|manifest\.json|places\/\d{2,6}\.json)$/
const BYTE_RANGE = /^bytes=(\d+)-(\d+)$/
const MAX_RANGE_BYTES = 8 * 1024 * 1024

const refuse = (status: number) => new Response(null, { status, headers: SHARED_HEADERS })

const readRange = (header: string | null) => {
  const match = BYTE_RANGE.exec(header ?? '')
  if (!match) return null
  const offset = Number(match[1])
  const length = Number(match[2]) - offset + 1
  return length > 0 && length <= MAX_RANGE_BYTES ? { offset, length } : null
}

const contentRange = (range: R2Range | undefined, size: number) => {
  const { offset = 0, length = size } = { ...range } as { offset?: number; length?: number }
  return { length, header: `bytes ${offset}-${offset + length - 1}/${size}` }
}

const headersFor = (name: string, { httpEtag }: R2Object) => ({
  ...SHARED_HEADERS,
  ETag: httpEtag,
  'Accept-Ranges': 'bytes',
  'Content-Type': name.endsWith('.json') ? 'application/json' : 'application/octet-stream',
  'Cache-Control': name.endsWith('.json') ? SHORT_LIVED : IMMUTABLE,
})

const serveTiles = async (name: string, request: Request, { TILES }: Env) => {
  const range = readRange(request.headers.get('Range'))
  if (!range) return refuse(416)
  const object = await TILES.get(name, { range })
  if (!object) return refuse(404)
  const { length, header } = contentRange(object.range, object.size)
  return new Response(object.body as unknown as ReadableStream, {
    status: 206,
    headers: {
      ...headersFor(name, object),
      'Content-Range': header,
      'Content-Length': String(length),
    },
  })
}

const serveJson = async (name: string, { TILES }: Env) => {
  const object = await TILES.get(name)
  if (!object) return refuse(404)
  return new Response(object.body as unknown as ReadableStream, {
    headers: headersFor(name, object),
  })
}

const handleRequest = (request: Request, env: Env): Promise<Response> | Response => {
  if (request.method === 'OPTIONS') return refuse(204)
  if (request.method !== 'GET') return refuse(405)
  const name = new URL(request.url).pathname.slice(1)
  if (!FILE_NAME.test(name)) return refuse(404)
  return name.endsWith('.json') ? serveJson(name, env) : serveTiles(name, request, env)
}

const worker = { fetch: handleRequest }

export default worker
