import { describe, expect, it } from 'vitest'
import { createFileFinder, fileCandidates } from '../../scripts/build/hazards/river-files.ts'

const SPACED = 'https://ana.test/2026/0610 CHICAMA .pdf'
const CLEAN_URL = 'https://ana.test/2026/0610%20CHICAMA.pdf'
const SPACED_URL = 'https://ana.test/2026/0610%20CHICAMA%20.pdf'

const finderFor = (statuses: Record<string, number>) => {
  const calls: string[] = []
  const checks = new Map<string, boolean>()
  const find = createFileFinder(checks, async (url) => {
    calls.push(url)
    const status = statuses[url]
    if (!status) throw new Error('offline')
    return new Response(null, { status })
  })
  return { find, calls, checks }
}

describe('river files', () => {
  it('tries the link without stray spaces first', () => {
    expect(fileCandidates(SPACED)).toEqual([CLEAN_URL, SPACED_URL])
    expect(fileCandidates('https://ana.test/a.pdf')).toEqual(['https://ana.test/a.pdf'])
  })

  it('keeps the address that opens', async () => {
    expect(await finderFor({ [CLEAN_URL]: 200 }).find(SPACED)).toBe(CLEAN_URL)
    expect(await finderFor({ [CLEAN_URL]: 404, [SPACED_URL]: 200 }).find(SPACED)).toBe(SPACED_URL)
  })

  it('drops a file that does not exist and remembers it', async () => {
    const { find, calls } = finderFor({ [CLEAN_URL]: 404, [SPACED_URL]: 404 })
    expect(await find(SPACED)).toBeNull()
    expect(await find(SPACED)).toBeNull()
    expect(calls).toHaveLength(2)
  })

  it('keeps the link without remembering it when the server does not answer', async () => {
    const { find, checks } = finderFor({})
    expect(await find(SPACED)).toBe(CLEAN_URL)
    expect(checks.size).toBe(0)
  })
})
