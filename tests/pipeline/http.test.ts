import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { AccessRestrictedError, createHttp, RemoteError } from '../../scripts/lib/http.ts'

type Reply = { status?: number; body: string }

const okSchema = z.object({ ok: z.boolean() })
const ok: Reply = { body: '{"ok":true}' }

const harness = (replies: readonly Reply[]) => {
  let clock = 0
  const sleeps: number[] = []
  const starts: number[] = []
  const http = createHttp({
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms)
      clock += ms
    },
    fetchImpl: async () => {
      const reply = replies[Math.min(starts.length, replies.length - 1)] ?? ok
      starts.push(clock)
      return new Response(reply.body, { status: reply.status ?? 200 })
    },
  })
  return { http, sleeps, starts }
}

describe('createHttp', () => {
  it('spaces requests to the same host by one second', async () => {
    const { http, starts } = harness([ok])
    await http.json('https://a.test/1', okSchema)
    await http.json('https://a.test/2', okSchema)
    expect(starts).toEqual([0, 1000])
  })

  it('does not delay requests to different hosts', async () => {
    const { http, starts } = harness([ok])
    await http.json('https://a.test/1', okSchema)
    await http.json('https://b.test/1', okSchema)
    expect(starts).toEqual([0, 0])
  })

  it('retries server failures with growing delays', async () => {
    const down: Reply = { status: 503, body: 'down' }
    const { http, sleeps } = harness([down, down, down, ok])
    await expect(http.json('https://a.test/1', okSchema)).resolves.toEqual({ ok: true })
    expect(sleeps).toEqual([2000, 4000, 8000])
  })

  it('gives up after four attempts and marks the error as overloaded', async () => {
    const { http, starts } = harness([{ status: 503, body: 'down' }])
    await expect(http.json('https://a.test/1', okSchema)).rejects.toMatchObject({
      name: 'RemoteError',
      kind: 'overloaded',
    })
    expect(starts).toHaveLength(4)
  })

  it.each([
    ['token required', { body: '{"error":{"code":499,"message":"Token Required"}}' }],
    ['http forbidden', { status: 403, body: 'no' }],
    ['captcha page', { body: '<!doctype html><title>Verificación</title>' }],
  ])('stops at the first %s reply', async (_name, reply) => {
    const { http, starts } = harness([reply])
    await expect(http.json('https://a.test/1', okSchema)).rejects.toBeInstanceOf(
      AccessRestrictedError,
    )
    expect(starts).toHaveLength(1)
  })

  it('reports a rejected query without retrying', async () => {
    const { http, starts } = harness([{ body: '{"error":{"code":400,"message":"bad"}}' }])
    await expect(http.json('https://a.test/1', okSchema)).rejects.toBeInstanceOf(RemoteError)
    expect(starts).toHaveLength(1)
  })

  it('retries a truncated reply', async () => {
    const { http } = harness([{ body: '{"ok":tr' }, ok])
    await expect(http.json('https://a.test/1', okSchema)).resolves.toEqual({ ok: true })
  })

  it('explains why a connection failed', async () => {
    const http = createHttp({
      sleep: async () => {},
      fetchImpl: async () => {
        throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } })
      },
    })
    await expect(http.json('https://a.test/1', okSchema)).rejects.toMatchObject({
      kind: 'network',
      message: 'fetch failed (ECONNRESET)',
    })
  })
})
