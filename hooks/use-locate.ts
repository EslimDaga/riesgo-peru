import { useState } from 'react'
import { useMapStore } from '@/lib/map-store'

export type LocationStatus =
  'idle' | 'locating' | 'denied' | 'unavailable' | 'slow' | 'outside' | 'failed'

export const LOCATION_MESSAGES: Record<LocationStatus, string | null> = {
  idle: null,
  locating: 'Buscando tu ubicación',
  denied:
    'No pudimos leer tu ubicación: el navegador la tiene bloqueada. Dale permiso o escribe tu distrito.',
  unavailable:
    'No pudimos leer tu ubicación: tu equipo no la entregó. Activa la localización para tu navegador en los ajustes del sistema o escribe tu distrito.',
  slow: 'No pudimos leer tu ubicación: tardó demasiado. Inténtalo otra vez o escribe tu distrito.',
  outside: 'Tu ubicación está fuera del Perú. Escribe un distrito para verlo.',
  failed: 'No pudimos leer tu ubicación. Inténtalo otra vez o escribe tu distrito.',
}

const PRECISE: PositionOptions = { enableHighAccuracy: true, timeout: 8000 }
const COARSE: PositionOptions = { enableHighAccuracy: false, timeout: 12_000, maximumAge: 300_000 }
const PERU = { west: -81.5, east: -68.5, south: -18.5, north: 0.1 }

const readPosition = (options: PositionOptions) =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  })

const failureOf = (error: unknown): LocationStatus => {
  if (!(error instanceof GeolocationPositionError)) return 'failed'
  if (error.code === error.PERMISSION_DENIED) return 'denied'
  return error.code === error.TIMEOUT ? 'slow' : 'unavailable'
}

const readBestPosition = async () => {
  try {
    return await readPosition(PRECISE)
  } catch (error) {
    if (failureOf(error) === 'denied') throw error
    return readPosition(COARSE)
  }
}

const isInPeru = ({ longitude, latitude }: GeolocationCoordinates) =>
  longitude >= PERU.west &&
  longitude <= PERU.east &&
  latitude >= PERU.south &&
  latitude <= PERU.north

export const useLocate = () => {
  const visitPoint = useMapStore((state) => state.visitPoint)
  const [status, setStatus] = useState<LocationStatus>('idle')

  const locate = async () => {
    if (!('geolocation' in navigator)) {
      setStatus('failed')
      return false
    }
    setStatus('locating')
    try {
      const { coords } = await readBestPosition()
      if (!isInPeru(coords)) {
        setStatus('outside')
        return false
      }
      visitPoint({ lng: coords.longitude, lat: coords.latitude }, 'Tu ubicación')
      setStatus('idle')
      return true
    } catch (error) {
      setStatus(failureOf(error))
      return false
    }
  }

  return { status, locate }
}
