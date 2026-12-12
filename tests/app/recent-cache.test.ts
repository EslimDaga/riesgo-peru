import { describe, expect, it, vi } from 'vitest'
import { createRecentCache } from '@/lib/recent-cache'

describe('createRecentCache', () => {
  it('loads a key once', async () => {
    const load = vi.fn((key: string) => Promise.resolve(key.toUpperCase()))
    const cache = createRecentCache<string>(2)
    expect(await cache.read('a', () => load('a'))).toBe('A')
    expect(await cache.read('a', () => load('a'))).toBe('A')
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('forgets the least recent key when it is full', async () => {
    const load = vi.fn((key: string) => Promise.resolve(key))
    const cache = createRecentCache<string>(2)
    for (const key of ['a', 'b', 'a', 'c', 'a', 'b']) await cache.read(key, () => load(key))
    expect(load.mock.calls.flat()).toEqual(['a', 'b', 'c', 'b'])
  })

  it('does not remember a failure', async () => {
    const cache = createRecentCache<string>(2)
    await expect(cache.read('a', () => Promise.reject(new Error('offline')))).rejects.toThrow()
    expect(await cache.read('a', () => Promise.resolve('ok'))).toBe('ok')
  })

  it('shares a load that is still running', async () => {
    const load = vi.fn(() => Promise.resolve('tile'))
    const cache = createRecentCache<string>(2)
    const answers = await Promise.all([cache.read('a', load), cache.read('a', load)])
    expect(answers).toEqual(['tile', 'tile'])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('loads again when the shared load was cancelled', async () => {
    const cache = createRecentCache<string>(2)
    const cancelled = cache.read('a', () => Promise.reject(new Error('aborted')))
    const waiting = cache.read('a', () => Promise.resolve('tile'))
    await expect(cancelled).rejects.toThrow('aborted')
    expect(await waiting).toBe('tile')
  })
})
