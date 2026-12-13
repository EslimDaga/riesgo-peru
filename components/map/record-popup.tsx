import { useState } from 'react'
import { Popup } from 'react-map-gl/mapbox'
import { RecordCard } from '@/components/record-card'
import { useLayerAnswer } from '@/hooks/use-point-answer'
import type { LayerId } from '@/lib/layers'
import type { LngLat } from '@/lib/url-state'

const PIN_CLEARANCE = 26

type RecordPopupProps = { layer: LayerId; point: LngLat }

export const RecordPopup = ({ layer, point }: RecordPopupProps) => {
  const { data } = useLayerAnswer(layer, point)
  const [closed, setClosed] = useState(false)
  if (closed || !data || data.touched.length === 0) return null
  return (
    <Popup
      longitude={point.lng}
      latitude={point.lat}
      offset={PIN_CLEARANCE}
      maxWidth="none"
      closeButton={false}
      closeOnClick={false}
      focusAfterOpen={false}
      className="map-popup"
    >
      <div className="flex max-h-[min(22rem,calc(50dvh-3rem))] w-84 animate-pop flex-col overflow-hidden rounded-2xl bg-card font-sans text-base text-card-foreground shadow-panel">
        <RecordCard markers={data.touched} onClose={() => setClosed(true)} />
      </div>
    </Popup>
  )
}
