import { describe, expect, it } from 'vitest'
import { isCodeReleased } from '../../scripts/lib/release.ts'

const repository =
  ({ changes = '', head = 'a1', remote = 'a1' }) =>
  async (command = '', revision = '') => {
    if (command === 'status') return changes
    return revision === 'HEAD' ? head : remote
  }

describe('isCodeReleased', () => {
  it('accepts clean code that matches the published branch', async () => {
    expect(await isCodeReleased(repository({}))).toBe(true)
  })

  it('rejects changed files and commits that were not pushed', async () => {
    expect(await isCodeReleased(repository({ changes: ' M lib/layers.ts' }))).toBe(false)
    expect(await isCodeReleased(repository({ head: 'b2' }))).toBe(false)
  })
})
