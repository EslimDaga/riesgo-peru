'use client'

import 'mapbox-gl/dist/mapbox-gl.css'
import type { Map as MapboxMap } from 'mapbox-gl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapView, { Marker, type MapMouseEvent, type MapRef } from 'react-map-gl/mapbox'
import { useManifest } from '@/components/app-providers'
import { POINT_ZOOM, useFlight } from '@/hooks/use-flight'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useOutlineReveal } from '@/hooks/use-outline-reveal'
import { useTheme } from '@/hooks/use-theme'
import { findMarkerPosition } from '@/lib/archives'
import { SOIL_LAYER } from '@/lib/layer-styles'
import { boxOf, pointZoomOf } from '@/lib/layers'
import type { Manifest } from '@/lib/manifest'
import { addImageResolver, createStyle } from '@/lib/map-setup'
import { useMapStore, type SharedMap } from '@/lib/map-store'
import { BASEMAP_ID, LIGHT_PRESETS } from '@/lib/map-style'
import { MAP_LANGUAGE, MAP_PROJECTION, MAPBOX_TOKEN } from '@/lib/mapbox'
import type { DrawnMarker } from '@/lib/point-query'
import { findTouchedMarker } from '@/lib/touched-marker'
import type { Padding } from '@/lib/visible-tiles'
import { HoverTip } from './hover-tip'
import { LatestEarthquake } from './latest-earthquake'
import { LevelPills } from './level-pills'
import { PointMarker } from './point-marker'
import { RecordPopup } from './record-popup'

const MAX_BOUNDS: [number, number, number, number] = [-100, -32, -50, 12]
const TOUCH_RADIUS = 10
const DESKTOP_QUERY = '(min-width: 768px)'
const POPUP_QUERY = '(min-width: 1024px)'
const ROOM_FOR_POPUP = 190
const MOBILE_TOP = 136
const DESKTOP_PADDING: Padding = { top: 64, right: 48, bottom: 124, left: 460 }

const selectionPadding = (): Padding =>
  matchMedia(DESKTOP_QUERY).matches
    ? DESKTOP_PADDING
    : { top: MOBILE_TOP, right: 20, bottom: Math.round(window.innerHeight * 0.54), left: 20 }

const pointPadding = (): Padding =>
  matchMedia(POPUP_QUERY).matches ? { ...DESKTOP_PADDING, top: ROOM_FOR_POPUP } : selectionPadding()

const countryPadding = (): Padding =>
  matchMedia(DESKTOP_QUERY).matches
    ? { ...DESKTOP_PADDING, top: 28 }
    : { top: MOBILE_TOP, right: 68, bottom: 176, left: 8 }

const currentPadding = () => {
  const { point, place } = useMapStore.getState()
  if (point) return pointPadding()
  return place ? selectionPadding() : countryPadding()
}

const visibleView = (map: MapboxMap) => {
  const { clientWidth, clientHeight } = map.getContainer()
  const { lng, lat } = map.unproject([clientWidth / 2, clientHeight / 2])
  return { lng, lat, zoom: map.getZoom() }
}

const exactPosition = ({ files }: Manifest, marker: DrawnMarker) =>
  findMarkerPosition(files, marker).catch(() => marker.position)

const showsSoils = (map: MapboxMap) =>
  Boolean(map.getLayer(SOIL_LAYER)) &&
  map.queryRenderedFeatures({ layers: [SOIL_LAYER] }).length > 0

const initialViewOf = ({ view, point, place, layer }: SharedMap) => {
  if (view) return { longitude: view.lng, latitude: view.lat, zoom: view.zoom }
  if (point)
    return {
      longitude: point.lng,
      latitude: point.lat,
      zoom: pointZoomOf(layer, POINT_ZOOM),
      padding: pointPadding(),
    }
  if (place)
    return {
      bounds: [...place.box] as [number, number, number, number],
      fitBoundsOptions: { padding: selectionPadding() },
    }
  return {
    bounds: [...boxOf(layer)] as [number, number, number, number],
    fitBoundsOptions: { padding: countryPadding() },
  }
}

