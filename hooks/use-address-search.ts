import { useEffect, useState } from 'react'
import { MIN_ADDRESS_LENGTH, type Address } from '@/lib/address-query'

type SearchState = { query: string; addresses: readonly Address[]; isError: boolean }

const TYPING_PAUSE_MS = 350
const EMPTY: SearchState = { query: '', addresses: [], isError: false }

const requestAddresses = async (query: string, signal: AbortSignal): Promise<Address[]> => {
  const response = await fetch(`/api/addresses?${new URLSearchParams({ q: query })}`, { signal })
  if (!response.ok) throw new Error(`Address search failed with ${response.status}`)
  return response.json()
}

export const useAddressSearch = (text: string, enabled: boolean) => {
  const query = text.trim()
  const active = enabled && query.length >= MIN_ADDRESS_LENGTH
  const [state, setState] = useState<SearchState>(EMPTY)

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const search = async () => {
      try {
        const addresses = await requestAddresses(query, controller.signal)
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
