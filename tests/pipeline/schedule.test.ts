import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { launchAgentPlist } from '../../scripts/lib/launch-agent.ts'
import { withLock } from '../../scripts/lib/lock.ts'

const lockPath = () => join(mkdtempSync(join(tmpdir(), 'lock-')), 'update.lock')

describe('withLock', () => {
  it('does not run the same task twice at once', async () => {
    const path = lockPath()
    const inner: boolean[] = []
    const outer = await withLock(path, async () => {
      inner.push(await withLock(path, () => Promise.resolve()))
    })
    expect([outer, ...inner]).toEqual([true, false])
  })

  it('releases the lock when the task fails', async () => {
    const path = lockPath()
    await expect(withLock(path, () => Promise.reject(new Error('broken')))).rejects.toThrow()
    expect(await withLock(path, () => Promise.resolve())).toBe(true)
  })

  it('takes over the lock of a process that died', async () => {
    const path = lockPath()
    writeFileSync(path, '99999999')
    expect(await withLock(path, () => Promise.resolve())).toBe(true)
  })
})

describe('launchAgentPlist', () => {
  it('escapes the paths and sets the hour', () => {
    const plist = launchAgentPlist({
      label: 'demo',
      command: ['/usr/bin/node', '/Users/me/R&D <x>/update.ts'],
      directory: '/Users/me',
      path: '/usr/bin',
      logPath: '/Users/me/update.log',
      hour: 6,
      minute: 0,
    })
    expect(plist).toContain('<string>/Users/me/R&amp;D &lt;x&gt;/update.ts</string>')
    expect(plist).toMatch(/<key>Hour<\/key>\s*<integer>6<\/integer>/)
  })
})
