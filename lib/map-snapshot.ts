import mapboxgl, { type LngLatBoundsLike, type Map as MapboxMap } from 'mapbox-gl'
import type { Manifest } from './manifest'
import { addImageResolver, createStyle, disposeMap } from './map-setup'
import type { StyleOptions } from './map-style'
import { MAP_LANGUAGE, MAP_PROJECTION, MAPBOX_TOKEN } from './mapbox'
import type { PlaceBox } from './places'
import type { LngLat, MapView } from './url-state'

export type SnapshotFrame =
  | { kind: 'box'; box: PlaceBox }
  | { kind: 'exact'; box: PlaceBox }
  | { kind: 'view'; view: MapView }

export type Snapshot = { image: ImageBitmap; box: PlaceBox; pin: { x: number; y: number } | null }

type SnapshotOptions = {
  manifest: Manifest
  style: Omit<StyleOptions, 'urls' | 'pixelRatio'>
  frame: SnapshotFrame
  pin: LngLat | null
  width: number
  height: number
}

const BOX_PADDING = 28
const TIMEOUT_MS = 30_000

const createContainer = (width: number, height: number) => {
  const container = document.createElement('div')
  container.inert = true
  container.style.cssText = `position:fixed;left:-99999px;top:0;width:${width}px;height:${height}px`
  return document.body.appendChild(container)
}

export const cameraOf = (frame: SnapshotFrame) => {
  if (frame.kind === 'view')
    return { center: [frame.view.lng, frame.view.lat] as [number, number], zoom: frame.view.zoom }
  const [west, south, east, north] = frame.box
  const bounds: LngLatBoundsLike = [west, south, east, north]
  return { bounds, fitBoundsOptions: { padding: frame.kind === 'exact' ? 0 : BOX_PADDING } }
}

const waitUntilIdle = (map: MapboxMap) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The map took too long')), TIMEOUT_MS)
    map.once('idle', () => {
      clearTimeout(timer)
      resolve()
    })
  })

export const boxOf = (map: MapboxMap): PlaceBox => {
  const bounds = map.getBounds()
  if (!bounds) throw new Error('The map has no bounds')
  return [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()]
}

const locatePin = (map: MapboxMap, pin: LngLat | null) => {
  if (!pin) return null
  const { x, y } = map.project([pin.lng, pin.lat])
  const { clientWidth, clientHeight } = map.getContainer()
  return { x: x / clientWidth, y: y / clientHeight }
}

export const takeMapSnapshot = async (options: SnapshotOptions): Promise<Snapshot> => {
  const { manifest, style, frame, pin, width, height } = options
  const pixelRatio = window.devicePixelRatio
  const container = createContainer(width / pixelRatio, height / pixelRatio)
  const map = new mapboxgl.Map({
    container,
    accessToken: MAPBOX_TOKEN,
    style: createStyle(manifest, { ...style, pixelRatio }),
    projection: MAP_PROJECTION,
    language: MAP_LANGUAGE,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    preserveDrawingBuffer: true,
    ...cameraOf(frame),
  })
  addImageResolver(map)
  try {
    await waitUntilIdle(map)
    const image = await createImageBitmap(map.getCanvas())
    return { image, box: boxOf(map), pin: locatePin(map, pin) }
  } finally {
    disposeMap(map)
    container.remove()
  }
}
