import { useState } from 'react'
import { useManifest } from '@/components/app-providers'
import { MIN_ADDRESS_LENGTH } from '@/lib/address-query'
import { loadPlaceProfile } from '@/lib/load-places'
import { useMapStore } from '@/lib/map-store'
import { readRecentSearches, saveRecentSearch } from '@/lib/recent-searches'
import { requestAddresses } from '@/lib/request-addresses'
import {
  NEAR_OPTION,
  toAddressOption,
  toPlaceOption,
  toSuggestedOption,
  withoutRepeatedPlaces,
  type OptionGroup,
  type SavedOption,
  type SearchOption,
} from '@/lib/search-options'
import { useAddressSearch } from './use-address-search'
import { useLocate, type LocationStatus } from './use-locate'
import { usePlaceSearch } from './use-place-search'

type Progress = { failed: boolean; searching: boolean; ready: boolean; count: number }

const LOCATION_MESSAGES: Record<LocationStatus, string | null> = {
  idle: null,
  locating: 'Buscando tu ubicación',
  failed: 'No pudimos leer tu ubicación. Dale permiso al navegador o escribe tu distrito.',
}

const searchMessage = ({ failed, searching, ready, count }: Progress) => {
  if (searching) return 'Buscando direcciones'
  if (failed) return 'No se pudo buscar. Revisa tu conexión.'
  return ready && count === 0
    ? 'No encontramos ese lugar. Prueba con la calle y el distrito.'
    : null
}

const withOptions = ({ options }: OptionGroup) => options.length > 0

const selectedName = ({ point, address, place }: ReturnType<typeof useMapStore.getState>) =>
  point ? (address ?? '') : (place?.name ?? '')

export const useSearch = () => {
  const { suggestions } = useManifest()
  const layer = useMapStore((state) => state.layer)
  const selectPlace = useMapStore((state) => state.selectPlace)
  const visitPoint = useMapStore((state) => state.visitPoint)
  const selection = useMapStore(selectedName)
  const { status: locationStatus, locate } = useLocate()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<readonly SavedOption[]>([])
  const [openFailed, setOpenFailed] = useState(false)
  const query = open ? (draft?.trim() ?? '') : ''
  const places = usePlaceSearch(query, open)
  const addresses = useAddressSearch(query)

  const defaultGroups: OptionGroup[] = [
    { id: 'recent', title: 'Búsquedas recientes', options: recent },
    {
      id: 'suggested',
      title: 'Sugerencias',
      options: [NEAR_OPTION, ...suggestions[layer].toReversed().map(toSuggestedOption)],
    },
  ]
  const resultGroups: OptionGroup[] = [
    { id: 'places', title: 'Distritos y provincias', options: places.results.map(toPlaceOption) },
    {
      id: 'addresses',
      title: 'Direcciones',
      options: withoutRepeatedPlaces(addresses.addresses, places.results).map(toAddressOption),
    },
  ]
  const groups = (query ? resultGroups : defaultGroups).filter(withOptions)
  const options = groups.flatMap((group) => group.options)
  const message = query
    ? searchMessage({
        failed: openFailed || places.isError || addresses.isError,
        searching: addresses.isSearching,
        ready: places.isReady,
        count: options.length,
      })
    : LOCATION_MESSAGES[locationStatus]

  const start = () => {
    if (open) return
    setOpen(true)
    setDraft(null)
    setActive(-1)
    setRecent(readRecentSearches())
  }

  const close = () => setOpen(false)

  const type = (text: string) => {
    setDraft(text)
    setActive(text.trim() ? 0 : -1)
    setOpenFailed(false)
  }

  const visit = async (option: SavedOption) => {
    if (option.kind === 'place') selectPlace(await loadPlaceProfile(option.code))
    else visitPoint(option.point, option.label)
    saveRecentSearch(option)
  }

  const choose = async (option: SearchOption) => {
    if (option.kind === 'near') return locate()
    try {
      await visit(option)
      return true
    } catch {
      setOpenFailed(true)
      return false
    }
  }

  const findFirst = async () => {
    const option = options[active]
    if (option && (option.kind !== 'address' || !addresses.isSearching)) return option
    if (query.length < MIN_ADDRESS_LENGTH) return null
    const [first] = await requestAddresses(query, useMapStore.getState().view).catch(() => [])
    return first ? toAddressOption(first) : null
  }

  const submit = async () => {
    const option = await findFirst()
    return option ? choose(option) : false
  }

  const highlight = (index: number) => {
    setActive(index)
    const option = options[index]
    if (option?.kind === 'place') loadPlaceProfile(option.code).catch(() => undefined)
  }

  const move = (step: 1 | -1) => {
    const { length } = options
    if (!length) return -1
    const next = active < 0 && step < 0 ? length - 1 : (active + step + length) % length
    highlight(next)
    return next
  }

  return {
    text: open ? (draft ?? selection) : selection,
    open,
    active,
    groups,
    options,
    message,
    start,
    close,
    type,
    choose,
    submit,
    highlight,
    move,
  }
}

export type Search = ReturnType<typeof useSearch>
