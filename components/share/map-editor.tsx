'use client'

import mapboxgl, { type Map as MapboxMap } from 'mapbox-gl'
import { useCallback, useState, type CSSProperties, type RefObject } from 'react'
import { useManifest } from '@/components/app-providers'
import { addImageResolver, createStyle, disposeMap } from '@/lib/map-setup'
import { cameraOf } from '@/lib/map-snapshot'
import type { StyleOptions } from '@/lib/map-style'
import { MAP_LANGUAGE, MAP_PROJECTION, MAPBOX_TOKEN } from '@/lib/mapbox'
import type { PlaceBox } from '@/lib/places'
import type { LngLat } from '@/lib/url-state'

type MapEditorProps = {
  mapRef: RefObject<MapboxMap | null>
  box: PlaceBox
  pin: LngLat | null
  mapStyle: Omit<StyleOptions, 'urls' | 'pixelRatio'>
  area: CSSProperties
}

const createPin = () => {
  const pin = document.createElement('div')
  pin.className = 'editor-pin'
  return pin
}

export const MapEditor = ({ mapRef, box, pin, mapStyle, area }: MapEditorProps) => {
  const manifest = useManifest()
  const [initial] = useState({ box, pin, mapStyle })

  const mount = useCallback(
    (container: HTMLDivElement) => {
      const map = new mapboxgl.Map({
        container,
        accessToken: MAPBOX_TOKEN,
        style: createStyle(manifest, {
          ...initial.mapStyle,
          pixelRatio: window.devicePixelRatio,
        }),
        projection: MAP_PROJECTION,
        language: MAP_LANGUAGE,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        ...cameraOf({ kind: 'exact', box: initial.box }),
      })
      map.touchZoomRotate.disableRotation()
      addImageResolver(map)
      if (initial.pin)
        new mapboxgl.Marker({ element: createPin() })
          .setLngLat([initial.pin.lng, initial.pin.lat])
          .addTo(map)
      mapRef.current = map
      return () => {
        mapRef.current = null
        disposeMap(map)
      }
    },
    [manifest, initial, mapRef],
  )

  return (
    <div
      ref={mount}
      role="application"
      aria-label="Mapa de la imagen: arrastra para moverlo"
      style={{ ...area, position: 'absolute' }}
      className="overflow-hidden rounded-xl ring-2 ring-brand-ink"
    />
  )
}
