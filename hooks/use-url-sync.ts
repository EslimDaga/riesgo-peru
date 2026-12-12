import { useEffect } from 'react'
import { loadPlaceProfile } from '@/lib/load-places'
import { useMapStore } from '@/lib/map-store'
import { parseUrlState, serializeUrlState } from '@/lib/url-state'

const WRITE_DELAY_MS = 300

const writeUrl = () => {
  const { place, ...state } = useMapStore.getState()
  const query = serializeUrlState({ ...state, place: place?.code ?? null })
  window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname)
}

export const useUrlSync = () => {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const restore = async () => {
      const { place: code, ...shared } = parseUrlState(new URLSearchParams(window.location.search))
      const place = code ? await loadPlaceProfile(code).catch(() => null) : null
      useMapStore.getState().hydrate({ ...shared, place })
    }
    void restore()
    const unsubscribe = useMapStore.subscribe(({ ready }) => {
      if (!ready) return
      clearTimeout(timer)
      timer = setTimeout(writeUrl, WRITE_DELAY_MS)
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [])
}
