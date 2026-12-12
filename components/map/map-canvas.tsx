'use client'

import 'maplibre-gl/dist/maplibre-gl.css'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { useCallback, useMemo, useRef, useState } from 'react'
import MapView, { Marker, type MapLayerMouseEvent, type MapRef } from 'react-map-gl/maplibre'
import { useManifest } from '@/components/app-providers'
import { POINT_ZOOM, useFlight } from '@/hooks/use-flight'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useOutlineReveal } from '@/hooks/use-outline-reveal'
import { useTheme } from '@/hooks/use-theme'
import { addImageResolver, createStyle } from '@/lib/map-setup'
import { useMapStore, type SharedMap } from '@/lib/map-store'
import type { Padding } from '@/lib/visible-tiles'
import { LatestEarthquake } from './latest-earthquake'
import { LevelPills } from './level-pills'
import { PointMarker } from './point-marker'

const PERU_BOUNDS: [number, number, number, number] = [-81.4, -18.4, -68.6, 0]
const MAX_BOUNDS: [number, number, number, number] = [-100, -32, -50, 12]
const DESKTOP_QUERY = '(min-width: 768px)'
const DESKTOP_PADDING: Padding = { top: 40, right: 40, bottom: 130, left: 460 }

const selectionPadding = (): Padding =>
  matchMedia(DESKTOP_QUERY).matches
    ? DESKTOP_PADDING
    : { top: 136, right: 20, bottom: Math.round(window.innerHeight * 0.48), left: 20 }

const countryPadding = (): Padding =>
  matchMedia(DESKTOP_QUERY).matches
    ? { ...DESKTOP_PADDING, top: 24, bottom: 24 }
    : { top: 124, right: 8, bottom: 210, left: 8 }

const visibleView = (map: MapLibreMap) => {
  const { clientWidth, clientHeight } = map.getContainer()
  const { lng, lat } = map.unproject([clientWidth / 2, clientHeight / 2])
  return { lng, lat, zoom: map.getZoom() }
}

const initialViewOf = ({ view, point, place }: SharedMap) => {
  if (view) return { longitude: view.lng, latitude: view.lat, zoom: view.zoom }
  const padding = selectionPadding()
  if (point) return { longitude: point.lng, latitude: point.lat, zoom: POINT_ZOOM, padding }
  if (place)
    return {
      bounds: [...place.box] as [number, number, number, number],
      fitBoundsOptions: { padding },
    }
  return { bounds: PERU_BOUNDS, fitBoundsOptions: { padding: countryPadding() } }
}

export const MapCanvas = () => {
  const manifest = useManifest()
  const theme = useTheme()
  const animate = !useMediaQuery('(prefers-reduced-motion: reduce)')
  const mapRef = useRef<MapRef>(null)
  const [loaded, setLoaded] = useState(false)
  const hazard = useMapStore((state) => state.hazard)
  const layers = useMapStore((state) => state.layers)
  const opacity = useMapStore((state) => state.opacity)
  const point = useMapStore((state) => state.point)
  const place = useMapStore((state) => state.place)
  const flying = useMapStore((state) => state.flying)
  const setView = useMapStore((state) => state.setView)
  const setZoom = useMapStore((state) => state.setZoom)
  const selectPoint = useMapStore((state) => state.selectPoint)
  const [initialView] = useState(() => initialViewOf(useMapStore.getState()))

  useFlight(mapRef, { enabled: loaded, padding: selectionPadding, animate, theme, hazard })
  const revealed = useOutlineReveal(mapRef, {
    code: place?.code ?? null,
    theme,
    enabled: loaded && !flying,
    animate,
  })

  const mapStyle = useMemo(
    () =>
      createStyle(manifest, {
        theme,
        hazard,
        layers,
        opacity,
        outline: place?.outline ?? null,
        revealed,
        pixelRatio: window.devicePixelRatio,
      }),
    [manifest, theme, hazard, layers, opacity, place, revealed],
  )

  const attachMap = useCallback((map: MapRef | null) => {
    mapRef.current = map
    if (map) addImageResolver(map.getMap())
  }, [])

  const handleClick = ({ lngLat }: MapLayerMouseEvent) =>
    selectPoint({ lng: lngLat.lng, lat: lngLat.lat })

  return (
    <MapView
      ref={attachMap}
      mapStyle={mapStyle}
      initialViewState={initialView}
      minZoom={3.5}
      maxZoom={18}
      maxBounds={MAX_BOUNDS}
      dragRotate={false}
      pitchWithRotate={false}
      touchPitch={false}
      attributionControl={false}
      fadeDuration={200}
      locale={{ 'Map.Title': 'Mapa de peligros del Perú' }}
      onLoad={({ target }) => {
        performance.mark('map-ready')
        setZoom(target.getZoom())
        setLoaded(true)
      }}
      onMoveEnd={({ target }) => setView(visibleView(target))}
      onClick={handleClick}
    >
      {loaded && !flying && <LevelPills />}
      {loaded && hazard === 'earthquake' && <LatestEarthquake />}
      {point && loaded && !flying && (
        <Marker longitude={point.lng} latitude={point.lat}>
          <PointMarker key={`${point.lng},${point.lat}`} />
        </Marker>
      )}
    </MapView>
  )
}
