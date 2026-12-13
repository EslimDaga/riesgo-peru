import { z } from 'zod'

export type RemoteErrorKind = 'rejected' | 'overloaded' | 'network'

export class RemoteError extends Error {
  override readonly name = 'RemoteError'
  readonly kind: RemoteErrorKind

  constructor(message: string, kind: RemoteErrorKind) {
    super(message)
    this.kind = kind
  }
}

export class AccessRestrictedError extends Error {
  override readonly name = 'AccessRestrictedError'
}

export type Http = {
  json: <T>(url: string, schema: z.ZodType<T>) => Promise<T>
  image: (url: string) => Promise<Buffer>
  pdf: (url: string) => Promise<Buffer>
}

export type HttpOptions = {
  fetchImpl?: (url: string, init: RequestInit) => Promise<Response>
  sleep?: (ms: number) => Promise<void>
  now?: () => number
}

const USER_AGENT = 'Mozilla/5.0 (compatible; hazard-data-sync/0.1)'
const MIN_INTERVAL_MS = 1000
const TIMEOUT_MS = 120_000
const RETRY_DELAYS_MS = [2000, 4000, 8000]
const RESTRICTED_CODES = new Set([401, 403, 498, 499])

const remoteErrorSchema = z.object({
  error: z.object({ code: z.number(), message: z.string().default('') }),
})

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const isHtml = (body: string) => /^\s*<(!doctype html|html)/i.test(body)

const failureFor = (code: number, message: string) => {
  if (RESTRICTED_CODES.has(code)) return new AccessRestrictedError(message)
  return new RemoteError(message, code >= 500 || code === 429 ? 'overloaded' : 'rejected')
}

const parseJson = (body: string, url: string): unknown => {
  try {
    return JSON.parse(body)
  } catch {
    throw new RemoteError(`Invalid JSON from ${url}`, 'overloaded')
  }
}

const readPayload = async (response: Response, url: string): Promise<unknown> => {
  const body = await response.text()
  if (!response.ok) throw failureFor(response.status, `HTTP ${response.status} from ${url}`)
  if (isHtml(body)) throw new AccessRestrictedError(`HTML instead of data from ${url}`)
  const payload = parseJson(body, url)
  const failure = remoteErrorSchema.safeParse(payload)
  if (failure.success) {
    const { code, message } = failure.data.error
    throw failureFor(code, `${code} ${message} from ${url}`)
  }
  return payload
}

const readFile = (type: string) => async (response: Response, url: string) => {
  if (response.ok && response.headers.get('content-type')?.startsWith(type))
    return Buffer.from(await response.arrayBuffer())
  await readPayload(response, url)
  throw new RemoteError(`No ${type} file from ${url}`, 'overloaded')
}

type Read<T> = (response: Response, url: string) => Promise<T>

const causeSchema = z.object({ cause: z.object({ code: z.string() }) })

const describeFailure = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  const detail = causeSchema.safeParse(error)
  return detail.success ? `${message} (${detail.data.cause.code})` : message
}

const toKnownError = (error: unknown) => {
  if (error instanceof RemoteError || error instanceof AccessRestrictedError) return error
  if (error instanceof DOMException && error.name === 'TimeoutError')
    return new RemoteError(error.message, 'overloaded')
  return new RemoteError(describeFailure(error), 'network')
}

const canRetry = (error: RemoteError | AccessRestrictedError) =>
  error instanceof RemoteError && error.kind !== 'rejected'

export const createHttp = ({
  fetchImpl = fetch,
  sleep = wait,
  now = Date.now,
}: HttpOptions = {}): Http => {
  const nextSlotByHost = new Map<string, number>()

  const waitForSlot = async (host: string) => {
    const slot = Math.max(now(), nextSlotByHost.get(host) ?? 0)
    nextSlotByHost.set(host, slot + MIN_INTERVAL_MS)
    const delay = slot - now()
    if (delay > 0) await sleep(delay)
  }

  const request = async <T>(url: string, read: Read<T>) => {
    await waitForSlot(new URL(url).host)
    const response = await fetchImpl(url, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return read(response, url)
  }

  const requestWithRetry = async <T>(url: string, read: Read<T>, attempt = 0): Promise<T> => {
    try {
      return await request(url, read)
    } catch (cause) {
      const error = toKnownError(cause)
      const delay = RETRY_DELAYS_MS[attempt]
      if (!canRetry(error) || delay === undefined) throw error
      await sleep(delay)
      return requestWithRetry(url, read, attempt + 1)
    }
  }

  return {
    json: async (url, schema) => schema.parse(await requestWithRetry(url, readPayload)),
    image: (url) => requestWithRetry(url, readFile('image/')),
    pdf: (url) => requestWithRetry(url, readFile('application/pdf')),
  }
}
