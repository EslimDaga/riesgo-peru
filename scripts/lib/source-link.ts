import { PERU_BOX } from '../../lib/layers.ts'

type Origin = { sourceUrl: string; sourceName: string }

const GEOSERVER = /^https:\/\/[^/]+\/geoserver(?=\/)/

export const viewerUrl = ({ sourceUrl, sourceName }: Origin) => {
  const root = GEOSERVER.exec(sourceUrl)?.[0]
  if (!root) return sourceUrl
  const [workspace = ''] = sourceName.split(':')
  const view = new URLSearchParams({
    service: 'WMS',
    version: '1.1.0',
    request: 'GetMap',
    layers: sourceName,
    bbox: PERU_BOX.join(),
    width: '530',
    height: '760',
    srs: 'EPSG:4326',
    styles: '',
    format: 'application/openlayers',
  })
  return `${root}/${workspace}/wms?${view}`
}
