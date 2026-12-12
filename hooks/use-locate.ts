import { useState } from 'react'
import { useMapStore } from '@/lib/map-store'

export type LocationStatus = 'idle' | 'locating' | 'failed'

const LOCATION_OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 10_000 }

const readPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, LOCATION_OPTIONS)
  })

export const useLocate = () => {
  const visitPoint = useMapStore((state) => state.visitPoint)
  const [status, setStatus] = useState<LocationStatus>('idle')

  const locate = async () => {
    setStatus('locating')
    try {
      const { coords } = await readPosition()
      visitPoint({ lng: coords.longitude, lat: coords.latitude }, 'Tu ubicación')
      setStatus('idle')
      return true
    } catch {
      setStatus('failed')
      return false
    }
  }

  return { status, locate }
}
