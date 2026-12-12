import { Map as MapLibreMap, type LngLatBoundsLike } from 'maplibre-gl'
import type { Manifest } from './manifest'
import { addImageResolver, createStyle } from './map-setup'
import type { StyleOptions } from './map-style'
import type { PlaceBox } from './places'
import type { MapView } from './url-state'

export type SnapshotFrame = { kind: 'box'; box: PlaceBox } | { kind: 'view'; view: MapView }

type SnapshotOptions = {
  manifest: Manifest
  style: Omit<StyleOptions, 'urls' | 'pixelRatio'>
  frame: SnapshotFrame
  width: number
  height: number
}

const PIXEL_RATIO = 2
const BOX_PADDING = 28
const TIMEOUT_MS = 30_000

const createContainer = (width: number, height: number) => {
  const container = document.createElement('div')
  container.inert = true
  container.style.cssText = `position:fixed;left:-99999px;top:0;width:${width}px;height:${height}px`
  return document.body.appendChild(container)
}

const cameraOf = (frame: SnapshotFrame) => {
  if (frame.kind === 'view')
    return { center: [frame.view.lng, frame.view.lat] as [number, number], zoom: frame.view.zoom }
  const [west, south, east, north] = frame.box
  const bounds: LngLatBoundsLike = [west, south, east, north]
  return { bounds, fitBoundsOptions: { padding: BOX_PADDING } }
}

const waitUntilIdle = (map: MapLibreMap) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The map took too long')), TIMEOUT_MS)
    map.once('idle', () => {
      clearTimeout(timer)
      resolve()
    })
  })

export const takeMapSnapshot = async (options: SnapshotOptions): Promise<ImageBitmap> => {
  const { manifest, style, frame, width, height } = options
  const container = createContainer(width / PIXEL_RATIO, height / PIXEL_RATIO)
  const map = new MapLibreMap({
    container,
    style: createStyle(manifest, { ...style, pixelRatio: PIXEL_RATIO }),
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    pixelRatio: PIXEL_RATIO,
    canvasContextAttributes: { preserveDrawingBuffer: true },
    ...cameraOf(frame),
  })
  addImageResolver(map)
  try {
    await waitUntilIdle(map)
    return await createImageBitmap(map.getCanvas())
  } finally {
    map.remove()
    container.remove()
  }
}
