import { useEffect, useRef, type RefObject } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { useManifest } from '@/components/app-providers'
import { setFlying as holdTiles } from '@/lib/flight'
import type { HazardId } from '@/lib/hazards'
import { preloadDestination } from '@/lib/map-setup'
import { useMapStore, type CameraCommand } from '@/lib/map-store'
import type { PlaceBox } from '@/lib/places'
import type { Theme } from '@/lib/theme'
import type { MapView } from '@/lib/url-state'
import type { Padding } from '@/lib/visible-tiles'

type FlightOptions = {
  enabled: boolean
  padding: () => Padding
  animate: boolean
  theme: Theme
  hazard: HazardId
}

export const POINT_ZOOM = 14.5

const MAX_FIT_ZOOM = 15
const ZOOM_STEP_MS = 320
const FLIGHT_MS = { shortest: 900, longest: 2600, perScreen: 420 }
const FLIGHT_CURVE = 1.35

const easeInOut = (progress: number) =>
  progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2

const remaining = (wanted: Padding, current: Partial<Padding>): Padding => ({
  top: Math.max(0, wanted.top - (current.top ?? 0)),
  right: Math.max(0, wanted.right - (current.right ?? 0)),
  bottom: Math.max(0, wanted.bottom - (current.bottom ?? 0)),
  left: Math.max(0, wanted.left - (current.left ?? 0)),
})

const viewOfBox = (map: MapRef, [west, south, east, north]: PlaceBox, padding: Padding) => {
  const camera = map.cameraForBounds([west, south, east, north], {
    padding: remaining(padding, map.getPadding()),
    maxZoom: MAX_FIT_ZOOM,
  })
  return {
    lng: (west + east) / 2,
    lat: (south + north) / 2,
    zoom: camera?.zoom ?? map.getZoom(),
  }
}

const destinationOf = (
  map: MapRef,
  command: Exclude<CameraCommand, { kind: 'zoom' }>,
  padding: Padding,
): MapView =>
  command.kind === 'point'
    ? { ...command.point, zoom: command.zoom ?? POINT_ZOOM }
    : viewOfBox(map, command.box, padding)

const flightTime = (map: MapRef, { lng, lat, zoom }: MapView) => {
  const { clientWidth, clientHeight } = map.getContainer()
  const start = map.project(map.getCenter())
  const end = map.project([lng, lat])
  const screens =
    Math.hypot(end.x - start.x, end.y - start.y) / Math.hypot(clientWidth, clientHeight)
  const effort = Math.log2(1 + screens) + Math.abs(zoom - map.getZoom()) / 2
  return Math.min(FLIGHT_MS.longest, FLIGHT_MS.shortest + effort * FLIGHT_MS.perScreen)
}

export const useFlight = (
  mapRef: RefObject<MapRef | null>,
  { enabled, padding, animate, theme, hazard }: FlightOptions,
) => {
  const manifest = useManifest()
  const camera = useMapStore((state) => state.camera)
  const setFlying = useMapStore((state) => state.setFlying)
  const options = useRef({ padding, animate, theme, hazard, manifest })

  useEffect(() => {
    options.current = { padding, animate, theme, hazard, manifest }
  })

  useEffect(() => {
    const map = mapRef.current
    if (!enabled || !camera || !map) return
    const current = options.current
    if (camera.kind === 'zoom') {
      map.easeTo({
        zoom: map.getZoom() + camera.delta,
        duration: current.animate ? ZOOM_STEP_MS : 0,
      })
      return
    }
    const space = current.padding()
    const view = destinationOf(map, camera, space)
    const { clientWidth: width, clientHeight: height } = map.getContainer()
    preloadDestination(current.manifest, {
      ...current,
      view,
      viewport: { width, height, padding: space },
    })
    const finish = () => {
      holdTiles(false)
      setFlying(false)
    }
    map.stop()
    holdTiles(true)
    setFlying(true)
    map.once('moveend', finish)
    map.flyTo({
      center: [view.lng, view.lat],
      zoom: view.zoom,
      padding: space,
      curve: FLIGHT_CURVE,
      duration: current.animate ? flightTime(map, view) : 0,
      easing: easeInOut,
    })
    return () => {
      map.off('moveend', finish)
      finish()
    }
  }, [camera, enabled, mapRef, setFlying])
}
