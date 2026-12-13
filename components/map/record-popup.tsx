import { useState } from 'react'
import { Popup } from 'react-map-gl/maplibre'
import { RecordCard } from '@/components/record-card'
import { useLayerAnswer } from '@/hooks/use-point-answer'
import type { LayerId } from '@/lib/layers'
import type { LngLat } from '@/lib/url-state'

const PIN_CLEARANCE = 26
const EDGES = { top: 12, right: 12, bottom: 12, left: 460 }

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
      padding={EDGES}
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
