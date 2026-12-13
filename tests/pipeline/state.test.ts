import { describe, expect, it } from 'vitest'
import { archiveName, groupOf, parseArchive } from '../../scripts/state/groups.ts'

const LIVE = ['igp-reported-earthquakes']
const file = (path: string, modifiedAt = 1) => ({ path, size: 10, modifiedAt })

describe('groupOf', () => {
  it('keeps what changes every day away from the heavy files', () => {
    expect(groupOf('data/tiles/peru-basemap.pmtiles', LIVE)).toBe('basemap')
    expect(groupOf('data/cache/tiles/flood_zones.pmtiles', LIVE)).toBe('flood')
    expect(groupOf('data/tiles/landslide-detail.pmtiles', LIVE)).toBe('landslide')
    expect(groupOf('data/raw/sigrid/3_shape.zip', LIVE)).toBe('sources')
    expect(groupOf('data/ndjson/ingemmet-faults.ndjson.gz', LIVE)).toBe('sources')
    expect(groupOf('data/ndjson/igp-reported-earthquakes.json', LIVE)).toBe('live')
    expect(groupOf('data/tiles/hazards-detail.pmtiles', LIVE)).toBe('live')
    expect(groupOf('data/cache/build/flood-areas.json', LIVE)).toBe('live')
  })
})

describe('archiveName', () => {
  const files = [file('data/a'), file('data/b')]

  it('does not depend on the order of the files', () => {
    expect(archiveName('live', files)).toBe(archiveName('live', files.toReversed()))
  })

  it('changes when a file changes', () => {
    expect(archiveName('live', files)).not.toBe(
      archiveName('live', [file('data/a', 2), file('data/b')]),
    )
  })

  it('can be read back', () => {
    const name = archiveName('flood', files)
    expect(parseArchive(name)).toEqual({ group: 'flood', signature: name.split('.')[1] })
    expect(parseArchive('notes.txt')).toBeNull()
    expect(parseArchive('other.0123456789abcdef.tar')).toBeNull()
  })
})
