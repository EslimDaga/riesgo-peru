import { useEffect, useMemo, useState } from 'react'
import { loadPlaces } from '@/lib/load-places'
import { searchPlaces, type Place } from '@/lib/places'

type LoadState = { places: Place[] | null; isError: boolean }

export const usePlaceSearch = (text: string, enabled: boolean) => {
  const [{ places, isError }, setState] = useState<LoadState>({ places: null, isError: false })

  useEffect(() => {
    if (!enabled || places) return
    let isCurrent = true
    const update = (state: LoadState) => isCurrent && setState(state)
    loadPlaces().then(
      (loaded) => update({ places: loaded, isError: false }),
      () => update({ places: null, isError: true }),
    )
    return () => {
      isCurrent = false
    }
  }, [enabled, places])

  const results = useMemo(() => (places ? searchPlaces(places, text) : []), [places, text])
  return { results, isError, isReady: places !== null }
}
