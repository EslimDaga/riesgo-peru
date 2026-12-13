import { useEffect, useState } from 'react'
import { Popup, useMap, type MapLayerMouseEvent } from 'react-map-gl/maplibre'
import { nameMarker } from '@/lib/record-copy'
import { findTouchedMarker, type TouchedMarker } from '@/lib/touched-marker'

const HOVER_RADIUS = 7
const DOT_CLEARANCE = 12

const isSame = (a: TouchedMarker | null, b: TouchedMarker | null) =>
  a === b ||
  (a?.layer === b?.layer &&
    a?.ref === b?.ref &&
    a?.position.lng === b?.position.lng &&
    a?.position.lat === b?.position.lat)

export const HoverTip = () => {
  const { current: map } = useMap()
  const [marker, setMarker] = useState<TouchedMarker | null>(null)

  useEffect(() => {
    if (!map) return
    const canvas = map.getCanvas()
    const show = (found: TouchedMarker | null) => {
      canvas.style.cursor = found ? 'pointer' : ''
      setMarker((current) => (isSame(current, found) ? current : found))
    }
    const follow = ({ target, point }: MapLayerMouseEvent) => {
      if (!target.isMoving()) show(findTouchedMarker(target, point, HOVER_RADIUS))
    }
    const hide = () => show(null)
    map.on('mousemove', follow)
    map.on('mouseout', hide)
    map.on('movestart', hide)
    return () => {
      map.off('mousemove', follow)
      map.off('mouseout', hide)
      map.off('movestart', hide)
    }
  }, [map])

  if (!marker) return null
  const { title, detail } = nameMarker(marker.layer, marker.details)
  return (
    <Popup
      longitude={marker.position.lng}
      latitude={marker.position.lat}
      anchor="bottom"
      offset={DOT_CLEARANCE}
      maxWidth="none"
      closeButton={false}
      closeOnClick={false}
      focusAfterOpen={false}
      className="map-popup pointer-events-none"
    >
      <div
        role="tooltip"
        className="max-w-64 rounded-xl bg-foreground px-3 py-2 font-sans text-[13px] leading-4.5 text-card shadow-float"
      >
        <p className="font-semibold">{title}</p>
        {detail && <p className="opacity-80">{detail}</p>}
      </div>
    </Popup>
  )
}