export const MapCanvas = () => {
  const manifest = useManifest()
  const theme = useTheme()
  const showsPopup = useMediaQuery(POPUP_QUERY)
  const canHover = useMediaQuery('(hover: hover)')
  const animate = !useMediaQuery('(prefers-reduced-motion: reduce)')
  const mapRef = useRef<MapRef>(null)
  const [loaded, setLoaded] = useState(false)
  const layer = useMapStore((state) => state.layer)
  const opacity = useMapStore((state) => state.opacity)
  const point = useMapStore((state) => state.point)
  const place = useMapStore((state) => state.place)
  const flying = useMapStore((state) => state.flying)
  const setView = useMapStore((state) => state.setView)
  const setZoom = useMapStore((state) => state.setZoom)
  const finishLoading = useMapStore((state) => state.finishLoading)
  const setShowsSoils = useMapStore((state) => state.setShowsSoils)
  const selectPoint = useMapStore((state) => state.selectPoint)
  const [initialView] = useState(() => initialViewOf(useMapStore.getState()))
  const [basemapTheme] = useState(theme)

  useFlight(mapRef, { enabled: loaded, padding: currentPadding, animate })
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
        basemapTheme,
        layer,
        opacity,
        outline: place?.outline ?? null,
        revealed,
        pixelRatio: window.devicePixelRatio,
      }),
    [manifest, theme, basemapTheme, layer, opacity, place, revealed],
  )

  useEffect(() => {
    if (loaded)
      mapRef.current?.getMap().setConfigProperty(BASEMAP_ID, 'lightPreset', LIGHT_PRESETS[theme])
  }, [loaded, theme])

  const attachMap = useCallback((map: MapRef | null) => {
    mapRef.current = map
    if (map) addImageResolver(map.getMap())
  }, [])

  const handleClick = async ({ target, point: { x, y }, lngLat }: MapMouseEvent) => {
    const clicked = { lng: lngLat.lng, lat: lngLat.lat }
    const marker = findTouchedMarker(target, { x, y }, TOUCH_RADIUS)
    selectPoint(marker ? await exactPosition(manifest, marker) : clicked)
  }

  return (
    <MapView
      ref={attachMap}
      mapboxAccessToken={MAPBOX_TOKEN}
      mapStyle={mapStyle}
      projection={MAP_PROJECTION}
      language={MAP_LANGUAGE}
      initialViewState={initialView}
      minZoom={3.5}
      maxZoom={18}
      maxBounds={MAX_BOUNDS}
      dragRotate={false}
      pitchWithRotate={false}
      touchPitch={false}
      attributionControl={false}
      logoPosition="top-right"
      fadeDuration={200}
      locale={{ 'Map.Title': 'Mapa de peligros del Perú' }}
      onLoad={({ target }) => {
        performance.mark('map-ready')
        setZoom(target.getZoom())
        setLoaded(true)
        finishLoading()
      }}
      onMoveEnd={({ target }) => setView(visibleView(target))}
      onIdle={({ target }) => setShowsSoils(showsSoils(target))}
      onClick={(event) => void handleClick(event)}
    >
      {loaded && !flying && <LevelPills />}
      {loaded && layer === 'recent-earthquakes' && <LatestEarthquake />}
      {point && loaded && !flying && (
        <Marker longitude={point.lng} latitude={point.lat}>
          <PointMarker key={`${point.lng},${point.lat}`} />
        </Marker>
      )}
      {loaded && !flying && canHover && <HoverTip />}
      {point && loaded && !flying && showsPopup && (
        <RecordPopup key={`${layer}-${point.lng},${point.lat}`} layer={layer} point={point} />
      )}
    </MapView>
  )
}
