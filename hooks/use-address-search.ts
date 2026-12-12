import { useEffect, useState } from 'react'
import { MIN_ADDRESS_LENGTH, type Address } from '@/lib/address-query'
import { useMapStore } from '@/lib/map-store'
import { requestAddresses } from '@/lib/request-addresses'

type SearchState = { query: string; addresses: readonly Address[]; isError: boolean }

const TYPING_PAUSE_MS = 300
const EMPTY: SearchState = { query: '', addresses: [], isError: false }

export const useAddressSearch = (query: string) => {
  const active = query.length >= MIN_ADDRESS_LENGTH
  const [state, setState] = useState<SearchState>(EMPTY)

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const search = async () => {
      try {
        const { view } = useMapStore.getState()
        const addresses = await requestAddresses(query, view, controller.signal)
        setState({ query, addresses, isError: false })
      } catch {
        if (!controller.signal.aborted) setState({ query, addresses: [], isError: true })
      }
    }
    const timer = setTimeout(() => void search(), TYPING_PAUSE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [active, query])

  if (!active) return { addresses: EMPTY.addresses, isError: false, isSearching: false }
  return {
    addresses: state.addresses,
    isError: state.isError && state.query === query,
    isSearching: state.query !== query,
  }
}
