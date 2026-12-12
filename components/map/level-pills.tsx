'use client'

import { useCallback, useEffect, useState } from 'react'
import { Marker, useMap, type MapRef } from 'react-map-gl/maplibre'
import { LevelMeter } from '@/components/level-meter'
import { useZoneAnswer } from '@/hooks/use-point-answer'
import { levelLabel } from '@/lib/hazard-levels'
import type { HazardId, ZonedHazardId } from '@/lib/hazards'
import { useMapStore } from '@/lib/map-store'
import type { LngLat } from '@/lib/url-state'

type NamedPlace = { name: string; lng: number; lat: number }

const PILL_HAZARDS: readonly ZonedHazardId[] = ['flood', 'landslide', 'volcano']
const MIN_ZOOM = 11.5
const DESKTOP_WIDTH = 768
const MAX_PILLS = { desktop: 5, mobile: 2 }
const PILL_SPACING = { x: 230, y: 64 }
const MARKER_CLEARANCE = 90
const PLACE_LAYERS = ['places_locality', 'places_subplace']
const SAFE_AREA = {
  desktopLeft: 460,
  mobileTop: 140,
  mobileBottomShare: 0.46,
  margin: 70,
  legend: 150,
}

const isInClearArea = (map: MapRef, { lng, lat }: NamedPlace) => {
  const { x, y } = map.project([lng, lat])
  const { clientWidth, clientHeight } = map.getContainer()
  const { desktopLeft, mobileTop, mobileBottomShare, margin, legend } = SAFE_AREA
  if (clientWidth >= DESKTOP_WIDTH)
    return x > desktopLeft && x < clientWidth - margin && y > margin && y < clientHeight - legend
  return (
    x > margin && x < clientWidth - margin && y > mobileTop && y < clientHeight * mobileBottomShare
  )
}

const areApart = (map: MapRef, a: NamedPlace, b: NamedPlace) => {
  const from = map.project([a.lng, a.lat])
  const to = map.project([b.lng, b.lat])
  return Math.abs(from.x - to.x) > PILL_SPACING.x || Math.abs(from.y - to.y) > PILL_SPACING.y
}

const spreadOut = (map: MapRef, places: readonly NamedPlace[]) =>
  places.reduce<NamedPlace[]>(
    (chosen, place) =>
      chosen.every((other) => areApart(map, other, place)) ? [...chosen, place] : chosen,
    [],
  )

const readVisiblePlaces = (map: MapRef): NamedPlace[] => {
  if (map.getZoom() < MIN_ZOOM) return []
  const layers = PLACE_LAYERS.filter((id) => map.getLayer(id))
  const places = map.queryRenderedFeatures({ layers }).flatMap(({ geometry, properties }) => {
    const name: unknown = properties.name
    if (geometry.type !== 'Point' || typeof name !== 'string') return []
    const [lng = 0, lat = 0] = geometry.coordinates
    return [{ name, lng, lat }]
  })
  const candidates = [...new Map(places.map((place) => [place.name, place])).values()].filter(
    (place) => isInClearArea(map, place),
  )
  const isDesktop = map.getContainer().clientWidth >= DESKTOP_WIDTH
  return spreadOut(map, candidates).slice(0, MAX_PILLS[isDesktop ? 'desktop' : 'mobile'])
}

const isNear = (map: MapRef, place: NamedPlace, point: LngLat) => {
  const a = map.project([place.lng, place.lat])
  const b = map.project([point.lng, point.lat])
  return Math.hypot(a.x - b.x, a.y - b.y) < MARKER_CLEARANCE
}

const pillHazard = (hazard: HazardId) => PILL_HAZARDS.find((id) => id === hazard)

const keyOf = (places: readonly NamedPlace[]) => places.map(({ name }) => name).join()

type LevelPillProps = NamedPlace & { hazard: ZonedHazardId }

const LevelPill = ({ hazard, name, lng, lat }: LevelPillProps) => {
  const { data } = useZoneAnswer(hazard, { lng, lat })
  const selectPoint = useMapStore((state) => state.selectPoint)
  if (data?.kind !== 'level') return null
  return (
    <Marker longitude={lng} latitude={lat}>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          selectPoint({ lng, lat })
        }}
        className="flex h-8 items-center gap-1.5 animate-pop rounded-full bg-card px-3 font-sans text-[13px] font-semibold whitespace-nowrap text-card-foreground shadow-float transition-[scale] duration-200 ease-spring hover:scale-106 active:scale-95"
      >
        <LevelMeter hazard={hazard} level={data.level} className="h-3 w-4" />
        {name} · {levelLabel(hazard, data.level)}
      </button>
    </Marker>
  )
}

export const LevelPills = () => {
  const { current: map } = useMap()
  const hazard = useMapStore((state) => pillHazard(state.hazard))
  const visible = useMapStore((state) => state.layers.includes('zones'))
  const point = useMapStore((state) => state.point)
  const [places, setPlaces] = useState<NamedPlace[]>([])

  const refresh = useCallback(() => {
    if (!map) return
    const next = readVisiblePlaces(map)
    setPlaces((current) => (keyOf(current) === keyOf(next) ? current : next))
  }, [map])

  useEffect(() => {
    map?.on('idle', refresh)
    map?.getMap().triggerRepaint()
    return () => {
      map?.off('idle', refresh)
    }
  }, [map, refresh])

  if (!map || !visible || !hazard) return null
  return places
    .filter((place) => !point || !isNear(map, place, point))
    .map((place) => <LevelPill key={`${hazard}-${place.name}`} hazard={hazard} {...place} />)
}
